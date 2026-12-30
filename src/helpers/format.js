/** 12,34,567 (Indian grouping) */
export const formatNumber = n => Number(n || 0).toLocaleString('en-IN')

/** Date -> 'YYYY-MM-DD' (local day, as the API filters expect). */
export const toYmd = d => {
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 'YYYY-MM-DD' -> local Date at midnight. */
export const fromYmd = s => {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** ₹12,345.5 */
export const formatMoney = n =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
