import type { Country, FightingStyle } from './gameData'

export type ContinentId = 'europe' | 'asia' | 'africa' | 'north-america' | 'south-america'
export type InternationalCurrency = 'EUR' | 'USD'

interface CountryCircuitNames {
  continent: ContinentId
  regional: string
  national: string
  federation: string
  promotion: string
}

const localCircuitNames: Record<string, string> = {
  france: 'Gala départemental français', usa: 'State Amateur Fight Night', brazil: 'Torneio Municipal Brasileiro',
  thailand: 'Gala local des stadiums thaïlandais', japan: 'Tournoi municipal japonais', mexico: 'Torneo Municipal Mexicano',
  uk: 'County Amateur Fight Night', germany: 'Deutsche Bezirksmeisterschaft', spain: 'Torneo Provincial Español',
  italy: 'Torneo Provinciale Italiano', netherlands: 'Nederlandse Stedelijke Fight Night', portugal: 'Torneio Municipal Português',
  belgium: 'Gala provincial belge', ireland: 'Irish County Amateur Cup', poland: 'Powiatowy Turniej Walki',
  croatia: 'Gradski Borilački Turnir', switzerland: 'Gala communal suisse', china: 'Tournoi municipal chinois',
  russia: 'Tournoi municipal russe', morocco: 'Gala provincial marocain', algeria: 'Gala de wilaya algérien',
  'south-korea': 'Tournoi municipal sud-coréen',
}

const countryCircuits: Record<string, CountryCircuitNames> = {
  france: { continent: 'europe', regional: 'Circuit des ligues régionales françaises', national: 'Championnat de France', federation: 'Fédération française', promotion: 'Hexagone Combat' },
  usa: { continent: 'north-america', regional: 'United States Regional Series', national: 'United States National Championship', federation: 'United States Combat Federation', promotion: 'Liberty Fight Series' },
  brazil: { continent: 'south-america', regional: 'Circuito Estadual Brasileiro', national: 'Campeonato Brasileiro', federation: 'Confederação Brasileira', promotion: 'Aurora Combat Brasil' },
  thailand: { continent: 'asia', regional: 'Circuit provincial des stadiums thaïlandais', national: 'Championnat de Thaïlande', federation: 'Fédération thaïlandaise', promotion: 'Siam Rising Series' },
  japan: { continent: 'asia', regional: 'Circuit préfectoral japonais', national: 'Championnat du Japon', federation: 'Fédération japonaise', promotion: 'Rising Sun Combat' },
  mexico: { continent: 'north-america', regional: 'Circuito Estatal Mexicano', national: 'Campeonato Nacional de México', federation: 'Federación Mexicana', promotion: 'Azteca Fight Series' },
  uk: { continent: 'europe', regional: 'Home Nations Regional Series', national: 'British National Championship', federation: 'British Combat Federation', promotion: 'Crown Fight Britain' },
  germany: { continent: 'europe', regional: 'Deutsche Landesliga', national: 'Deutsche Meisterschaft', federation: 'Deutscher Kampfverband', promotion: 'Rhein Combat Series' },
  spain: { continent: 'europe', regional: 'Circuito Autonómico Español', national: 'Campeonato de España', federation: 'Federación Española', promotion: 'Iberia Fight Series' },
  italy: { continent: 'europe', regional: 'Circuito Regionale Italiano', national: 'Campionato Italiano', federation: 'Federazione Italiana', promotion: 'Arena Italia' },
  netherlands: { continent: 'europe', regional: 'Nederlandse Provinciale Series', national: 'Nederlands Kampioenschap', federation: 'Nederlandse Vechtsportbond', promotion: 'Lowlands Fight Series' },
  portugal: { continent: 'europe', regional: 'Circuito Distrital Português', national: 'Campeonato de Portugal', federation: 'Federação Portuguesa', promotion: 'Lusitania Combat' },
  belgium: { continent: 'europe', regional: 'Circuit des ligues belges', national: 'Championnat de Belgique', federation: 'Fédération belge', promotion: 'Benelux Combat Belgique' },
  ireland: { continent: 'europe', regional: 'Irish County Fight Series', national: 'Irish National Championship', federation: 'Irish Combat Federation', promotion: 'Celtic Fight Series' },
  poland: { continent: 'europe', regional: 'Wojewódzka Liga Walki', national: 'Mistrzostwa Polski', federation: 'Polski Związek Sportów Walki', promotion: 'Vistula Combat' },
  croatia: { continent: 'europe', regional: 'Županijska Borilačka Liga', national: 'Prvenstvo Hrvatske', federation: 'Hrvatski Borilački Savez', promotion: 'Adriatic Fight Series' },
  switzerland: { continent: 'europe', regional: 'Circuit cantonal suisse', national: 'Championnat de Suisse', federation: 'Fédération suisse', promotion: 'Alpine Combat League' },
  china: { continent: 'asia', regional: 'Circuit provincial chinois', national: 'Championnat national de Chine', federation: 'Fédération chinoise', promotion: 'Dragon Fight Series' },
  russia: { continent: 'europe', regional: 'Circuit des républiques et oblasts', national: 'Championnat de Russie', federation: 'Fédération russe', promotion: 'Eurasia Combat Russia' },
  morocco: { continent: 'africa', regional: 'Circuit des ligues régionales marocaines', national: 'Championnat du Maroc', federation: 'Fédération royale marocaine', promotion: 'Atlas Fight Series' },
  algeria: { continent: 'africa', regional: 'Circuit des ligues régionales algériennes', national: 'Championnat d’Algérie', federation: 'Fédération algérienne', promotion: 'Dzair Fight Series' },
  'south-korea': { continent: 'asia', regional: 'Circuit provincial sud-coréen', national: 'Championnat de Corée du Sud', federation: 'Fédération sud-coréenne', promotion: 'Han Combat Series' },
}

