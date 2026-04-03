import {
    type ActionExample,
    composeContext,
    type Content,
    elizaLogger,
    generateObject,
    type HandlerCallback,
    type IAgentRuntime,
    type Memory,
    ModelClass,
    type State,
    type Action,
} from "@elizaos/core";
import axios from "axios";
import { z } from "zod";
import {
    SWAPAPI_BASE_URL,
    SWAPAPI_FALLBACK_URL,
    NATIVE_TOKEN_ADDRESS,
    SUPPORTED_CHAIN_IDS,
} from "../environment";
import { swapTokensTemplate } from "../templates/swap";
import type { SwapApiResponse } from "../types";

export const SwapTokensSchema = z.object({
    chainId: z.number(),
    tokenIn: z.string(),
    tokenOut: z.string(),
    amount: z.string(),
    sender: z.string(),
    maxSlippage: z.number().min(0).max(1).optional().default(0.005),
});

export type SwapTokensContent = z.infer<typeof SwapTokensSchema> & Content;

export const isSwapTokensContent = (obj: unknown): obj is SwapTokensContent => {
    return SwapTokensSchema.safeParse(obj).success;
};

async function fetchSwapQuote(
    chainId: number,
    tokenIn: string,
    tokenOut: string,
    amount: string,
    sender: string,
    maxSlippage: number,
): Promise<SwapApiResponse> {
    const params = new URLSearchParams({
        tokenIn,
        tokenOut,
        amount,
        sender,
        maxSlippage: maxSlippage.toString(),
    });

    const url = `${SWAPAPI_BASE_URL}/v1/swap/${chainId}?${params.toString()}`;

    try {
        const response = await axios.get<SwapApiResponse>(url);
        return response.data;
    } catch (error) {
        // Try fallback URL
        if (error.response?.status >= 500 || !error.response) {
            elizaLogger.warn("Primary SwapAPI URL failed, trying fallback...");
            const fallbackUrl = `${SWAPAPI_FALLBACK_URL}/v1/swap/${chainId}?${params.toString()}`;
            const response = await axios.get<SwapApiResponse>(fallbackUrl);
            return response.data;
        }
        throw error;
    }
}

function formatOutputAmount(amount: string, decimals: number): string {
    const bigAmount = BigInt(amount);
    const divisor = BigInt(10 ** decimals);
    const whole = bigAmount / divisor;
    const remainder = bigAmount % divisor;
    const remainderStr = remainder.toString().padStart(decimals, "0").slice(0, 6);
    return `${whole}.${remainderStr}`;
}

