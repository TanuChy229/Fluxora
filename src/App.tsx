import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAccount } from 'wagmi'
import { useModal } from 'connectkit'
import { motion } from 'framer-motion'
import { ArrowDownToLine, ArrowUpRight, History as HistoryIcon, RefreshCw } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { toast } from 'sonner'
import { Header } from '@/components/Header'
import { Logo } from '@/components/Logo'
import { SendSheet } from '@/components/SendSheet'
import { ReceiveSheet } from '@/components/ReceiveSheet'
import { HistoryList } from '@/components/HistoryList'
import { Dashboard } from '@/components/Dashboard'
import { useHistory, type HistoryItem } from '@/hooks/useHistory'
import { useUsdcBalance } from '@/hooks/useUsdcBalance'
import { ARC_NAME, USDC_DECIMALS } from '@/lib/arc'
import { Amount } from '@/onchain-money'

type Filter = 'all' | 'out' | 'in'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'out', label: 'Sent' },
  { id: 'in', label: 'Received' },
]

export default function App() {
  const { isConnected, address } = useAccount()
  const { setOpen: openConnect } = useModal()
  const balance = useUsdcBalance()
  const history = useHistory()

  const [sendOpen, setSendOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [localSent, setLocalSent] = useState<HistoryItem[]>([])

  const closeSend = useCallback(() => setSendOpen(false), [])
  const closeReceive = useCallback(() => setReceiveOpen(false), [])
  const { refetch: refetchHistory } = history

  const onSent = useCallback(
    (item: HistoryItem) => {
      setLocalSent((prev) => (prev.some((p) => p.hash === item.hash) ? prev : [item, ...prev]))
      // The explorer index trails the chain by a moment, so re-poll shortly after confirmation.
      setTimeout(() => void refetchHistory(), 4000)
      setTimeout(() => void refetchHistory(), 12000)
    },
    [refetchHistory],
  )

  // Local confirmed sends only fill the gap until the explorer index returns the same transaction.
  const items = useMemo(() => {
    const indexed = history.data ?? []
    const keys = new Set(indexed.map((i) => `${i.hash}-${i.direction}`))
    const pending = address ? localSent.filter((l) => !keys.has(`${l.hash}-${l.direction}`)) : []
    return [...pending, ...indexed].sort((a, b) => b.timestamp - a.timestamp || b.logIndex - a.logIndex)
  }, [history.data, localSent, address])

  const received = useMemo(() => items.filter((i) => i.direction === 'in'), [items])
  const visible = useMemo(() => items.filter((i) => filter === 'all' || i.direction === filter), [items, filter])

  // Announce payments that arrive while the app is open (never on the first load).
  const seen = useRef<{ owner?: string; hashes: Set<string> }>({ hashes: new Set() })
  useEffect(() => {
    if (!address || !history.data) return
    if (seen.current.owner !== address) {
      seen.current = { owner: address, hashes: new Set(received.map((r) => `${r.hash}-${r.logIndex}`)) }
      return
    }
    for (const r of received) {
      const key = `${r.hash}-${r.logIndex}`
      if (seen.current.hashes.has(key)) continue
      seen.current.hashes.add(key)
      toast.success(`Received ${Amount.fromRaw(r.amount, USDC_DECIMALS).toString()} USDC`)
    }
  }, [address, history.data, received])

  const requireWallet = (action: () => void) => (isConnected ? action() : openConnect(true))

  return (
    <div className="app-bg min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-8 px-4 pb-24 pt-5 sm:px-6 sm:pt-7">
        <Header />

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center gap-4 pt-2 text-center"
        >
          <Logo size={132} />
          <div>
            <h1 className="display text-balance text-3xl font-bold sm:text-4xl">Simple. Fast. Secure Payments.</h1>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-muted glass">
              <span className="size-1.5 rounded-full bg-accent" /> {ARC_NAME}
            </div>
          </div>
          {isConnected && (
            <div className="glass flex items-center gap-3 rounded-2xl px-5 py-3">
              <TokenUSDC variant="branded" size={28} />
              <div className="text-left">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">USDC balance</div>
                {balance.amount ? (
                  <div className="display text-xl font-bold tabular-nums">{balance.amount.toFixed(2)}</div>
                ) : balance.isLoading ? (
                  <div className="skeleton mt-1 h-6 w-24 rounded-md" />
                ) : (
                  <div className="text-sm text-muted">Unavailable</div>
                )}
              </div>
            </div>
          )}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="grid grid-cols-2 gap-4 sm:gap-6"
        >
          <button
            onClick={() => requireWallet(() => setSendOpen(true))}
            className="btn-send flex h-44 flex-col items-center justify-center gap-3 rounded-[28px] text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-56"
          >
            <span className="grid size-14 place-items-center overflow-hidden rounded-full bg-white/20 ring-1 ring-white/40">
              <ArrowUpRight className="send-arrow size-8" strokeWidth={2.6} />
            </span>
            <span className="display text-2xl font-bold sm:text-3xl">Send</span>
          </button>
          <button
            onClick={() => requireWallet(() => setReceiveOpen(true))}
            className="btn-recv flex h-44 flex-col items-center justify-center gap-3 rounded-[28px] text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-56"
          >
            <span className="ripple" />
            <span className="ripple" />
            <span className="ripple" />
            <span className="relative grid size-14 place-items-center overflow-hidden rounded-full bg-white/20 ring-1 ring-white/40">
              <ArrowDownToLine className="recv-arrow size-8" strokeWidth={2.6} />
            </span>
            <span className="display relative text-2xl font-bold sm:text-3xl">Receive</span>
          </button>
        </motion.section>

        <Dashboard items={items} loading={history.isLoading} connected={isConnected} />

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.16 }}
          className="glass rounded-[28px] p-4 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="display flex items-center gap-2 text-xl font-bold">
              <HistoryIcon className="size-5 text-accent" /> History
            </h2>
            <div className="flex items-center gap-2">
              <div role="tablist" aria-label="Filter history" className="flex rounded-full p-1" style={{ background: 'var(--surface-2)' }}>
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    role="tab"
                    aria-selected={filter === f.id}
                    onClick={() => setFilter(f.id)}
                    className={`h-9 rounded-full px-3.5 text-sm font-semibold transition ${
                      filter === f.id ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {isConnected && (
                <button
                  onClick={() => void history.refetch()}
                  aria-label="Refresh history"
                  className="grid size-11 place-items-center rounded-full text-muted transition hover:text-ink"
                >
                  <RefreshCw className={`size-4 ${history.isFetching ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          {!isConnected ? (
            <Empty text="Connect your wallet to see your sent and received payments." />
          ) : history.isLoading ? (
            <div className="space-y-2">
              <div className="skeleton h-[60px] rounded-2xl" />
              <div className="skeleton h-[60px] rounded-2xl" />
              <div className="skeleton h-[60px] rounded-2xl" />
            </div>
          ) : history.isError && items.length === 0 ? (
            <Empty text="Could not load history from the network. Try refreshing." />
          ) : visible.length === 0 ? (
            <Empty
              text={
                filter === 'all'
                  ? 'No payments yet. Your sent and received USDC will appear here.'
                  : filter === 'out'
                    ? 'You have not sent any USDC yet.'
                    : 'You have not received any USDC yet.'
              }
            />
          ) : (
            <HistoryList items={visible} />
          )}
        </motion.section>
      </div>

      <SendSheet open={sendOpen} onClose={closeSend} onSent={onSent} />
      <ReceiveSheet open={receiveOpen} onClose={closeReceive} received={received} loading={history.isLoading} />
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-2xl px-4 py-8 text-center text-sm text-muted" style={{ background: 'var(--surface-2)' }}>
      {text}
    </p>
  )
}
