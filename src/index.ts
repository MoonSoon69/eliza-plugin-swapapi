import type { Plugin } from "@elizaos/core";
import swapTokens from "./actions/swapTokens";

export const swapapiPlugin: Plugin = {
    name: "swapapi",
    description: "SwapAPI Plugin for Eliza — free DEX aggregator across 46 EVM chains",
    actions: [swapTokens],
    evaluators: [],
    providers: [],
};

export default swapapiPlugin;
