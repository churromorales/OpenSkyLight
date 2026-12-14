export function parseStarAmount(value: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(value)) return null
  const amount = Number(value)
  return Number.isSafeInteger(amount) && amount >= min && amount <= max ? amount : null
}
