// wallets — donation addresses; the EVM family shares one
export interface Chain {
  id: string;
  name: string;
  explorer?: (address: string) => string;
}

export interface Wallet {
  id: string;
  name: string;
  address: string;
  chains?: Chain[];
  explorer?: (address: string) => string;
  summary: string;
  note?: string;
}

const addr = (host: string) => (a: string) => `${host}/address/${a}`;

export const EVM_CHAINS: Chain[] = [
  { id: "ethereum", name: "Ethereum", explorer: addr("https://etherscan.io") },
  { id: "polygon", name: "Polygon", explorer: addr("https://polygonscan.com") },
  { id: "base", name: "Base", explorer: addr("https://basescan.org") },
  { id: "arbitrum", name: "Arbitrum", explorer: addr("https://arbiscan.io") },
  { id: "optimism", name: "OP", explorer: addr("https://optimism.etherscan.io") },
  { id: "linea", name: "Linea", explorer: addr("https://lineascan.build") },
  { id: "bnb", name: "BNB Chain", explorer: addr("https://bscscan.com") },
  { id: "monad", name: "Monad", explorer: addr("https://monadscan.com") },
  { id: "arc", name: "Arc" }
];

export const EVM_ADDRESS = "0xFaC170C240dFC6419Ff8d9D8108E2e2D88f595d7";

export const WALLETS: Wallet[] = [
  {
    id: "evm",
    name: "Ethereum & EVM",
    address: EVM_ADDRESS,
    chains: EVM_CHAINS,
    summary: "One address works on every network below. Pick the one you're sending from.",
    note: "The address stays the same whichever network you pick."
  },
  {
    id: "btc",
    name: "Bitcoin",
    address: "bc1qg454fmqylphrzfqh2kdvlq54dt8t2kqaz452wm",
    explorer: (a) => `https://mempool.space/address/${a}`,
    summary: "Bitcoin mainnet.",
    note: "Native SegWit (bech32) address."
  },
  {
    id: "sol",
    name: "Solana",
    address: "FJKswEYdwJufp978ycwCcVbSVhZvrEnchoEbWcuKi1Zy",
    explorer: (a) => `https://solscan.io/account/${a}`,
    summary: "Solana mainnet."
  },
  {
    id: "trx",
    name: "Tron",
    address: "TGdk1Y2rsd2Rm1Nh79d7KSBDyNrRQ5Xhau",
    explorer: (a) => `https://tronscan.org/#/address/${a}`,
    summary: "Tron mainnet."
  },
  {
    id: "xlm",
    name: "Stellar",
    address: "GBFFH6S4R2VFSU7O5YAB3IWCLEHMSLWNYSKEYKUNV5O7C5ZESHI63QVQ",
    explorer: (a) => `https://stellar.expert/public/address/${a}`,
    summary: "Stellar mainnet.",
    note: "No memo needed."
  }
];

export function shortAddress(a: string): string {
  return a.length <= 20 ? a : `${a.slice(0, 10)}…${a.slice(-8)}`;
}

/** Groups an address in fours so it is easier to read and compare. */
export function groupAddress(a: string): string {
  return a.match(/.{1,4}/g)?.join(" ") ?? a;
}
