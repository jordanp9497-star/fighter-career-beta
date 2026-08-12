function clampScore(value: number) {
  return Math.max(0, Math.min(100, value))
}

export function getScoreColor(value: number, inverse = false) {
  const score = inverse ? 100 - clampScore(value) : clampScore(value)
  const hue = Math.round(score * 1.2)

  return `hsl(${hue} 72% 58%)`
}
