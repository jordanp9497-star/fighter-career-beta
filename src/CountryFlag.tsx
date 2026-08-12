import { countries } from './gameData'

const flagEmblems: Record<string, string> = {
  usa: '★ ★ ★\n★ ★ ★',
  brazil: '',
  japan: '',
  mexico: '◆',
  portugal: '◉',
  croatia: '▦',
  switzerland: '✚',
  china: '★',
  morocco: '☆',
  algeria: '☪',
  'south-korea': '☯',
}

interface CountryFlagProps {
  countryId: string
  countryName: string
  className?: string
}

export default function CountryFlag({ countryId, countryName, className = '' }: CountryFlagProps) {
  const country = countries.find((candidate) => candidate.id === countryId)
  const normalizedCountryId = country?.id ?? countryId.toLowerCase().replace(/[^a-z-]/g, '')

  return (
    <span
      aria-label={`Drapeau ${countryName}`}
      className={`country-flag-icon flag-${normalizedCountryId} ${className}`.trim()}
      role="img"
      title={countryName}
    >
      <span aria-hidden="true">{flagEmblems[normalizedCountryId] ?? ''}</span>
    </span>
  )
}
