import { MarketIndex, RatePoint, RatesSnapshot } from '../api'

interface RatesPanelProps {
  rates: RatesSnapshot | null
  loading: boolean
  error: string
  onRefresh: () => void
}

function formatInstrumentValue(item: RatePoint) {
  if (item.value === null || item.value === undefined) return 'N/A'
  if (item.symbol === '^IRX' || item.symbol === '^TNX') return `${item.value.toFixed(2)}%`
  if (item.symbol === '^VIX') return item.value.toFixed(2)
  if (item.symbol === '^GSPC' || item.symbol === '^DJI' || item.symbol === '^IXIC') {
    return item.value.toLocaleString('en-US', { maximumFractionDigits: 2 })
  }
  return `$${item.value.toFixed(2)}`
}

function getChange(changePct: number | null) {
  if (changePct === null || changePct === undefined) {
    return { text: 'Change unavailable', color: 'var(--text-secondary)' }
  }
  if (changePct > 0) {
    return { text: `+${changePct.toFixed(2)}% today`, color: '#10b981' }
  }
  if (changePct < 0) {
    return { text: `${changePct.toFixed(2)}% today`, color: '#ef4444' }
  }
  return { text: '0.00% today', color: 'var(--text-secondary)' }
}

function getRegimeColor(level: string, trend: string) {
  if (level === 'high' && trend === 'rising') return '#ef4444'
  if (level === 'high' || trend === 'rising') return '#f59e0b'
  if (level === 'low' || trend === 'falling') return '#10b981'
  return '#94a3b8'
}

function Sparkline({ index }: { index: MarketIndex }) {
  const values = index.history
  if (values.length < 2) {
    return <div className="market-sparkline-empty">Trend data unavailable</div>
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map((value, position) => {
    const x = (position / (values.length - 1)) * 100
    const y = 28 - ((value - min) / range) * 24
    return `${x},${y}`
  }).join(' ')
  const color = values[values.length - 1] >= values[0] ? '#10b981' : '#ef4444'

  return (
    <svg
      className="market-sparkline"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${index.label} recent price trend`}
    >
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function RatesPanel({ rates, loading, error, onRefresh }: RatesPanelProps) {
  const regimeColor = rates ? getRegimeColor(rates.regime.level, rates.regime.trend) : '#94a3b8'

  return (
    <section className="card rates-panel" aria-label="Market indicators">
      <div className="rates-panel-header">
        <div>
          <div className="card-title rates-panel-title">Market indicators</div>
          {rates ? (
            <div className="market-regime">
              <span className="market-regime-dot" style={{ backgroundColor: regimeColor }} />
              <span>
                Rates are {rates.regime.level} and {rates.regime.trend}; the yield curve is {rates.regime.curve}.
              </span>
            </div>
          ) : (
            <div className="market-panel-subtitle">
              Treasury yields, commodities, volatility, and major indexes
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh indicators'}
        </button>
      </div>

      {error && <div className="error" style={{ marginTop: '0.8rem' }}>{error}</div>}
      {rates?.warnings?.map((warning) => (
        <div key={warning} className="market-warning">{warning}</div>
      ))}

      {rates && (
        <>
          <section className="market-section" aria-label="Major indexes">
            <div className="market-section-heading">
              <h3>Major indexes</h3>
              <span>Recent trend · daily change</span>
            </div>
            {(rates.indexes ?? []).length > 0 ? (
              <div className="market-index-grid">
                {(rates.indexes ?? []).map((index) => {
                  const change = getChange(index.changePct)
                  return (
                    <article className="market-index-card" key={index.symbol}>
                      <div className="market-index-heading">
                        <span>{index.label}</span>
                        <span className="market-index-symbol">{index.symbol}</span>
                      </div>
                      <div className="market-index-value">{formatInstrumentValue(index)}</div>
                      <Sparkline index={index} />
                      <div className="market-index-change" style={{ color: change.color }}>{change.text}</div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="market-panel-subtitle">Index data unavailable</div>
            )}
          </section>

          <section className="market-section" aria-label="Rates, commodities, and volatility">
            <div className="market-section-heading">
              <h3>Rates &amp; commodities</h3>
              <span>Latest available quote</span>
            </div>
            <div className="rates-grid">
              {[
                rates.rates.threeMonth,
                rates.rates.tenYear,
                rates.rates.gold,
                rates.rates.crudeOil,
                rates.marketIndicators.volatility
              ].map((item) => {
                const change = getChange(item.changePct)
                return (
                  <article key={item.symbol} className="rates-item">
                    <div className="rates-item-label">{item.label}</div>
                    <div className="rates-item-value">{formatInstrumentValue(item)}</div>
                    <div className="rates-item-change" style={{ color: change.color }}>
                      {change.text}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
          <div className="market-data-note">
            Market data is delayed or may be unavailable. Index charts show recent daily closes.
          </div>
        </>
      )}
    </section>
  )
}

export default RatesPanel
