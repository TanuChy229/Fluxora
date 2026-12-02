import type { ReactNode } from 'react'
import { ConnectKitProvider } from 'connectkit'
import { useTheme } from '@/lib/theme'

/** Keeps the wallet modal in step with the app's light/dark mode. */
export function ThemedConnectKit({ children }: { children: ReactNode }) {
  const [theme] = useTheme()
  return (
    <ConnectKitProvider
      mode={theme}
      customTheme={{
        '--ck-font-family': "'DM Sans', sans-serif",
        '--ck-accent-color': '#0891b2',
        '--ck-accent-text-color': '#ffffff',
        '--ck-overlay-background': 'rgba(2, 7, 18, 0.6)',
        '--ck-overlay-backdrop-filter': 'blur(6px)',
      }}
    >
      {children}
    </ConnectKitProvider>
  )
}
