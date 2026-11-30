interface MarketCapIndicatorProps {
  marketCap?: number | null
  category?: string
}

const categoryColors: Record<string, string> = {
  Mega: '#0ea5e9',
  Large: '#10b981',
  Mid: '#f59e0b',
  Small: '#ef4444',
  Micro: '#8b5cf6',
  Penny: '#6b7280'
}

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
})

const exactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})

function MarketCapIndicator({ marketCap, category }: MarketCapIndicatorProps) {
  const hasMarketCap = marketCap !== null && marketCap !== undefined && marketCap > 0
  const label = category && category !== 'N/A' ? `${category}-cap` : 'N/A'
  const color = category ? categoryColors[category] ?? '#9ca3af' : '#9ca3af'
  const title = hasMarketCap
    ? `${exactCurrency.format(marketCap)} market capitalization (${label})`
    : 'Market capitalization unavailable'

  return (
    <div title={title} aria-label={title} style={{ display: 'grid', gap: '0.25rem' }}>
      <span style={{
        display: 'inline-block',
        width: 'fit-content',
        padding: '0.2rem 0.5rem',
        borderRadius: '0.25rem',
        fontSize: '0.7rem',
        fontWeight: 700,
        color: '#ffffff',
        backgroundColor: color
      }}>
        {label}
      </span>
      <span style={{ color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
        {hasMarketCap ? compactCurrency.format(marketCap) : 'N/A'}
      </span>
    </div>
  )
}

export default MarketCapIndicator
