function roundedFollowerCount(value: number): number {
  const step = value >= 10_000_000
    ? 100_000
    : value >= 1_000_000
      ? 25_000
      : value >= 100_000
        ? 5_000
        : value >= 10_000
          ? 500
          : value >= 1_000
            ? 50
            : 10
  return Math.max(0, Math.round(value / step) * step)
}

/** Illustration cosmétique de la notoriété : 100 points dépassent 20 millions d'abonnés. */
export function getFollowerCount(notoriety: number): number {
  const score = Math.max(0, Math.min(100, Math.round(notoriety)))
  return roundedFollowerCount(120 * Math.pow(10, score / 19))
}

export function formatFollowerCount(value: number): string {
  return Math.max(0, Math.round(value)).toLocaleString('fr-FR')
}
