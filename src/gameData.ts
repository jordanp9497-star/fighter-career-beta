export type TraitKey =
  | 'technique'
  | 'athleticism'
  | 'fightIq'
  | 'grappling'
  | 'wrestling'
  | 'defense'
  | 'discipline'
  | 'composure'
  | 'resilience'
  | 'confidence'
  | 'popularity'
  | 'notoriety'

export type TraitScores = Record<TraitKey, number>
export type TraitEffects = Partial<TraitScores>

export interface ChoiceItem {
  id: string
  title: string
  description: string
  effects: TraitEffects
  detail?: string
}

export interface Country extends ChoiceItem {
  flag: string
  firstNames: string[]
  lastNames: string[]
  cities: string[]
}

export interface FightingStyle extends ChoiceItem {
  shortName: string
  careerPaths: string[]
  olympicPath: boolean
}

export interface RareTrait {
  id: string
  title: string
  rarity: 'Rare' | 'Extrêmement rare' | 'Légendaire'
  description: string
  effects: TraitEffects
}

export interface FighterIdentity {
  firstName: string
  lastName: string
  city: string
  age: number
  rareTrait: RareTrait | null
}

export const traitLabels: Record<TraitKey, string> = {
  technique: 'Technique',
  athleticism: 'Athlétisme',
  fightIq: 'Fight IQ',
  grappling: 'Combat au sol',
  wrestling: 'Lutte',
  defense: 'Défense',
  discipline: 'Discipline',
  composure: 'Sang-froid',
  resilience: 'Résilience',
  confidence: 'Confiance',
  popularity: 'Popularité',
  notoriety: 'Notoriété',
}

