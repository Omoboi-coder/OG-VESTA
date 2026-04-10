/**
 * Monad chain definitions.
 * 
 * Manually defined because viem's `viem/chains` re-export path has a missing
 * .js file in the _types/ directory, which breaks TypeScript's "bundler"
 * moduleResolution. The chain data is identical to viem's built-in definitions.
 *
 * Sources:
 * - https://docs.monad.xyz/developer-essentials/network-information
 * - https://docs.monad.xyz/developer-essentials/testnets
 */

/** Monad Mainnet — Chain ID: 143 */
export const monad = {
  id: 143,
  name: 'Monad',
  nativeCurrency: {
    name: 'MON Token',
    symbol: 'MON',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.monad.xyz'] as readonly string[],
    },
  },
  blockExplorers: {
    default: {
      name: 'MonadVision',
      url: 'https://monadvision.com',
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11' as const,
    },
  },
} as const

/** Monad Testnet — Chain ID: 10143 */
export const monadTestnet = {
  id: 10143,
  name: 'Monad Testnet',
  testnet: true as const,
  nativeCurrency: {
    name: 'Testnet MON Token',
    symbol: 'MON',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://testnet-rpc.monad.xyz'] as readonly string[],
    },
  },
  blockExplorers: {
    default: {
      name: 'Monad Testnet Explorer',
      url: 'https://testnet.monadexplorer.com',
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11' as const,
      blockCreated: 251449,
    },
  },
} as const
