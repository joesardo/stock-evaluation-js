import { AnalystRecommendation } from '../api'

interface AnalystRatingProps {
  recommendation?: AnalystRecommendation | null
}

const ratingColors: Record<string, string> = {
  'Strong Buy': '#10b981',
  Buy: '#34d399',
  Hold: '#94a3b8',
  Underperform: '#fb923c',
  Sell: '#ef4444',
  'Strong Sell': '#ef4444'
}

type AnalystVoteKey = 'strongBuy' | 'buy' | 'hold' | 'sell' | 'strongSell'

const voteGroups: { key: AnalystVoteKey; label: string; color: string }[] = [
  { key: 'strongBuy', label: 'SB', color: '#059669' },
  { key: 'buy', label: 'B', color: '#34d399' },
  { key: 'hold', label: 'H', color: '#94a3b8' },
  { key: 'sell', label: 'S', color: '#fb923c' },
  { key: 'strongSell', label: 'SS', color: '#ef4444' }
]

function AnalystRating({ recommendation }: AnalystRatingProps) {
  const rating = recommendation?.rating
  const color = rating ? ratingColors[rating] ?? '#94a3b8' : '#94a3b8'
  const distributionAvailable = voteGroups.some(({ key }) => recommendation?.[key] !== null && recommendation?.[key] !== undefined)
  const votes = voteGroups.map((group) => ({
    ...group,
    count: recommendation?.[group.key] ?? 0
  }))
  const totalVotes = votes.reduce((total, vote) => total + vote.count, 0)
  const distribution = distributionAvailable
    ? votes.map(({ label, count }) => `${label}: ${count}`).join(', ')
    : ''
  const details = [
    recommendation?.analystCount !== null && recommendation?.analystCount !== undefined
      ? `${recommendation.analystCount} analysts`
      : null,
    distribution || null,
    recommendation?.recommendationMean !== null && recommendation?.recommendationMean !== undefined
      ? `Mean score: ${recommendation.recommendationMean.toFixed(2)}/5`
      : null,
    recommendation?.targetMeanPrice !== null && recommendation?.targetMeanPrice !== undefined
      ? `Mean target: $${recommendation.targetMeanPrice.toFixed(2)}`
      : null
  ].filter(Boolean).join(' · ')

  return (
    <div title={details || 'No analyst consensus available'} style={{ minWidth: '145px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: distributionAvailable ? '0.3rem' : 0 }}>
        <span style={{
          display: 'inline-block',
          padding: '0.25rem 0.55rem',
          borderRadius: '0.25rem',
          fontSize: '0.75rem',
          fontWeight: 700,
          color,
          backgroundColor: `${color}22`,
          whiteSpace: 'nowrap'
        }}>
          {rating ?? 'N/A'}
        </span>
        {recommendation?.analystCount !== null && recommendation?.analystCount !== undefined && (
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.7rem', whiteSpace: 'nowrap' }}>
            {recommendation.analystCount} analysts
          </span>
        )}
      </div>
      {distributionAvailable && (
        <>
          <div
            aria-label={`Analyst vote distribution: ${details}`}
            style={{ display: 'flex', height: '6px', overflow: 'hidden', borderRadius: '3px', marginBottom: '0.25rem' }}
          >
            {totalVotes > 0 && votes.map(({ key, label, color: segmentColor, count }) => count > 0 && (
              <span
                key={key}
                title={`${label}: ${count}`}
                style={{ width: `${(count / totalVotes) * 100}%`, backgroundColor: segmentColor }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.15rem 0.35rem', fontSize: '0.65rem', color: 'var(--text-secondary)' }}>
            {votes.map(({ key, label, color: segmentColor, count }) => (
              <span key={key} style={{ color: segmentColor }}>{label} {count}</span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default AnalystRating