const baseCountries: Country[] = [
  {
    id: 'france',
    title: 'France',
    flag: '🇫🇷',
    description: 'Une formation polyvalente, technique et structurée.',
    effects: { technique: 3, defense: 2, discipline: 1 },
    firstNames: ['Ilyes', 'Mathis', 'Nolan', 'Amine', 'Enzo', 'Malik'],
    lastNames: ['Benali', 'Morel', 'Diallo', 'Lefèvre', 'Martinez', 'Traoré'],
    cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Roubaix'],
  },
  {
    id: 'usa',
    title: 'États-Unis',
    flag: '🇺🇸',
    description: 'Des infrastructures puissantes et une culture de la promotion.',
    effects: { athleticism: 3, confidence: 2, popularity: 3, discipline: -1 },
    firstNames: ['Jason', 'Marcus', 'Darius', 'Ethan', 'Malcolm', 'Andre'],
    lastNames: ['Creed', 'Walker', 'Brooks', 'Hayes', 'Coleman', 'Reed'],
    cities: ['Orlando', 'Detroit', 'Philadelphia', 'Houston', 'Las Vegas'],
  },
  {
    id: 'brazil',
    title: 'Brésil',
    flag: '🇧🇷',
    description: 'Créativité, combat au sol et capacité à survivre aux moments difficiles.',
    effects: { technique: 1, grappling: 3, resilience: 2, fightIq: 1, discipline: -1 },
    firstNames: ['João', 'Rafael', 'Lucas', 'Thiago', 'Caio', 'Matheus'],
    lastNames: ['Silva', 'Oliveira', 'Santos', 'Pereira', 'Costa', 'Almeida'],
    cities: ['São Paulo', 'Rio de Janeiro', 'Salvador', 'Curitiba', 'Manaus'],
  },
  {
    id: 'thailand',
    title: 'Thaïlande',
    flag: '🇹🇭',
    description: 'Une école exigeante fondée sur le striking, le rythme et la répétition.',
    effects: { athleticism: 3, discipline: 3, technique: 2, defense: -1 },
    firstNames: ['Aran', 'Kiet', 'Niran', 'Somchai', 'Anurak', 'Chai'],
    lastNames: ['Srisuk', 'Kittichai', 'Rattanakorn', 'Boonmee', 'Saelim', 'Prasert'],
    cities: ['Bangkok', 'Chiang Mai', 'Pattaya', 'Phuket', 'Nakhon Ratchasima'],
  },
  {
    id: 'japan',
    title: 'Japon',
    flag: '🇯🇵',
    description: 'Précision, maîtrise de soi et respect profond de la technique.',
    effects: { technique: 3, fightIq: 2, discipline: 3, popularity: -1 },
    firstNames: ['Ren', 'Haruto', 'Kaito', 'Daiki', 'Riku', 'Sota'],
    lastNames: ['Tanaka', 'Sato', 'Nakamura', 'Kobayashi', 'Ito', 'Yamamoto'],
    cities: ['Tokyo', 'Osaka', 'Yokohama', 'Fukuoka', 'Sapporo'],
  },
  {
    id: 'mexico',
    title: 'Mexique',
    flag: '🇲🇽',
    description: 'Une tradition de boxe, de courage et de combats spectaculaires.',
    effects: { athleticism: 2, resilience: 4, popularity: 2, defense: -1 },
    firstNames: ['Santiago', 'Diego', 'Emiliano', 'Mateo', 'Javier', 'Raúl'],
    lastNames: ['Ramírez', 'Hernández', 'Morales', 'Cruz', 'Vargas', 'Mendoza'],
    cities: ['Mexico', 'Guadalajara', 'Tijuana', 'Monterrey', 'Cancún'],
  },
  {
    id: 'uk',
    title: 'Royaume-Uni',
    flag: '🇬🇧',
    description: 'Du striking, de la confiance et une exposition médiatique précoce.',
    effects: { athleticism: 2, confidence: 3, popularity: 2, composure: -1 },
    firstNames: ['Liam', 'Callum', 'Jayden', 'Lewis', 'Mason', 'Reece'],
    lastNames: ['Bennett', 'Foster', 'Walsh', 'Campbell', 'Turner', 'Clarke'],
    cities: ['Londres', 'Manchester', 'Liverpool', 'Birmingham', 'Glasgow'],
  },
  {
    id: 'germany',
    title: 'Allemagne',
    flag: '🇩🇪',
    description: 'Des clubs structurés, une préparation méthodique et un solide circuit amateur.',
    effects: { discipline: 3, athleticism: 2, defense: 2, popularity: -1 },
    firstNames: ['Leon', 'Felix', 'Lukas', 'Emir', 'Jonas', 'David'],
    lastNames: ['Schneider', 'Weber', 'Hoffmann', 'Kaya', 'Wagner', 'Becker'],
    cities: ['Berlin', 'Hambourg', 'Munich', 'Cologne', 'Francfort'],
  },
  {
    id: 'spain',
    title: 'Espagne',
    flag: '🇪🇸',
    description: 'Une scène en développement portée par la mobilité, la technique et le caractère.',
    effects: { technique: 3, confidence: 2, composure: 1, popularity: -1 },
    firstNames: ['Alejandro', 'Hugo', 'Sergio', 'Adrián', 'Iker', 'Nicolás'],
    lastNames: ['García', 'Navarro', 'Romero', 'Torres', 'Vega', 'Moreno'],
    cities: ['Madrid', 'Barcelone', 'Valence', 'Séville', 'Bilbao'],
  },
  {
    id: 'italy',
    title: 'Italie',
    flag: '🇮🇹',
    description: 'Des écoles techniques, une forte identité locale et une progression par les clubs.',
    effects: { technique: 3, defense: 2, confidence: 1, discipline: 1 },
    firstNames: ['Lorenzo', 'Matteo', 'Alessio', 'Marco', 'Davide', 'Samuele'],
    lastNames: ['Romano', 'Ricci', 'Conti', 'Esposito', 'Moretti', 'Rinaldi'],
    cities: ['Rome', 'Milan', 'Naples', 'Turin', 'Bologne'],
  },
  {
    id: 'netherlands',
    title: 'Pays-Bas',
    flag: '🇳🇱',
    description: 'Une culture du pied-poing, de l’intensité et des salles très compétitives.',
    effects: { athleticism: 3, technique: 3, confidence: 2, composure: -1 },
    firstNames: ['Daan', 'Sem', 'Jesse', 'Milan', 'Rayan', 'Noah'],
    lastNames: ['De Vries', 'Van Dijk', 'Smit', 'Bakker', 'Visser', 'Meijer'],
    cities: ['Amsterdam', 'Rotterdam', 'Utrecht', 'Eindhoven', 'La Haye'],
  },
  {
    id: 'portugal',
    title: 'Portugal',
    flag: '🇵🇹',
    description: 'Un circuit plus discret où la détermination et la mobilité internationale comptent beaucoup.',
    effects: { resilience: 3, technique: 2, discipline: 2, popularity: -1 },
    firstNames: ['Tiago', 'Diogo', 'Gonçalo', 'Rúben', 'Afonso', 'Miguel'],
    lastNames: ['Ferreira', 'Correia', 'Mendes', 'Pereira', 'Costa', 'Carvalho'],
    cities: ['Lisbonne', 'Porto', 'Braga', 'Coimbra', 'Faro'],
  },
  {
    id: 'belgium',
    title: 'Belgique',
    flag: '🇧🇪',
    description: 'Un petit territoire connecté aux scènes française, néerlandaise et allemande.',
    effects: { fightIq: 2, technique: 2, composure: 2, popularity: -1 },
    firstNames: ['Arthur', 'Noah', 'Yanis', 'Louis', 'Milan', 'Nassim'],
    lastNames: ['Dubois', 'Peeters', 'Lambert', 'Jacobs', 'Maes', 'Aït Ali'],
    cities: ['Bruxelles', 'Anvers', 'Liège', 'Gand', 'Charleroi'],
  },
  {
    id: 'ireland',
    title: 'Irlande',
    flag: '🇮🇪',
    description: 'Des clubs soudés, une culture de la boxe et un public passionné.',
    effects: { confidence: 3, resilience: 2, popularity: 2, defense: -1 },
    firstNames: ['Cian', 'Sean', 'Conor', 'Liam', 'Oisín', 'Darragh'],
    lastNames: ['Murphy', 'Kelly', 'Byrne', 'Doyle', 'Walsh', 'O’Connor'],
    cities: ['Dublin', 'Cork', 'Galway', 'Limerick', 'Waterford'],
  },
  {
    id: 'poland',
    title: 'Pologne',
    flag: '🇵🇱',
    description: 'Une préparation physique dure et une scène régionale particulièrement compétitive.',
    effects: { athleticism: 3, resilience: 3, discipline: 2, popularity: -1 },
    firstNames: ['Jakub', 'Kacper', 'Michał', 'Bartosz', 'Mateusz', 'Filip'],
    lastNames: ['Kowalski', 'Nowak', 'Wójcik', 'Mazur', 'Krawczyk', 'Zieliński'],
    cities: ['Varsovie', 'Cracovie', 'Łódź', 'Wrocław', 'Gdańsk'],
  },
  {
    id: 'croatia',
    title: 'Croatie',
    flag: '🇭🇷',
    description: 'Un vivier réduit mais ambitieux, tourné rapidement vers les compétitions étrangères.',
    effects: { resilience: 3, athleticism: 2, confidence: 2, popularity: -1 },
    firstNames: ['Luka', 'Ivan', 'Marko', 'Ante', 'Filip', 'Matej'],
    lastNames: ['Kovač', 'Horvat', 'Babić', 'Marić', 'Jurić', 'Novak'],
    cities: ['Zagreb', 'Split', 'Rijeka', 'Osijek', 'Zadar'],
  },
  {
    id: 'switzerland',
    title: 'Suisse',
    flag: '🇨🇭',
    description: 'D’excellentes infrastructures, mais un coût élevé et un circuit national limité.',
    effects: { discipline: 3, composure: 2, technique: 2, resilience: -1 },
    firstNames: ['Luca', 'Noah', 'Nils', 'Julien', 'Leandro', 'Yanis'],
    lastNames: ['Müller', 'Rossi', 'Favre', 'Meier', 'Perrenoud', 'Schmid'],
    cities: ['Zurich', 'Genève', 'Lausanne', 'Bâle', 'Berne'],
  },
  {
    id: 'china',
    title: 'Chine',
    flag: '🇨🇳',
    description: 'Des écoles sportives exigeantes et une scène professionnelle en pleine expansion.',
    effects: { discipline: 4, athleticism: 2, technique: 2, confidence: -1 },
    firstNames: ['Wei', 'Jun', 'Hao', 'Tao', 'Jian', 'Lei'],
    lastNames: ['Zhang', 'Li', 'Wang', 'Chen', 'Liu', 'Yang'],
    cities: ['Pékin', 'Shanghai', 'Chengdu', 'Guangzhou', 'Wuhan'],
  },
  {
    id: 'russia',
    title: 'Russie',
    flag: '🇷🇺',
    description: 'Une base physique robuste, de la lutte et une discipline rigoureuse.',
    effects: { athleticism: 2, wrestling: 4, discipline: 2, resilience: 1, popularity: -2 },
    firstNames: ['Magomed', 'Islam', 'Khamzat', 'Arman', 'Timur', 'Rustam'],
    lastNames: ['Nurmadov', 'Magomedov', 'Karimov', 'Isaev', 'Suleimanov', 'Aliev'],
    cities: ['Makhatchkala, Daghestan', 'Moscou', 'Vladikavkaz', 'Kazan', 'Grozny'],
  },
  {
    id: 'morocco',
    title: 'Maroc',
    flag: '🇲🇦',
    description: 'Une culture de kick-boxing portée par la détermination et le mental.',
    effects: { technique: 2, resilience: 3, discipline: 2, popularity: -1 },
    firstNames: ['Yassine', 'Sofiane', 'Anas', 'Mehdi', 'Rayan', 'Ilyas'],
    lastNames: ['El Amrani', 'Bennani', 'Alaoui', 'Ziani', 'Mansouri', 'Idrissi'],
    cities: ['Casablanca', 'Rabat', 'Marrakech', 'Agadir', 'Tanger'],
  },
  {
    id: 'algeria',
    title: 'Algérie',
    flag: '🇩🇿',
    description: 'Une culture de boxe, de judo et de sports de combat portée par la rigueur et la diaspora.',
    effects: { resilience: 3, discipline: 2, technique: 2, popularity: -1 },
    firstNames: ['Yacine', 'Riyad', 'Nabil', 'Amine', 'Sofiane', 'Ilyes'],
    lastNames: ['Bensalem', 'Boumediene', 'Mansouri', 'Khelifi', 'Aït Ahmed', 'Belkacem'],
    cities: ['Alger', 'Oran', 'Constantine', 'Tizi Ouzou', 'Annaba', 'Béjaïa'],
  },
]

