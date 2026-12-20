/** Цена из поля ввода в центах; null, если это не целое число евро */
export function parseEuros(text: string): number | null {
  const digits = text.trim()
  if (!/^\d+$/.test(digits)) return null
  const cents = Number(digits) * 100
  return Number.isSafeInteger(cents) ? cents : null
}

/** Цена в целых евро, без знака валюты */
export function centsToEuros(cents: number): string {
  return String(cents / 100)
}

/** Сумма для чтения: «25 €», знак не отрывается от числа */
export function formatEuros(cents: number): string {
  return `${centsToEuros(cents)}\u00a0€`
}
