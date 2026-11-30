export const naira = (amount: number | string | null | undefined) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(Number(amount ?? 0))

export const fullName = (p: { first_name?: string | null; last_name?: string | null } | null | undefined) =>
  `${p?.last_name ?? ''} ${p?.first_name ?? ''}`.trim() || 'Unknown'

export const methodLabel: Record<string, string> = { cash: 'Cash', transfer: 'Bank transfer', pos: 'POS' }
