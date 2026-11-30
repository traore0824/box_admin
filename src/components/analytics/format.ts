export type GAFormat = 'int' | 'duration' | 'percent' | 'decimal' | 'text'

const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const df = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

/** Durée en secondes -> "1 min 25 s" */
export function formatDuration(seconds: number) {
  const s = Math.round(seconds || 0)
  if (s < 60) return `${s} s`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h) return `${h} h ${m} min`
  return r ? `${m} min ${r} s` : `${m} min`
}

export function formatGA(value: unknown, fmt?: GAFormat): string {
  if (value === null || value === undefined || value === '') return '—'
  if (fmt === 'text' || (fmt === undefined && typeof value === 'string')) {
    const s = String(value)
    return s === '(not set)' ? 'Non défini' : s === '(direct)' ? 'Direct' : s === '(none)' ? 'Aucun' : s
  }
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  switch (fmt) {
    case 'duration':
      return formatDuration(n)
    case 'percent':
      return `${df.format(n * 100)} %`
    case 'decimal':
      return df.format(n)
    default:
      return nf.format(n)
  }
}