const continentNames: Record<ContinentId, { championship: string; promotion: string }> = {
  europe: { championship: 'Championnat d’Europe', promotion: 'Europa Combat Series' },
  asia: { championship: 'Championnat d’Asie', promotion: 'Asia Combat Series' },
  africa: { championship: 'Championnat d’Afrique', promotion: 'Africa Combat Series' },
  'north-america': { championship: 'Championnat nord-américain', promotion: 'North America Combat Series' },
  'south-america': { championship: 'Championnat sud-américain', promotion: 'South America Combat Series' },
}

export interface CompetitionLocale {
  continent: ContinentId
  localChampionship: string
  regionalChampionship: string
  nationalChampionship: string
  continentalChampionship: string
  federation: string
  nationalPromotion: string
  continentalPromotion: string
}

export function getCompetitionLocale(country: Country, style: FightingStyle): CompetitionLocale {
  return getCompetitionLocaleForLocation(country.id, country.title, style)
}

export function getCompetitionLocaleForLocation(countryId: string, countryName: string, style: FightingStyle): CompetitionLocale {
  const local = countryCircuits[countryId] ?? {
    continent: 'europe' as const,
    regional: `Circuit régional de ${countryName}`,
    national: `Championnat de ${countryName}`,
    federation: `Fédération de ${countryName}`,
    promotion: `${countryName} Fight Series`,
  }
  const continental = continentNames[local.continent]
  return {
    continent: local.continent,
    localChampionship: `${localCircuitNames[countryId] ?? `Gala local de ${countryName}`} · ${style.shortName}`,
    regionalChampionship: `${local.regional} · ${style.shortName}`,
    nationalChampionship: `${local.national} · ${style.shortName}`,
    continentalChampionship: `${continental.championship} · ${style.shortName}`,
    federation: `${local.federation} de ${style.shortName}`,
    nationalPromotion: `${local.promotion} · ${style.shortName}`,
    continentalPromotion: `${continental.promotion} · ${style.shortName}`,
  }
}

export function getCountryContinent(countryId: string): ContinentId {
  return countryCircuits[countryId]?.continent ?? 'europe'
}

export function getOrganizationCurrency(_organization: string, continent: ContinentId): InternationalCurrency {
  return continent === 'europe' ? 'EUR' : 'USD'
}

export function formatInternationalMoney(value: number, currency: InternationalCurrency): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Math.round(value))
}