const additionalCountryNames: Record<string, { firstNames: string[]; lastNames: string[] }> = {
  france: {
    firstNames: ['Adam', 'Youssef', 'Kylian', 'Romain', 'Théo', 'Mehdi', 'Nassim', 'Alexis', 'Moussa', 'Samir'],
    lastNames: ['Bernard', 'Petit', 'Robert', 'Richard', 'Durand', 'Khelifi', 'Bouzid', 'Camara', 'Mendy', 'Fontaine'],
  },
  usa: {
    firstNames: ['Michael', 'Devin', 'Jamal', 'Tyler', 'Brandon', 'Terrence', 'Isaiah', 'Jordan', 'Cameron', 'Xavier'],
    lastNames: ['Johnson', 'Williams', 'Davis', 'Miller', 'Wilson', 'Anderson', 'Jackson', 'Thompson', 'Robinson', 'Mitchell'],
  },
  brazil: {
    firstNames: ['Gabriel', 'Guilherme', 'Vinícius', 'Bruno', 'Felipe', 'Renan', 'Leandro', 'André', 'Murilo', 'Vitor'],
    lastNames: ['Souza', 'Rodrigues', 'Ferreira', 'Gomes', 'Martins', 'Rocha', 'Barbosa', 'Nascimento', 'Carvalho', 'Ribeiro'],
  },
  thailand: {
    firstNames: ['Nattapong', 'Sakchai', 'Preecha', 'Thanawat', 'Kritsada', 'Narong', 'Phichai', 'Wichai', 'Sompong', 'Teerapat'],
    lastNames: ['Chaiyaporn', 'Thongchai', 'Kongkaew', 'Wongsawat', 'Kaewsamrit', 'Sitthichai', 'Jitmuangnon', 'Yodsaenklai', 'Suwannarat', 'Chantarangsu'],
  },
  japan: {
    firstNames: ['Takumi', 'Yuto', 'Ryota', 'Shota', 'Kazuki', 'Hayato', 'Naoki', 'Takeru', 'Masato', 'Yusei'],
    lastNames: ['Takahashi', 'Watanabe', 'Suzuki', 'Kato', 'Yoshida', 'Yamada', 'Matsumoto', 'Inoue', 'Kimura', 'Hayashi'],
  },
  mexico: {
    firstNames: ['Carlos', 'Luis', 'Miguel', 'Fernando', 'Ángel', 'Ricardo', 'Eduardo', 'José', 'Mauricio', 'Cristian'],
    lastNames: ['González', 'López', 'Martínez', 'Sánchez', 'Flores', 'Rojas', 'Castillo', 'Guerrero', 'Ortiz', 'Álvarez'],
  },
  uk: {
    firstNames: ['Jack', 'Oliver', 'Harry', 'Alfie', 'Connor', 'Nathan', 'Jamie', 'Kieran', 'Rhys', 'Jordan'],
    lastNames: ['Smith', 'Jones', 'Taylor', 'Brown', 'Wilson', 'Evans', 'Hughes', 'Morgan', 'Cooper', 'Harris'],
  },
  germany: {
    firstNames: ['Maximilian', 'Niklas', 'Moritz', 'Tobias', 'Julian', 'Florian', 'Sebastian', 'Marcel', 'Kerem', 'Dennis'],
    lastNames: ['Müller', 'Schmidt', 'Fischer', 'Meyer', 'Schulz', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf'],
  },
  spain: {
    firstNames: ['Pablo', 'Álvaro', 'Jorge', 'Mario', 'Daniel', 'Marcos', 'Iván', 'Rubén', 'Álex', 'Óscar'],
    lastNames: ['Fernández', 'Rodríguez', 'López', 'Sánchez', 'Martín', 'Jiménez', 'Ruiz', 'Díaz', 'Castro', 'Ortega'],
  },
  italy: {
    firstNames: ['Francesco', 'Andrea', 'Federico', 'Gabriele', 'Simone', 'Niccolò', 'Emanuele', 'Riccardo', 'Antonio', 'Giovanni'],
    lastNames: ['Rossi', 'Bianchi', 'Ferrari', 'Marino', 'Greco', 'Lombardi', 'Gallo', 'De Luca', 'Mancini', 'Giordano'],
  },
  netherlands: {
    firstNames: ['Luuk', 'Bram', 'Thijs', 'Joris', 'Sven', 'Timo', 'Mats', 'Wout', 'Ruben', 'Jens'],
    lastNames: ['De Jong', 'Jansen', 'Van den Berg', 'De Boer', 'Mulder', 'Bos', 'Vos', 'Dekker', 'Dijkstra', 'Van Leeuwen'],
  },
  portugal: {
    firstNames: ['João', 'Pedro', 'André', 'Bernardo', 'Tomás', 'Duarte', 'Ricardo', 'Nuno', 'Bruno', 'Rui'],
    lastNames: ['Silva', 'Santos', 'Oliveira', 'Rodrigues', 'Sousa', 'Gomes', 'Martins', 'Lopes', 'Marques', 'Monteiro'],
  },
  belgium: {
    firstNames: ['Jules', 'Victor', 'Baptiste', 'Maxime', 'Simon', 'Thomas', 'Wout', 'Dries', 'Brecht', 'Ayoub'],
    lastNames: ['Van den Berg', 'Vermeulen', 'Willems', 'Vandamme', 'Claes', 'Goossens', 'De Smet', 'Leclercq', 'Renard', 'Simon'],
  },
  ireland: {
    firstNames: ['Patrick', 'Ronan', 'Eoin', 'Fionn', 'Niall', 'Declan', 'Ciarán', 'Cathal', 'Shane', 'Aidan'],
    lastNames: ['Ryan', 'Brennan', 'McCarthy', 'Gallagher', 'Fitzgerald', 'Nolan', 'Dunne', 'Murray', 'Quinn', 'Connolly'],
  },
  poland: {
    firstNames: ['Piotr', 'Paweł', 'Tomasz', 'Marcin', 'Krzysztof', 'Dawid', 'Szymon', 'Patryk', 'Mikołaj', 'Wojciech'],
    lastNames: ['Wiśniewski', 'Kamiński', 'Lewandowski', 'Dąbrowski', 'Szymański', 'Woźniak', 'Kozłowski', 'Jankowski', 'Witkowski', 'Pawlak'],
  },
  croatia: {
    firstNames: ['Nikola', 'Josip', 'Dario', 'Domagoj', 'Marin', 'Stipe', 'Tomislav', 'Borna', 'Lovro', 'Duje'],
    lastNames: ['Knežević', 'Pavlović', 'Božić', 'Grgić', 'Perić', 'Radić', 'Šarić', 'Tomić', 'Vuković', 'Matić'],
  },
  switzerland: {
    firstNames: ['Fabian', 'Matthias', 'Sandro', 'Dominik', 'Raphaël', 'Loïc', 'Marco', 'Nico', 'Silvan', 'Valentin'],
    lastNames: ['Keller', 'Gerber', 'Steiner', 'Brunner', 'Baumann', 'Frei', 'Lehmann', 'Bühler', 'Kunz', 'Aubert'],
  },
  china: {
    firstNames: ['Ming', 'Long', 'Peng', 'Bo', 'Kai', 'Qiang', 'Chao', 'Feng', 'Xiang', 'Zhi'],
    lastNames: ['Huang', 'Zhao', 'Wu', 'Zhou', 'Xu', 'Sun', 'Ma', 'Zhu', 'Hu', 'Guo'],
  },
  russia: {
    firstNames: ['Aleksandr', 'Dmitri', 'Sergei', 'Mikhail', 'Viktor', 'Khabib', 'Abdul', 'Mansur', 'Shamil', 'Vadim'],
    lastNames: ['Petrov', 'Volkov', 'Sokolov', 'Popov', 'Kuznetsov', 'Makhachev', 'Abdullaev', 'Gadzhiev', 'Kurbanov', 'Zubairaev'],
  },
  morocco: {
    firstNames: ['Achraf', 'Hamza', 'Othmane', 'Zakaria', 'Bilal', 'Ayoub', 'Ismaël', 'Marouane', 'Nabil', 'Karim'],
    lastNames: ['Benjelloun', 'Tazi', 'Berrada', 'Chafai', 'Ouahbi', 'Lahlou', 'Naciri', 'Boussaid', 'Amrabat', 'Fassi'],
  },
  algeria: {
    firstNames: ['Anis', 'Walid', 'Adel', 'Mehdi', 'Islam', 'Karim', 'Samir', 'Reda', 'Nassim', 'Lyes'],
    lastNames: ['Brahimi', 'Bouzidi', 'Cherif', 'Dahmani', 'Ferhat', 'Ghezali', 'Haddad', 'Mokrani', 'Saïdi', 'Zerrouki'],
  },
}

const expandedCountryNames: Record<string, { firstNames: string[]; lastNames: string[] }> = {
  france: {
    firstNames: ['Adrien', 'Quentin', 'Hugo', 'Maxence', 'Bilal', 'Idriss', 'Mamadou', 'Killian', 'Sofiane', 'Valentin'],
    lastNames: ['Laurent', 'Simon', 'Michel', 'Leroy', 'Roux', 'Fournier', 'Girard', 'Mercier', 'Diarra', 'Konaté'],
  },
  usa: {
    firstNames: ['Anthony', 'Kevin', 'Elijah', 'Caleb', 'Dominic', 'Trevor', 'Mason', 'Cole', 'Desmond', 'Rashad'],
    lastNames: ['Brown', 'Moore', 'White', 'Lewis', 'Martin', 'Clark', 'Hall', 'Allen', 'Young', 'King'],
  },
  brazil: {
    firstNames: ['Leonardo', 'Gustavo', 'Henrique', 'Eduardo', 'Diego', 'Wesley', 'Douglas', 'Ramon', 'Jefferson', 'Igor'],
    lastNames: ['Lima', 'Alves', 'Moreira', 'Teixeira', 'Correia', 'Cardoso', 'Araújo', 'Batista', 'Campos', 'Mendes'],
  },
  thailand: {
    firstNames: ['Supachai', 'Worawut', 'Chanathip', 'Surasak', 'Ekkachai', 'Kittisak', 'Pongsakorn', 'Rungroj', 'Weerayut', 'Apichat'],
    lastNames: ['Banchamek', 'Petchyindee', 'Sangmanee', 'Sor Rungvisai', 'Kiatmoo9', 'Meenayothin', 'Sasiprapa', 'Por Pramuk', 'Fairtex', 'Pinsinchai'],
  },
  japan: {
    firstNames: ['Hiroto', 'Yuma', 'Ryo', 'Kenshin', 'Akira', 'Kenta', 'Kohei', 'Ryosuke', 'Yuya', 'Shinya'],
    lastNames: ['Sasaki', 'Abe', 'Mori', 'Hashimoto', 'Ishikawa', 'Maeda', 'Fujita', 'Ogawa', 'Okada', 'Miura'],
  },
  mexico: {
    firstNames: ['Alejandro', 'Héctor', 'Roberto', 'Manuel', 'Arturo', 'César', 'Jorge', 'Marco', 'Salvador', 'Esteban'],
    lastNames: ['Chávez', 'Reyes', 'Medina', 'Vázquez', 'Méndez', 'Aguilar', 'Salazar', 'Delgado', 'Ibarra', 'Carrillo'],
  },
  uk: {
    firstNames: ['George', 'Charlie', 'Luke', 'Aaron', 'Dylan', 'Finley', 'Owen', 'Elliot', 'Scott', 'Leon'],
    lastNames: ['Baker', 'Ward', 'Price', 'Wood', 'Barker', 'Pearson', 'Murray', 'Stewart', 'Hamilton', 'Griffiths'],
  },
  germany: {
    firstNames: ['Benjamin', 'Jan', 'Lennard', 'Erik', 'Johannes', 'Lars', 'Kevin', 'Robin', 'Emre', 'Sascha'],
    lastNames: ['Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Schmitt', 'Werner', 'Schäfer', 'Neumann', 'Schwarz', 'Braun'],
  },
  spain: {
    firstNames: ['Carlos', 'Miguel', 'David', 'Raúl', 'Ismael', 'Héctor', 'Jaime', 'Gonzalo', 'Unai', 'Borja'],
    lastNames: ['Vázquez', 'Ramos', 'Gil', 'Molina', 'Suárez', 'Iglesias', 'Medina', 'Cortés', 'Serrano', 'Cabrera'],
  },
  italy: {
    firstNames: ['Luca', 'Alessandro', 'Daniele', 'Stefano', 'Michele', 'Filippo', 'Salvatore', 'Vincenzo', 'Tommaso', 'Massimo'],
    lastNames: ['Fabbri', 'Serra', 'Pellegrini', 'Fontana', 'Fiore', 'Barbieri', 'Santoro', 'Caruso', 'Monti', 'Vitale'],
  },
  netherlands: {
    firstNames: ['Bas', 'Sander', 'Stijn', 'Koen', 'Niels', 'Rik', 'Jelle', 'Teun', 'Gijs', 'Mees'],
    lastNames: ['Van der Meer', 'De Wit', 'Van Dam', 'Timmermans', 'Hendriks', 'Kuiper', 'Hoekstra', 'Prins', 'Koster', 'Verhoeven'],
  },
  portugal: {
    firstNames: ['Salvador', 'Lourenço', 'Guilherme', 'Dinis', 'Frederico', 'José', 'Francisco', 'Rodrigo', 'Martim', 'Vasco'],
    lastNames: ['Neves', 'Coelho', 'Cunha', 'Figueiredo', 'Tavares', 'Almeida', 'Ribeiro', 'Nunes', 'Pinto', 'Mota'],
  },
  belgium: {
    firstNames: ['Jeroen', 'Gilles', 'Matthias', 'Nicolas', 'Florian', 'Sébastien', 'Kobe', 'Nordin', 'Zakaria', 'Loïc'],
    lastNames: ['De Clercq', 'Van Damme', 'Dierckx', 'Van Acker', 'Lemaire', 'Devos', 'Vercauteren', 'Geerts', 'Masson', 'Hubert'],
  },
  ireland: {
    firstNames: ['Seamus', 'Tadhg', 'Pádraig', 'Enda', 'Brendan', 'Kevin', 'Cormac', 'Colm', 'Diarmuid', 'Garrett'],
    lastNames: ['O’Brien', 'O’Sullivan', 'Kennedy', 'Healy', 'Flynn', 'Casey', 'Reilly', 'Donovan', 'Kavanagh', 'Sweeney'],
  },
  poland: {
    firstNames: ['Łukasz', 'Adam', 'Rafał', 'Damian', 'Grzegorz', 'Kamil', 'Maciej', 'Artur', 'Sebastian', 'Hubert'],
    lastNames: ['Kaczmarek', 'Piotrowski', 'Grabowski', 'Zając', 'Król', 'Michalski', 'Olszewski', 'Jaworski', 'Malinowski', 'Adamczyk'],
  },
  croatia: {
    firstNames: ['Hrvoje', 'Goran', 'Damir', 'Krešimir', 'Mislav', 'Vjekoslav', 'Petar', 'Fran', 'Karlo', 'Zvonimir'],
    lastNames: ['Marković', 'Petrović', 'Grubišić', 'Lukić', 'Savić', 'Rukavina', 'Kralj', 'Lončar', 'Barišić', 'Đurić'],
  },
  switzerland: {
    firstNames: ['Yves', 'Pascal', 'Alain', 'Beat', 'Urs', 'Dimitri', 'Thierry', 'Cédric', 'Andrin', 'Reto'],
    lastNames: ['Ammann', 'Egger', 'Suter', 'Christen', 'Gasser', 'Wenger', 'Widmer', 'Ziegler', 'Marti', 'Rey'],
  },
  china: {
    firstNames: ['Chen', 'Jie', 'Yong', 'Dong', 'Cheng', 'Bin', 'Xiao', 'Guang', 'Shan', 'Rui'],
    lastNames: ['Lin', 'He', 'Gao', 'Luo', 'Zheng', 'Liang', 'Xie', 'Song', 'Tang', 'Han'],
  },
  russia: {
    firstNames: ['Andrei', 'Nikolai', 'Alexei', 'Roman', 'Pavel', 'Yuri', 'Ibragim', 'Ramazan', 'Murad', 'Aslan'],
    lastNames: ['Ivanov', 'Smirnov', 'Orlov', 'Fedorov', 'Morozov', 'Bagaev', 'Temirov', 'Akhmedov', 'Dudaev', 'Khasanov'],
  },
  morocco: {
    firstNames: ['Youssef', 'Nordin', 'Soufiane', 'Tarik', 'Rachid', 'Jalil', 'Mounir', 'Adil', 'Reda', 'Hicham'],
    lastNames: ['El Idrissi', 'El Mansouri', 'Bouziane', 'Skalli', 'Zerouali', 'Chakir', 'Belhaj', 'Tahiri', 'Lamrani', 'Azzouzi'],
  },
  algeria: {
    firstNames: ['Mohamed', 'Youcef', 'Rayan', 'Abdelkader', 'Mourad', 'Hichem', 'Fares', 'Aymen', 'Kamel', 'Rachid'],
    lastNames: ['Benaïssa', 'Benmoussa', 'Boudiaf', 'Merabet', 'Taleb', 'Hamidi', 'Aït Salah', 'Meziane', 'Larbi', 'Rahmani'],
  },
}

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>()
  return names.filter((name) => {
    const normalizedName = name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
    if (seen.has(normalizedName)) return false
    seen.add(normalizedName)
    return true
  })
}

