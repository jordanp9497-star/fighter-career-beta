export const CAREER_START_AGE = 16
export const CAREER_START_MONTH_INDEX = 8
export const MAX_CAREER_AGE = 45

export const MAX_CAREER_MONTHS_ELAPSED =
  (MAX_CAREER_AGE - CAREER_START_AGE) * 12 - CAREER_START_MONTH_INDEX

export function getCareerAge(monthsElapsed: number): number {
  const elapsed = Math.max(0, monthsElapsed)
  return CAREER_START_AGE + Math.floor((CAREER_START_MONTH_INDEX + elapsed) / 12)
}

export function clampCareerMonthsElapsed(monthsElapsed: number): number {
  return Math.max(0, Math.min(MAX_CAREER_MONTHS_ELAPSED, monthsElapsed))
}

export function shouldForceRetirement(monthsElapsed: number): boolean {
  return getCareerAge(monthsElapsed) >= MAX_CAREER_AGE
}
