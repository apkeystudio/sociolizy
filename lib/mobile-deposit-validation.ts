export const SUPPORTED_DEPOSIT_COINS = [
  { coin: "USDT", name: "Tether USD", networks: ["tron", "bsc", "eth", "polygon", "ton"] },
  { coin: "USDC", name: "USD Coin", networks: ["bsc", "eth", "polygon"] },
  { coin: "TRX", name: "TRON", networks: ["tron"] },
  { coin: "BNB", name: "BNB Smart Chain", networks: ["bsc"] },
  { coin: "ETH", name: "Ethereum", networks: ["eth"] },
  { coin: "BTC", name: "Bitcoin", networks: ["btc"] },
  { coin: "LTC", name: "Litecoin", networks: ["ltc"] },
  { coin: "TON", name: "Toncoin", networks: ["ton"] },
  { coin: "SOL", name: "Solana", networks: ["sol"] },
] as const;

export function isSupportedDepositPair(coin: string, network: string): boolean {
  const normalizedCoin = coin.trim().toUpperCase();
  const normalizedNetwork = network.trim().toLowerCase();

  return SUPPORTED_DEPOSIT_COINS.some(
    (supportedCoin) =>
      supportedCoin.coin === normalizedCoin &&
      supportedCoin.networks.some((supportedNetwork) => supportedNetwork === normalizedNetwork)
  );
}