export const countries: Country[] = baseCountries.map((country) => {
  const additions = additionalCountryNames[country.id]
  const expansions = expandedCountryNames[country.id]
  if (!additions && !expansions) return country

  return {
    ...country,
    firstNames: uniqueNames([...country.firstNames, ...(additions?.firstNames ?? []), ...(expansions?.firstNames ?? [])]),
    lastNames: uniqueNames([...country.lastNames, ...(additions?.lastNames ?? []), ...(expansions?.lastNames ?? [])]),
  }
})

export const fightingStyles: FightingStyle[] = [
  {
    id: 'mma-school',
    title: 'École de MMA',
    shortName: 'MMA polyvalent',
    description: 'Apprendre dès le départ à relier striking, lutte, cage et soumissions.',
    detail: 'Un profil équilibré sans domaine dominant. Il progressera partout, mais devra travailler davantage pour créer un vrai point fort.',
    effects: { technique: 3, fightIq: 4, grappling: 3, wrestling: 3, defense: 3, discipline: 1 },
    careerPaths: ['MMA amateur', 'Ligues professionnelles nationales', 'GFL', 'UTC'],
    olympicPath: false,
  },
  {
    id: 'striking-school',
    title: 'École pied-poing',
    shortName: 'Striker',
    description: 'Construire une avance en boxe, kicks, déplacements et gestion de la distance.',
    detail: 'Son striking est déjà dangereux, mais la lutte défensive et le sol seront ses premiers grands chantiers.',
    effects: { technique: 10, athleticism: 6, fightIq: 3, grappling: -4, wrestling: -4, defense: 6, discipline: 1, confidence: 2 },
    careerPaths: ['MMA amateur', 'Ligues professionnelles nationales', 'GFL', 'UTC'],
    olympicPath: false,
  },
  {
    id: 'ground-school',
    title: 'École de sol',
    shortName: 'Grappler',
    description: 'Grandir dans la lutte, le JJB ou le judo pour contrôler, projeter et soumettre.',
    detail: 'Ses projections et son sol sont en avance. Il devra apprendre à entrer en distance et à survivre debout.',
    effects: { grappling: 9, wrestling: 9, athleticism: 4, fightIq: 4, discipline: 2, technique: -5, defense: -3 },
    careerPaths: ['MMA amateur', 'Ligues professionnelles nationales', 'GFL', 'UTC'],
    olympicPath: false,
  },
]

