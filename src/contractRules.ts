export type ContractStatus = 'none' | 'active' | 'probation' | 'cancelled'

interface CombatRecord {
  wins: number
  losses: number
}

interface ContractFightUpdate {
  status: ContractStatus
  lossStreak: number
}

export function getProfessionalContractUpdate(
  status: ContractStatus,
  recordBeforeFight: CombatRecord,
  fightWon: boolean,
  lossStreakBeforeFight: number,
): ContractFightUpdate {
  if (fightWon) {
    return {
      status: status === 'probation' ? 'active' : status,
      lossStreak: 0,
    }
  }

  const nextRecord = {
    wins: recordBeforeFight.wins,
    losses: recordBeforeFight.losses + 1,
  }
  const nextLossStreak = lossStreakBeforeFight + 1
  const failedProfessionalStart = nextRecord.wins === 0 && nextRecord.losses >= 3 && nextRecord.wins + nextRecord.losses <= 3

  if (failedProfessionalStart && status !== 'none') {
    return { status: 'cancelled', lossStreak: nextLossStreak }
  }

  if (nextLossStreak >= 2 && status === 'active') {
    return { status: 'probation', lossStreak: nextLossStreak }
  }

  return { status, lossStreak: nextLossStreak }
}

export function reconcileRankedLeagueContract(
  status: ContractStatus,
  _professionalRecord: CombatRecord,
  _professionalLossStreak: number,
  _hasActiveLeague: boolean,
): ContractStatus {
  return status
}
