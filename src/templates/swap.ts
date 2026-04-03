export const swapTokensTemplate = `
Extract the following parameters for a token swap request:
- **chainId** (number): The chain ID for the swap (e.g., 1 for Ethereum, 8453 for Base, 42161 for Arbitrum, 137 for Polygon, 56 for BNB Chain, 43114 for Avalanche, 10 for Optimism)
- **tokenIn** (string): The input token address. Use "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE" for native tokens (ETH, MATIC, BNB, AVAX, etc.)
- **tokenOut** (string): The output token address. Use "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE" for native tokens
- **amount** (string): The amount to swap in wei (smallest unit). For ETH: 1 ETH = "1000000000000000000", for USDC (6 decimals): 1 USDC = "1000000"
- **sender** (string): The wallet address of the sender
- **maxSlippage** (number, optional): Maximum slippage tolerance between 0 and 1 (e.g., 0.005 for 0.5%, 0.01 for 1%). Defaults to 0.005

Common token addresses:
- ETH/Native: 0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE
- USDC (Ethereum): 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48
- USDC (Base): 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
- USDC (Arbitrum): 0xaf88d065e77c8cC2239327C5EDb3A432268e5831
- USDC (Polygon): 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359
- USDT (Ethereum): 0xdAC17F958D2ee523a2206206994597C13D831ec7
- DAI (Ethereum): 0x6B175474E89094C44Da98b954EedeAC495271d0F
- WETH (Ethereum): 0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2
- WBTC (Ethereum): 0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599

Chain name to ID mapping:
- Ethereum / ETH: 1
- Optimism: 10
- BNB Chain / BSC: 56
- Polygon: 137
- Base: 8453
- Arbitrum: 42161
- Avalanche: 43114
- Scroll: 534352
- Linea: 59144
- Blast: 81457
- zkSync: 324
- Mantle: 5000

Provide the values in the following JSON format:

\`\`\`json
{
    "chainId": 1,
    "tokenIn": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "tokenOut": "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    "amount": "1000000000000000000",
    "sender": "0x...",
    "maxSlippage": 0.005
}
\`\`\`

Example request: "Swap 1 ETH for USDC on Base from wallet 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
Example response:
\`\`\`json
{
    "chainId": 8453,
    "tokenIn": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "tokenOut": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    "amount": "1000000000000000000",
    "sender": "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
    "maxSlippage": 0.005
}
\`\`\`

Example request: "Swap 100 USDC for ETH on Arbitrum with 1% slippage from 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
Example response:
\`\`\`json
{
    "chainId": 42161,
    "tokenIn": "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
    "tokenOut": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "amount": "100000000",
    "sender": "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045",
    "maxSlippage": 0.01
}
\`\`\`

Here are the recent user messages for context:
{{recentMessages}}

Based on the conversation above, if the request is for a token swap, extract the appropriate parameters and respond with a JSON object. If the request is not related to token swaps, respond with null.`;