export const origins: ChoiceItem[] = [
  {
    id: 'classic-training',
    title: 'Formation classique',
    description: 'Un apprentissage régulier dans le club local de la discipline choisie.',
    detail: 'Une base saine, encadrée et sans raccourci.',
    effects: { technique: 3, discipline: 3, defense: 1 },
  },
  {
    id: 'pro-child',
    title: 'Fils de sportif professionnel',
    description: 'Un nom connu, des portes déjà ouvertes et une comparaison permanente avec le parent.',
    effects: { technique: 2, discipline: 2, popularity: 4, confidence: -2 },
  },
  {
    id: 'popular-neighborhood',
    title: 'Quartier populaire',
    description: 'Le sport devient très tôt un refuge, un langage commun et une possibilité de s’élever.',
    effects: { resilience: 5, confidence: 2, discipline: -1, popularity: 1 },
  },
  {
    id: 'academic-prodigy',
    title: 'Prodige du sport académique',
    description: 'Repéré très jeune dans les compétitions scolaires et les programmes fédéraux.',
    effects: { technique: 5, athleticism: 3, confidence: 2, composure: -2 },
  },
  {
    id: 'late-reveal',
    title: 'Révélé sur le tard',
    description: 'Longtemps ignoré, il vient seulement de montrer un potentiel que personne n’attendait.',
    effects: { resilience: 5, discipline: 2, confidence: -2, technique: -2 },
  },
]

