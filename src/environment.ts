import type { IAgentRuntime } from "@elizaos/core";

export const SWAPAPI_BASE_URL = "https://api.swapapi.dev";
export const SWAPAPI_FALLBACK_URL = "https://api-production-b91c.up.railway.app";
export const NATIVE_TOKEN_ADDRESS = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";

export const SUPPORTED_CHAIN_IDS = [
    1, 10, 25, 56, 100, 122, 130, 137, 146, 250, 252, 288, 324, 480, 570,
    690, 1088, 1101, 1135, 1329, 2741, 5000, 7171, 8217, 8453, 10143,
    17777, 34443, 42161, 42170, 42220, 43114, 48900, 53935, 57073, 59144,
    80084, 80094, 81457, 98865, 111188, 167000, 534352, 7777777, 100000000
];

// No API key needed for SwapAPI
export async function validateSwapApiConfig(_runtime: IAgentRuntime) {
    return {
        baseUrl: SWAPAPI_BASE_URL,
        fallbackUrl: SWAPAPI_FALLBACK_URL,
    };
}
