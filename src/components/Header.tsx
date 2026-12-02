import { ConnectKitButton } from 'connectkit'
import { Moon, Sun, Wallet } from 'lucide-react'
import { Logo } from './Logo'
import { useTheme } from '@/lib/theme'
import { shortAddress } from '@/lib/arc'

export function Header() {
  const [theme, toggle] = useTheme()
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Logo size={44} />
        <span className="display text-2xl font-bold">Fluxora</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={toggle}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="glass grid size-11 place-items-center rounded-full transition hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
        <ConnectKitButton.Custom>
          {({ isConnected, show, address, ensName }) => (
            <button
              onClick={show}
              className="glass flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition hover:scale-[1.03] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {isConnected && (
                <span className="size-2 rounded-full bg-success shadow-[0_0_8px_var(--success)]" aria-hidden="true" />
              )}
              {!isConnected && <Wallet className="size-4 text-accent" />}
              <span className="mono text-[13px]">
                {isConnected && address ? (ensName ?? shortAddress(address)) : 'Connect'}
              </span>
            </button>
          )}
        </ConnectKitButton.Custom>
      </div>
    </header>
  )
}