export const adolescences: ChoiceItem[] = [
  {
    id: 'model-student',
    title: 'L’élève modèle',
    description: 'Ponctuel, organisé et sérieux, il préfère la progression lente aux raccourcis.',
    effects: { discipline: 5, composure: 2, popularity: -2 },
  },
  {
    id: 'obsessive',
    title: 'L’obsédé de compétition',
    description: 'Tout devient un défi. Il travaille plus que les autres, mais vit très mal la défaite.',
    effects: { discipline: 4, confidence: 3, composure: -4 },
  },
  {
    id: 'observer',
    title: 'Le solitaire observateur',
    description: 'Il parle peu, analyse tout et développe seul une compréhension fine des autres.',
    effects: { fightIq: 5, composure: 3, popularity: -4 },
  },
  {
    id: 'rebel',
    title: 'Le rebelle',
    description: 'Il refuse l’autorité, prend des risques et s’est parfois construit dans les confrontations de rue.',
    detail: 'Une personnalité forgée par le conflit, courageuse mais difficile à canaliser hors de la salle.',
    effects: { confidence: 5, resilience: 4, discipline: -5, composure: -1, defense: -2 },
  },
  {
    id: 'natural-leader',
    title: 'Le leader naturel',
    description: 'Il rassemble les autres, attire l’attention et assume spontanément les responsabilités.',
    effects: { confidence: 4, popularity: 4, composure: 1, fightIq: -1 },
  },
  {
    id: 'balanced-life',
    title: 'L’équilibré',
    description: 'Sérieux à l’entraînement sans renoncer aux amis, aux études et à une vie normale.',
    effects: { composure: 3, discipline: 2, resilience: 2 },
  },
]

