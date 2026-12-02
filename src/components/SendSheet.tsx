import { useEffect, useMemo, useRef, useState } from 'react'
import { erc20Abi, isAddress, zeroAddress } from 'viem'
import { useAccount, useSwitchChain, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { AlertCircle, ArrowLeft, CheckCircle2, ExternalLink, Loader2, Send as SendIcon, XCircle } from 'lucide-react'
import { TokenUSDC } from '@web3icons/react'
import { Sheet } from './Sheet'
import { Amount } from '@/onchain-money'
import { useUsdcBalance } from '@/hooks/useUsdcBalance'
import type { HistoryItem } from '@/hooks/useHistory'
import { ARC_CHAIN_ID, ARC_NAME, USDC_ADDRESS, USDC_DECIMALS, parseOnchainError, shortAddress, txUrl } from '@/lib/arc'

interface SendSheetProps {
  open: boolean
  onClose: () => void
  onSent: (item: HistoryItem) => void
}

type Step = 'form' | 'review' | 'status'

export function SendSheet({ open, onClose, onSent }: SendSheetProps) {
  const { address, chainId } = useAccount()
  const { switchChainAsync, isPending: switching } = useSwitchChain()
  const balance = useUsdcBalance()
  const { writeContract, data: hash, isPending: signing, error: writeError, reset } = useWriteContract()
  const receipt = useWaitForTransactionReceipt({ hash, chainId: ARC_CHAIN_ID })

  const [step, setStep] = useState<Step>('form')
  const [to, setTo] = useState('')
  const [amountText, setAmountText] = useState('')
  const [switchError, setSwitchError] = useState<string | null>(null)
  const reported = useRef<string | null>(null)

  const recipient = to.trim()
  const recipientValid = isAddress(recipient) && recipient.toLowerCase() !== zeroAddress
  const isSelf = recipientValid && address?.toLowerCase() === recipient.toLowerCase()

  const parsed = useMemo(() => {
    if (!amountText || amountText === '.') return undefined
    try {
      return Amount.parse(amountText, USDC_DECIMALS)
    } catch {
      return undefined
    }
  }, [amountText])

  const overBalance = Boolean(parsed && balance.amount && parsed.gt(balance.amount))
  const amountValid = Boolean(parsed && parsed.isPositive() && !overBalance)
  const canReview = recipientValid && !isSelf && amountValid

  const wrongChain = chainId !== ARC_CHAIN_ID
  const confirmed = receipt.isSuccess && receipt.data?.status === 'success'
  const reverted = receipt.isSuccess && receipt.data?.status === 'reverted'
  const confirming = Boolean(hash) && receipt.isLoading
  const txError = writeError ? parseOnchainError(writeError) : null

  // Report a confirmed transfer once so history and balance refresh from real chain state.
  useEffect(() => {
    if (!confirmed || !hash || !parsed || !address || reported.current === hash) return
    reported.current = hash
    onSent({
      hash,
      direction: 'out',
      counterparty: recipient,
      amount: parsed.raw,
      timestamp: Date.now(),
      block: receipt.data ? Number(receipt.data.blockNumber) : null,
      logIndex: Number.MAX_SAFE_INTEGER,
    })
    void balance.refetch()
  }, [confirmed, hash, parsed, address, recipient, receipt.data, onSent, balance])

  const resetAll = () => {
    reset()
    setStep('form')
    setTo('')
    setAmountText('')
    setSwitchError(null)
  }

  const close = () => {
    onClose()
    if (step === 'status' && (confirmed || reverted || txError)) setTimeout(resetAll, 300)
  }

  const submit = async () => {
    if (!parsed || !recipientValid) return
    setSwitchError(null)
    if (wrongChain) {
      try {
        await switchChainAsync({ chainId: ARC_CHAIN_ID })
      } catch {
        setSwitchError(`Switch your wallet to ${ARC_NAME} to continue.`)
        return
      }
    }
    setStep('status')
    writeContract(
      {
        address: USDC_ADDRESS,
        abi: erc20Abi,
        functionName: 'transfer',
        args: [recipient, parsed.raw],
        chainId: ARC_CHAIN_ID,
      },
      {
        // A rejected signature returns to the review step with input intact.
        onError: (err) => {
          if (parseOnchainError(err) === null) {
            reset()
            setStep('review')
          }
        },
      },
    )
  }

  const title = step === 'form' ? 'Send USDC' : step === 'review' ? 'Confirm transfer' : 'Transfer status'

  return (
    <Sheet open={open} title={title} onClose={close}>
      {step === 'form' && (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted">Recipient address</span>
            <div className="field rounded-2xl px-4 py-3">
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="0x…"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                className="mono w-full bg-transparent text-sm outline-none placeholder:text-muted/60"
              />
            </div>
            {recipient && !recipientValid && (
              <span className="mt-1.5 flex items-center gap-1 text-xs text-danger">
                <AlertCircle className="size-3.5" /> Enter a valid wallet address.
              </span>
            )}
            {isSelf && (
              <span className="mt-1.5 flex items-center gap-1 text-xs text-danger">
                <AlertCircle className="size-3.5" /> That is your own address.
              </span>
            )}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted">Amount</span>
            <div className="field rounded-2xl px-4 py-3">
              <div className="flex items-center gap-3">
                <input
                  inputMode="decimal"
                  value={amountText}
                  onChange={(e) => {
                    const v = e.target.value.replace(/,/g, '.')
                    if (new RegExp(`^\\d*\\.?\\d{0,${USDC_DECIMALS}}$`).test(v)) setAmountText(v)
                  }}
                  placeholder="0.00"
                  className="display w-full min-w-0 bg-transparent text-3xl font-bold tabular-nums outline-none placeholder:text-muted/50"
                />
                <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold">
                  <TokenUSDC variant="branded" size={22} /> USDC
                </span>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className={overBalance ? 'text-danger' : 'text-muted'}>
                {overBalance ? 'Amount exceeds your balance.' : 'Network fee is paid in USDC.'}
              </span>
              <span className="tabular-nums text-muted">
                {balance.amount ? `Balance: ${balance.amount.toFixed(2)} USDC` : balance.isLoading ? 'Loading balance…' : ''}
              </span>
            </div>
          </label>

          <button
            disabled={!canReview}
            onClick={() => setStep('review')}
            className="btn-send flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Review transfer
          </button>
        </div>
      )}

      {step === 'review' && parsed && (
        <div className="space-y-4">
          <div className="rounded-2xl p-5 text-center" style={{ background: 'var(--surface-2)' }}>
            <div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">You are sending</div>
            <div className="display mt-1 text-4xl font-bold tabular-nums">
              {parsed.toString()} <span className="text-lg text-muted">USDC</span>
            </div>
          </div>
          <dl className="space-y-3 rounded-2xl p-4 text-sm" style={{ background: 'var(--surface-2)' }}>
            <Row label="To" value={<span className="mono break-all text-right text-[13px]">{recipient}</span>} />
            <Row label="Network" value={ARC_NAME} />
            <Row label="Network fee" value="Paid in USDC" />
          </dl>
          {switchError && (
            <p className="flex items-center gap-1.5 text-sm text-danger">
              <AlertCircle className="size-4" /> {switchError}
            </p>
          )}
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button
              onClick={() => setStep('form')}
              className="glass flex h-14 items-center gap-1.5 rounded-2xl px-5 font-semibold transition hover:scale-[1.02] active:scale-95"
            >
              <ArrowLeft className="size-4" /> Edit
            </button>
            <button
              onClick={() => void submit()}
              disabled={switching}
              className="btn-send flex h-14 items-center justify-center gap-2 rounded-2xl font-bold text-white disabled:opacity-50"
            >
              {switching ? <Loader2 className="size-5 animate-spin" /> : <SendIcon className="size-5" />}
              {wrongChain ? `Switch to ${ARC_NAME} and send` : 'Confirm and send'}
            </button>
          </div>
        </div>
      )}

      {step === 'status' && (
        <div className="space-y-4 text-center" aria-live="polite">
          {signing && !hash && (
            <Status icon={<Loader2 className="size-9 animate-spin text-accent" />} title="Confirm in your wallet" body="Approve the transfer in your wallet to continue." />
          )}
          {confirming && (
            <Status icon={<Loader2 className="size-9 animate-spin text-accent" />} title={`Confirming on ${ARC_NAME}`} body="Your transfer was submitted and is waiting for confirmation." />
          )}
          {confirmed && parsed && (
            <Status
              icon={<CheckCircle2 className="size-10 text-success" />}
              title="Transfer confirmed"
              body={`${parsed.toString()} USDC sent to ${shortAddress(recipient)}.`}
            />
          )}
          {reverted && (
            <Status icon={<XCircle className="size-10 text-danger" />} title="Transfer failed" body="The network rejected this transfer. No funds were moved." />
          )}
          {txError && !hash && (
            <Status icon={<XCircle className="size-10 text-danger" />} title="Could not send" body={txError} />
          )}

          {hash && (
            <a
              href={txUrl(hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="mono inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
            >
              {shortAddress(hash, 10, 8)} <ExternalLink className="size-3.5" />
            </a>
          )}

          {(confirmed || reverted || (txError && !hash)) && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => (txError && !hash ? (reset(), setStep('review')) : resetAll())}
                className="glass h-12 rounded-2xl font-semibold transition hover:scale-[1.02] active:scale-95"
              >
                {txError && !hash ? 'Try again' : 'Send another'}
              </button>
              <button onClick={close} className="btn-send h-12 rounded-2xl font-bold text-white">
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}

function Status({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-4">
      {icon}
      <div className="display text-xl font-bold">{title}</div>
      <p className="max-w-xs text-pretty text-sm text-muted">{body}</p>
    </div>
  )
}
