export interface TravelPlan {
  hostCountryId: string
  hostCountryName: string
  destinationCity: string
  reason: string
}

export interface MmaLeagueRoute {
  countryName: string
  amateurLocal: string
  amateurRegional: string
  amateurNational: string
  proNational: string
  proPrivate: string
  continental: string
  travel?: TravelPlan
}

const routes: Record<string, MmaLeagueRoute> = {
  france: {
    countryName: 'France',
    amateurLocal: 'Open amateur français',
    amateurRegional: 'Circuit amateur régional français',
    amateurNational: 'Championnat amateur français',
    proNational: 'Ligue Hexa Combat',
    proPrivate: 'Bastion Fighting Series',
    continental: 'Europa MMA Circuit',
  },
  usa: {
    countryName: 'États-Unis',
    amateurLocal: 'US Amateur State Circuit',
    amateurRegional: 'Frontier Amateur League',
    amateurNational: 'US National MMA Open',
    proNational: 'Frontier Combat League',
    proPrivate: 'Liberty Fight Arena',
    continental: 'Pan-American Combat Circuit',
  },
  brazil: {
    countryName: 'Brésil',
    amateurLocal: 'Copa Brasil Amateur',
    amateurRegional: 'Circuito Regional Vale',
    amateurNational: 'Brasil National MMA Cup',
    proNational: 'Vale Arena Brasil',
    proPrivate: 'Aurora Combat',
    continental: 'Pan-American Combat Circuit',
  },
  thailand: {
    countryName: 'Thaïlande',
    amateurLocal: 'Siam Amateur MMA',
    amateurRegional: 'Bangkok Regional Cage',
    amateurNational: 'Thailand MMA Open',
    proNational: 'Siam Cage League',
    proPrivate: 'Golden Lotus Combat',
    continental: 'Pacific Combat Series',
  },
  japan: {
    countryName: 'Japon',
    amateurLocal: 'Rising Sun Amateur',
    amateurRegional: 'Kanto MMA Circuit',
    amateurNational: 'Nippon Amateur Grand Prix',
    proNational: 'Nippon Cage League',
    proPrivate: 'Bushido Arena',
    continental: 'Pacific Combat Series',
  },
  mexico: {
    countryName: 'Mexique',
    amateurLocal: 'Copa Azteca Amateur',
    amateurRegional: 'Circuito Norte MMA',
    amateurNational: 'México Amateur Nacional',
    proNational: 'Azteca Combat League',
    proPrivate: 'Cóndor Fight Arena',
    continental: 'Pan-American Combat Circuit',
  },
  uk: {
    countryName: 'Royaume-Uni',
    amateurLocal: 'British Amateur Cage',
    amateurRegional: 'Albion Regional Circuit',
    amateurNational: 'British MMA Open',
    proNational: 'Albion Fight League',
    proPrivate: 'Crown Combat',
    continental: 'Europa MMA Circuit',
  },
  germany: {
    countryName: 'Allemagne',
    amateurLocal: 'German Amateur MMA',
    amateurRegional: 'Rhine Amateur Circuit',
    amateurNational: 'German National Cage Open',
    proNational: 'Rhine Fight League',
    proPrivate: 'Teutonia Combat',
    continental: 'Europa MMA Circuit',
  },
  spain: {
    countryName: 'Espagne',
    amateurLocal: 'Iberia Amateur MMA',
    amateurRegional: 'Circuito Regional Iberia',
    amateurNational: 'Copa Nacional Iberia',
    proNational: 'Iberia Fight League',
    proPrivate: 'Arena Roja Combat',
    continental: 'Europa MMA Circuit',
  },
  italy: {
    countryName: 'Italie',
    amateurLocal: 'Italia Amateur Cage',
    amateurRegional: 'Circuito Tricolore MMA',
    amateurNational: 'Coppa Italia MMA',
    proNational: 'Lega Colosseo',
    proPrivate: 'Imperium Combat',
    continental: 'Europa MMA Circuit',
  },
  netherlands: {
    countryName: 'Pays-Bas',
    amateurLocal: 'Dutch Amateur MMA',
    amateurRegional: 'Lowlands Amateur Circuit',
    amateurNational: 'Netherlands Cage Open',
    proNational: 'Lowlands Fight League',
    proPrivate: 'Orange Cage Arena',
    continental: 'Europa MMA Circuit',
  },
  portugal: {
    countryName: 'Portugal',
    amateurLocal: 'Projet amateur portugais',
    amateurRegional: 'Circuit amateur ibérique',
    amateurNational: 'Copa Nacional Iberia',
    proNational: 'Lusitania Combat League',
    proPrivate: 'Atlantic Fight Arena',
    continental: 'Europa MMA Circuit',
    travel: { hostCountryId: 'spain', hostCountryName: 'Espagne', destinationCity: 'Madrid', reason: 'Le circuit amateur portugais reste trop limité pour garantir des combats réguliers.' },
  },
  belgium: {
    countryName: 'Belgique',
    amateurLocal: 'Belgian Amateur MMA',
    amateurRegional: 'Benelux Amateur Circuit',
    amateurNational: 'Low Countries MMA Open',
    proNational: 'Benelux Cage League',
    proPrivate: 'North Gate Combat',
    continental: 'Europa MMA Circuit',
  },
  ireland: {
    countryName: 'Irlande',
    amateurLocal: 'Irish Amateur MMA',
    amateurRegional: 'Celtic Amateur Circuit',
    amateurNational: 'Emerald MMA Open',
    proNational: 'Emerald Fight League',
    proPrivate: 'Celtic Crown Combat',
    continental: 'Europa MMA Circuit',
  },
  poland: {
    countryName: 'Pologne',
    amateurLocal: 'Polska Amateur Cage',
    amateurRegional: 'Vistula Amateur Circuit',
    amateurNational: 'Polish National MMA Open',
    proNational: 'Vistula Fight League',
    proPrivate: 'Iron Eagle Combat',
    continental: 'Europa MMA Circuit',
  },
  croatia: {
    countryName: 'Croatie',
    amateurLocal: 'Projet amateur croate',
    amateurRegional: 'Circuit amateur adriatique',
    amateurNational: 'Central Europe MMA Open',
    proNational: 'Adriatic Combat League',
    proPrivate: 'Balkan Crown Arena',
    continental: 'Europa MMA Circuit',
    travel: { hostCountryId: 'germany', hostCountryName: 'Allemagne', destinationCity: 'Munich', reason: 'La filière amateur croate ne propose pas encore assez d’oppositions encadrées.' },
  },
  switzerland: {
    countryName: 'Suisse',
    amateurLocal: 'Projet amateur suisse',
    amateurRegional: 'Circuit amateur alpin',
    amateurNational: 'Alpine MMA Open',
    proNational: 'Alpine Combat League',
    proPrivate: 'Helvetia Fight Arena',
    continental: 'Europa MMA Circuit',
    travel: { hostCountryId: 'france', hostCountryName: 'France', destinationCity: 'Lyon', reason: 'Le marché suisse est solide en salles, mais son calendrier amateur reste trop réduit.' },
  },
  china: {
    countryName: 'Chine',
    amateurLocal: 'China Amateur MMA',
    amateurRegional: 'Dragon Gate Regional Cup',
    amateurNational: 'China National Cage Open',
    proNational: 'Dragon Gate League',
    proPrivate: 'Jade Crown Combat',
    continental: 'Pacific Combat Series',
  },
  russia: {
    countryName: 'Russie',
    amateurLocal: 'Circuit amateur du Caucase',
    amateurRegional: 'Coupe amateur de Russie',
    amateurNational: 'Championnat national russe de MMA',
    proNational: 'Volga Combat League',
    proPrivate: 'Eurasia Fight Arena',
    continental: 'Eurasia Grand Circuit',
  },
  morocco: {
    countryName: 'Maroc',
    amateurLocal: 'Projet amateur marocain',
    amateurRegional: 'Circuit amateur méditerranéen',
    amateurNational: 'Maghreb MMA Open',
    proNational: 'Atlas Combat League',
    proPrivate: 'Maghreb Fight Arena',
    continental: 'Europa MMA Circuit',
    travel: { hostCountryId: 'france', hostCountryName: 'France', destinationCity: 'Marseille', reason: 'Aucune ligue amateur assez régulière ne permet encore de bâtir une saison complète au Maroc.' },
  },
  algeria: {
    countryName: 'Algérie',
    amateurLocal: 'Projet amateur algérien',
    amateurRegional: 'Circuit amateur méditerranéen',
    amateurNational: 'Maghreb MMA Open',
    proNational: 'Atlas Combat League',
    proPrivate: 'Maghreb Fight Arena',
    continental: 'Europa MMA Circuit',
    travel: { hostCountryId: 'france', hostCountryName: 'France', destinationCity: 'Paris', reason: 'Le fighter doit rejoindre un pays doté d’un calendrier amateur régulier pour obtenir ses premiers combats.' },
  },
}

export function getMmaLeagueRoute(countryId: string): MmaLeagueRoute {
  return routes[countryId] ?? routes.france
}

export function getTravelPlan(countryId: string): TravelPlan | undefined {
  return getMmaLeagueRoute(countryId).travel
}