export const familyEntourages: ChoiceItem[] = [
  {
    id: 'supportive-family',
    title: 'Famille encadrante',
    description: 'Des proches présents se sacrifient pour protéger son équilibre, ses études et ses premiers choix.',
    effects: { composure: 1, discipline: 3, resilience: 3, popularity: -1 },
  },
  {
    id: 'demanding-parent',
    title: 'Parent très exigeant',
    description: 'Chaque résultat est analysé dans une fratrie compétitive où la réussite semble être une obligation.',
    effects: { discipline: 3, technique: 1, athleticism: 1, resilience: 2, confidence: -1, composure: -2 },
  },
  {
    id: 'quiet-family',
    title: 'Famille discrète',
    description: 'Elle soutient son projet sans intervenir dans ses décisions sportives.',
    effects: { confidence: 2, composure: 2, popularity: -2 },
  },
  {
    id: 'neighborhood-circle',
    title: 'La bande du quartier',
    description: 'Ses amis sont devenus sa seconde famille : loyaux, passionnés et parfois envahissants.',
    effects: { confidence: 3, popularity: 3, resilience: 2, discipline: -3 },
  },
]

export function getAmateurStarts(_style: FightingStyle): ChoiceItem[] {
  return [
    {
      id: 'specialist-school',
      title: 'Club MMA axé compétition',
      description: 'Une académie privée exigeante, des spécialistes, des installations modernes et beaucoup de sparring.',
      detail: 'La progression sportive sera solide et rapide, mais la concurrence interne maintiendra une forte pression.',
      effects: { technique: 4, grappling: 2, discipline: 3, athleticism: 2, popularity: 1, resilience: -2, confidence: -1 },
    },
    {
      id: 'mma-mentor',
      title: 'Coach mentor',
      description: 'Un ancien professionnel suit personnellement son développement de jeune fighter.',
      detail: 'Les détails tactiques progresseront vite, mais le coach refusera de brûler les étapes.',
      effects: { fightIq: 5, technique: 2, defense: 3, popularity: -1 },
    },
    {
      id: 'national-school',
      title: 'Pôle sport-études MMA',
      description: 'Entraînement, études, récupération et compétitions suivent un cadre très strict.',
      detail: 'Un environnement idéal pour construire lentement un athlète complet.',
      effects: { discipline: 6, athleticism: 4, fightIq: 2, confidence: -2 },
    },
    {
      id: 'neighborhood-club',
      title: 'Petit club de quartier',
      description: 'Peu de moyens, une salle usée, mais une communauté qui refuse d’abandonner les siens.',
      detail: 'La progression sera lente et rude, avec la possibilité de créer une histoire inattendue.',
      effects: { resilience: 6, composure: 2, popularity: 2, technique: -2 },
    },
  ]
}

