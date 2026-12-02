import { useQuery } from '@tanstack/react-query'
import { useAccount } from 'wagmi'
import { EXPLORER_BASE, USDC_ADDRESS } from '@/lib/arc'

export interface HistoryItem {
  hash: string
  direction: 'in' | 'out'
  counterparty: string
  /** Raw USDC amount (6-decimal ERC-20 view). */
  amount: bigint
  timestamp: number
  block: number | null
  logIndex: number
}

interface ExplorerParty {
  hash: string
}
interface ExplorerTransfer {
  transaction_hash: string
  block_number: number | null
  log_index: number
  timestamp: string | null
  from: ExplorerParty
  to: ExplorerParty
  total: { value: string | null }
}

/** Real USDC transfers for the connected wallet, read from the Arc Testnet explorer index. */
export function useHistory() {
  const { address } = useAccount()
  return useQuery({
    queryKey: ['fluxora-history', address],
    enabled: Boolean(address),
    refetchInterval: 12_000,
    queryFn: async (): Promise<HistoryItem[]> => {
      const url = `${EXPLORER_BASE}/api/v2/addresses/${address}/token-transfers?type=ERC-20&token=${USDC_ADDRESS}`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Explorer responded ${res.status}`)
      const json = (await res.json()) as { items?: ExplorerTransfer[] }
      const me = address!.toLowerCase()
      return (json.items ?? [])
        .filter((t) => t.total?.value && t.transaction_hash)
        .map((t): HistoryItem => {
          const outgoing = t.from.hash.toLowerCase() === me
          return {
            hash: t.transaction_hash,
            direction: outgoing ? 'out' : 'in',
            counterparty: outgoing ? t.to.hash : t.from.hash,
            amount: BigInt(t.total.value as string),
            timestamp: t.timestamp ? new Date(t.timestamp).getTime() : Date.now(),
            block: t.block_number,
            logIndex: t.log_index,
          }
        })
    },
  })
}
