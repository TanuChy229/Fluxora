import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, Activity, Scale, LayoutDashboard } from 'lucide-react'
import { Amount } from '@/onchain-money'
import type { HistoryItem } from '@/hooks/useHistory'
import { USDC_DECIMALS } from '@/lib/arc'

interface DashboardProps {
  items: HistoryItem[]
  loading: boolean
  connected: boolean
}

const DAY = 24 * 60 * 60 * 1000

const toNumber = (raw: bigint) => Number(Amount.fromRaw(raw, USDC_DECIMALS).toString())
const money = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Seven calendar days ending today, bucketed in the viewer's local time. */
function buildDays() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return Array.from({ length: 7 }, (_, n) => {
    const from = start.getTime() - (6 - n) * DAY
    return { from, label: new Date(from).toLocaleDateString(undefined, { weekday: 'short' }), sent: 0, received: 0 }
  })
}

export function Dashboard({ items, loading, connected }: DashboardProps) {
  const stats = useMemo(() => {
    let sent = 0n
    let received = 0n
    for (const i of items) {
      if (i.direction === 'out') sent += i.amount
      else received += i.amount
    }

    const days = buildDays()
    for (const i of items) {
      const slot = days.find((d) => i.timestamp >= d.from && i.timestamp < d.from + DAY)
      if (!slot) continue
      if (i.direction === 'out') slot.sent += toNumber(i.amount)
      else slot.received += toNumber(i.amount)
    }
    const peak = Math.max(...days.flatMap((d) => [d.sent, d.received]), 0)
    return {
      sent: toNumber(sent),
      received: toNumber(received),
      net: toNumber(received) - toNumber(sent),
      count: items.length,
      days,
      peak,
    }
  }, [items])

  return (
    <section className="glass rounded-[28px] p-4 sm:p-6" aria-label="Payment dashboard">
      <h2 className="display mb-4 flex items-center gap-2 text-xl font-bold">
        <LayoutDashboard className="size-5 text-accent" /> Payment Dashboard
      </h2>

      {!connected ? (
        <p className="rounded-2xl px-4 py-8 text-center text-sm text-muted" style={{ background: 'var(--surface-2)' }}>
          Connect your wallet to see your payment totals and weekly activity.
        </p>
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={<ArrowUpRight className="size-4" />} label="Total sent" value={money(stats.sent)} tone="var(--accent)" />
            <Stat icon={<ArrowDownLeft className="size-4" />} label="Total received" value={money(stats.received)} tone="var(--success)" />
            <Stat
              icon={<Scale className="size-4" />}
              label="Net flow"
              value={`${stats.net > 0 ? '+' : stats.net < 0 ? '−' : ''}${money(Math.abs(stats.net))}`}
              tone={stats.net < 0 ? 'var(--danger)' : 'var(--success)'}
            />
            <Stat icon={<Activity className="size-4" />} label="Transfers" value={String(stats.count)} tone="var(--accent)" unit="" />
          </div>

          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-2)' }}>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.08em] text-muted">Last 7 days (USDC)</span>
              <span className="flex items-center gap-3 text-muted">
                <Legend color="var(--accent)" label="Sent" />
                <Legend color="var(--success)" label="Received" />
              </span>
            </div>
            {stats.peak === 0 ? (
              <p className="py-6 text-center text-sm text-muted">No payments in the last 7 days.</p>
            ) : (
              <div className="flex h-32 items-end gap-2 sm:gap-3">
                {stats.days.map((d) => (
                  <div key={d.from} className="flex h-full flex-1 flex-col items-center gap-1.5">
                    <div className="flex w-full flex-1 items-end justify-center gap-1">
                      <Bar value={d.sent} peak={stats.peak} color="var(--accent)" title={`Sent ${money(d.sent)} USDC`} />
                      <Bar value={d.received} peak={stats.peak} color="var(--success)" title={`Received ${money(d.received)} USDC`} />
                    </div>
                    <span className="text-[11px] text-muted">{d.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-muted">Based on your latest {stats.count} USDC transfers on Arc Testnet.</p>
        </div>
      )}
    </section>
  )
}

function Stat({
  icon,
  label,
  value,
  tone,
  unit = 'USDC',
}: {
  icon: React.ReactNode
  label: string
  value: string
  tone: string
  unit?: string
}) {
  return (
    <div className="rounded-2xl p-4" style={{ background: 'var(--surface-2)' }}>
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
        <span style={{ color: tone }}>{icon}</span>
        {label}
      </div>
      <div className="display mt-2 truncate text-2xl font-bold tabular-nums">{value}</div>
      {unit && <div className="text-xs text-muted">{unit}</div>}
    </div>
  )
}

function Bar({ value, peak, color, title }: { value: number; peak: number; color: string; title: string }) {
  const ratio = value > 0 ? Math.max(value / peak, 0.04) : 0
  return (
    <motion.div
      title={title}
      className="w-full max-w-[18px] origin-bottom rounded-t-md"
      style={{ height: '100%', background: color, opacity: value > 0 ? 1 : 0.15 }}
      initial={{ scaleY: 0 }}
      animate={{ scaleY: value > 0 ? ratio : 0.03 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
    />
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: color }} /> {label}
    </span>
  )
}
