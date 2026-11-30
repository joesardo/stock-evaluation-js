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

function AnalystRating({ recommendation }: AnalystRatingProps) {
  const rating = recommendation?.rating
  const color = rating ? ratingColors[rating] ?? '#94a3b8' : '#94a3b8'
  const distribution = recommendation
    ? [
        ['Strong Buy', recommendation.strongBuy],
        ['Buy', recommendation.buy],
        ['Hold', recommendation.hold],
        ['Sell', recommendation.sell],
        ['Strong Sell', recommendation.strongSell]
      ].filter(([, count]) => count !== null && count !== undefined)
        .map(([label, count]) => `${label}: ${count}`)
        .join(', ')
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
    <span
      title={details || 'No analyst consensus available'}
      style={{
        display: 'inline-block',
        padding: '0.25rem 0.55rem',
        borderRadius: '0.25rem',
        fontSize: '0.75rem',
        fontWeight: 700,
        color,
        backgroundColor: `${color}22`,
        whiteSpace: 'nowrap'
      }}
    >
      {rating ?? 'N/A'}
      {recommendation?.analystCount !== null && recommendation?.analystCount !== undefined
        ? ` (${recommendation.analystCount})`
        : ''}
    </span>
  )
}

export default AnalystRating