const rareTraits: RareTrait[] = [
  {
    id: 'young-prodigy',
    title: 'Jeune prodige',
    rarity: 'Extrêmement rare',
    description: 'Il comprend et reproduit les techniques à une vitesse exceptionnelle.',
    effects: { technique: 10, fightIq: 7, confidence: 2 },
  },
  {
    id: 'athletic-monster',
    title: 'Monstre athlétique',
    rarity: 'Extrêmement rare',
    description: 'Vitesse, explosivité et récupération semblent dépasser les standards humains.',
    effects: { athleticism: 15, resilience: 4 },
  },
  {
    id: 'tactical-genius',
    title: 'Génie tactique',
    rarity: 'Extrêmement rare',
    description: 'Il lit le combat plusieurs échanges à l’avance.',
    effects: { fightIq: 15, composure: 5 },
  },
  {
    id: 'fighter-instinct',
    title: 'Instinct de combattant',
    rarity: 'Rare',
    description: 'Il ressent naturellement le danger et les moments où attaquer.',
    effects: { fightIq: 6, defense: 5, composure: 2 },
  },
  {
    id: 'iron-mind',
    title: 'Mental d’acier',
    rarity: 'Rare',
    description: 'La peur, la pression et les revers ont peu de prise sur lui.',
    effects: { composure: 7, resilience: 6 },
  },
  {
    id: 'natural-power',
    title: 'Puissance naturelle',
    rarity: 'Rare',
    description: 'Chaque mouvement produit une force inhabituelle.',
    effects: { athleticism: 8, confidence: 3 },
  },
]

const generationalTrait: RareTrait = {
  id: 'generational',
  title: 'Phénomène générationnel',
  rarity: 'Légendaire',
  description: 'Une combinaison presque introuvable de talent, d’intelligence et d’athlétisme.',
  effects: { technique: 10, athleticism: 12, fightIq: 12, composure: 5 },
}

const baseTraits: TraitScores = {
  technique: 50,
  athleticism: 50,
  fightIq: 50,
  grappling: 50,
  wrestling: 50,
  defense: 50,
  discipline: 50,
  composure: 50,
  resilience: 50,
  confidence: 50,
  popularity: 50,
  notoriety: 5,
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(random() * items.length)]
}

function rollRareTrait(): RareTrait | null {
  const roll = random()

  if (roll < 0.001) {
    return generationalTrait
  }

  if (roll < 0.011) {
    return randomItem(rareTraits.filter((trait) => trait.rarity === 'Extrêmement rare'))
  }

  if (roll < 0.041) {
    return randomItem(rareTraits.filter((trait) => trait.rarity === 'Rare'))
  }

  return null
}

export function generateFighterName(country: Country) {
  return {
    firstName: randomItem(country.firstNames),
    lastName: randomItem(country.lastNames),
  }
}

export function generateIdentity(country: Country): FighterIdentity {
  const fighterName = generateFighterName(country)
  return {
    ...fighterName,
    city: randomItem(country.cities),
    age: 16,
    rareTrait: rollRareTrait(),
  }
}

export function calculateTraits(items: Array<ChoiceItem | RareTrait | null>): TraitScores {
  const scores = { ...baseTraits }

  for (const item of items) {
    if (!item) continue

    for (const [trait, value] of Object.entries(item.effects)) {
      const key = trait as TraitKey
      scores[key] += value ?? 0
    }
  }

  for (const key of Object.keys(scores) as TraitKey[]) {
    scores[key] = Math.max(key === 'notoriety' ? 0 : 25, Math.min(85, scores[key]))
  }

  return scores
}
import { random } from './random'
