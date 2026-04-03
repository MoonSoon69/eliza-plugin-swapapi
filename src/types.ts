// Type definitions for SwapAPI plugin

export interface SwapApiConfig {
    baseUrl: string;
}

export interface TokenInfo {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
}

export interface SwapTransaction {
    from: string;
    to: string;
    data: string;
    value: string;
    gasPrice: number;
}

export interface SwapData {
    status: "Successful" | "Partial" | "NoRoute";
    amountIn: string;
    expectedAmountOut: string;
    minAmountOut: string;
    priceImpact: number;
    tokenFrom: TokenInfo;
    tokenTo: TokenInfo;
    tx?: SwapTransaction;
}

export interface SwapApiResponse {
    success: boolean;
    data: SwapData;
    timestamp: number;
}

export interface SwapApiError {
    success: false;
    error: {
        code: string;
        message: string;
    };
}
