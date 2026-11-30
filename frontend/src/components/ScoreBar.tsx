interface ScoreIndicatorProps {
  score: number
  max: number
}

export function ScoreIndicator({ score, max }: ScoreIndicatorProps) {
  const isPiotroski = max === 9
  const grade: 'A' | 'B' | 'C' | 'D' | 'F' = isPiotroski
    ? score >= 8 ? 'A' : score >= 6 ? 'B' : score >= 4 ? 'C' : score >= 2 ? 'D' : 'F'
    : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F'
  const descriptions = isPiotroski
    ? { A: 'Excellent fundamentals', B: 'Good fundamentals', C: 'Fair fundamentals', D: 'Weak fundamentals', F: 'Very weak fundamentals' }
    : { A: 'Excellent value', B: 'Good value', C: 'Fair value', D: 'Expensive', F: 'Very expensive' }
  const description = descriptions[grade]
  const color = isPiotroski
    ? score >= 6 ? '#10b981' : score >= 4 ? '#f59e0b' : '#ef4444'
    : score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444'
  const progress = Math.max(0, Math.min(100, (score / max) * 100))
  const shownScore = Number.isInteger(score) ? String(score) : score.toFixed(1)

  return (
    <div
      title={`${isPiotroski ? 'Piotroski F-Score' : 'Value Score'}: ${shownScore}/${max} - ${description}`}
      aria-label={`${isPiotroski ? 'Piotroski F-Score' : 'Value Score'} ${shownScore} out of ${max}. ${description}`}
      style={{
        display: 'grid',
        gap: '0.25rem',
        minWidth: '105px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
          {shownScore}<span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>/{max}</span>
        </strong>
        <span style={{
          color,
          backgroundColor: `${color}22`,
          borderRadius: '0.25rem',
          padding: '0.1rem 0.35rem',
          fontSize: '0.68rem',
          fontWeight: 700
        }}>
          {grade}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ height: '5px', backgroundColor: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}
      >
        <div style={{ width: `${progress}%`, height: '100%', backgroundColor: color, borderRadius: '3px' }} />
      </div>
      <span style={{ color: 'var(--text-secondary)', fontSize: '0.68rem', whiteSpace: 'nowrap' }}>
        {description}
      </span>
    </div>
  )
}

export function getPiotroskiColor(score: number): string {
  if (score >= 7) return '#10b981'
  if (score >= 5) return '#f59e0b'
  return '#ef4444'
}

export function getValueColor(score: number): string {
  if (score >= 70) return '#10b981'
  if (score >= 40) return '#f59e0b'
  return '#ef4444'
}
