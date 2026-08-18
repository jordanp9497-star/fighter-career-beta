export type ContractMarketLeague = 'national' | 'private' | 'gfl' | 'utc'

export type ContractLeagueCooldowns = Partial<Record<Extract<ContractMarketLeague, 'gfl' | 'utc'>, number>>

export function getContractMarketWaitMonths(declinedOffers: number) {
  return Math.min(9, 4 + Math.max(0, declinedOffers) * 2)
}

export function getContractMarketQuestionsBeforeOffer(declinedOffers: number) {
  return Math.min(4, 2 + Math.floor(Math.max(0, declinedOffers) / 2))
}

export function getMajorLeagueRefusalCooldown(league: Extract<ContractMarketLeague, 'gfl' | 'utc'>, declinedOffers: number) {
  const base = league === 'utc' ? 12 : 8
  return base + Math.min(6, Math.max(0, declinedOffers) * 2)
}

/** Un Top 5 GFL en fin de contrat a sportivement mérité que l'UTC étudie son dossier. */
export function shouldPrioritizeUtcAfterGflRenewal(gflRank: number | null, isGflChampion = false) {
  return isGflChampion || gflRank !== null && gflRank <= 5
}

export function getAvailableContractMarketLeague(
  targetLeague: ContractMarketLeague,
  currentMonth: number,
  cooldowns: ContractLeagueCooldowns = {},
): ContractMarketLeague {
  if (targetLeague === 'utc' && currentMonth < (cooldowns.utc ?? 0)) return 'gfl'
  if (targetLeague === 'gfl' && currentMonth < (cooldowns.gfl ?? 0)) return 'private'
  return targetLeague
}

export function getAlternativeContractOrganization(
  league: Extract<ContractMarketLeague, 'national' | 'private'>,
  countryName: string,
  offerSequence: number,
  declinedOrganizations: string[] = [],
) {
  const organizations = league === 'national'
    ? [
        `Alliance Combat Pro · ${countryName}`,
        `Frontline MMA Tour · ${countryName}`,
        `National Cage Union · ${countryName}`,
        `Rising Warriors Circuit · ${countryName}`,
      ]
    : [
        `Cage Elite Series · ${countryName}`,
        `Iron Crown Combat · ${countryName}`,
        `Vanguard Fight League · ${countryName}`,
        `Apex Arena Championship · ${countryName}`,
      ]
  const available = organizations.filter((organization) => !declinedOrganizations.includes(organization))
  const pool = available.length ? available : organizations
  return pool[Math.abs(offerSequence) % pool.length]
}
