/** UK investing platforms shown on strategy pages. Swap `url` for an affiliate link once approved, and set `affiliate: true`. */
export const PLATFORMS: { name: string; url: string; note: string; affiliate?: boolean }[] = [
  { name: "InvestEngine", url: "https://investengine.com/", note: "ETF-only Stocks and Shares ISA and SIPP. Suits static mixes and monthly rotation strategies." },
  { name: "Trading 212", url: "https://www.trading212.com/", note: "Stocks and Shares ISA with a wide range of UCITS ETFs and fractional shares." },
  { name: "Freetrade", url: "https://freetrade.io/", note: "Stocks and Shares ISA and SIPP with a simple app." },
  { name: "Vanguard Investor UK", url: "https://www.vanguardinvestor.co.uk/", note: "Vanguard's own funds and ETFs. Good for buy-and-hold and 60/40-style mixes." },
  { name: "Interactive Brokers UK", url: "https://www.interactivebrokers.co.uk/", note: "The broadest market access, including margin, for strategies that use leverage outside an ISA." },
];
