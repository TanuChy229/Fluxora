# Fluxora

Fluxora is a payment app on Arc Testnet with two actions: Send USDC to any wallet address, and Receive USDC with a copyable address and QR code. It shows a payment dashboard (totals and a 7-day activity chart) and your real sent and received payment history, and supports light and dark mode.

Built with [Arc Studio](https://studio.arc.io)

## Tech stack

- React 18, Vite, TypeScript, Tailwind CSS
- wagmi, viem, ConnectKit (browser wallets and WalletConnect)
- Arc Testnet, USDC

## Development

Prerequisites: [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Other scripts: `bun run check` (lint and typecheck).

### Environment variables

- `VITE_WALLETCONNECT_PROJECT_ID`: your WalletConnect project ID from https://cloud.walletconnect.com. Required to enable WalletConnect; browser wallets work without it.add payment
## How Fluxora Works

### Send USDC
Send USDC to any supported wallet address on Arc Testnet.

### Receive USDC
Receive payments using your wallet address or QR code.

### Payment Activity
Track sent and received transactions in one place.

## Project Vision
Making USDC payments simple, smooth, and accessible through Fluxora.
- 
