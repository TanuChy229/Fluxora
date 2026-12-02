import { useState } from 'react'
import { useAccount } from 'wagmi'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet } from './Sheet'
import { HistoryList } from './HistoryList'
import type { HistoryItem } from '@/hooks/useHistory'
import { ARC_NAME, addressUrl } from '@/lib/arc'

interface ReceiveSheetProps {
  open: boolean
  onClose: () => void
  received: HistoryItem[]
  loading: boolean
}

export function ReceiveSheet({ open, onClose, received, loading }: ReceiveSheetProps) {
  const { address } = useAccount()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Copy failed. Select the address and copy it manually.')
    }
  }

  return (
    <Sheet open={open} title="Receive USDC" onClose={onClose}>
      {address && (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-3xl bg-white p-4 shadow-[0_0_0_1px_rgba(10,60,120,0.12),0_18px_40px_-18px_rgba(8,145,178,0.6)]">
              <QRCodeSVG value={address} size={188} level="M" bgColor="#ffffff" fgColor="#06203f" />
            </div>
            <p className="text-center text-xs text-muted">
              Scan to pay this wallet on {ARC_NAME}. Only send USDC on {ARC_NAME}.
            </p>
          </div>

          <div className="rounded-2xl p-4" style={{ background: 'var(--surface-2)' }}>
            <div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Your wallet address</div>
            <div className="mono mt-1.5 break-all text-[13px] leading-relaxed">{address}</div>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
              <button
                onClick={() => void copy()}
                className="btn-recv flex h-12 items-center justify-center gap-2 rounded-xl font-bold text-white"
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? 'Copied' : 'Copy address'}
              </button>
              <a
                href={addressUrl(address)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View address on explorer"
                className="glass grid size-12 place-items-center rounded-xl transition hover:scale-105 active:scale-95"
              >
                <ExternalLink className="size-4" />
              </a>
            </div>
          </div>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted">Received payments</h3>
            {loading ? (
              <div className="skeleton h-16 rounded-2xl" />
            ) : received.length === 0 ? (
              <p className="rounded-2xl px-4 py-5 text-center text-sm text-muted" style={{ background: 'var(--surface-2)' }}>
                No payments received yet. New payments appear here automatically.
              </p>
            ) : (
              <HistoryList items={received.slice(0, 5)} />
            )}
          </section>
        </div>
      )}
    </Sheet>
  )
}
