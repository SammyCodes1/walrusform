const SUI_NETWORK = process.env.NEXT_PUBLIC_SUI_NETWORK === 'mainnet'
  ? 'mainnet'
  : 'testnet'

const SUISCAN = `https://suiscan.xyz/${SUI_NETWORK}`

export function suiscanAddress(address: string): string {
  return `${SUISCAN}/account/${address}`
}

export function suiscanTx(digest: string): string {
  return `${SUISCAN}/tx/${digest}`
}

export function suiscanObject(objectId: string): string {
  return `${SUISCAN}/object/${objectId}`
}

export { SUI_NETWORK, SUISCAN }
