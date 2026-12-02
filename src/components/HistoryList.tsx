import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ExternalLink } from 'lucide-react'
import { Amount } from '@/onchain-money'
import type { HistoryItem } from '@/hooks/useHistory'
import { USDC_DECIMALS, shortAddress, timeAgo, txUrl } from '@/lib/arc'

const fmt = (raw: bigint) => {
  const text = Amount.fromRaw(raw, USDC_DECIMALS).toString()
  const [whole, frac = ''] = text.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac.length > 2 ? `${grouped}.${frac}` : `${grouped}.${frac.padEnd(2, '0')}`
}

export function HistoryList({ items }: { items: HistoryItem[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <HistoryRow key={`${item.hash}-${item.logIndex}-${item.direction}`} item={item} />
      ))}
    </ul>
  )
}

function HistoryRow({ item }: { item: HistoryItem }) {
  const [open, setOpen] = useState(false)
  const incoming = item.direction === 'in'
  const tone = incoming ? 'var(--success)' : 'var(--accent)'
  return (
    <li className="overflow-hidden rounded-2xl" style={{ background: 'var(--surface-2)' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-[var(--surface-2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full"
          style={{ background: `color-mix(in srgb, ${tone} 16%, transparent)`, color: tone }}
        >
          {incoming ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{incoming ? 'Received' : 'Sent'}</span>
          <span className="mono block truncate text-xs text-muted">
            {incoming ? 'from' : 'to'} {shortAddress(item.counterparty)}
          </span>
        </span>
        <span className="text-right">
          <span className="block text-sm font-bold tabular-nums" style={{ color: incoming ? 'var(--success)' : 'var(--ink)' }}>
            {incoming ? '+' : '−'}
            {fmt(item.amount)} <span className="text-xs font-medium text-muted">USDC</span>
          </span>
          <span className="block text-xs text-muted">{timeAgo(item.timestamp)}</span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <dl className="space-y-2 border-t px-3.5 py-3 text-xs" style={{ borderColor: 'var(--line)' }}>
          <Detail label={incoming ? 'From' : 'To'} value={item.counterparty} />
          <Detail label="Amount" value={`${Amount.fromRaw(item.amount, USDC_DECIMALS).toString()} USDC`} />
          <Detail label="Time" value={new Date(item.timestamp).toLocaleString()} />
          {item.block !== null && <Detail label="Block" value={item.block.toLocaleString()} />}
          <Detail label="Transaction" value={item.hash} />
          <a
            href={txUrl(item.hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 pt-1 font-semibold text-accent hover:underline"
          >
            View on explorer <ExternalLink className="size-3" />
          </a>
        </dl>
      )}
    </li>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="mono break-all text-right">{value}</dd>
    </div>
  )
}