export default {
    name: "SWAP_TOKENS",
    similes: [
        "TOKEN_SWAP",
        "DEX_SWAP",
        "EXCHANGE_TOKENS",
        "TRADE_TOKENS",
        "SWAP_CRYPTO",
        "CONVERT_TOKENS",
        "BUY_TOKEN",
        "SELL_TOKEN",
    ],
    validate: async (_runtime: IAgentRuntime, _message: Memory) => {
        // No API key needed for SwapAPI
        return true;
    },
    description:
        "Swap tokens on any of 46 EVM chains using SwapAPI DEX aggregator. Returns ready-to-sign transaction calldata.",
    handler: async (
        runtime: IAgentRuntime,
        message: Memory,
        state: State,
        _options: { [key: string]: unknown },
        callback?: HandlerCallback,
    ): Promise<boolean> => {
        elizaLogger.log("Starting SwapAPI SWAP_TOKENS handler...");

        // Initialize or update state
        let currentState = state;
        if (!currentState) {
            currentState = (await runtime.composeState(message)) as State;
        } else {
            currentState = await runtime.updateRecentMessageState(currentState);
        }

        try {
            elizaLogger.log("Composing swap context...");
            const swapContext = composeContext({
                state: currentState,
                template: swapTokensTemplate,
            });

            elizaLogger.log("Generating content from template...");
            const result = await generateObject({
                runtime,
                context: swapContext,
                modelClass: ModelClass.LARGE,
                schema: SwapTokensSchema,
            });

            if (!isSwapTokensContent(result.object)) {
                elizaLogger.error("Invalid swap request format");
                if (callback) {
                    callback({
                        text: "I couldn't understand the swap request. Please specify the chain, tokens, amount, and sender address.",
                        content: { error: "Invalid swap parameters" },
                    });
                }
                return false;
            }

            const content = result.object;
            elizaLogger.log("Generated swap parameters:", content);

            // Validate chain ID
            if (!SUPPORTED_CHAIN_IDS.includes(content.chainId)) {
                elizaLogger.error(`Unsupported chain ID: ${content.chainId}`);
                if (callback) {
                    callback({
                        text: `Chain ID ${content.chainId} is not supported. SwapAPI supports 46 EVM chains.`,
                        content: { error: "UNSUPPORTED_CHAIN", chainId: content.chainId },
                    });
                }
                return false;
            }

            // Fetch swap quote
            elizaLogger.log(
                `Fetching swap quote: ${content.amount} of ${content.tokenIn} -> ${content.tokenOut} on chain ${content.chainId}`,
            );

            const quoteResponse = await fetchSwapQuote(
                content.chainId,
                content.tokenIn,
                content.tokenOut,
                content.amount,
                content.sender,
                content.maxSlippage,
            );

            if (!quoteResponse.success) {
                throw new Error("SwapAPI returned unsuccessful response");
            }

            const swapData = quoteResponse.data;
            elizaLogger.log("Swap quote received:", { status: swapData.status });

            // Handle different statuses
            if (swapData.status === "NoRoute") {
                elizaLogger.warn("No route found for swap");
                if (callback) {
                    callback({
                        text: `No swap route found for ${swapData.tokenFrom.symbol} -> ${swapData.tokenTo.symbol} on chain ${content.chainId}. Try a different token pair or amount.`,
                        content: {
                            status: "NoRoute",
                            tokenFrom: swapData.tokenFrom,
                            tokenTo: swapData.tokenTo,
                        },
                    });
                }
                return true;
            }

            // Check price impact
            const priceImpact = swapData.priceImpact;
            const priceImpactWarning =
                priceImpact < -0.05
                    ? " WARNING: Price impact exceeds -5%. This trade may result in significant losses."
                    : "";

            // Format human-readable output amount
            const outputAmount = formatOutputAmount(
                swapData.expectedAmountOut,
                swapData.tokenTo.decimals,
            );
            const minOutputAmount = formatOutputAmount(
                swapData.minAmountOut,
                swapData.tokenTo.decimals,
            );
            const inputAmount = formatOutputAmount(
                swapData.amountIn,
                swapData.tokenFrom.decimals,
            );

            // Check if ERC-20 approval is needed
            const isNativeInput =
                content.tokenIn.toLowerCase() === NATIVE_TOKEN_ADDRESS.toLowerCase();
            const approvalNote = !isNativeInput
                ? `\n\nNote: Since ${swapData.tokenFrom.symbol} is an ERC-20 token, you must approve the router (${swapData.tx?.to}) to spend your tokens before executing the swap.`
                : "";

            const statusLabel =
                swapData.status === "Partial" ? " (PARTIAL FILL)" : "";

            const responseText = [
                `Swap Quote${statusLabel}:`,
                `${inputAmount} ${swapData.tokenFrom.symbol} -> ${outputAmount} ${swapData.tokenTo.symbol}`,
                `Minimum output: ${minOutputAmount} ${swapData.tokenTo.symbol}`,
                `Price impact: ${(priceImpact * 100).toFixed(2)}%${priceImpactWarning}`,
                `Chain: ${content.chainId}`,
                ``,
                `Transaction ready to sign:`,
                `  To: ${swapData.tx?.to}`,
                `  Value: ${swapData.tx?.value}`,
                `  Data: ${swapData.tx?.data?.slice(0, 66)}...`,
                approvalNote,
            ]
                .filter((line) => line !== undefined)
                .join("\n");

            elizaLogger.success("Swap quote retrieved successfully!");

            if (callback) {
                callback({
                    text: responseText,
                    content: {
                        status: swapData.status,
                        tokenFrom: swapData.tokenFrom,
                        tokenTo: swapData.tokenTo,
                        amountIn: swapData.amountIn,
                        expectedAmountOut: swapData.expectedAmountOut,
                        minAmountOut: swapData.minAmountOut,
                        priceImpact: swapData.priceImpact,
                        tx: swapData.tx,
                        requiresApproval: !isNativeInput,
                        chainId: content.chainId,
                    },
                });
            }

            return true;
        } catch (error) {
            elizaLogger.error("Error in SWAP_TOKENS handler:", error);

            let errorMessage: string;
            if (error.response?.status === 400) {
                const errorData = error.response.data;
                errorMessage = `Invalid swap request: ${errorData?.error?.message || "Check your parameters."}`;
            } else if (error.response?.status >= 500) {
                errorMessage =
                    "SwapAPI is temporarily unavailable. Please try again later.";
            } else {
                errorMessage = `Failed to fetch swap quote: ${error.message}`;
            }

            if (callback) {
                callback({
                    text: errorMessage,
                    content: {
                        error: error.message,
                        statusCode: error.response?.status,
                    },
                });
            }
            return false;
        }
    },

    examples: [
        [
            {
                user: "{{user1}}",
                content: {
                    text: "Swap 1 ETH for USDC on Base from 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "I'll fetch a swap quote for 1 ETH to USDC on Base.",
                    action: "SWAP_TOKENS",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "Swap Quote:\n1.000000 ETH -> {{dynamic}} USDC\nMinimum output: {{dynamic}} USDC\nPrice impact: {{dynamic}}%\nChain: 8453\n\nTransaction ready to sign.",
                },
            },
        ],
        [
            {
                user: "{{user1}}",
                content: {
                    text: "Exchange 100 USDC for ETH on Arbitrum with 1% slippage from 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "I'll get a swap quote for 100 USDC to ETH on Arbitrum with 1% slippage.",
                    action: "SWAP_TOKENS",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "Swap Quote:\n100.000000 USDC -> {{dynamic}} ETH\nMinimum output: {{dynamic}} ETH\nPrice impact: {{dynamic}}%\nChain: 42161\n\nNote: Since USDC is an ERC-20 token, you must approve the router to spend your tokens before executing the swap.",
                },
            },
        ],
        [
            {
                user: "{{user1}}",
                content: {
                    text: "Swap 0.5 BNB to USDT on BSC from my wallet 0x1234567890abcdef1234567890abcdef12345678",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "I'll fetch a swap quote for 0.5 BNB to USDT on BNB Chain.",
                    action: "SWAP_TOKENS",
                },
            },
            {
                user: "{{agent}}",
                content: {
                    text: "Swap Quote:\n0.500000 BNB -> {{dynamic}} USDT\nMinimum output: {{dynamic}} USDT\nPrice impact: {{dynamic}}%\nChain: 56\n\nTransaction ready to sign.",
                },
            },
        ],
    ] as ActionExample[][],
} as Action;
