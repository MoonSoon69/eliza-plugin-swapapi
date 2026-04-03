# @elizaos-plugins/plugin-swapapi

ElizaOS plugin for [SwapAPI](https://swapapi.dev) — a free DEX aggregator that returns ready-to-sign token swap calldata across 46 EVM chains. No API key required.

## Installation

```bash
npm install @elizaos-plugins/plugin-swapapi
```

## Configuration

No configuration or API keys needed. SwapAPI is free and open.

## Actions

### SWAP_TOKENS

Fetches a swap quote and returns ready-to-sign transaction calldata.

**Triggered by messages like:**
- "Swap 1 ETH for USDC on Base"
- "Exchange 100 USDC for ETH on Arbitrum"
- "Trade 0.5 BNB to USDT on BSC"

**Parameters extracted from conversation:**
| Parameter | Type | Description |
|-----------|------|-------------|
| chainId | number | EVM chain ID (e.g., 1, 8453, 42161) |
| tokenIn | string | Input token address |
| tokenOut | string | Output token address |
| amount | string | Amount in wei (smallest unit) |
| sender | string | Sender wallet address |
| maxSlippage | number | Slippage tolerance 0-1 (default: 0.005) |

**Response includes:**
- Swap status (Successful, Partial, NoRoute)
- Expected and minimum output amounts
- Price impact percentage
- Ready-to-sign transaction (to, data, value)
- ERC-20 approval instructions when needed

## Supported Chains

Ethereum, Optimism, BNB Chain, Polygon, Base, Arbitrum, Avalanche, Scroll, Linea, Blast, zkSync, Mantle, and 34 more. See [SwapAPI docs](https://swapapi.dev) for the full list.

## Native Token Address

Use `0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE` for ETH, MATIC, BNB, AVAX, or any native gas token.

## Usage

```typescript
import { swapapiPlugin } from "@elizaos-plugins/plugin-swapapi";

// Add to your ElizaOS agent
const agent = new Agent({
    plugins: [swapapiPlugin],
});
```

## Links

- [SwapAPI Documentation](https://swapapi.dev)
- [SwapAPI GitHub](https://github.com/swap-api/swap-api)
