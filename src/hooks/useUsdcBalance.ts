import { erc20Abi } from 'viem'
import { useAccount, useReadContract } from 'wagmi'
import { Amount } from '@/onchain-money'
import { ARC_CHAIN_ID, USDC_ADDRESS, USDC_DECIMALS } from '@/lib/arc'

/** USDC balance in the 6-decimal ERC-20 view (the same pool that pays gas on Arc). */
export function useUsdcBalance() {
  const { address } = useAccount()
  const query = useReadContract({
    address: USDC_ADDRESS,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    chainId: ARC_CHAIN_ID,
    query: { enabled: Boolean(address), refetchInterval: 15_000 },
  })
  const amount = query.data !== undefined ? Amount.fromRaw(query.data, USDC_DECIMALS) : undefined
  return { amount, isLoading: query.isLoading, refetch: query.refetch }
}
