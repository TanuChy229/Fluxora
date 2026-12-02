import { arcTestnet } from 'viem/chains'
import { buildAddressExplorerUrl, buildTxExplorerUrl, getUsdc, requireChain } from '@/onchain-facts'
import { usdcDecimalsFor } from '@/onchain-money'

export const ARC_CHAIN_ID = arcTestnet.id

const chain = requireChain(ARC_CHAIN_ID)
const usdc = getUsdc(ARC_CHAIN_ID)
if (!usdc) throw new Error('USDC is not registered for Arc Testnet')

export const ARC_NAME = chain.name
export const EXPLORER_BASE = chain.explorerBase
export const USDC_ADDRESS = usdc.address as `0x${string}`
export const USDC_DECIMALS = usdcDecimalsFor(ARC_CHAIN_ID)

export const txUrl = (hash: string) => buildTxExplorerUrl(ARC_CHAIN_ID, hash)
export const addressUrl = (address: string) => buildAddressExplorerUrl(ARC_CHAIN_ID, address)

export const shortAddress = (value: string, head = 6, tail = 4) =>
  value.length > head + tail + 2 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value

export function timeAgo(ms: number): string {
  const diff = Math.max(0, Date.now() - ms)
  const s = Math.floor(diff / 1000)
  if (s < 45) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${Math.max(m, 1)}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function parseOnchainError(error: unknown): string | null {
  const err = error as { message?: string; code?: number; shortMessage?: string; cause?: { code?: number } } | null
  const message = `${err?.shortMessage ?? ''} ${err?.message ?? ''}`.toLowerCase()
  if (err?.code === 4001 || err?.cause?.code === 4001 || message.includes('user rejected') || message.includes('user denied')) {
    return null
  }
  if (message.includes('insufficient funds') || message.includes('exceeds balance')) {
    return 'Insufficient balance to cover the amount and the network fee.'
  }
  if (message.includes('reverted')) return 'The transfer was rejected by the network. Please try again.'
  if (message.includes('network') || message.includes('timeout') || message.includes('fetch')) {
    return 'Network issue. Check your connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}
