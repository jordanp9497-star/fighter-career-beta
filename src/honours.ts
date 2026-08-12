const honourEventPattern = /championnat|mondial|coupe|grand prix|ceinture/i

export function cleanHonourTitle(title: string): string {
  return title
    .replace(/\s*·\s*Round\s+\d+/gi, '')
    .replace(/\s*·\s*(combat principal|combat classé|combat majeur|combat de vétéran|finale)\b.*$/i, '')
    .replace(/\s*·\s*(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)$/i, '')
    .replace(/\s*·\s*automne$/i, '')
    .replace(/\s+—\s+saison\s+\d+$/i, '')
    .replace(/^Combat pour la ceinture\s*·\s*/i, '')
    .trim()
}

export function getFightHonourTitle(eventTitle: string, titleFight: boolean, leagueName?: string): string | null {
  if (titleFight && leagueName) return `Ceinture ${leagueName}`
  return honourEventPattern.test(eventTitle) ? cleanHonourTitle(eventTitle) : null
}

export function hasApexBelt(honourTitles: string[]): boolean {
  return honourTitles.some((title) => /ceinture apex|apex fighting championship/i.test(title))
}
