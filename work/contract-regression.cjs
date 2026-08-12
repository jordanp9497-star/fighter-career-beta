// src/careerData.ts
function narrativeSignature(event) {
  return `${event.title} ${event.prompt}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\d[\d\s.,]*[€$]?/g, "#").replace(/[^a-z#]+/g, " ").replace(/\s+/g, " ").trim();
}
function dedupeCareerEvents(events) {
  const seenNarratives = /* @__PURE__ */ new Set();
  return events.filter((event) => {
    if (/fight|combat|camp|prep|competition|championship|short-notice|regional-championship/i.test(event.id)) return true;
    const signature = narrativeSignature(event);
    if (seenNarratives.has(signature)) return false;
    seenNarratives.add(signature);
    return true;
  });
}

// src/random.ts
var seed = Date.now() >>> 0;
var state = seed;
function createCareerSeed() {
  const entropy = `${Date.now()}-${performance.now()}-${Math.random()}`;
  let hash = 2166136261;
  for (let index = 0; index < entropy.length; index += 1) {
    hash ^= entropy.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function initializeRandom(nextSeed = createCareerSeed()) {
  seed = nextSeed >>> 0;
  state = seed;
  return seed;
}
function random() {
  state = state + 1831565813 >>> 0;
  let mixed = state;
  mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
  mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
  return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
}

// src/gameData.ts
var baseCountries = [
  {
    id: "france",
    title: "France",
    flag: "\u{1F1EB}\u{1F1F7}",
    description: "Une formation polyvalente, technique et structur\xE9e.",
    effects: { technique: 3, defense: 2, discipline: 1 },
    firstNames: ["Ilyes", "Mathis", "Nolan", "Amine", "Enzo", "Malik"],
    lastNames: ["Benali", "Morel", "Diallo", "Lef\xE8vre", "Martinez", "Traor\xE9"],
    cities: ["Paris", "Marseille", "Lyon", "Toulouse", "Roubaix"]
  },
  {
    id: "usa",
    title: "\xC9tats-Unis",
    flag: "\u{1F1FA}\u{1F1F8}",
    description: "Des infrastructures puissantes et une culture de la promotion.",
    effects: { athleticism: 3, confidence: 2, popularity: 3, discipline: -1 },
    firstNames: ["Jason", "Marcus", "Darius", "Ethan", "Malcolm", "Andre"],
    lastNames: ["Creed", "Walker", "Brooks", "Hayes", "Coleman", "Reed"],
    cities: ["Orlando", "Detroit", "Philadelphia", "Houston", "Las Vegas"]
  },
  {
    id: "brazil",
    title: "Br\xE9sil",
    flag: "\u{1F1E7}\u{1F1F7}",
    description: "Cr\xE9ativit\xE9, combat au sol et capacit\xE9 \xE0 survivre aux moments difficiles.",
    effects: { technique: 3, resilience: 3, fightIq: 1, discipline: -1 },
    firstNames: ["Jo\xE3o", "Rafael", "Lucas", "Thiago", "Caio", "Matheus"],
    lastNames: ["Silva", "Oliveira", "Santos", "Pereira", "Costa", "Almeida"],
    cities: ["S\xE3o Paulo", "Rio de Janeiro", "Salvador", "Curitiba", "Manaus"]
  },
  {
    id: "thailand",
    title: "Tha\xEFlande",
    flag: "\u{1F1F9}\u{1F1ED}",
    description: "Une \xE9cole exigeante fond\xE9e sur le striking, le rythme et la r\xE9p\xE9tition.",
    effects: { athleticism: 3, discipline: 3, technique: 2, defense: -1 },
    firstNames: ["Aran", "Kiet", "Niran", "Somchai", "Anurak", "Chai"],
    lastNames: ["Srisuk", "Kittichai", "Rattanakorn", "Boonmee", "Saelim", "Prasert"],
    cities: ["Bangkok", "Chiang Mai", "Pattaya", "Phuket", "Nakhon Ratchasima"]
  },
  {
    id: "japan",
    title: "Japon",
    flag: "\u{1F1EF}\u{1F1F5}",
    description: "Pr\xE9cision, ma\xEEtrise de soi et respect profond de la technique.",
    effects: { technique: 3, fightIq: 2, discipline: 3, popularity: -1 },
    firstNames: ["Ren", "Haruto", "Kaito", "Daiki", "Riku", "Sota"],
    lastNames: ["Tanaka", "Sato", "Nakamura", "Kobayashi", "Ito", "Yamamoto"],
    cities: ["Tokyo", "Osaka", "Yokohama", "Fukuoka", "Sapporo"]
  },
  {
    id: "mexico",
    title: "Mexique",
    flag: "\u{1F1F2}\u{1F1FD}",
    description: "Une tradition de boxe, de courage et de combats spectaculaires.",
    effects: { athleticism: 2, resilience: 4, popularity: 2, defense: -1 },
    firstNames: ["Santiago", "Diego", "Emiliano", "Mateo", "Javier", "Ra\xFAl"],
    lastNames: ["Ram\xEDrez", "Hern\xE1ndez", "Morales", "Cruz", "Vargas", "Mendoza"],
    cities: ["Mexico", "Guadalajara", "Tijuana", "Monterrey", "Canc\xFAn"]
  },
  {
    id: "uk",
    title: "Royaume-Uni",
    flag: "\u{1F1EC}\u{1F1E7}",
    description: "Du striking, de la confiance et une exposition m\xE9diatique pr\xE9coce.",
    effects: { athleticism: 2, confidence: 3, popularity: 2, composure: -1 },
    firstNames: ["Liam", "Callum", "Jayden", "Lewis", "Mason", "Reece"],
    lastNames: ["Bennett", "Foster", "Walsh", "Campbell", "Turner", "Clarke"],
    cities: ["Londres", "Manchester", "Liverpool", "Birmingham", "Glasgow"]
  },
  {
    id: "germany",
    title: "Allemagne",
    flag: "\u{1F1E9}\u{1F1EA}",
    description: "Des clubs structur\xE9s, une pr\xE9paration m\xE9thodique et un solide circuit amateur.",
    effects: { discipline: 3, athleticism: 2, defense: 2, popularity: -1 },
    firstNames: ["Leon", "Felix", "Lukas", "Emir", "Jonas", "David"],
    lastNames: ["Schneider", "Weber", "Hoffmann", "Kaya", "Wagner", "Becker"],
    cities: ["Berlin", "Hambourg", "Munich", "Cologne", "Francfort"]
  },
  {
    id: "spain",
    title: "Espagne",
    flag: "\u{1F1EA}\u{1F1F8}",
    description: "Une sc\xE8ne en d\xE9veloppement port\xE9e par la mobilit\xE9, la technique et le caract\xE8re.",
    effects: { technique: 3, confidence: 2, composure: 1, popularity: -1 },
    firstNames: ["Alejandro", "Hugo", "Sergio", "Adri\xE1n", "Iker", "Nicol\xE1s"],
    lastNames: ["Garc\xEDa", "Navarro", "Romero", "Torres", "Vega", "Moreno"],
    cities: ["Madrid", "Barcelone", "Valence", "S\xE9ville", "Bilbao"]
  },
  {
    id: "italy",
    title: "Italie",
    flag: "\u{1F1EE}\u{1F1F9}",
    description: "Des \xE9coles techniques, une forte identit\xE9 locale et une progression par les clubs.",
    effects: { technique: 3, defense: 2, confidence: 1, discipline: 1 },
    firstNames: ["Lorenzo", "Matteo", "Alessio", "Marco", "Davide", "Samuele"],
    lastNames: ["Romano", "Ricci", "Conti", "Esposito", "Moretti", "Rinaldi"],
    cities: ["Rome", "Milan", "Naples", "Turin", "Bologne"]
  },
  {
    id: "netherlands",
    title: "Pays-Bas",
    flag: "\u{1F1F3}\u{1F1F1}",
    description: "Une culture du pied-poing, de l\u2019intensit\xE9 et des salles tr\xE8s comp\xE9titives.",
    effects: { athleticism: 3, technique: 3, confidence: 2, composure: -1 },
    firstNames: ["Daan", "Sem", "Jesse", "Milan", "Rayan", "Noah"],
    lastNames: ["De Vries", "Van Dijk", "Smit", "Bakker", "Visser", "Meijer"],
    cities: ["Amsterdam", "Rotterdam", "Utrecht", "Eindhoven", "La Haye"]
  },
  {
    id: "portugal",
    title: "Portugal",
    flag: "\u{1F1F5}\u{1F1F9}",
    description: "Un circuit plus discret o\xF9 la d\xE9termination et la mobilit\xE9 internationale comptent beaucoup.",
    effects: { resilience: 3, technique: 2, discipline: 2, popularity: -1 },
    firstNames: ["Tiago", "Diogo", "Gon\xE7alo", "R\xFAben", "Afonso", "Miguel"],
    lastNames: ["Ferreira", "Correia", "Mendes", "Pereira", "Costa", "Carvalho"],
    cities: ["Lisbonne", "Porto", "Braga", "Coimbra", "Faro"]
  },
  {
    id: "belgium",
    title: "Belgique",
    flag: "\u{1F1E7}\u{1F1EA}",
    description: "Un petit territoire connect\xE9 aux sc\xE8nes fran\xE7aise, n\xE9erlandaise et allemande.",
    effects: { fightIq: 2, technique: 2, composure: 2, popularity: -1 },
    firstNames: ["Arthur", "Noah", "Yanis", "Louis", "Milan", "Nassim"],
    lastNames: ["Dubois", "Peeters", "Lambert", "Jacobs", "Maes", "A\xEFt Ali"],
    cities: ["Bruxelles", "Anvers", "Li\xE8ge", "Gand", "Charleroi"]
  },
  {
    id: "ireland",
    title: "Irlande",
    flag: "\u{1F1EE}\u{1F1EA}",
    description: "Des clubs soud\xE9s, une culture de la boxe et un public passionn\xE9.",
    effects: { confidence: 3, resilience: 2, popularity: 2, defense: -1 },
    firstNames: ["Cian", "Sean", "Conor", "Liam", "Ois\xEDn", "Darragh"],
    lastNames: ["Murphy", "Kelly", "Byrne", "Doyle", "Walsh", "O\u2019Connor"],
    cities: ["Dublin", "Cork", "Galway", "Limerick", "Waterford"]
  },
  {
    id: "poland",
    title: "Pologne",
    flag: "\u{1F1F5}\u{1F1F1}",
    description: "Une pr\xE9paration physique dure et une sc\xE8ne r\xE9gionale particuli\xE8rement comp\xE9titive.",
    effects: { athleticism: 3, resilience: 3, discipline: 2, popularity: -1 },
    firstNames: ["Jakub", "Kacper", "Micha\u0142", "Bartosz", "Mateusz", "Filip"],
    lastNames: ["Kowalski", "Nowak", "W\xF3jcik", "Mazur", "Krawczyk", "Zieli\u0144ski"],
    cities: ["Varsovie", "Cracovie", "\u0141\xF3d\u017A", "Wroc\u0142aw", "Gda\u0144sk"]
  },
  {
    id: "croatia",
    title: "Croatie",
    flag: "\u{1F1ED}\u{1F1F7}",
    description: "Un vivier r\xE9duit mais ambitieux, tourn\xE9 rapidement vers les comp\xE9titions \xE9trang\xE8res.",
    effects: { resilience: 3, athleticism: 2, confidence: 2, popularity: -1 },
    firstNames: ["Luka", "Ivan", "Marko", "Ante", "Filip", "Matej"],
    lastNames: ["Kova\u010D", "Horvat", "Babi\u0107", "Mari\u0107", "Juri\u0107", "Novak"],
    cities: ["Zagreb", "Split", "Rijeka", "Osijek", "Zadar"]
  },
  {
    id: "switzerland",
    title: "Suisse",
    flag: "\u{1F1E8}\u{1F1ED}",
    description: "D\u2019excellentes infrastructures, mais un co\xFBt \xE9lev\xE9 et un circuit national limit\xE9.",
    effects: { discipline: 3, composure: 2, technique: 2, resilience: -1 },
    firstNames: ["Luca", "Noah", "Nils", "Julien", "Leandro", "Yanis"],
    lastNames: ["M\xFCller", "Rossi", "Favre", "Meier", "Perrenoud", "Schmid"],
    cities: ["Zurich", "Gen\xE8ve", "Lausanne", "B\xE2le", "Berne"]
  },
  {
    id: "china",
    title: "Chine",
    flag: "\u{1F1E8}\u{1F1F3}",
    description: "Des \xE9coles sportives exigeantes et une sc\xE8ne professionnelle en pleine expansion.",
    effects: { discipline: 4, athleticism: 2, technique: 2, confidence: -1 },
    firstNames: ["Wei", "Jun", "Hao", "Tao", "Jian", "Lei"],
    lastNames: ["Zhang", "Li", "Wang", "Chen", "Liu", "Yang"],
    cities: ["P\xE9kin", "Shanghai", "Chengdu", "Guangzhou", "Wuhan"]
  },
  {
    id: "russia",
    title: "Russie",
    flag: "\u{1F1F7}\u{1F1FA}",
    description: "Une base physique robuste, de la lutte et une discipline rigoureuse.",
    effects: { athleticism: 4, discipline: 3, resilience: 2, popularity: -2 },
    firstNames: ["Magomed", "Islam", "Khamzat", "Arman", "Timur", "Rustam"],
    lastNames: ["Nurmadov", "Magomedov", "Karimov", "Isaev", "Suleimanov", "Aliev"],
    cities: ["Makhatchkala, Daghestan", "Moscou", "Vladikavkaz", "Kazan", "Grozny"]
  },
  {
    id: "morocco",
    title: "Maroc",
    flag: "\u{1F1F2}\u{1F1E6}",
    description: "Une culture de kick-boxing port\xE9e par la d\xE9termination et le mental.",
    effects: { technique: 2, resilience: 3, discipline: 2, popularity: -1 },
    firstNames: ["Yassine", "Sofiane", "Anas", "Mehdi", "Rayan", "Ilyas"],
    lastNames: ["El Amrani", "Bennani", "Alaoui", "Ziani", "Mansouri", "Idrissi"],
    cities: ["Casablanca", "Rabat", "Marrakech", "Agadir", "Tanger"]
  },
  {
    id: "algeria",
    title: "Alg\xE9rie",
    flag: "\u{1F1E9}\u{1F1FF}",
    description: "Une culture de boxe, de judo et de sports de combat port\xE9e par la rigueur et la diaspora.",
    effects: { resilience: 3, discipline: 2, technique: 2, popularity: -1 },
    firstNames: ["Yacine", "Riyad", "Nabil", "Amine", "Sofiane", "Ilyes"],
    lastNames: ["Bensalem", "Boumediene", "Mansouri", "Khelifi", "A\xEFt Ahmed", "Belkacem"],
    cities: ["Alger", "Oran", "Constantine", "Tizi Ouzou", "Annaba", "B\xE9ja\xEFa"]
  }
];
var additionalCountryNames = {
  france: {
    firstNames: ["Adam", "Youssef", "Kylian", "Romain", "Th\xE9o", "Mehdi", "Nassim", "Alexis", "Moussa", "Samir"],
    lastNames: ["Bernard", "Petit", "Robert", "Richard", "Durand", "Khelifi", "Bouzid", "Camara", "Mendy", "Fontaine"]
  },
  usa: {
    firstNames: ["Michael", "Devin", "Jamal", "Tyler", "Brandon", "Terrence", "Isaiah", "Jordan", "Cameron", "Xavier"],
    lastNames: ["Johnson", "Williams", "Davis", "Miller", "Wilson", "Anderson", "Jackson", "Thompson", "Robinson", "Mitchell"]
  },
  brazil: {
    firstNames: ["Gabriel", "Guilherme", "Vin\xEDcius", "Bruno", "Felipe", "Renan", "Leandro", "Andr\xE9", "Murilo", "Vitor"],
    lastNames: ["Souza", "Rodrigues", "Ferreira", "Gomes", "Martins", "Rocha", "Barbosa", "Nascimento", "Carvalho", "Ribeiro"]
  },
  thailand: {
    firstNames: ["Nattapong", "Sakchai", "Preecha", "Thanawat", "Kritsada", "Narong", "Phichai", "Wichai", "Sompong", "Teerapat"],
    lastNames: ["Chaiyaporn", "Thongchai", "Kongkaew", "Wongsawat", "Kaewsamrit", "Sitthichai", "Jitmuangnon", "Yodsaenklai", "Suwannarat", "Chantarangsu"]
  },
  japan: {
    firstNames: ["Takumi", "Yuto", "Ryota", "Shota", "Kazuki", "Hayato", "Naoki", "Takeru", "Masato", "Yusei"],
    lastNames: ["Takahashi", "Watanabe", "Suzuki", "Kato", "Yoshida", "Yamada", "Matsumoto", "Inoue", "Kimura", "Hayashi"]
  },
  mexico: {
    firstNames: ["Carlos", "Luis", "Miguel", "Fernando", "\xC1ngel", "Ricardo", "Eduardo", "Jos\xE9", "Mauricio", "Cristian"],
    lastNames: ["Gonz\xE1lez", "L\xF3pez", "Mart\xEDnez", "S\xE1nchez", "Flores", "Rojas", "Castillo", "Guerrero", "Ortiz", "\xC1lvarez"]
  },
  uk: {
    firstNames: ["Jack", "Oliver", "Harry", "Alfie", "Connor", "Nathan", "Jamie", "Kieran", "Rhys", "Jordan"],
    lastNames: ["Smith", "Jones", "Taylor", "Brown", "Wilson", "Evans", "Hughes", "Morgan", "Cooper", "Harris"]
  },
  germany: {
    firstNames: ["Maximilian", "Niklas", "Moritz", "Tobias", "Julian", "Florian", "Sebastian", "Marcel", "Kerem", "Dennis"],
    lastNames: ["M\xFCller", "Schmidt", "Fischer", "Meyer", "Schulz", "Koch", "Bauer", "Richter", "Klein", "Wolf"]
  },
  spain: {
    firstNames: ["Pablo", "\xC1lvaro", "Jorge", "Mario", "Daniel", "Marcos", "Iv\xE1n", "Rub\xE9n", "\xC1lex", "\xD3scar"],
    lastNames: ["Fern\xE1ndez", "Rodr\xEDguez", "L\xF3pez", "S\xE1nchez", "Mart\xEDn", "Jim\xE9nez", "Ruiz", "D\xEDaz", "Castro", "Ortega"]
  },
  italy: {
    firstNames: ["Francesco", "Andrea", "Federico", "Gabriele", "Simone", "Niccol\xF2", "Emanuele", "Riccardo", "Antonio", "Giovanni"],
    lastNames: ["Rossi", "Bianchi", "Ferrari", "Marino", "Greco", "Lombardi", "Gallo", "De Luca", "Mancini", "Giordano"]
  },
  netherlands: {
    firstNames: ["Luuk", "Bram", "Thijs", "Joris", "Sven", "Timo", "Mats", "Wout", "Ruben", "Jens"],
    lastNames: ["De Jong", "Jansen", "Van den Berg", "De Boer", "Mulder", "Bos", "Vos", "Dekker", "Dijkstra", "Van Leeuwen"]
  },
  portugal: {
    firstNames: ["Jo\xE3o", "Pedro", "Andr\xE9", "Bernardo", "Tom\xE1s", "Duarte", "Ricardo", "Nuno", "Bruno", "Rui"],
    lastNames: ["Silva", "Santos", "Oliveira", "Rodrigues", "Sousa", "Gomes", "Martins", "Lopes", "Marques", "Monteiro"]
  },
  belgium: {
    firstNames: ["Jules", "Victor", "Baptiste", "Maxime", "Simon", "Thomas", "Wout", "Dries", "Brecht", "Ayoub"],
    lastNames: ["Van den Berg", "Vermeulen", "Willems", "Vandamme", "Claes", "Goossens", "De Smet", "Leclercq", "Renard", "Simon"]
  },
  ireland: {
    firstNames: ["Patrick", "Ronan", "Eoin", "Fionn", "Niall", "Declan", "Ciar\xE1n", "Cathal", "Shane", "Aidan"],
    lastNames: ["Ryan", "Brennan", "McCarthy", "Gallagher", "Fitzgerald", "Nolan", "Dunne", "Murray", "Quinn", "Connolly"]
  },
  poland: {
    firstNames: ["Piotr", "Pawe\u0142", "Tomasz", "Marcin", "Krzysztof", "Dawid", "Szymon", "Patryk", "Miko\u0142aj", "Wojciech"],
    lastNames: ["Wi\u015Bniewski", "Kami\u0144ski", "Lewandowski", "D\u0105browski", "Szyma\u0144ski", "Wo\u017Aniak", "Koz\u0142owski", "Jankowski", "Witkowski", "Pawlak"]
  },
  croatia: {
    firstNames: ["Nikola", "Josip", "Dario", "Domagoj", "Marin", "Stipe", "Tomislav", "Borna", "Lovro", "Duje"],
    lastNames: ["Kne\u017Eevi\u0107", "Pavlovi\u0107", "Bo\u017Ei\u0107", "Grgi\u0107", "Peri\u0107", "Radi\u0107", "\u0160ari\u0107", "Tomi\u0107", "Vukovi\u0107", "Mati\u0107"]
  },
  switzerland: {
    firstNames: ["Fabian", "Matthias", "Sandro", "Dominik", "Rapha\xEBl", "Lo\xEFc", "Marco", "Nico", "Silvan", "Valentin"],
    lastNames: ["Keller", "Gerber", "Steiner", "Brunner", "Baumann", "Frei", "Lehmann", "B\xFChler", "Kunz", "Aubert"]
  },
  china: {
    firstNames: ["Ming", "Long", "Peng", "Bo", "Kai", "Qiang", "Chao", "Feng", "Xiang", "Zhi"],
    lastNames: ["Huang", "Zhao", "Wu", "Zhou", "Xu", "Sun", "Ma", "Zhu", "Hu", "Guo"]
  },
  russia: {
    firstNames: ["Aleksandr", "Dmitri", "Sergei", "Mikhail", "Viktor", "Khabib", "Abdul", "Mansur", "Shamil", "Vadim"],
    lastNames: ["Petrov", "Volkov", "Sokolov", "Popov", "Kuznetsov", "Makhachev", "Abdullaev", "Gadzhiev", "Kurbanov", "Zubairaev"]
  },
  morocco: {
    firstNames: ["Achraf", "Hamza", "Othmane", "Zakaria", "Bilal", "Ayoub", "Isma\xEBl", "Marouane", "Nabil", "Karim"],
    lastNames: ["Benjelloun", "Tazi", "Berrada", "Chafai", "Ouahbi", "Lahlou", "Naciri", "Boussaid", "Amrabat", "Fassi"]
  },
  algeria: {
    firstNames: ["Anis", "Walid", "Adel", "Mehdi", "Islam", "Karim", "Samir", "Reda", "Nassim", "Lyes"],
    lastNames: ["Brahimi", "Bouzidi", "Cherif", "Dahmani", "Ferhat", "Ghezali", "Haddad", "Mokrani", "Sa\xEFdi", "Zerrouki"]
  }
};
function uniqueNames(names) {
  return [...new Set(names)];
}
var countries = baseCountries.map((country2) => {
  const additions = additionalCountryNames[country2.id];
  if (!additions) return country2;
  return {
    ...country2,
    firstNames: uniqueNames([...country2.firstNames, ...additions.firstNames]),
    lastNames: uniqueNames([...country2.lastNames, ...additions.lastNames])
  };
});
var fightingStyles = [
  {
    id: "mma",
    title: "MMA",
    shortName: "MMA",
    description: "Apprendre tr\xE8s t\xF4t \xE0 relier striking, lutte et soumissions.",
    detail: "Une voie directe vers les grandes organisations internationales, mais une sp\xE9cialisation moins profonde au d\xE9part.",
    effects: { technique: 2, fightIq: 3, grappling: 3, athleticism: 2, discipline: -1 },
    careerPaths: ["Circuit amateur MMA", "Ligues r\xE9gionales", "MMA international"],
    olympicPath: false
  },
  {
    id: "boxing",
    title: "Boxe anglaise",
    shortName: "Boxe",
    description: "Ma\xEEtriser les poings, les d\xE9placements, la garde et le rythme du noble art.",
    detail: "Peut mener vers la boxe olympique, les titres nationaux puis les ceintures mondiales professionnelles.",
    effects: { technique: 4, defense: 4, fightIq: 2, athleticism: -1 },
    careerPaths: ["Boxe amateur", "Parcours olympique", "Circuit professionnel et ceintures mondiales"],
    olympicPath: true
  },
  {
    id: "muay-thai",
    title: "Muay-tha\xEF",
    shortName: "Muay-tha\xEF",
    description: "Forger un striking complet avec poings, jambes, genoux, coudes et clinch.",
    detail: "Peut rester dans les stades et circuits sp\xE9cialis\xE9s ou devenir une base redoutable pour le MMA.",
    effects: { technique: 4, athleticism: 3, discipline: 2, defense: -1 },
    careerPaths: ["Circuits de Muay-tha\xEF", "Titres internationaux de striking", "Transition vers le MMA"],
    olympicPath: false
  },
  {
    id: "kickboxing",
    title: "Pied-poing et kick-boxing",
    shortName: "Pied-poing",
    description: "D\xE9velopper la mobilit\xE9, les combinaisons longues et le contr\xF4le de la distance.",
    detail: "Une base polyvalente pour les circuits de kick-boxing comme pour une future carri\xE8re en MMA.",
    effects: { technique: 3, athleticism: 3, defense: 2, fightIq: 1 },
    careerPaths: ["Kick-boxing amateur", "Circuits internationaux de striking", "Transition vers le MMA"],
    olympicPath: false
  },
  {
    id: "wrestling",
    title: "Lutte",
    shortName: "Lutte",
    description: "Imposer le rythme, contr\xF4ler le corps adverse et gagner chaque position.",
    detail: "Peut viser les comp\xE9titions nationales et olympiques ou construire une base dominante pour le MMA.",
    effects: { athleticism: 5, grappling: 6, discipline: 3, technique: 2, popularity: -1 },
    careerPaths: ["Championnats de lutte", "Parcours olympique", "Transition vers le MMA"],
    olympicPath: true
  },
  {
    id: "bjj",
    title: "Jiu-jitsu br\xE9silien",
    shortName: "JJB",
    description: "Comprendre les positions, les transitions et l\u2019art de soumettre sans frapper.",
    detail: "Peut mener aux grands tournois de grappling avant une transition progressive vers le MMA.",
    effects: { technique: 5, fightIq: 4, grappling: 7, athleticism: -1 },
    careerPaths: ["Comp\xE9titions de JJB", "Grappling international", "Transition vers le MMA"],
    olympicPath: false
  },
  {
    id: "judo",
    title: "Judo",
    shortName: "Judo",
    description: "D\xE9velopper les projections, l\u2019\xE9quilibre et une discipline technique stricte.",
    detail: "Peut conduire jusqu\u2019aux Jeux, aux championnats mondiaux ou servir de passerelle vers le MMA.",
    effects: { technique: 4, fightIq: 3, grappling: 5, discipline: 3, athleticism: 1 },
    careerPaths: ["Championnats de judo", "Parcours olympique", "Transition vers le MMA"],
    olympicPath: true
  },
  {
    id: "taekwondo",
    title: "Taekwondo",
    shortName: "Taekwondo",
    description: "Construire une vitesse de jambe, une pr\xE9cision et une distance exceptionnelles.",
    detail: "Peut viser la sc\xE8ne olympique ou adapter ce style spectaculaire au kick-boxing et au MMA.",
    effects: { athleticism: 4, technique: 3, defense: 2, resilience: -1 },
    careerPaths: ["Championnats de taekwondo", "Parcours olympique", "Transition vers le kick-boxing ou le MMA"],
    olympicPath: true
  }
];
var origins = [
  {
    id: "classic-training",
    title: "Formation classique",
    description: "Un apprentissage r\xE9gulier dans le club local de la discipline choisie.",
    detail: "Une base saine, encadr\xE9e et sans raccourci.",
    effects: { technique: 3, discipline: 3, defense: 1 }
  },
  {
    id: "pro-child",
    title: "Fils de sportif professionnel",
    description: "Un nom connu, des portes d\xE9j\xE0 ouvertes et une comparaison permanente avec le parent.",
    effects: { technique: 2, discipline: 2, popularity: 4, confidence: -2 }
  },
  {
    id: "popular-neighborhood",
    title: "Quartier populaire",
    description: "Le sport devient tr\xE8s t\xF4t un refuge, un langage commun et une possibilit\xE9 de s\u2019\xE9lever.",
    effects: { resilience: 5, confidence: 2, discipline: -1, popularity: 1 }
  },
  {
    id: "academic-prodigy",
    title: "Prodige du sport acad\xE9mique",
    description: "Rep\xE9r\xE9 tr\xE8s jeune dans les comp\xE9titions scolaires et les programmes f\xE9d\xE9raux.",
    effects: { technique: 5, athleticism: 3, confidence: 2, composure: -2 }
  },
  {
    id: "late-reveal",
    title: "R\xE9v\xE9l\xE9 sur le tard",
    description: "Longtemps ignor\xE9, il vient seulement de montrer un potentiel que personne n\u2019attendait.",
    effects: { resilience: 5, discipline: 2, confidence: -2, technique: -2 }
  }
];
var adolescences = [
  {
    id: "model-student",
    title: "L\u2019\xE9l\xE8ve mod\xE8le",
    description: "Ponctuel, organis\xE9 et s\xE9rieux, il pr\xE9f\xE8re la progression lente aux raccourcis.",
    effects: { discipline: 5, composure: 2, popularity: -2 }
  },
  {
    id: "obsessive",
    title: "L\u2019obs\xE9d\xE9 de comp\xE9tition",
    description: "Tout devient un d\xE9fi. Il travaille plus que les autres, mais vit tr\xE8s mal la d\xE9faite.",
    effects: { discipline: 4, confidence: 3, composure: -4 }
  },
  {
    id: "observer",
    title: "Le solitaire observateur",
    description: "Il parle peu, analyse tout et d\xE9veloppe seul une compr\xE9hension fine des autres.",
    effects: { fightIq: 5, composure: 3, popularity: -4 }
  },
  {
    id: "rebel",
    title: "Le rebelle",
    description: "Il refuse l\u2019autorit\xE9, prend des risques et s\u2019est parfois construit dans les confrontations de rue.",
    detail: "Une personnalit\xE9 forg\xE9e par le conflit, courageuse mais difficile \xE0 canaliser hors de la salle.",
    effects: { confidence: 5, resilience: 4, discipline: -5, composure: -1, defense: -2 }
  },
  {
    id: "natural-leader",
    title: "Le leader naturel",
    description: "Il rassemble les autres, attire l\u2019attention et assume spontan\xE9ment les responsabilit\xE9s.",
    effects: { confidence: 4, popularity: 4, composure: 1, fightIq: -1 }
  },
  {
    id: "balanced-life",
    title: "L\u2019\xE9quilibr\xE9",
    description: "S\xE9rieux \xE0 l\u2019entra\xEEnement sans renoncer aux amis, aux \xE9tudes et \xE0 une vie normale.",
    effects: { composure: 3, discipline: 2, resilience: 2 }
  }
];
var familyEntourages = [
  {
    id: "supportive-family",
    title: "Famille encadrante",
    description: "Des proches pr\xE9sents prot\xE8gent son \xE9quilibre, ses \xE9tudes et ses premiers choix.",
    effects: { composure: 3, discipline: 2, resilience: 2, popularity: -1 }
  },
  {
    id: "demanding-parent",
    title: "Parent tr\xE8s exigeant",
    description: "Chaque r\xE9sultat est analys\xE9 et la r\xE9ussite semble parfois \xEAtre une obligation.",
    effects: { discipline: 4, technique: 1, confidence: -3, composure: -2 }
  },
  {
    id: "quiet-family",
    title: "Famille discr\xE8te",
    description: "Elle soutient son projet sans intervenir dans ses d\xE9cisions sportives.",
    effects: { confidence: 2, composure: 2, popularity: -2 }
  },
  {
    id: "competitive-siblings",
    title: "Fratrie comp\xE9titive",
    description: "Les d\xE9fis entre fr\xE8res et s\u0153urs ont construit une envie permanente de se d\xE9passer.",
    effects: { athleticism: 2, resilience: 3, confidence: 2, composure: -1 }
  },
  {
    id: "sacrificing-family",
    title: "Famille qui se sacrifie",
    description: "Chaque d\xE9placement et chaque \xE9quipement repr\xE9sente un effort collectif important.",
    effects: { discipline: 3, resilience: 4, composure: -2 }
  },
  {
    id: "neighborhood-circle",
    title: "La bande du quartier",
    description: "Ses amis sont devenus sa seconde famille : loyaux, passionn\xE9s et parfois envahissants.",
    effects: { confidence: 3, popularity: 3, resilience: 2, discipline: -3 }
  }
];
function getAmateurStarts(style) {
  const olympicDetail = style.olympicPath ? `Une route structur\xE9e vers les championnats nationaux et une \xE9ventuelle s\xE9lection olympique en ${style.shortName}.` : `Une route f\xE9d\xE9rale exigeante vers les championnats nationaux de ${style.shortName}.`;
  return [
    {
      id: "specialist-school",
      title: `\xC9cole sp\xE9cialis\xE9e en ${style.shortName}`,
      description: `Approfondir sa discipline d\u2019origine avant d\u2019envisager toute transition.`,
      detail: `La ma\xEEtrise de ${style.shortName} progressera vite, mais la polyvalence viendra plus tard.`,
      effects: { technique: 6, discipline: 3, fightIq: 2, athleticism: -1 }
    },
    {
      id: "mma-mentor",
      title: "Coach mentor de MMA",
      description: `Un ancien professionnel veut transformer sa base de ${style.shortName} en arsenal complet.`,
      detail: "La transition vers le MMA commence imm\xE9diatement, au prix de r\xE9sultats amateurs parfois irr\xE9guliers.",
      effects: { fightIq: 5, technique: 3, defense: 2, popularity: -1 }
    },
    {
      id: "national-school",
      title: "\xC9cole nationale sport-\xE9tudes",
      description: "Entra\xEEnement, \xE9tudes, suivi m\xE9dical et comp\xE9titions suivent un cadre f\xE9d\xE9ral strict.",
      detail: olympicDetail,
      effects: { discipline: 6, athleticism: 4, technique: 3, confidence: -2 }
    },
    {
      id: "neighborhood-club",
      title: "Petit club de quartier",
      description: "Peu de moyens, une salle us\xE9e, mais une communaut\xE9 qui refuse d\u2019abandonner les siens.",
      detail: "La progression sera lente et rude, avec la possibilit\xE9 de cr\xE9er une histoire inattendue.",
      effects: { resilience: 6, composure: 2, popularity: 2, technique: -2 }
    },
    {
      id: "elite-academy",
      title: "Acad\xE9mie priv\xE9e \xE9lite",
      description: "Des sp\xE9cialistes, des installations modernes et une recherche imm\xE9diate de performance.",
      detail: "Une ascension rapide est possible, mais les r\xE9sultats \xE0 court terme d\xE9cideront de tout.",
      effects: { athleticism: 5, technique: 5, popularity: 2, resilience: -3 }
    },
    {
      id: "independent-gym",
      title: "Salle ind\xE9pendante multidisciplinaire",
      description: "Des profils tr\xE8s diff\xE9rents s\u2019y entra\xEEnent ensemble sans suivre une doctrine unique.",
      detail: "Il pourra tester plusieurs voies avant de choisir entre sp\xE9cialisation et MMA.",
      effects: { fightIq: 4, defense: 3, confidence: 2, discipline: -2 }
    }
  ];
}
var baseTraits = {
  technique: 50,
  athleticism: 50,
  fightIq: 50,
  grappling: 50,
  defense: 50,
  discipline: 50,
  composure: 50,
  resilience: 50,
  confidence: 50,
  popularity: 50,
  notoriety: 5
};
function calculateTraits(items) {
  const scores = { ...baseTraits };
  for (const item of items) {
    if (!item) continue;
    for (const [trait, value] of Object.entries(item.effects)) {
      const key = trait;
      scores[key] += value ?? 0;
    }
  }
  for (const key of Object.keys(scores)) {
    scores[key] = Math.max(key === "notoriety" ? 0 : 25, Math.min(85, scores[key]));
  }
  return scores;
}

// src/careerProgression.ts
var amateurLevels = [
  { id: "local", title: "Circuit amateur local", minimumRating: 0, minimumWinRate: 0, minimumWins: 0, minimumNotoriety: 0 },
  { id: "regional", title: "Comp\xE9titions r\xE9gionales", minimumRating: 52, minimumWinRate: 0.4, minimumWins: 1, minimumNotoriety: 7 },
  { id: "national", title: "Championnat national", minimumRating: 58, minimumWinRate: 0.55, minimumWins: 3, minimumNotoriety: 16 },
  { id: "continental", title: "Circuit continental", minimumRating: 64, minimumWinRate: 0.6, minimumWins: 6, minimumNotoriety: 28 },
  { id: "youth-world", title: "Mondial jeunes", minimumRating: 69, minimumWinRate: 0.65, minimumWins: 9, minimumNotoriety: 40 },
  { id: "world", title: "Championnat du monde", minimumRating: 75, minimumWinRate: 0.68, minimumWins: 13, minimumNotoriety: 58 }
];
var boxingLevels = [
  ...amateurLevels,
  { id: "private-ranking", title: "Classement des ceintures priv\xE9es", minimumRating: 79, minimumWinRate: 0.7, minimumWins: 10, minimumNotoriety: 70 },
  { id: "private-belt", title: "Ceinture internationale", minimumRating: 83, minimumWinRate: 0.74, minimumWins: 13, minimumNotoriety: 82 },
  { id: "world-belt", title: "Championnat mondial professionnel", minimumRating: 87, minimumWinRate: 0.78, minimumWins: 16, minimumNotoriety: 92 }
];
function getWinRate(record) {
  const total = record.wins + record.losses;
  return total === 0 ? 0 : record.wins / total;
}

// src/fightCadence.ts
var annualFightCadence = {
  mma: { adult: 2, prime: 2, veteran: 1 },
  boxing: { adult: 4, prime: 3, veteran: 2 },
  "muay-thai": { adult: 6, prime: 5, veteran: 3 },
  kickboxing: { adult: 4, prime: 4, veteran: 2 },
  bjj: { adult: 4, prime: 4, veteran: 2 },
  wrestling: { adult: 3, prime: 3, veteran: 2 },
  judo: { adult: 3, prime: 3, veteran: 2 },
  taekwondo: { adult: 3, prime: 3, veteran: 2 }
};
var monthNames = ["janvier", "f\xE9vrier", "mars", "avril", "mai", "juin", "juillet", "ao\xFBt", "septembre", "octobre", "novembre", "d\xE9cembre"];
function getAnnualFightCount(styleId, phase) {
  return annualFightCadence[styleId]?.[phase] ?? (phase === "veteran" ? 1 : 2);
}
function getFightMonth(fightIndex, fightCount) {
  if (fightCount <= 1) return "automne";
  const monthIndex = Math.round(2 + fightIndex * (8 / (fightCount - 1)));
  return monthNames[Math.min(monthIndex, monthNames.length - 1)];
}
function getFightTimeCost(fightCount, phase) {
  if (phase === "veteran") return Math.max(1, Math.floor(4 / fightCount));
  if (fightCount >= 4) return 1;
  if (fightCount === 3) return 2;
  return 3;
}
var interFightSituations = [
  {
    category: "M\xE9dias",
    title: "Les micros apr\xE8s le combat",
    prompt: "La presse veut d\xE9j\xE0 une r\xE9action sur ta prochaine affiche. Une phrase forte peut acc\xE9l\xE9rer ta notori\xE9t\xE9, mais elle peut aussi cr\xE9er une pression inutile.",
    choices: [
      { text: "Promettre un combat spectaculaire.", result: "La tension monte.", effects: { confidence: 2, notoriety: 2 }, resources: { morale: 1, reputation: 2 }, tendencies: { media: 2, risk: 1 } },
      { text: "Rester respectueux et remercier le public.", result: "Image ma\xEEtris\xE9e.", effects: { composure: 2, discipline: 1 }, resources: { reputation: 3, family: 1 }, tendencies: { professionalism: 2, discretion: 1 } },
      { text: "Parler uniquement du travail \xE0 effectuer.", result: "Cap maintenu.", effects: { fightIq: 2, discipline: 2 }, resources: { fatigue: -3 }, tendencies: { workEthic: 2, analysis: 1 } }
    ]
  },
  {
    category: "Personnel",
    title: "Une soir\xE9e avec les proches",
    prompt: "Ton entourage te rappelle que la carri\xE8re ne peut pas occuper chaque journ\xE9e. Tu dois choisir comment utiliser cette courte p\xE9riode sans combat.",
    choices: [
      { text: "Couper compl\xE8tement et profiter des proches.", result: "Liens renforc\xE9s.", effects: { composure: 2 }, resources: { family: 6, morale: 5, fatigue: -6 }, tendencies: { familyFirst: 3 } },
      { text: "Partager le repas puis revoir le dernier combat.", result: "\xC9quilibre trouv\xE9.", effects: { fightIq: 2, resilience: 1 }, resources: { family: 3, fatigue: -2 }, tendencies: { analysis: 2, familyFirst: 1 } },
      { text: "D\xE9cliner pour reprendre imm\xE9diatement le travail.", result: "Priorit\xE9 sportive.", effects: { discipline: 3, technique: 1 }, resources: { family: -3, fatigue: 3 }, tendencies: { workEthic: 3, specialization: 1 } }
    ]
  },
  {
    category: "Sant\xE9",
    title: "Le corps envoie un signal",
    prompt: "Quelques douleurs persistent apr\xE8s la derni\xE8re opposition. Rien n\u2019impose un arr\xEAt, mais la mani\xE8re de r\xE9cup\xE9rer p\xE8sera sur la prochaine pr\xE9paration.",
    choices: [
      { text: "Consacrer plusieurs jours \xE0 la r\xE9cup\xE9ration.", result: "Corps repos\xE9.", effects: { athleticism: 1 }, resources: { health: 5, fatigue: -9, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: "Reprendre doucement avec un travail technique.", result: "Reprise contr\xF4l\xE9e.", effects: { technique: 2, defense: 1 }, resources: { health: 2, fatigue: -4 }, tendencies: { analysis: 1, professionalism: 1 } },
      { text: "Ignorer les g\xEAnes et conserver le rythme.", result: "Rythme conserv\xE9.", effects: { resilience: 2, discipline: 1 }, resources: { health: -3, fatigue: 4 }, tendencies: { toughness: 2, risk: 1 } }
    ]
  },
  {
    category: "Sport",
    title: "La vid\xE9o r\xE9v\xE8le une faille",
    prompt: "Le staff a isol\xE9 une faiblesse r\xE9currente dans ton dernier combat. La corriger demande de modifier une partie de tes automatismes.",
    choices: [
      { text: "Reconstruire le geste depuis les fondamentaux.", result: "Base corrig\xE9e.", effects: { technique: 3, discipline: 1 }, resources: { fatigue: 3 }, tendencies: { workEthic: 2, specialization: 1 } },
      { text: "Pr\xE9parer une r\xE9ponse tactique sp\xE9cifique.", result: "Solution trouv\xE9e.", effects: { fightIq: 3, defense: 1 }, resources: { fatigue: 2 }, tendencies: { analysis: 3 } },
      { text: "Conserver ton identit\xE9 et renforcer ton point fort.", result: "Identit\xE9 assum\xE9e.", effects: { confidence: 2, athleticism: 1 }, resources: { fatigue: 3 }, tendencies: { specialization: 2, risk: 1 } }
    ]
  },
  {
    category: "M\xE9dias",
    title: "Une invitation publique",
    prompt: "Une \xE9mission locale te propose une courte apparition. Elle ne change pas ton niveau sportif, mais peut modifier la mani\xE8re dont le public te per\xE7oit.",
    choices: [
      { text: "Accepter et montrer une personnalit\xE9 naturelle.", result: "Public conquis.", effects: { confidence: 2, notoriety: 2 }, resources: { reputation: 3, morale: 2 }, tendencies: { media: 2 } },
      { text: "Accepter avec un discours tr\xE8s pr\xE9par\xE9.", result: "Message pr\xE9cis.", effects: { composure: 2, fightIq: 1 }, resources: { reputation: 2 }, tendencies: { professionalism: 2, analysis: 1 } },
      { text: "Refuser pour prot\xE9ger ta pr\xE9paration.", result: "Calme pr\xE9serv\xE9.", effects: { discipline: 2 }, resources: { fatigue: -3, morale: 1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    category: "Sport",
    title: "Un partenaire inhabituel",
    prompt: "Un combattant au profil tr\xE8s diff\xE9rent passe quelques jours dans la salle. Travailler avec lui peut \xE9largir ton jeu ou perturber tes rep\xE8res.",
    choices: [
      { text: "Multiplier les \xE9changes pour comprendre son style.", result: "Nouveaux rep\xE8res.", effects: { fightIq: 2, technique: 2 }, resources: { fatigue: 4 }, tendencies: { versatility: 2, analysis: 1 } },
      { text: "Tester uniquement les situations utiles.", result: "Travail cibl\xE9.", effects: { technique: 2, defense: 1 }, resources: { fatigue: 2 }, tendencies: { professionalism: 2 } },
      { text: "Rester avec tes partenaires habituels.", result: "Routine solide.", effects: { discipline: 2, confidence: 1 }, resources: { fatigue: 1 }, tendencies: { specialization: 2 } }
    ]
  },
  {
    category: "M\xE9dias",
    title: "Une photo avec un jeune fan",
    prompt: "\xC0 la sortie de la salle, un jeune supporter attend depuis longtemps avec un gant \xE0 faire signer. Ton \xE9quipe te rappelle que la journ\xE9e est d\xE9j\xE0 charg\xE9e.",
    choices: [
      { text: "Prendre quelques minutes et discuter avec lui.", result: "Souvenir inoubliable.", effects: { composure: 1, notoriety: 1 }, resources: { reputation: 4, morale: 3, fatigue: 1 }, tendencies: { media: 1, professionalism: 1 } },
      { text: "Signer rapidement avant de repartir.", result: "Geste appr\xE9ci\xE9.", effects: { discipline: 1 }, resources: { reputation: 2 }, tendencies: { professionalism: 1 } },
      { text: "Demander au staff de lui offrir une place au prochain combat.", result: "Lien renforc\xE9.", effects: { confidence: 1, notoriety: 2 }, resources: { money: -80, reputation: 5, morale: 2 }, tendencies: { media: 2 } }
    ]
  },
  {
    category: "Personnel",
    title: "Un anniversaire manqu\xE9",
    prompt: "Une date importante pour ta famille tombe pendant une semaine de pr\xE9paration. Personne ne veut te d\xE9tourner du sport, mais ton absence commence \xE0 peser.",
    choices: [
      { text: "Lib\xE9rer la soir\xE9e et rejoindre tes proches.", result: "Pr\xE9sence remarqu\xE9e.", effects: { composure: 2 }, resources: { family: 7, morale: 4, fatigue: -2 }, tendencies: { familyFirst: 3 } },
      { text: "Organiser un appel apr\xE8s l\u2019entra\xEEnement.", result: "Effort compris.", effects: { discipline: 1 }, resources: { family: 3, morale: 1 }, tendencies: { familyFirst: 1, professionalism: 1 } },
      { text: "Rester totalement concentr\xE9 sur la pr\xE9paration.", result: "Distance install\xE9e.", effects: { discipline: 3, technique: 1 }, resources: { family: -5, morale: -2 }, tendencies: { specialization: 2, workEthic: 1 } }
    ]
  },
  {
    category: "Finances",
    title: "Le premier vrai budget",
    prompt: "Les revenus progressent, mais les d\xE9placements, le staff et les imp\xF4ts absorbent une part importante de chaque bourse. Il faut commencer \xE0 structurer ton argent.",
    phases: ["adult", "prime"],
    choices: [
      { text: "Mettre une part de c\xF4t\xE9 sans frais suppl\xE9mentaires.", result: "R\xE9serve constitu\xE9e.", effects: { discipline: 2 }, resources: { morale: 1 }, tendencies: { professionalism: 2 } },
      { text: "Payer un comptable sp\xE9cialis\xE9 dans le sport.", result: "Comptes s\xE9curis\xE9s.", effects: { fightIq: 1, composure: 2 }, resources: { money: -600, reputation: 1 }, tendencies: { analysis: 2, professionalism: 2 } },
      { text: "Profiter imm\xE9diatement de cette nouvelle libert\xE9.", result: "Plaisir imm\xE9diat.", effects: { confidence: 2 }, resources: { money: -900, morale: 5 }, tendencies: { risk: 2 } }
    ]
  },
  {
    category: "M\xE9dias",
    title: "Une s\xE9quence devient virale",
    prompt: "Un extrait de ton dernier combat circule massivement. Les internautes discutent autant de ton attitude que de ta performance.",
    choices: [
      { text: "Publier une analyse technique de la s\xE9quence.", result: "Cr\xE9dibilit\xE9 renforc\xE9e.", effects: { fightIq: 2, notoriety: 2 }, resources: { reputation: 3 }, tendencies: { analysis: 2, media: 1 } },
      { text: "R\xE9pondre avec humour aux commentaires.", result: "Capital sympathie.", effects: { confidence: 2, notoriety: 2 }, resources: { morale: 2, reputation: 2 }, tendencies: { media: 2 } },
      { text: "Ne rien publier et laisser les images parler.", result: "Myst\xE8re entretenu.", effects: { composure: 2, notoriety: 1 }, resources: { reputation: 1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    category: "Sport",
    title: "Le sparring d\xE9rape",
    prompt: "Un partenaire transforme une s\xE9ance contr\xF4l\xE9e en affrontement personnel. R\xE9pondre \xE0 son intensit\xE9 peut rassurer la salle, mais aussi compromettre la suite.",
    choices: [
      { text: "Ralentir et rappeler clairement le cadre.", result: "S\xE9ance ma\xEEtris\xE9e.", effects: { composure: 3, defense: 1 }, resources: { health: 2, fatigue: -2 }, tendencies: { professionalism: 2 } },
      { text: "R\xE9pondre avec fermet\xE9 sans chercher \xE0 le blesser.", result: "Respect conserv\xE9.", effects: { resilience: 2, technique: 1 }, resources: { fatigue: 3 }, tendencies: { toughness: 1, professionalism: 1 } },
      { text: "Transformer la s\xE9ance en guerre.", result: "Message brutal.", effects: { athleticism: 2, confidence: 2 }, resources: { health: -4, fatigue: 7, morale: 2 }, tendencies: { toughness: 2, risk: 2 } }
    ]
  },
  {
    category: "Famille",
    title: "Les proches veulent voyager",
    prompt: "Ta famille aimerait assister \xE0 ton prochain d\xE9placement. Leur pr\xE9sence peut t\u2019apaiser, mais elle ajoute aussi des responsabilit\xE9s autour du combat.",
    choices: [
      { text: "Les inviter et organiser leur venue.", result: "Clan r\xE9uni.", effects: { confidence: 2 }, resources: { money: -700, family: 7, morale: 4 }, tendencies: { familyFirst: 3 } },
      { text: "Leur proposer de suivre le combat depuis la maison.", result: "Priorit\xE9s expliqu\xE9es.", effects: { composure: 2 }, resources: { family: 2 }, tendencies: { professionalism: 1, familyFirst: 1 } },
      { text: "Demander \xE0 un seul proche de t\u2019accompagner.", result: "Soutien discret.", effects: { resilience: 1, composure: 1 }, resources: { money: -250, family: 4, morale: 2 }, tendencies: { discretion: 1 } }
    ]
  },
  {
    category: "M\xE9dias",
    title: "Le podcast sans filtre",
    prompt: "Un podcast populaire promet de te laisser parler librement de ton parcours, de tes rivaux et des coulisses de ta discipline.",
    phases: ["adult", "prime"],
    choices: [
      { text: "Raconter les difficult\xE9s sans attaquer personne.", result: "Parcours respect\xE9.", effects: { notoriety: 2, composure: 1 }, resources: { reputation: 4 }, tendencies: { media: 2, professionalism: 1 } },
      { text: "Lancer une pique \xE0 un rival mieux class\xE9.", result: "Rivalit\xE9 lanc\xE9e.", effects: { notoriety: 4, confidence: 2 }, resources: { reputation: -2, morale: 1 }, tendencies: { media: 3, risk: 2, infamy: 1 } },
      { text: "Refuser et garder le contr\xF4le de ta parole.", result: "Silence assum\xE9.", effects: { discipline: 2, composure: 1 }, resources: { fatigue: -2 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    category: "Sant\xE9",
    title: "Le sommeil se d\xE9r\xE8gle",
    prompt: "Les voyages, les sollicitations et l\u2019adr\xE9naline rendent les nuits plus courtes. La fatigue n\u2019est pas encore alarmante, mais elle s\u2019installe.",
    choices: [
      { text: "Couper les \xE9crans et prot\xE9ger une vraie routine.", result: "Sommeil retrouv\xE9.", effects: { discipline: 2, composure: 1 }, resources: { fatigue: -8, health: 3, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: "Adapter seulement les jours les plus charg\xE9s.", result: "Rythme stabilis\xE9.", effects: { resilience: 1 }, resources: { fatigue: -4, health: 1 }, tendencies: { analysis: 1 } },
      { text: "Continuer ainsi tant que les performances suivent.", result: "Dette de sommeil.", effects: { confidence: 1 }, resources: { fatigue: 6, health: -2, morale: -1 }, tendencies: { risk: 1, toughness: 1 } }
    ]
  },
  {
    category: "Finances",
    title: "Le club cherche un soutien",
    prompt: "La salle qui t\u2019a aid\xE9 \xE0 progresser doit remplacer une partie de son mat\xE9riel. Le coach ne demande rien directement, mais la situation est claire.",
    choices: [
      { text: "Participer b\xE9n\xE9volement \xE0 une journ\xE9e de travaux.", result: "Aide concr\xE8te.", effects: { resilience: 1, discipline: 1 }, resources: { family: 2, reputation: 3, fatigue: 3 }, tendencies: { workEthic: 2 } },
      { text: "Financer une partie du nouveau mat\xE9riel.", result: "Club renforc\xE9.", effects: { notoriety: 1, confidence: 1 }, resources: { money: -1500, reputation: 6, morale: 3 }, tendencies: { familyFirst: 1, professionalism: 1 } },
      { text: "Partager l\u2019appel aux dons aupr\xE8s de tes abonn\xE9s.", result: "Communaut\xE9 mobilis\xE9e.", effects: { notoriety: 2 }, resources: { reputation: 4 }, tendencies: { media: 2 } }
    ]
  },
  {
    category: "Personnel",
    title: "La relation sous pression",
    prompt: "La personne qui partage ta vie supporte de moins en moins les absences et les changements de programme. Une discussion ne peut plus \xEAtre repouss\xE9e.",
    phases: ["adult", "prime"],
    choices: [
      { text: "Bloquer du temps r\xE9gulier hors du sport.", result: "\xC9quilibre reconstruit.", effects: { composure: 2 }, resources: { family: 7, morale: 4, fatigue: -2 }, tendencies: { familyFirst: 3 } },
      { text: "Expliquer que cette p\xE9riode exige des sacrifices.", result: "Accord fragile.", effects: { discipline: 2 }, resources: { family: 1, morale: -1 }, tendencies: { specialization: 1 } },
      { text: "Refuser toute concession pendant la saison.", result: "Rupture de rythme.", effects: { confidence: 1, discipline: 2 }, resources: { family: -8, morale: -5 }, tendencies: { specialization: 2, risk: 1 } }
    ]
  },
  {
    category: "M\xE9dias",
    title: "Une conf\xE9rence sous tension",
    prompt: "Ton prochain adversaire minimise ton niveau devant les journalistes. La salle attend ta r\xE9action et chaque phrase sera reprise.",
    phases: ["prime", "veteran"],
    choices: [
      { text: "R\xE9pondre calmement avec des faits.", result: "Autorit\xE9 tranquille.", effects: { composure: 3, fightIq: 1 }, resources: { reputation: 3 }, tendencies: { professionalism: 2, analysis: 1 } },
      { text: "Promettre de lui faire payer ses paroles.", result: "Affiche \xE9lectris\xE9e.", effects: { confidence: 3, notoriety: 3 }, resources: { reputation: -1, morale: 2 }, tendencies: { media: 2, toughness: 1, infamy: 1 } },
      { text: "Quitter la sc\xE8ne sans r\xE9pondre.", result: "Tension intacte.", effects: { discipline: 2, composure: 1 }, resources: { fatigue: -1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    category: "Sport",
    title: "Une porte vers une autre discipline",
    prompt: "Un sp\xE9cialiste de passage propose une s\xE9ance priv\xE9e pour enrichir un secteur secondaire de ton jeu. Le b\xE9n\xE9fice sera progressif, pas imm\xE9diat.",
    choices: [
      { text: "Accepter et sortir de tes habitudes.", result: "Jeu \xE9largi.", effects: { technique: 2, fightIq: 2 }, resources: { fatigue: 4 }, tendencies: { versatility: 3 } },
      { text: "Observer la s\xE9ance et prendre des notes.", result: "Id\xE9es nouvelles.", effects: { fightIq: 3 }, resources: { fatigue: 1 }, tendencies: { analysis: 2, versatility: 1 } },
      { text: "D\xE9cliner pour perfectionner ta sp\xE9cialit\xE9.", result: "Identit\xE9 renforc\xE9e.", effects: { technique: 2, discipline: 2 }, resources: { fatigue: 2 }, tendencies: { specialization: 3 } }
    ]
  },
  {
    category: "Famille",
    title: "Un proche demande de l\u2019aide",
    prompt: "Un membre de ta famille traverse une p\xE9riode difficile. Tu peux intervenir directement, offrir du temps ou garder tes ressources pour la carri\xE8re.",
    choices: [
      { text: "L\u2019aider personnellement sans engager d\u2019argent.", result: "Pr\xE9sence essentielle.", effects: { composure: 1, resilience: 1 }, resources: { family: 6, morale: 2, fatigue: 2 }, tendencies: { familyFirst: 3 } },
      { text: "Prendre en charge une partie de ses d\xE9penses.", result: "Soutien d\xE9cisif.", effects: { confidence: 1 }, resources: { money: -1200, family: 8, morale: 3 }, tendencies: { familyFirst: 3 } },
      { text: "Expliquer que tu ne peux pas intervenir maintenant.", result: "Distance comprise.", effects: { discipline: 2 }, resources: { family: -2, morale: -2 }, tendencies: { professionalism: 1, discretion: 1 } }
    ]
  },
  {
    category: "Personnel",
    title: "Le quotidien devient public",
    prompt: "Des inconnus te reconnaissent d\xE9sormais dans des moments ordinaires. Cette attention peut nourrir ta confiance ou \xE9puiser ton besoin de tranquillit\xE9.",
    phases: ["prime", "veteran"],
    choices: [
      { text: "Rester disponible tant que les \xE9changes restent respectueux.", result: "Proximit\xE9 appr\xE9ci\xE9e.", effects: { notoriety: 2, confidence: 1 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { media: 2 } },
      { text: "Fixer des limites claires avec le public.", result: "Espace prot\xE9g\xE9.", effects: { composure: 2, discipline: 1 }, resources: { morale: 2, reputation: 1 }, tendencies: { professionalism: 2, discretion: 1 } },
      { text: "D\xE9l\xE9guer toutes les interactions au staff.", result: "Bulle pr\xE9serv\xE9e.", effects: { discipline: 1 }, resources: { fatigue: -3, reputation: -1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    category: "Finances",
    title: "Une marque veut utiliser ton image",
    prompt: "Une entreprise propose une campagne courte. Le paiement est int\xE9ressant, mais le produit ne correspond pas compl\xE8tement \xE0 ce que tu repr\xE9sentes.",
    phases: ["prime", "veteran"],
    choices: [
      { text: "Refuser sans frais pour prot\xE9ger ton image.", result: "Valeurs pr\xE9serv\xE9es.", effects: { composure: 2 }, resources: { reputation: 4, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: "N\xE9gocier un message plus coh\xE9rent.", result: "Accord ma\xEEtris\xE9.", effects: { fightIq: 1, notoriety: 2 }, resources: { money: 4500, reputation: 2 }, tendencies: { analysis: 2, media: 1 } },
      { text: "Accepter la campagne telle quelle.", result: "Ch\xE8que encaiss\xE9.", effects: { notoriety: 3, confidence: 1 }, resources: { money: 8e3, reputation: -3 }, tendencies: { risk: 2, media: 2 } }
    ]
  },
  {
    category: "Personnel",
    title: "Transmettre \xE0 la nouvelle g\xE9n\xE9ration",
    prompt: "Un jeune du club te demande de suivre une s\xE9ance avec toi. Ton exp\xE9rience peut l\u2019aider, mais ton propre temps devient pr\xE9cieux.",
    phases: ["veteran"],
    choices: [
      { text: "L\u2019accompagner pendant toute la s\xE9ance.", result: "Conseils transmis.", effects: { fightIq: 2, composure: 2 }, resources: { reputation: 4, morale: 4, fatigue: 2 }, tendencies: { familyFirst: 1, professionalism: 2 } },
      { text: "Lui donner un plan simple \xE0 suivre seul.", result: "M\xE9thode partag\xE9e.", effects: { fightIq: 2, discipline: 1 }, resources: { reputation: 2 }, tendencies: { analysis: 2 } },
      { text: "Le confier \xE0 un membre fiable du staff.", result: "Relais organis\xE9.", effects: { discipline: 2 }, resources: { fatigue: -2, reputation: 1 }, tendencies: { professionalism: 2 } }
    ]
  },
  {
    category: "Sant\xE9",
    title: "La r\xE9cup\xE9ration demande plus de temps",
    prompt: "Les traces du dernier combat disparaissent moins vite qu\u2019avant. Le staff propose d\u2019adapter la charge sans remettre en cause la prochaine \xE9ch\xE9ance.",
    phases: ["veteran"],
    choices: [
      { text: "All\xE9ger franchement la semaine.", result: "Corps prot\xE9g\xE9.", effects: { composure: 2 }, resources: { health: 7, fatigue: -10, morale: 2 }, tendencies: { professionalism: 2 } },
      { text: "Remplacer l\u2019intensit\xE9 par de la technique.", result: "Usure limit\xE9e.", effects: { technique: 2, fightIq: 1 }, resources: { health: 3, fatigue: -5 }, tendencies: { analysis: 2 } },
      { text: "Maintenir le programme pr\xE9vu.", result: "Charge assum\xE9e.", effects: { resilience: 2, discipline: 1 }, resources: { health: -4, fatigue: 5 }, tendencies: { toughness: 2, risk: 1 } }
    ]
  }
];
function createInterFightEvent(styleId, phase, year, sequenceIndex, finances) {
  if (finances && sequenceIndex % 3 === 1) {
    const phaseMultiplier = phase === "adult" ? 1 : phase === "prime" ? 4 : 7;
    const profileMultiplier = Math.max(0.45, 0.5 + finances.notoriety / 70) * (finances.isProfessional ? 1.6 : 0.65);
    const sponsorValue = Math.max(300, Math.round(1250 * phaseMultiplier * profileMultiplier / 100) * 100);
    const investmentBudget = Math.max(500, Math.min(
      Math.round(finances.money * (phase === "adult" ? 0.18 : 0.28) / 500) * 500,
      18e3 * phaseMultiplier
    ));
    const variant = sequenceIndex % 6 === 1 ? "sponsor" : "investment";
    if (variant === "sponsor") {
      return {
        id: `${phase}-interfight-sponsor-${year}-${sequenceIndex}`,
        year,
        eventType: "narrative",
        category: "Finances",
        title: finances.notoriety >= 75 ? "Une marque internationale appelle" : finances.notoriety >= 45 ? "Un sponsor suit ta progression" : "Une marque locale tente sa chance",
        prompt: `\u{1F91D} Entre deux combats, une marque te propose un partenariat adapt\xE9 \xE0 ton audience actuelle. La campagne peut rapporter jusqu\u2019\xE0 ${sponsorValue.toLocaleString("fr-FR")} sans d\xE9pendre du r\xE9sultat de ton prochain combat.`,
        timeCost: 1,
        choices: [
          { id: `${phase}-interfight-sponsor-exclusive-${year}-${sequenceIndex}`, text: "Signer l\u2019exclusivit\xE9 et participer \xE0 toute la campagne.", result: "Contrat sponsor.", effects: { notoriety: 3, popularity: 3 }, resources: { money: sponsorValue, reputation: 1, fatigue: 3 }, tendencies: { media: 3, professionalism: 1 } },
          { id: `${phase}-interfight-sponsor-controlled-${year}-${sequenceIndex}`, text: "Limiter l\u2019accord \xE0 une campagne coh\xE9rente avec mon image.", result: "Image ma\xEEtris\xE9e.", effects: { notoriety: 2, composure: 2 }, resources: { money: Math.round(sponsorValue * 0.62), reputation: 4, fatigue: 1 }, tendencies: { professionalism: 3, media: 1 } },
          { id: `${phase}-interfight-sponsor-refuse-${year}-${sequenceIndex}`, text: "Refuser sans frais et rester ind\xE9pendant.", result: "Ind\xE9pendance gard\xE9e.", effects: { discipline: 2, composure: 1 }, resources: { reputation: 1 }, tendencies: { discretion: 2 } }
        ]
      };
    }
    return {
      id: `${phase}-interfight-investment-${year}-${sequenceIndex}`,
      year,
      eventType: "narrative",
      category: "Finances",
      title: finances.money >= 25e4 ? "Faire travailler un patrimoine important" : "Pr\xE9parer l\u2019apr\xE8s-carri\xE8re",
      prompt: `\u{1F4C8} Ton entourage financier te pr\xE9sente deux placements adapt\xE9s \xE0 ta bourse actuelle. Investir r\xE9duit imm\xE9diatement tes liquidit\xE9s, mais construit ton patrimoine hors du sport.`,
      timeCost: 1,
      choices: [
        { id: `${phase}-interfight-invest-fund-${year}-${sequenceIndex}`, text: `Placer ${investmentBudget.toLocaleString("fr-FR")} dans un portefeuille diversifi\xE9.`, result: "\xC9pargne investie.", effects: { discipline: 2, fightIq: 1 }, resources: { money: -investmentBudget, morale: 1 }, tendencies: { analysis: 3, professionalism: 2 } },
        { id: `${phase}-interfight-invest-business-${year}-${sequenceIndex}`, text: `Entrer \xE0 hauteur de ${Math.round(investmentBudget * 0.7).toLocaleString("fr-FR")} dans une jeune entreprise sportive.`, result: "Entreprise financ\xE9e.", effects: { confidence: 2, notoriety: 1 }, resources: { money: -Math.round(investmentBudget * 0.7), reputation: 2 }, tendencies: { risk: 3, media: 1 } },
        { id: `${phase}-interfight-invest-wait-${year}-${sequenceIndex}`, text: "Ne rien investir pour le moment.", result: "Liquidit\xE9s conserv\xE9es.", effects: { composure: 1 }, resources: { morale: -1 }, tendencies: { discretion: 1 } }
      ]
    };
  }
  const eligibleSituations = interFightSituations.filter(
    (situation2) => (!situation2.phases || situation2.phases.includes(phase)) && (!situation2.styles || situation2.styles.includes(styleId))
  );
  const styleSeed = [...styleId].reduce((total, character) => total + character.charCodeAt(0), 0);
  const situation = eligibleSituations[(sequenceIndex * 5 + year + styleSeed) % eligibleSituations.length];
  const phaseLabel = phase === "adult" ? "La saison se construit" : phase === "prime" ? "Le sommet exige des choix" : "L\u2019exp\xE9rience change les priorit\xE9s";
  return {
    id: `${phase}-interfight-${year}-${sequenceIndex}-${styleId}`,
    year,
    eventType: "narrative",
    category: situation.category,
    title: situation.title,
    prompt: `${phaseLabel}. ${situation.prompt}`,
    timeCost: 1,
    choices: situation.choices.map((choice, choiceIndex) => ({
      ...choice,
      id: `${phase}-interfight-${year}-${sequenceIndex}-choice-${choiceIndex + 1}`
    }))
  };
}
function addBreathersBeforeFightGroups(fights, styleId, phase, year, sequenceOffset, finances) {
  const groups = [];
  for (const fight of fights) {
    const previousGroup = groups.at(-1);
    const sameMajorFight = Boolean(
      previousGroup && fight.fightSequence?.id && previousGroup[0].fightSequence?.id === fight.fightSequence.id
    );
    if (sameMajorFight && previousGroup) previousGroup.push(fight);
    else groups.push([fight]);
  }
  return groups.flatMap((group, groupIndex) => [
    createInterFightEvent(styleId, phase, year, sequenceOffset + groupIndex, finances),
    ...group
  ]);
}
var fightContexts = [
  { title: "Un d\xE9part sous pression", prompt: "L\u2019adversaire d\xE9marre beaucoup plus vite que pr\xE9vu et cherche \xE0 imposer imm\xE9diatement son rythme." },
  { title: "Le probl\xE8me de distance", prompt: "Son allonge et ses d\xE9placements rendent les premi\xE8res minutes difficiles \xE0 lire." },
  { title: "Un public hostile", prompt: "La salle soutient massivement ton adversaire et chaque \xE9change serr\xE9 d\xE9clenche une r\xE9action bruyante." },
  { title: "Le changement de garde", prompt: "Apr\xE8s un d\xE9but classique, ton adversaire change compl\xE8tement de garde et de rythme." },
  { title: "Une faiblesse visible", prompt: "Ton \xE9quipe rep\xE8re une faiblesse pr\xE9cise, mais l\u2019exploiter oblige \xE0 abandonner une partie du plan initial." },
  { title: "Le combat d\u2019usure", prompt: "Le rythme baisse des deux c\xF4t\xE9s et la pr\xE9paration physique commence \xE0 d\xE9cider de chaque s\xE9quence." },
  { title: "Un adversaire impr\xE9visible", prompt: "Les attaques arrivent sans sch\xE9ma clair et emp\xEAchent de construire les automatismes habituels." },
  { title: "La d\xE9cision se resserre", prompt: "Le score para\xEEt tr\xE8s serr\xE9 et personne dans ton coin ne sait comment les juges lisent le combat." },
  { title: "Le jeune affam\xE9", prompt: "Un prospect sans complexe veut utiliser ton nom pour acc\xE9l\xE9rer brutalement sa propre carri\xE8re." },
  { title: "Le v\xE9t\xE9ran calculateur", prompt: "Face \xE0 toi, un combattant exp\xE9riment\xE9 ralentit volontairement chaque phase et cherche la faute." },
  { title: "Le plan tombe \xE0 l\u2019eau", prompt: "Une r\xE9action inattendue neutralise l\u2019arme travaill\xE9e pendant le camp et force une adaptation imm\xE9diate." },
  { title: "La derni\xE8re acc\xE9l\xE9ration", prompt: "Le combat reste ind\xE9cis avant la derni\xE8re s\xE9quence r\xE9ellement capable de faire basculer le r\xE9sultat." }
];
var strikingChoices = [
  ["Casser son rythme avec le jab et les d\xE9placements.", "R\xE9pondre imm\xE9diatement par davantage de volume.", "Attendre une ouverture nette pour contrer."],
  ["Travailler le corps pour r\xE9duire sa mobilit\xE9.", "Fermer la distance et imposer un \xE9change dur.", "Rester loin et gagner les touches propres."],
  ["Changer les angles apr\xE8s chaque combinaison.", "Prendre le centre et refuser de reculer.", "Le faire manquer avant de r\xE9pondre court."],
  ["Multiplier les feintes pour retrouver la lecture.", "Acc\xE9l\xE9rer avant qu\u2019il ne s\u2019installe.", "Simplifier le plan autour de la d\xE9fense."],
  ["Insister m\xE9thodiquement sur la faiblesse rep\xE9r\xE9e.", "Tout miser sur une finition imm\xE9diate.", "Garder l\u2019information pour la derni\xE8re reprise."],
  ["R\xE9duire les \xE9changes et \xE9conomiser le souffle.", "Transformer le combat en guerre physique.", "Augmenter progressivement le rythme sans se d\xE9couvrir."]
];
var grapplingChoices = [
  ["Contr\xF4ler les prises avant de lancer la premi\xE8re attaque.", "Forcer imm\xE9diatement la projection ou le passage.", "Le laisser engager pour renverser la position."],
  ["Attaquer les appuis pour r\xE9duire sa mobilit\xE9.", "Imposer une s\xE9quence physique prolong\xE9e.", "Rester compact et gagner les avantages techniques."],
  ["Changer de c\xF4t\xE9 apr\xE8s chaque tentative.", "Prendre le centre et maintenir une pression constante.", "Attendre son engagement pour contrer."],
  ["Multiplier les fausses attaques pour provoquer une r\xE9action.", "Acc\xE9l\xE9rer avant qu\u2019il ne verrouille ses prises.", "Revenir au contr\xF4le et prot\xE9ger le score."],
  ["Insister sur la position qui semble fragile.", "Sacrifier le contr\xF4le pour chercher la finition.", "Conserver cette ouverture pour la fin."],
  ["Ralentir et \xE9conomiser les s\xE9quences explosives.", "L\u2019\xE9puiser dans un combat de force.", "Construire les points sans offrir de renversement."]
];
var mmaChoices = [
  ["Utiliser le striking pour pr\xE9parer les changements de niveau.", "Imposer une pression compl\xE8te contre la cage.", "Observer la phase o\xF9 il laisse le plus d\u2019espace."],
  ["Attaquer le corps et les jambes avant de lutter.", "Fermer la distance et rendre le combat chaotique.", "Contr\xF4ler la distance sans accepter les \xE9changes inutiles."],
  ["Alterner frappes et amen\xE9es au sol pour brouiller sa lecture.", "Prendre le centre et acc\xE9l\xE9rer dans toutes les phases.", "Le faire avancer pour d\xE9clencher les contres."],
  ["Feinter la lutte pour ouvrir les frappes.", "Chercher une finition avant son adaptation.", "Revenir \xE0 un plan d\xE9fensif plus simple."],
  ["Construire toute la reprise autour de sa faiblesse.", "Prendre le risque d\u2019une transition d\xE9cisive.", "Conserver cette option pour les derni\xE8res minutes."],
  ["R\xE9duire le volume et contr\xF4ler les positions.", "Transformer le combat en \xE9preuve physique.", "Alterner les phases pour pr\xE9server l\u2019\xE9nergie."]
];
function diversifyFightEvent(event, styleId, sequenceIndex, seasonTarget) {
  const context = fightContexts[sequenceIndex % fightContexts.length];
  const grappling = ["bjj", "wrestling", "judo"].includes(styleId);
  const choicePool = styleId === "mma" ? mmaChoices : grappling ? grapplingChoices : strikingChoices;
  const choiceTexts = choicePool[sequenceIndex % choicePool.length];
  const major = seasonTarget && /ceinture|championnat|mondial|monde|finale|grand slam|masters/i.test(event.title);
  return {
    ...event,
    eventType: "fight",
    competitionName: event.competitionName ?? event.title,
    prompt: `${context.prompt} ${event.prompt}`,
    choices: event.choices.map((choice, index) => ({
      ...choice,
      text: major ? choice.text : choiceTexts[index] ?? choice.text
    }))
  };
}
var strikingRoundPlans = [
  {
    prompt: "Cette reprise sert \xE0 \xE9tablir la distance. Ton adversaire ferme l\u2019axe, r\xE9pond au jab et cherche \xE0 te faire d\xE9clencher trop t\xF4t.",
    choices: [
      { text: "Doubler le jab, sortir sur l\u2019angle ext\xE9rieur puis d\xE9clencher au corps.", effects: { technique: 2, fightIq: 1 }, focus: ["technique", "athleticism", "confidence"], aggressive: true },
      { text: "Feinter l\u2019entr\xE9e, provoquer sa r\xE9ponse et mesurer pr\xE9cis\xE9ment son contre.", effects: { fightIq: 2, composure: 1 }, focus: ["fightIq", "composure", "defense"] },
      { text: "Prendre le centre derri\xE8re une garde haute et lui retirer progressivement l\u2019espace.", effects: { discipline: 2, defense: 1 }, focus: ["discipline", "defense", "resilience"] }
    ]
  },
  {
    prompt: "Son coude droit descend apr\xE8s chaque combinaison. Son corps est accessible, mais il attend ton entr\xE9e pour lancer son contre le plus puissant.",
    choices: [
      { text: "Fixer la t\xEAte, attaquer le foie puis remonter imm\xE9diatement en crochet.", effects: { technique: 2, confidence: 1 }, focus: ["technique", "athleticism", "confidence"], aggressive: true },
      { text: "Casser son rythme avec des demi-pas, des feintes et des attaques isol\xE9es au corps.", effects: { fightIq: 2, defense: 1 }, focus: ["fightIq", "defense", "technique"] },
      { text: "Augmenter le volume seulement en fin de reprise pour gagner nettement le round.", effects: { discipline: 1, resilience: 2 }, focus: ["discipline", "resilience", "composure"] }
    ]
  }
];
var grapplingRoundPlans = [
  {
    prompt: "La reprise r\xE9v\xE8le une lutte de prises tr\xE8s serr\xE9e. Ton adversaire prot\xE8ge ses appuis et cherche \xE0 te faire porter son poids avant chaque attaque.",
    choices: [
      { text: "Cr\xE9er une r\xE9action en hauteur puis encha\xEEner imm\xE9diatement sur les appuis.", effects: { grappling: 2, technique: 1 }, focus: ["grappling", "technique", "athleticism"], aggressive: true },
      { text: "Gagner la prise int\xE9rieure et contr\xF4ler son bassin avant toute attaque.", effects: { fightIq: 2, grappling: 1 }, focus: ["fightIq", "grappling", "discipline"] },
      { text: "Le laisser engager pour contrer sa projection et prendre la position dominante.", effects: { defense: 2, composure: 1 }, focus: ["defense", "composure", "grappling"] }
    ]
  },
  {
    prompt: "Sa posture se redresse et son bras directeur reste bri\xE8vement isol\xE9 apr\xE8s les \xE9changes. La finition existe, mais abandonner le contr\xF4le serait dangereux.",
    choices: [
      { text: "Encha\xEEner projection, contr\xF4le lat\xE9ral et attaque de soumission sans pause.", effects: { grappling: 2, confidence: 1 }, focus: ["grappling", "technique", "confidence"], aggressive: true },
      { text: "Accumuler les contr\xF4les et forcer une faute avant de changer de position.", effects: { fightIq: 2, discipline: 1 }, focus: ["fightIq", "discipline", "grappling"] },
      { text: "Fermer les espaces, \xE9conomiser les bras et prot\xE9ger l\u2019avantage technique.", effects: { defense: 2, composure: 1 }, focus: ["defense", "composure", "grappling"] }
    ]
  }
];
var mmaRoundPlans = [
  {
    prompt: "La reprise confirme son plan : pression contre la cage, sortie en crochet et changement de niveau d\xE8s que tu r\xE9pliques en ligne.",
    choices: [
      { text: "Punir son entr\xE9e avec le genou puis encha\xEEner au sol s\u2019il s\u2019effondre.", effects: { technique: 2, confidence: 1 }, focus: ["technique", "athleticism", "confidence"], aggressive: true },
      { text: "Feinter le direct pour d\xE9clencher son shoot et prendre le dos \xE0 la d\xE9fense.", effects: { fightIq: 2, grappling: 1 }, focus: ["fightIq", "grappling", "technique"] },
      { text: "Circuler loin de la cage et marquer ses jambes avant chaque changement de niveau.", effects: { defense: 2, discipline: 1 }, focus: ["defense", "discipline", "athleticism"] }
    ]
  },
  {
    prompt: "Sa respiration ralentit ses transitions. Il reste dangereux debout, mais son replacement apr\xE8s une d\xE9fense de lutte devient pr\xE9visible.",
    choices: [
      { text: "Combiner au corps, changer de niveau puis attaquer imm\xE9diatement la soumission.", effects: { grappling: 2, technique: 1 }, focus: ["grappling", "technique", "confidence"], aggressive: true },
      { text: "Alterner low-kicks et fausses entr\xE9es pour vider progressivement sa jauge physique.", effects: { fightIq: 2, resilience: 1 }, focus: ["fightIq", "resilience", "technique"] },
      { text: "Le maintenir contre la cage, contr\xF4ler les poignets et gagner le round sans s\u2019exposer.", effects: { discipline: 2, defense: 1 }, focus: ["discipline", "defense", "grappling"] }
    ]
  }
];
function isMajorFight(event) {
  return /ceinture|championnat du monde|mondial|monde|finale|jeux|grand slam|masters|apex/i.test(event.title);
}
function getScheduledRounds(event, styleId, isProfessional, opponentRating) {
  const titleFight = isMajorFight(event) || /title shot|champion en titre|utc|wbc/i.test(`${event.title} ${event.prompt}`);
  if (styleId === "mma") return titleFight ? 5 : 3;
  if (styleId !== "boxing") return titleFight ? 3 : 1;
  const professionalFight = isProfessional || /professionnel|ligue privée|contrat pro/i.test(`${event.title} ${event.prompt}`);
  if (!professionalFight) return 3;
  if (/ceinture internationale|championnat du monde|mondial|monde|wbc/i.test(event.title)) return 12;
  if (titleFight || opponentRating >= 78) return 10;
  if (opponentRating >= 70) return 8;
  if (opponentRating >= 60) return 6;
  return 4;
}
function getEarlyFinishResult(styleId, focus, round, choiceIndex) {
  if (styleId === "mma") {
    if (focus.includes("grappling")) return "soumission !";
    return (round + choiceIndex) % 3 === 0 ? "arr\xEAt de l\u2019arbitre !" : "ko !";
  }
  if (styleId === "boxing") return (round + choiceIndex) % 3 === 0 ? "arr\xEAt de l\u2019arbitre !" : "ko !";
  return focus.includes("grappling") ? "soumission !" : "arr\xEAt technique !";
}
function expandMajorFightRounds(event, styleId, isProfessional = false) {
  if (event.eventType !== "fight") return [event];
  const finalFight = event.choices.find((choice) => choice.fight);
  if (!finalFight?.fight) return [event];
  const fightSetup = finalFight.fight;
  const totalRounds = getScheduledRounds(event, styleId, isProfessional, fightSetup.opponentRating);
  if (totalRounds === 1) return [event];
  const sequenceId = `fight-${event.id}`;
  const grappling = ["bjj", "wrestling", "judo"].includes(styleId);
  const plans = styleId === "mma" ? mmaRoundPlans : grappling ? grapplingRoundPlans : strikingRoundPlans;
  const purse = Math.max(0, ...event.choices.map((choice) => choice.resources?.money ?? 0));
  const finishResources = { money: purse, reputation: 6, fatigue: 16, health: -3 };
  const openingRounds = Array.from({ length: totalRounds - 1 }, (_, planIndex) => {
    const round = planIndex + 1;
    const plan = plans[planIndex % plans.length];
    return {
      id: `${sequenceId}-round-${round}`,
      year: event.year,
      eventType: "fight-round",
      competitionName: event.competitionName ?? event.title,
      category: "Sport",
      title: `${event.title} \xB7 Round ${round}`,
      prompt: `\u{1F94A} Round ${round}/${totalRounds}. ${plan.prompt}`,
      timeCost: 0,
      fightSequence: { id: sequenceId, round, totalRounds },
      choices: plan.choices.map((roundChoice, choiceIndex) => ({
        id: `${sequenceId}-round-${round}-choice-${choiceIndex + 1}`,
        text: roundChoice.text,
        result: roundChoice.aggressive ? "La finition est tent\xE9e." : "Le plan prend forme.",
        effects: roundChoice.effects,
        resources: { fatigue: roundChoice.aggressive ? 6 : 3 },
        fightPreparation: Math.min(5, 1 + round),
        earlyFinish: roundChoice.aggressive ? {
          chance: Math.min(0.3, 0.08 + round * 0.018),
          fight: { ...fightSetup, focus: roundChoice.focus, opponentRating: fightSetup.opponentRating + (round === 1 ? 3 : 1), forcedOutcome: true },
          result: getEarlyFinishResult(styleId, roundChoice.focus, round, choiceIndex),
          effects: { notoriety: round <= 2 ? 8 : 6, confidence: 3 },
          resources: finishResources,
          tendencies: { risk: 2, specialization: 2 }
        } : void 0,
        moneyCurrency: finalFight.moneyCurrency
      }))
    };
  });
  return [
    ...openingRounds,
    {
      ...event,
      eventType: "fight-round",
      competitionName: event.competitionName ?? event.title,
      title: `${event.title} \xB7 Round ${totalRounds}`,
      prompt: `\u{1F94A} Round ${totalRounds}/${totalRounds}. Aucun arr\xEAt n\u2019a d\xE9partag\xE9 les deux combattants. ${event.prompt}`,
      fightSequence: { id: sequenceId, round: totalRounds, totalRounds }
    }
  ];
}
var campContexts = [
  "Les tests physiques r\xE9v\xE8lent un d\xE9s\xE9quilibre entre puissance et r\xE9cup\xE9ration.",
  "Le prochain adversaire impose un style que le club rencontre rarement.",
  "Un nouveau pr\xE9parateur propose de modifier compl\xE8tement la charge hebdomadaire.",
  "Le camp se d\xE9roule loin du domicile et perturbe les habitudes quotidiennes.",
  "Deux partenaires de haut niveau rejoignent temporairement la pr\xE9paration.",
  "Une douleur mineure oblige le staff \xE0 choisir ce qui peut r\xE9ellement \xEAtre travaill\xE9.",
  "Les donn\xE9es du dernier combat montrent une baisse nette dans les derni\xE8res reprises.",
  "Le coach veut supprimer plusieurs automatismes devenus trop pr\xE9visibles.",
  "La salle organise davantage de sparring, mais le risque de blessure augmente.",
  "Le calendrier raccourcit la pr\xE9paration de plusieurs semaines.",
  "Le pr\xE9parateur mental veut int\xE9grer un travail quotidien avant le combat.",
  "Le poids devient plus difficile \xE0 stabiliser sans r\xE9duire la qualit\xE9 des s\xE9ances."
];
var campChoiceTexts = [
  ["Corriger en priorit\xE9 la faiblesse mesur\xE9e.", "Conserver une pr\xE9paration tr\xE8s intense.", "R\xE9partir la charge et pr\xE9server la r\xE9cup\xE9ration."],
  ["Construire tout le camp autour du style adverse.", "Imposer mon identit\xE9 sans m\u2019adapter.", "Pr\xE9parer plusieurs plans pour rester flexible."],
  ["Tester enti\xE8rement la nouvelle m\xE9thode.", "Garder le programme historique du club.", "Adopter seulement les \xE9l\xE9ments mesurables."],
  ["M\u2019isoler totalement avec l\u2019\xE9quipe sportive.", "Maintenir les obligations personnelles \xE0 distance.", "Raccourcir le s\xE9jour et travailler plus pr\xE9cis\xE9ment."],
  ["Multiplier les rounds avec les nouveaux partenaires.", "Les utiliser seulement sur les s\xE9quences importantes.", "Prot\xE9ger la confiance avec un volume contr\xF4l\xE9."],
  ["Maintenir le programme malgr\xE9 la g\xEAne.", "R\xE9orienter le camp vers la technique.", "Lever le pied et arriver avec un corps frais."]
];
function diversifyCampEvent(event, sequenceIndex) {
  const context = campContexts[sequenceIndex % campContexts.length];
  const choiceTexts = campChoiceTexts[sequenceIndex % campChoiceTexts.length];
  return {
    ...event,
    prompt: `${context} ${event.prompt}`,
    choices: event.choices.map((choice, index) => ({
      ...choice,
      text: choiceTexts[index] ?? choice.text
    }))
  };
}

// src/competitionLocale.ts
var localCircuitNames = {
  france: "Gala d\xE9partemental fran\xE7ais",
  usa: "State Amateur Fight Night",
  brazil: "Torneio Municipal Brasileiro",
  thailand: "Gala local des stadiums tha\xEFlandais",
  japan: "Tournoi municipal japonais",
  mexico: "Torneo Municipal Mexicano",
  uk: "County Amateur Fight Night",
  germany: "Deutsche Bezirksmeisterschaft",
  spain: "Torneo Provincial Espa\xF1ol",
  italy: "Torneo Provinciale Italiano",
  netherlands: "Nederlandse Stedelijke Fight Night",
  portugal: "Torneio Municipal Portugu\xEAs",
  belgium: "Gala provincial belge",
  ireland: "Irish County Amateur Cup",
  poland: "Powiatowy Turniej Walki",
  croatia: "Gradski Borila\u010Dki Turnir",
  switzerland: "Gala communal suisse",
  china: "Tournoi municipal chinois",
  russia: "Tournoi municipal russe",
  morocco: "Gala provincial marocain",
  algeria: "Gala de wilaya alg\xE9rien",
  "south-korea": "Tournoi municipal sud-cor\xE9en"
};
var countryCircuits = {
  france: { continent: "europe", regional: "Circuit des ligues r\xE9gionales fran\xE7aises", national: "Championnat de France", federation: "F\xE9d\xE9ration fran\xE7aise", promotion: "Hexagone Combat" },
  usa: { continent: "north-america", regional: "United States Regional Series", national: "United States National Championship", federation: "United States Combat Federation", promotion: "Liberty Fight Series" },
  brazil: { continent: "south-america", regional: "Circuito Estadual Brasileiro", national: "Campeonato Brasileiro", federation: "Confedera\xE7\xE3o Brasileira", promotion: "Aurora Combat Brasil" },
  thailand: { continent: "asia", regional: "Circuit provincial des stadiums tha\xEFlandais", national: "Championnat de Tha\xEFlande", federation: "F\xE9d\xE9ration tha\xEFlandaise", promotion: "Siam Rising Series" },
  japan: { continent: "asia", regional: "Circuit pr\xE9fectoral japonais", national: "Championnat du Japon", federation: "F\xE9d\xE9ration japonaise", promotion: "Rising Sun Combat" },
  mexico: { continent: "north-america", regional: "Circuito Estatal Mexicano", national: "Campeonato Nacional de M\xE9xico", federation: "Federaci\xF3n Mexicana", promotion: "Azteca Fight Series" },
  uk: { continent: "europe", regional: "Home Nations Regional Series", national: "British National Championship", federation: "British Combat Federation", promotion: "Crown Fight Britain" },
  germany: { continent: "europe", regional: "Deutsche Landesliga", national: "Deutsche Meisterschaft", federation: "Deutscher Kampfverband", promotion: "Rhein Combat Series" },
  spain: { continent: "europe", regional: "Circuito Auton\xF3mico Espa\xF1ol", national: "Campeonato de Espa\xF1a", federation: "Federaci\xF3n Espa\xF1ola", promotion: "Iberia Fight Series" },
  italy: { continent: "europe", regional: "Circuito Regionale Italiano", national: "Campionato Italiano", federation: "Federazione Italiana", promotion: "Arena Italia" },
  netherlands: { continent: "europe", regional: "Nederlandse Provinciale Series", national: "Nederlands Kampioenschap", federation: "Nederlandse Vechtsportbond", promotion: "Lowlands Fight Series" },
  portugal: { continent: "europe", regional: "Circuito Distrital Portugu\xEAs", national: "Campeonato de Portugal", federation: "Federa\xE7\xE3o Portuguesa", promotion: "Lusitania Combat" },
  belgium: { continent: "europe", regional: "Circuit des ligues belges", national: "Championnat de Belgique", federation: "F\xE9d\xE9ration belge", promotion: "Benelux Combat Belgique" },
  ireland: { continent: "europe", regional: "Irish County Fight Series", national: "Irish National Championship", federation: "Irish Combat Federation", promotion: "Celtic Fight Series" },
  poland: { continent: "europe", regional: "Wojew\xF3dzka Liga Walki", national: "Mistrzostwa Polski", federation: "Polski Zwi\u0105zek Sport\xF3w Walki", promotion: "Vistula Combat" },
  croatia: { continent: "europe", regional: "\u017Dupanijska Borila\u010Dka Liga", national: "Prvenstvo Hrvatske", federation: "Hrvatski Borila\u010Dki Savez", promotion: "Adriatic Fight Series" },
  switzerland: { continent: "europe", regional: "Circuit cantonal suisse", national: "Championnat de Suisse", federation: "F\xE9d\xE9ration suisse", promotion: "Alpine Combat League" },
  china: { continent: "asia", regional: "Circuit provincial chinois", national: "Championnat national de Chine", federation: "F\xE9d\xE9ration chinoise", promotion: "Dragon Fight Series" },
  russia: { continent: "europe", regional: "Circuit des r\xE9publiques et oblasts", national: "Championnat de Russie", federation: "F\xE9d\xE9ration russe", promotion: "Eurasia Combat Russia" },
  morocco: { continent: "africa", regional: "Circuit des ligues r\xE9gionales marocaines", national: "Championnat du Maroc", federation: "F\xE9d\xE9ration royale marocaine", promotion: "Atlas Fight Series" },
  algeria: { continent: "africa", regional: "Circuit des ligues r\xE9gionales alg\xE9riennes", national: "Championnat d\u2019Alg\xE9rie", federation: "F\xE9d\xE9ration alg\xE9rienne", promotion: "Dzair Fight Series" },
  "south-korea": { continent: "asia", regional: "Circuit provincial sud-cor\xE9en", national: "Championnat de Cor\xE9e du Sud", federation: "F\xE9d\xE9ration sud-cor\xE9enne", promotion: "Han Combat Series" }
};
var continentNames = {
  europe: { championship: "Championnat d\u2019Europe", promotion: "Europa Combat Series" },
  asia: { championship: "Championnat d\u2019Asie", promotion: "Asia Combat Series" },
  africa: { championship: "Championnat d\u2019Afrique", promotion: "Africa Combat Series" },
  "north-america": { championship: "Championnat nord-am\xE9ricain", promotion: "North America Combat Series" },
  "south-america": { championship: "Championnat sud-am\xE9ricain", promotion: "South America Combat Series" }
};
function getCompetitionLocaleForLocation(countryId, countryName, style) {
  const local = countryCircuits[countryId] ?? {
    continent: "europe",
    regional: `Circuit r\xE9gional de ${countryName}`,
    national: `Championnat de ${countryName}`,
    federation: `F\xE9d\xE9ration de ${countryName}`,
    promotion: `${countryName} Fight Series`
  };
  const continental = continentNames[local.continent];
  return {
    continent: local.continent,
    localChampionship: `${localCircuitNames[countryId] ?? `Gala local de ${countryName}`} \xB7 ${style.shortName}`,
    regionalChampionship: `${local.regional} \xB7 ${style.shortName}`,
    nationalChampionship: `${local.national} \xB7 ${style.shortName}`,
    continentalChampionship: `${continental.championship} \xB7 ${style.shortName}`,
    federation: `${local.federation} de ${style.shortName}`,
    nationalPromotion: `${local.promotion} \xB7 ${style.shortName}`,
    continentalPromotion: `${continental.promotion} \xB7 ${style.shortName}`
  };
}
function getCountryContinent(countryId) {
  return countryCircuits[countryId]?.continent ?? "europe";
}

// src/adultCareerData.ts
function getExpatriationDestination(context) {
  const originId = context.background.country.id;
  const residenceId = context.background.residenceCountryId ?? originId;
  if (residenceId !== originId) return null;
  if (context.style.id === "taekwondo") {
    return { countryId: "south-korea", countryName: "Cor\xE9e du Sud", city: "S\xE9oul", academy: "Institut Han de Taekwondo" };
  }
  if (originId === "algeria" || originId === "morocco") {
    return { countryId: "france", countryName: "France", city: originId === "algeria" ? "Marseille" : "Lyon", academy: "P\xF4le Combat France" };
  }
  if (originId === "brazil") {
    return { countryId: "usa", countryName: "\xC9tats-Unis", city: "Miami", academy: "Atlantic Fight Lab" };
  }
  if (originId === "japan" || originId === "mexico") {
    return { countryId: "usa", countryName: "\xC9tats-Unis", city: originId === "japan" ? "Los Angeles" : "Las Vegas", academy: "Pacific Combat Center" };
  }
  if (originId === "thailand") {
    return context.style.id === "muay-thai" || context.style.id === "kickboxing" ? { countryId: "netherlands", countryName: "Pays-Bas", city: "Amsterdam", academy: "Lowlands Striking Academy" } : { countryId: "usa", countryName: "\xC9tats-Unis", city: "Las Vegas", academy: "Desert Fight Lab" };
  }
  if (originId === "china") {
    return context.style.id === "judo" ? { countryId: "france", countryName: "France", city: "Paris", academy: "Institut National du Combat" } : { countryId: "usa", countryName: "\xC9tats-Unis", city: "San Francisco", academy: "Pacific Combat Center" };
  }
  return null;
}
function createExpatriationEvent(context, attempt) {
  const destination = getExpatriationDestination(context);
  if (!destination) return null;
  const earlyMaghrebMove = context.background.country.id === "algeria" || context.background.country.id === "morocco";
  const title = attempt === 1 ? "Une porte s\u2019ouvre \xE0 l\u2019\xE9tranger" : "Une seconde chance de partir";
  const prompt = attempt === 1 ? `Le ${destination.academy} te propose de t\u2019installer \xE0 ${destination.city}, en ${destination.countryName}. Le club prend en charge ton arriv\xE9e et t\u2019int\xE8gre \xE0 son circuit local.` : `Deux ans apr\xE8s ton premier refus, le ${destination.academy} revient avec un projet plus clair \xE0 ${destination.city}. En cas d\u2019accord, tu r\xE9sideras sur place et pourras disputer les comp\xE9titions locales.`;
  return {
    id: `adult-expatriation-${attempt}`,
    year: attempt === 1 && earlyMaghrebMove ? 0 : attempt === 1 ? 1 : 4,
    category: "Personnel",
    title,
    prompt,
    timeCost: 3,
    choices: [
      {
        id: `expatriation-supported-${attempt}`,
        text: `Accepter l\u2019aide du club et partir \xE0 ${destination.city}.`,
        result: "Nouveau d\xE9part.",
        effects: { technique: 4, fightIq: 3, discipline: 2, confidence: 2 },
        resources: { money: 0, family: -4, morale: 5, reputation: 3, fatigue: 4 },
        tendencies: { versatility: 4, professionalism: 3, risk: 2 },
        newPath: `${context.currentPath} \xB7 expatri\xE9 \xE0 ${destination.city}`,
        relocation: destination
      },
      {
        id: `expatriation-independent-${attempt}`,
        text: "Financer une installation plus ambitieuse et choisir mon propre staff.",
        result: "Pari international.",
        effects: { technique: 5, athleticism: 3, fightIq: 3, confidence: 3 },
        resources: { money: attempt === 1 ? -1800 : -3200, family: -5, morale: 3, reputation: 5, fatigue: 6 },
        tendencies: { versatility: 4, professionalism: 4, risk: 4 },
        newPath: `${context.currentPath} \xB7 projet international ind\xE9pendant`,
        relocation: destination
      },
      {
        id: `expatriation-stay-${attempt}`,
        text: `Rester \xE0 ${context.background.homeCity} et continuer avec mon \xE9quipe.`,
        result: "Ancrage local.",
        effects: { discipline: 2, resilience: 2, composure: 2 },
        resources: { money: 0, family: 5, morale: 1 },
        tendencies: { specialization: 3, familyFirst: 3, discretion: 1 }
      }
    ]
  };
}
var circuits = {
  mma: {
    federation: "Alliance Mondiale de MMA",
    developmentLeague: "Forge Fighting Series",
    eliteCircuit: "Global Combat League",
    stages: ["championnat amateur national", "circuit continental amateur", "Forge Fighting Series", "Global Combat League"],
    professionalPurses: true,
    basePurse: 1200
  },
  boxing: {
    federation: "F\xE9d\xE9ration Mondiale du Ring",
    developmentLeague: "Crown Boxing Group",
    eliteCircuit: "Conseil International des Ceintures",
    stages: ["Coupe nationale U19", "Circuit continental du Ring", "Crown Boxing Group", "classement international des ceintures"],
    professionalPurses: true,
    basePurse: 1e3
  },
  "muay-thai": {
    federation: "Alliance Internationale de Muay",
    developmentLeague: "Siam Rising Series",
    eliteCircuit: "Siam Elite Championship",
    stages: ["championnat national", "championnat continental", "Mondial U23", "Siam Elite Championship"],
    professionalPurses: true,
    basePurse: 650
  },
  kickboxing: {
    federation: "Union Mondiale de Kick",
    developmentLeague: "Zenith Kick Series",
    eliteCircuit: "Zenith World Circuit",
    stages: ["Coupe nationale", "Coupe continentale", "Coupe du monde", "Zenith World Circuit"],
    professionalPurses: true,
    basePurse: 700
  },
  wrestling: {
    federation: "F\xE9d\xE9ration Unie de Lutte",
    developmentLeague: "Circuit U23 des Nations",
    eliteCircuit: "S\xE9rie Mondiale de Lutte",
    stages: ["championnat national U20", "Mondial U20", "Mondial U23", "championnat du monde senior"],
    professionalPurses: false,
    basePurse: 0
  },
  bjj: {
    federation: "F\xE9d\xE9ration Globale de Jiu-Jitsu",
    developmentLeague: "International Open Series",
    eliteCircuit: "Crown Grappling Grand Prix",
    stages: ["Open national", "Championnat continental", "Circuit Pan-Global", "Mondial et Crown Grand Prix"],
    professionalPurses: true,
    basePurse: 500
  },
  judo: {
    federation: "Union Internationale de Judo",
    developmentLeague: "Junior World Tour",
    eliteCircuit: "World Judo Series",
    stages: ["Coupe nationale junior", "Open continental", "Grand Prix mondial", "Grand Slam et Masters"],
    professionalPurses: false,
    basePurse: 0
  },
  taekwondo: {
    federation: "Ligue Mondiale de Taekwondo",
    developmentLeague: "Grand Prix Challenge",
    eliteCircuit: "World Taekwondo Series",
    stages: ["championnat national junior", "Open continental", "Grand Prix Challenge", "Mondial senior"],
    professionalPurses: false,
    basePurse: 0
  }
};
var lifeEvents = [
  { id: "leave-home", title: "Quitter le foyer familial", prompt: "\u{1F3E0} Une salle plus ambitieuse se trouve \xE0 plusieurs heures de route. Pour la rejoindre, il faudrait prendre un petit appartement et quitter le quotidien familial." },
  { id: "adult-rhythm", title: "Le rythme devient adulte", prompt: "\u23F1\uFE0F Les entra\xEEnements, les d\xE9placements et les obligations personnelles occupent d\xE9sormais chaque semaine. Ton entourage te demande de redevenir plus disponible." },
  { id: "relationship-pressure", title: "Une relation sous pression", prompt: "\u2764\uFE0F Une relation importante supporte de moins en moins les absences, les r\xE9gimes et les changements de calendrier." },
  { id: "first-staff", title: "Le premier cercle professionnel", prompt: "\u{1F91D} Un pr\xE9parateur, un kin\xE9 et un analyste proposent de travailler r\xE9guli\xE8rement avec toi, mais leurs services ont un co\xFBt." },
  { id: "hidden-fatigue", title: "La fatigue invisible", prompt: "\u{1FA79} Aucun diagnostic grave, mais ton sommeil, ton humeur et tes performances indiquent une accumulation pr\xE9occupante." },
  { id: "family-support", title: "La famille compte sur toi", prompt: "\u{1F468}\u200D\u{1F469}\u200D\u{1F466} Tes revenus progressent et certains proches commencent \xE0 consid\xE9rer que tu peux d\xE9sormais r\xE9gler plusieurs probl\xE8mes du foyer." },
  { id: "private-life", title: "Prot\xE9ger sa vie priv\xE9e", prompt: "\u{1F4F1} Une partie du public veut tout conna\xEEtre de ta vie. Chaque silence cr\xE9e des rumeurs et chaque publication devient un sujet." },
  { id: "staff-loyalty", title: "Un membre historique du staff", prompt: "\u{1F91D} Un membre pr\xE9sent depuis les d\xE9buts re\xE7oit une meilleure proposition ailleurs. Il accepterait de rester si son r\xF4le \xE9volue r\xE9ellement." },
  { id: "travel-solitude", title: "Les h\xF4tels se ressemblent", prompt: "\u{1F9F3} Les d\xE9placements s\u2019encha\xEEnent et les soir\xE9es loin de tes proches deviennent plus lourdes que les combats eux-m\xEAmes." },
  { id: "mentor-disagreement", title: "Le d\xE9saccord avec le mentor", prompt: "\u{1F5E3}\uFE0F Ton mentor refuse une \xE9volution propos\xE9e par le reste de l\u2019\xE9quipe. Pour la premi\xE8re fois, son exp\xE9rience et ton ambition tirent dans deux directions." },
  { id: "friend-wedding", title: "Un mariage pendant la pr\xE9paration", prompt: "\u{1F48D} Un ami tr\xE8s proche se marie \xE0 quelques jours du d\xE9part en camp. Ton absence serait comprise sportivement, mais difficilement sur le plan personnel." },
  { id: "old-neighborhood", title: "Retour dans ton ancien quartier", prompt: "\u{1F3D8}\uFE0F Une journ\xE9e libre te ram\xE8ne l\xE0 o\xF9 tout a commenc\xE9. Certains visages sont fiers, d\u2019autres estiment que tu as oubli\xE9 tes premi\xE8res promesses." },
  { id: "sleep-routine", title: "Le sommeil devient une priorit\xE9", prompt: "\u{1F319} Les analyses du staff montrent que tes horaires irr\xE9guliers ralentissent nettement la r\xE9cup\xE9ration malgr\xE9 la qualit\xE9 des entra\xEEnements." },
  { id: "team-boundaries", title: "D\xE9finir les limites de l\u2019\xE9quipe", prompt: "\u{1F6AA} Ton entourage sportif intervient d\xE9sormais dans les voyages, les repas et la vie priv\xE9e. Les r\xE9sultats progressent, mais l\u2019espace personnel dispara\xEEt." }
];
var notorietyEvents = [
  {
    id: "fan-photo",
    title: "Une photo avec un jeune fan",
    minNotoriety: 8,
    prompt: "\u{1F4F8} \xC0 la sortie d\u2019un entra\xEEnement, un jeune fan intimid\xE9 demande une photo. Son parent commence d\xE9j\xE0 \xE0 filmer la sc\xE8ne.",
    choices: [
      { id: "fan-photo-warm", text: "Prendre le temps de discuter et poser avec lui.", result: "Moment partag\xE9.", effects: { notoriety: 4, popularity: 4, composure: 1 }, resources: { reputation: 4, fatigue: 1 }, tendencies: { media: 1 } },
      { id: "fan-photo-fast", text: "Faire rapidement la photo puis repartir.", result: "Photo accord\xE9e.", effects: { notoriety: 2, popularity: 1 }, resources: { reputation: 1 } },
      { id: "fan-photo-refuse", text: "Refuser pour pr\xE9server ce moment priv\xE9.", result: "Distance gard\xE9e.", effects: { discipline: 1, popularity: -2 }, resources: { reputation: -2 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    id: "nightclub",
    title: "Une invitation en bo\xEEte de nuit",
    minNotoriety: 12,
    prompt: "\u{1F37E} Apr\xE8s une victoire, des connaissances proposent une soir\xE9e dans le club le plus en vue de la ville. Plusieurs t\xE9l\xE9phones sont d\xE9j\xE0 braqu\xE9s vers votre table.",
    choices: [
      { id: "nightclub-bottle", text: "Accepter et payer la plus grosse bouteille.", result: "Soir\xE9e remarqu\xE9e.", effects: { notoriety: 7, popularity: 5, discipline: -3 }, resources: { money: -850, fatigue: 16, morale: 6, reputation: -2 }, tendencies: { media: 3, risk: 3 } },
      { id: "nightclub-quiet", text: "Passer une heure puis rentrer discr\xE8tement.", result: "Pr\xE9sence ma\xEEtris\xE9e.", effects: { notoriety: 3, composure: 2 }, resources: { money: -120, fatigue: 5, morale: 2 }, tendencies: { professionalism: 2, media: 1 } },
      { id: "nightclub-sleep", text: "Refuser et rester dormir sagement.", result: "Repos pr\xE9serv\xE9.", effects: { discipline: 4, athleticism: 1, popularity: -1 }, resources: { fatigue: -7, health: 3 }, tendencies: { professionalism: 3, discretion: 1 } }
    ]
  },
  {
    id: "local-podcast",
    title: "Le podcast qui monte",
    minNotoriety: 14,
    prompt: "\u{1F399}\uFE0F Un podcast sportif local propose une longue interview sans questions pr\xE9par\xE9es. Une s\xE9quence forte pourrait circuler bien au-del\xE0 du public habituel.",
    choices: [
      { id: "podcast-open", text: "Parler franchement de mon parcours et de mes ambitions.", result: "Parole remarqu\xE9e.", effects: { notoriety: 6, popularity: 4, confidence: 2 }, resources: { reputation: 2 }, tendencies: { media: 3 } },
      { id: "podcast-controlled", text: "Pr\xE9parer les sujets avec mon entourage.", result: "Interview ma\xEEtris\xE9e.", effects: { notoriety: 4, composure: 3 }, resources: { money: -100, reputation: 4 }, tendencies: { professionalism: 2, media: 1 } },
      { id: "podcast-refuse", text: "Attendre une occasion m\xE9diatique plus importante.", result: "Silence choisi.", effects: { discipline: 2 }, resources: { reputation: -1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    id: "viral-training",
    title: "Un extrait d\u2019entra\xEEnement devient viral",
    minNotoriety: 10,
    prompt: "\u{1F4F1} Un partenaire publie une s\xE9quence spectaculaire du sparring. Les vues montent vite, mais la vid\xE9o r\xE9v\xE8le aussi une partie du travail tactique.",
    choices: [
      { id: "viral-share", text: "Relayer imm\xE9diatement la vid\xE9o.", result: "Vid\xE9o amplifi\xE9e.", effects: { notoriety: 8, popularity: 6, fightIq: -1 }, resources: { reputation: 2 }, tendencies: { media: 4, risk: 1 } },
      { id: "viral-edit", text: "Demander une version plus courte et moins r\xE9v\xE9latrice.", result: "Buzz contr\xF4l\xE9.", effects: { notoriety: 5, composure: 2 }, resources: { reputation: 4 }, tendencies: { professionalism: 2, media: 2 } },
      { id: "viral-delete", text: "Faire retirer la s\xE9quence.", result: "Secrets prot\xE9g\xE9s.", effects: { fightIq: 2, discipline: 2, popularity: -2 }, resources: { reputation: -1 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    id: "school-visit",
    title: "Retour devant les jeunes du quartier",
    minNotoriety: 18,
    prompt: "\u{1F3EB} Une \xE9cole proche de ton premier club t\u2019invite \xE0 raconter ton parcours. La visite prend une demi-journ\xE9e au milieu de la pr\xE9paration.",
    choices: [
      { id: "school-full", text: "Accepter et organiser une initiation compl\xE8te.", result: "Exemple local.", effects: { notoriety: 5, popularity: 6, composure: 2 }, resources: { family: 3, reputation: 7, fatigue: 4 }, tendencies: { familyFirst: 1, media: 1 } },
      { id: "school-short", text: "Passer bri\xE8vement entre deux s\xE9ances.", result: "Visite rapide.", effects: { notoriety: 3, popularity: 3 }, resources: { reputation: 3, fatigue: 1 } },
      { id: "school-decline", text: "D\xE9cliner pour ne pas perturber le camp.", result: "Camp prioritaire.", effects: { discipline: 3, popularity: -1 }, resources: { fatigue: -2 }, tendencies: { specialization: 2 } }
    ]
  },
  {
    id: "street-recognition",
    title: "Reconnu au mauvais moment",
    minNotoriety: 20,
    prompt: "\u{1F6A6} Dans la rue, un inconnu insiste pour te provoquer devant ses amis. Les passants filment avant m\xEAme que tu aies r\xE9pondu.",
    choices: [
      { id: "street-ignore", text: "Ignorer totalement et continuer mon chemin.", result: "Calme conserv\xE9.", effects: { composure: 4, discipline: 3, notoriety: 2 }, resources: { reputation: 5 }, tendencies: { professionalism: 3 } },
      { id: "street-answer", text: "R\xE9pondre fermement sans chercher le contact.", result: "Limite pos\xE9e.", effects: { confidence: 3, notoriety: 4 }, resources: { reputation: 1 }, tendencies: { media: 1 } },
      { id: "street-escalate", text: "Le confronter devant tout le monde.", result: "Sc\xE8ne film\xE9e.", effects: { notoriety: 9, confidence: 3, discipline: -5 }, resources: { reputation: -8, health: -2 }, tendencies: { infamy: 4, risk: 4 } }
    ]
  },
  {
    id: "charity-gala",
    title: "Un gala pour une association",
    minNotoriety: 24,
    prompt: "\u{1F932} Une association locale souhaite vendre aux ench\xE8res une s\xE9ance priv\xE9e avec toi. La soir\xE9e tombe la veille d\u2019un d\xE9placement sportif.",
    choices: [
      { id: "gala-attend", text: "Participer personnellement \xE0 toute la soir\xE9e.", result: "Pr\xE9sence g\xE9n\xE9reuse.", effects: { notoriety: 7, popularity: 7, composure: 1 }, resources: { reputation: 9, fatigue: 6 }, tendencies: { media: 2, familyFirst: 1 } },
      { id: "gala-donate", text: "Offrir la s\xE9ance mais \xE9viter le d\xE9placement.", result: "Soutien discret.", effects: { notoriety: 4, popularity: 3 }, resources: { reputation: 6, money: -250 }, tendencies: { discretion: 1 } },
      { id: "gala-refuse", text: "Refuser pour respecter le calendrier sportif.", result: "Calendrier prot\xE9g\xE9.", effects: { discipline: 2 }, resources: { reputation: -2, fatigue: -2 }, tendencies: { specialization: 1 } }
    ]
  },
  {
    id: "fashion-shoot",
    title: "Une s\xE9ance photo inattendue",
    minNotoriety: 30,
    prompt: "\u{1F4F7} Un magazine urbain propose une s\xE9ance photo loin de ton image sportive habituelle. Le cachet est modeste, mais la diffusion nationale.",
    choices: [
      { id: "fashion-bold", text: "Accepter la direction artistique la plus audacieuse.", result: "Nouvelle image.", effects: { notoriety: 9, popularity: 7, confidence: 2 }, resources: { money: 900, reputation: 1, fatigue: 4 }, tendencies: { media: 4 } },
      { id: "fashion-sport", text: "Accepter uniquement avec une identit\xE9 sportive.", result: "Image coh\xE9rente.", effects: { notoriety: 6, popularity: 4 }, resources: { money: 650, reputation: 4 }, tendencies: { professionalism: 2, media: 2 } },
      { id: "fashion-no", text: "Refuser pour rester concentr\xE9 sur le combat.", result: "Identit\xE9 sportive.", effects: { discipline: 3 }, resources: { reputation: 1 }, tendencies: { specialization: 2 } }
    ]
  },
  {
    id: "airport-fans",
    title: "Une arriv\xE9e qui attire les regards",
    minNotoriety: 26,
    prompt: "\u{1F6EC} Au retour d\u2019une comp\xE9tition, quelques supporters et deux vid\xE9astes attendent dans le hall. Le staff veut rejoindre rapidement le v\xE9hicule.",
    choices: [
      { id: "airport-stop", text: "M\u2019arr\xEAter pour tout le monde.", result: "Accueil partag\xE9.", effects: { notoriety: 5, popularity: 6 }, resources: { reputation: 6, fatigue: 4 }, tendencies: { media: 2 } },
      { id: "airport-team", text: "Laisser le staff organiser une courte file.", result: "Accueil organis\xE9.", effects: { notoriety: 4, composure: 2 }, resources: { reputation: 4, fatigue: 2 }, tendencies: { professionalism: 2 } },
      { id: "airport-exit", text: "Sortir par une porte secondaire.", result: "Retour discret.", effects: { discipline: 1, popularity: -2 }, resources: { fatigue: -3 }, tendencies: { discretion: 2 } }
    ]
  },
  {
    id: "gaming-stream",
    title: "Une vid\xE9o YouTube en direct",
    minNotoriety: 22,
    prompt: "\u{1F3AE} Un cr\xE9ateur YouTube populaire propose un direct d\xE9tendu autour d\u2019un jeu de combat. Le public est jeune et tr\xE8s diff\xE9rent de celui des comp\xE9titions.",
    choices: [
      { id: "stream-accept", text: "Participer et jouer le jeu \xE0 fond.", result: "Nouveau public.", effects: { notoriety: 7, popularity: 8, confidence: 1 }, resources: { money: 500, fatigue: 4 }, tendencies: { media: 4 } },
      { id: "stream-short", text: "Faire une apparition courte et encadr\xE9e.", result: "Passage efficace.", effects: { notoriety: 4, popularity: 4 }, resources: { money: 250, reputation: 2 }, tendencies: { media: 2, professionalism: 1 } },
      { id: "stream-refuse", text: "Refuser ce format trop \xE9loign\xE9 du sport.", result: "Distance m\xE9diatique.", effects: { discipline: 2, popularity: -1 }, tendencies: { discretion: 2 } }
    ]
  }
];
var coachNames = ["Marcus Hale", "Rafael Sato", "Idris Coleman", "Aleksandar Vukov", "Nassim Rahmani"];
var championNames = ["Dante Reed", "Kenji Arata", "Malik Stone", "Viktor Soren", "Thiago Varela"];
function randomItem(items) {
  return items[Math.floor(random() * items.length)];
}
function shuffled(items) {
  return [...items].sort(() => random() - 0.5);
}
function getPerformanceTier(record) {
  const winRate = getWinRate(record);
  if (record.wins >= 2 && winRate >= 0.8) return "dominant";
  if (winRate > 0.5) return "competitive";
  return "stagnant";
}
function scaledAmount(base, notoriety, season) {
  const notorietyMultiplier = notoriety >= 85 ? 2 : notoriety >= 65 ? 1.6 : notoriety >= 45 ? 1.3 : notoriety >= 25 ? 1.1 : 1;
  return Math.round(base * notorietyMultiplier * (1 + season * 0.1) / 50) * 50;
}
function commercialMultiplier(context) {
  if (!context.isProfessional) return context.record.wins >= 6 ? 0.55 : 0.3;
  const winRate = getWinRate(context.record);
  const performanceMultiplier = context.record.wins === 0 ? 0.12 : winRate <= 0.33 ? 0.22 : winRate <= 0.5 ? 0.42 : context.record.wins >= 4 ? 1 : 0.7;
  const contractMultiplier = context.contractStatus === "cancelled" ? 0.2 : context.contractStatus === "probation" ? 0.55 : 1;
  return performanceMultiplier * contractMultiplier;
}
function mediaCommercialMultiplier(context) {
  const mediaNotoriety = context.mediaNotoriety ?? 0;
  return mediaNotoriety >= 70 ? 2 : mediaNotoriety >= 50 ? 1.5 : mediaNotoriety >= 30 ? 1 : mediaNotoriety >= 15 ? 0.6 : 0.25;
}
function standardLifeChoices(id, season) {
  return [
    { id: `${id}-career`, text: "Faire passer la carri\xE8re en premier.", result: "Priorit\xE9 sportive.", effects: { discipline: 3, technique: 2, composure: -1 }, resources: { family: -5, morale: -2, fatigue: 5 }, tendencies: { professionalism: 2, specialization: 1 } },
    { id: `${id}-balance`, text: "Construire un compromis durable.", result: "\xC9quilibre fragile.", effects: { composure: 3, fightIq: 1 }, resources: { family: 4, money: -50 - season * 20, fatigue: 2 }, tendencies: { familyFirst: 1, analysis: 1 } },
    { id: `${id}-personal`, text: "Prot\xE9ger d\u2019abord ma vie personnelle.", result: "Vie pr\xE9serv\xE9e.", effects: { resilience: 2, confidence: 1, discipline: -2 }, resources: { family: 6, morale: 5, fatigue: -4 }, tendencies: { familyFirst: 2 } }
  ];
}
function createLifeEvent(season, context, event) {
  return {
    id: `adult-life-${event.id}`,
    year: season + 3,
    category: "Personnel",
    title: event.title,
    prompt: event.prompt.replace("la ville", context.background.homeCity),
    timeCost: 3,
    choices: event.choices ?? standardLifeChoices(`adult-life-${event.id}`, season)
  };
}
function createCampEvent(season, style) {
  const calendarYear = 2028 + season;
  const campTitles = [
    "Pr\xE9paration physique",
    "Camp technique",
    "Pr\xE9paration du championnat",
    "Camp en altitude",
    "Cycle de perfectionnement",
    "Pr\xE9paration estivale",
    "Camp international"
  ];
  const campThemes = [
    ["volume technique", "pr\xE9paration physique", "r\xE9cup\xE9ration"],
    ["d\xE9fense sp\xE9cifique", "puissance", "analyse vid\xE9o"],
    ["sparrings difficiles", "cardio long", "mobilit\xE9"],
    ["pr\xE9cision", "explosivit\xE9", "gestion du poids"]
  ][season % 4];
  return {
    id: `adult-camp-${season}`,
    year: season + 3,
    category: "Sport",
    title: `${campTitles[season]} \xB7 ${calendarYear}`,
    prompt: `\u{1F3CB}\uFE0F En ${calendarYear}, le prochain cycle de ${style.shortName} dure dix semaines. Le staff veut donner une priorit\xE9 claire \xE0 la pr\xE9paration plut\xF4t que disperser le travail.`,
    timeCost: 3,
    choices: [
      { id: `camp-${season}-technical`, text: `Prioriser le ${campThemes[0]}.`, result: "Camp technique.", effects: { technique: 4, fightIq: 2 }, resources: { money: -250 - season * 60, fatigue: 8 }, tendencies: { specialization: 2, workEthic: 2 }, fightPreparation: 5 },
      { id: `camp-${season}-physical`, text: `Prioriser la ${campThemes[1]}.`, result: "Camp physique.", effects: { athleticism: 4, resilience: 2 }, resources: { money: -180 - season * 50, fatigue: 11, health: -1 }, tendencies: { toughness: 2, workEthic: 2 }, fightPreparation: 6 },
      { id: `camp-${season}-smart`, text: `Prioriser la ${campThemes[2]}.`, result: "Camp ma\xEEtris\xE9.", effects: { composure: 3, defense: 3, discipline: 1 }, resources: { money: -220 - season * 40, fatigue: 4, health: 3 }, tendencies: { analysis: 2, professionalism: 2 }, fightPreparation: 7 }
    ]
  };
}
function createEducationEvent(context) {
  const olympicText = context.style.olympicPath ? `Le p\xF4le national propose un cursus sport-\xE9tudes avec acc\xE8s aux s\xE9lections de ${context.style.shortName}.` : `Une universit\xE9 propose un cursus am\xE9nag\xE9 et un programme sportif renforc\xE9 autour du ${context.style.shortName}.`;
  return {
    id: "adult-education-choice",
    year: 3,
    category: "Personnel",
    title: "\xC9tudier ou se professionnaliser",
    prompt: `\u{1F393} \xC0 18 ans, une d\xE9cision structure les prochaines saisons. ${olympicText}`,
    timeCost: 3,
    choices: [
      { id: "adult-sport-study", text: "Choisir le cursus sport-\xE9tudes.", result: "Double projet.", effects: { discipline: 4, fightIq: 2, notoriety: 2 }, resources: { money: -500, fatigue: 8, family: 4 }, tendencies: { professionalism: 3, analysis: 2 } },
      { id: "adult-full-time", text: "Me consacrer enti\xE8rement au sport.", result: "Tout miser.", effects: { technique: 5, athleticism: 3, confidence: 2 }, resources: { money: -900, family: -2, fatigue: 6 }, tendencies: { specialization: 4, risk: 2 } },
      { id: "adult-work-study", text: "Travailler et conserver un entra\xEEnement am\xE9nag\xE9.", result: "S\xE9curit\xE9 choisie.", effects: { resilience: 3, discipline: 2, technique: -1 }, resources: { money: 1400, fatigue: 12, morale: 1 }, tendencies: { familyFirst: 2, workEthic: 2 } }
    ]
  };
}
function createContractEvent(season, context, circuit, tier) {
  if (season === 0) return createEducationEvent(context);
  const notoriety = context.traits.notoriety;
  const sportingNotoriety = context.sportingNotoriety ?? 0;
  const mediaNotoriety = context.mediaNotoriety ?? 0;
  const choiceHistory = context.choiceHistory ?? [];
  const hasActiveContract = context.isProfessional || context.contractStatus === "active" || context.contractStatus === "probation";
  if (season === 1) {
    const amount = scaledAmount(tier === "dominant" ? 3500 : tier === "competitive" ? 1800 : 900, sportingNotoriety, season);
    const professionalContract = circuit.professionalPurses;
    const organization = professionalContract ? circuit.developmentLeague : circuit.federation;
    return {
      id: "adult-first-contract",
      year: 4,
      category: "Finances",
      title: professionalContract ? "Le premier contrat professionnel" : "Le premier contrat d\u2019athl\xE8te",
      prompt: `\u{1F4C4} ${organization} veut encadrer ta prochaine saison. ${professionalContract ? "Cette ligue priv\xE9e te fait automatiquement passer professionnel : seuls tes combats professionnels formeront d\xE9sormais ton nouveau bilan." : "Le contrat finance ton parcours, mais tes comp\xE9titions restent inscrites dans le circuit f\xE9d\xE9ral."} Il apporte ${amount.toLocaleString("fr-FR")} \u20AC et impose des dates ainsi que des obligations m\xE9diatiques.`,
      timeCost: 3,
      choices: [
        { id: "contract-sign", text: `Signer le contrat ${professionalContract ? "professionnel" : "sportif"} complet.`, result: professionalContract ? "Passage professionnel." : "Statut encadr\xE9.", effects: { notoriety: 6, confidence: 2 }, resources: { money: amount, reputation: 5, fatigue: 5 }, tendencies: { professionalism: 3, media: 1 }, startsProfessionalCareer: professionalContract, activatesContract: true, newPath: `${organization} \xB7 contrat ${professionalContract ? "professionnel" : "sportif"}` },
        { id: "contract-negotiate", text: `N\xE9gocier un contrat ${professionalContract ? "professionnel" : "sportif"} plus souple.`, result: professionalContract ? "D\xE9buts professionnels." : "Accord sportif.", effects: { composure: 2, fightIq: 1, notoriety: 3 }, resources: { money: Math.round(amount * 0.65), reputation: 3 }, tendencies: { professionalism: 2 }, startsProfessionalCareer: professionalContract, activatesContract: true, newPath: `${organization} \xB7 contrat souple` },
        { id: "contract-refuse", text: "Rester libre pour choisir mes comp\xE9titions.", result: "Offre retir\xE9e.", effects: { confidence: 1, discipline: 1, notoriety: -2 }, resources: { reputation: -4 }, tendencies: { risk: 2, specialization: 1 }, newPath: `${context.currentPath} \xB7 sans contrat` }
      ]
    };
  }
  if (season === 3 && choiceHistory.includes("contract-refuse") && !choiceHistory.includes("contract-second-refuse") && !hasActiveContract) {
    return createFollowUpContractEvent("second", context, circuit);
  }
  if (season === 5 && choiceHistory.includes("contract-second-refuse") && !hasActiveContract) {
    return createFollowUpContractEvent("final", context, circuit);
  }
  if (season === 2) {
    const hasProfessionalWin = !context.isProfessional || context.record.wins > 0;
    const mediaSponsor = !hasProfessionalWin && mediaNotoriety >= 18;
    const sponsorAmount = mediaSponsor ? Math.max(400, Math.round(scaledAmount(900, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50) : Math.max(250, Math.round(scaledAmount(1400, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50);
    return {
      id: "adult-specialist-sponsor",
      year: 5,
      category: "M\xE9dias",
      title: hasProfessionalWin ? "Une marque sp\xE9cialis\xE9e" : mediaSponsor ? "Un sponsor venu des r\xE9seaux" : "Un soutien mat\xE9riel limit\xE9",
      prompt: hasProfessionalWin ? `\u{1F94A} Une marque d\u2019\xE9quipement de combat propose ${sponsorAmount.toLocaleString("fr-FR")} \u20AC par an, du mat\xE9riel et quelques apparitions sur ses r\xE9seaux. L\u2019offre reste directement li\xE9e \xE0 tes r\xE9sultats.` : mediaSponsor ? `\u{1F4F1} Tes r\xE9sultats professionnels ne convainquent pas encore les \xE9quipementiers, mais ta visibilit\xE9 hors combat attire une marque num\xE9rique. Elle propose ${sponsorAmount.toLocaleString("fr-FR")} \u20AC pour du contenu sur les r\xE9seaux.` : "\u{1F94A} Sans victoire professionnelle, aucune marque ne veut encore payer un v\xE9ritable partenariat. Un \xE9quipementier local accepte seulement de fournir du mat\xE9riel pour le prochain combat.",
      timeCost: 3,
      choices: [
        { id: "specialist-exclusive", text: hasProfessionalWin ? "Accepter l\u2019exclusivit\xE9." : mediaSponsor ? "Cr\xE9er le contenu demand\xE9 par la marque." : "Accepter le mat\xE9riel sans paiement.", result: hasProfessionalWin ? "Sponsor exclusif." : mediaSponsor ? "Sponsor num\xE9rique." : "Mat\xE9riel fourni.", effects: { notoriety: hasProfessionalWin || mediaSponsor ? 4 : 1, popularity: hasProfessionalWin || mediaSponsor ? 3 : 1 }, resources: { money: hasProfessionalWin || mediaSponsor ? sponsorAmount : 0, reputation: 2, fatigue: 2 }, tendencies: { media: 2, professionalism: 2 } },
        { id: "specialist-limited", text: mediaSponsor ? "Limiter le partenariat \xE0 une seule vid\xE9o." : "Limiter le partenariat au prochain combat.", result: "Accord limit\xE9.", effects: { notoriety: hasProfessionalWin || mediaSponsor ? 2 : 1, popularity: 1 }, resources: { money: hasProfessionalWin || mediaSponsor ? Math.round(sponsorAmount * 0.45) : 100, reputation: 2 }, tendencies: { professionalism: 2 } },
        { id: "specialist-refuse", text: "Refuser pour pr\xE9server mon image.", result: "Image prot\xE9g\xE9e.", effects: { discipline: 2, composure: 1 }, resources: { money: -150 }, tendencies: { discretion: 2 } }
      ]
    };
  }
  if (season === 3) {
    const winRate = getWinRate(context.record);
    const sportingAdvertising = context.isProfessional ? context.record.wins >= 2 && winRate >= 0.5 && sportingNotoriety >= 10 : context.record.wins >= 7 && sportingNotoriety >= 24;
    const mediaAdvertising = mediaNotoriety >= 30;
    const advertisingEligible = sportingAdvertising || mediaAdvertising;
    const adAmount = advertisingEligible ? sportingAdvertising ? Math.round(scaledAmount(2800, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50 : Math.round(scaledAmount(1800, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50 : 350;
    return {
      id: "adult-advertising",
      year: 6,
      category: "M\xE9dias",
      title: advertisingEligible ? "La premi\xE8re publicit\xE9" : "Une apparition locale",
      prompt: advertisingEligible ? sportingAdvertising ? `\u{1F4FA} Tes victoires rendent ton profil cr\xE9dible pour une campagne sp\xE9cialis\xE9e \xE0 ${adAmount.toLocaleString("fr-FR")} \u20AC. La marque veut associer ton image \xE0 une boisson de r\xE9cup\xE9ration.` : `\u{1F4FA} Ton audience s\u2019est construite hors des combats. Une marque grand public propose ${adAmount.toLocaleString("fr-FR")} \u20AC pour une campagne num\xE9rique qui repose uniquement sur ton image.` : `\u{1F4FA} Les marques nationales attendent encore des victoires. Une salle locale propose ${adAmount.toLocaleString("fr-FR")} \u20AC pour une courte apparition lors de son inauguration.`,
      timeCost: 3,
      choices: [
        { id: "ad-accept", text: advertisingEligible ? "Tourner la publicit\xE9 sans poser de question." : "Accepter l\u2019apparition locale.", result: advertisingEligible ? "Publicit\xE9 diffus\xE9e." : "Pr\xE9sence locale.", effects: { notoriety: advertisingEligible ? 6 : 2, popularity: advertisingEligible ? 4 : 2, discipline: advertisingEligible ? -2 : 0 }, resources: { money: adAmount, reputation: advertisingEligible ? -2 : 2 }, tendencies: { media: advertisingEligible ? 4 : 1, risk: advertisingEligible ? 2 : 0 } },
        { id: "ad-control", text: advertisingEligible ? "Exiger un droit de regard sur le message." : "N\xE9gocier une s\xE9ance avec les jeunes du club.", result: "Image contr\xF4l\xE9e.", effects: { notoriety: advertisingEligible ? 4 : 2, popularity: 3, composure: 2 }, resources: { money: advertisingEligible ? Math.round(adAmount * 0.7) : 200, reputation: 3 }, tendencies: { professionalism: 3, media: 2 } },
        { id: "ad-refuse", text: "Refuser un produit que je ne comprends pas.", result: "Cr\xE9dibilit\xE9 gard\xE9e.", effects: { discipline: 3, notoriety: 2 }, resources: { reputation: 5 }, tendencies: { professionalism: 2, discretion: 1 } }
      ]
    };
  }
  if (season === 4 && (context.style.id === "mma" || context.secondarySports.length > 0 || context.mmaPathUnlocked)) {
    const coach = randomItem(coachNames);
    const champion = randomItem(championNames);
    if (context.style.id === "mma") {
      return {
        id: "adult-mma-elite-coach",
        year: 7,
        category: "Sport",
        title: `${coach} veut reconstruire ton \xE9quipe`,
        prompt: `\u{1F94B} ${coach}, l\u2019entra\xEEneur de ${champion}, champion actuel de l\u2019Ultimate Titan Championship, suit ta progression en MMA. Il te propose de rejoindre son \xE9quipe et de pr\xE9parer tes prochains combats aux c\xF4t\xE9s du champion.`,
        timeCost: 3,
        choices: [
          { id: "mma-elite-coach-switch", text: `Quitter mon \xE9quipe et rejoindre d\xE9finitivement le camp de ${coach}.`, result: "Nouveau staff.", effects: { fightIq: 5, defense: 4, technique: 3, notoriety: 5, confidence: 2 }, resources: { money: -1800, fatigue: 10, family: -3, reputation: 5, morale: 3 }, tendencies: { professionalism: 4, versatility: 3, risk: 2 }, newPath: `\xC9quipe \xE9lite de ${coach}` },
          { id: "mma-elite-coach-camp", text: `Faire un camp avec ${champion} sans quitter mon entra\xEEneur.`, result: "Camp partag\xE9.", effects: { fightIq: 4, defense: 3, athleticism: 2, notoriety: 3 }, resources: { money: -900, fatigue: 8, reputation: 3, morale: 2 }, tendencies: { professionalism: 3, versatility: 2 }, newPath: `${context.currentPath} \xB7 camp invit\xE9 chez ${coach}` },
          { id: "mma-elite-coach-loyal", text: "Rester fid\xE8le \xE0 mon entra\xEEneur actuel et poursuivre notre projet.", result: "Staff maintenu.", effects: { discipline: 4, composure: 3, confidence: 2 }, resources: { family: 3, morale: 3 }, tendencies: { specialization: 3, professionalism: 2 }, newPath: `${context.currentPath} \xB7 \xE9quipe historique` }
        ]
      };
    }
    return {
      id: "adult-mma-elite-sparring",
      year: 7,
      category: "Sport",
      title: `${coach} t\u2019a rep\xE9r\xE9`,
      prompt: `\u{1F94B} Le c\xE9l\xE8bre coach de MMA ${coach} veut te faire venir dans sa salle. Il te propose un sparring en ${context.style.shortName} avec ${champion}, champion actuel de l\u2019Ultimate Titan Championship. Il ne promet aucun contrat.`,
      timeCost: 3,
      choices: [
        { id: "mma-sparring-accept", text: "Accepter et commencer une transition compl\xE8te vers le MMA.", result: "Virage MMA.", effects: { fightIq: 5, notoriety: 6, confidence: 3, defense: 2, technique: -2 }, resources: { money: -900, fatigue: 14, reputation: 6 }, tendencies: { versatility: 5, risk: 2 }, opensMmaPath: true, newStyleId: "mma", newPath: "Transition professionnelle vers le MMA" },
        { id: "mma-sparring-team", text: "Venir avec mon coach actuel.", result: "Contact prudent.", effects: { fightIq: 3, composure: 3, notoriety: 3 }, resources: { money: -1200, fatigue: 9, family: 2 }, tendencies: { professionalism: 3, versatility: 2 }, opensMmaPath: true },
        { id: "mma-sparring-refuse", text: `Rester concentr\xE9 sur le ${context.style.shortName}.`, result: "Voie maintenue.", effects: { technique: 4, discipline: 3 }, resources: { reputation: -1 }, tendencies: { specialization: 4 }, newPath: `Carri\xE8re sp\xE9cialis\xE9e en ${context.style.shortName}` }
      ]
    };
  }
  if (season === 5) {
    const availableMoney = Math.max(0, context.money ?? 0);
    const propertyEligible = availableMoney >= 15e3 && (context.isProfessional ? context.record.wins >= 3 && getWinRate(context.record) >= 0.5 : context.record.wins >= 8);
    if (!propertyEligible) {
      return {
        id: "adult-financial-reality",
        year: 8,
        category: "Finances",
        title: "Faire durer la carri\xE8re",
        prompt: `\u{1F4B6} Avec ${Math.round(availableMoney).toLocaleString("fr-FR")} \u20AC disponibles et des r\xE9sultats encore fragiles, aucun achat immobilier s\xE9rieux n\u2019est envisageable. Il faut s\xE9curiser les prochains mois.`,
        timeCost: 3,
        choices: [
          { id: "finance-part-time", text: "Reprendre une activit\xE9 \xE0 temps partiel.", result: "Revenus stabilis\xE9s.", effects: { resilience: 3, discipline: 2, athleticism: -1 }, resources: { money: 3200, fatigue: 10, morale: -1 }, tendencies: { workEthic: 3, familyFirst: 1 } },
          { id: "finance-cut-camp", text: "R\xE9duire les d\xE9penses du prochain camp.", result: "Budget resserr\xE9.", effects: { fightIq: 2, technique: -1 }, resources: { money: 900, fatigue: -2 }, tendencies: { analysis: 2 } },
          { id: "finance-small-loan", text: "Demander une avance \xE0 mon entourage.", result: "Aide temporaire.", effects: { confidence: -2 }, resources: { money: 1800, family: -5, morale: 2 }, tendencies: { familyFirst: 1 } }
        ]
      };
    }
    const savings = Math.min(Math.round(availableMoney * 0.4 / 500) * 500, scaledAmount(1e4, notoriety, season));
    return {
      id: "adult-property-choice",
      year: 8,
      category: "Finances",
      title: "Une premi\xE8re d\xE9cision patrimoniale",
      prompt: `\u{1F3E1} Tes revenus et ton \xE9pargne permettent d\u2019envisager un apport proche de ${savings.toLocaleString("fr-FR")} \u20AC. Un conseiller te pr\xE9sente plusieurs choix, sans pouvoir garantir leur r\xE9sultat.`,
      timeCost: 3,
      choices: [
        { id: "property-buy", text: "Utiliser l\u2019\xE9pargne comme apport pour un logement.", result: "Logement achet\xE9.", effects: { composure: 3, confidence: 2 }, resources: { money: -savings, family: 7, morale: 5 }, tendencies: { familyFirst: 2, professionalism: 2 } },
        { id: "property-invest", text: "Placer progressivement dans des fonds diversifi\xE9s.", result: "Placement prudent.", effects: { fightIq: 2, discipline: 2 }, resources: { money: -Math.round(savings * 0.55), morale: 1 }, tendencies: { analysis: 3, professionalism: 2 } },
        { id: "property-risk", text: "Suivre un partenaire qui promet un rendement exceptionnel.", result: "Placement risqu\xE9.", effects: { confidence: 3, discipline: -2 }, resources: { money: -Math.round(savings * 0.8), family: -3 }, tendencies: { risk: 4 } }
      ]
    };
  }
  const sportingPartnership = context.isProfessional && context.record.wins >= 5 && getWinRate(context.record) >= 0.6 && sportingNotoriety >= 28 && context.contractStatus !== "cancelled";
  const mediaPartnership = mediaNotoriety >= 55 && notoriety >= 50;
  const partnershipEligible = sportingPartnership || mediaPartnership;
  if (!partnershipEligible) {
    const comebackAmount = context.contractStatus === "cancelled" ? 500 : Math.max(600, Math.round(1400 * commercialMultiplier(context) / 50) * 50);
    return {
      id: "adult-career-rebuild",
      year: 9,
      category: "Finances",
      title: context.contractStatus === "cancelled" ? "Repartir sans contrat" : "Une carri\xE8re encore fragile",
      prompt: context.contractStatus === "cancelled" ? `\u{1F4C4} Depuis la r\xE9siliation, les grandes organisations ne garantissent plus rien. Un promoteur r\xE9gional offre ${comebackAmount.toLocaleString("fr-FR")} \u20AC pour un combat unique.` : `\u{1F4C9} Ton palmar\xE8s ne justifie pas encore un partenariat grand public. Une petite marque locale propose seulement ${comebackAmount.toLocaleString("fr-FR")} \u20AC et du mat\xE9riel.`,
      timeCost: 3,
      choices: [
        { id: "rebuild-accept", text: "Accepter cette offre modeste.", result: "Relance modeste.", effects: { confidence: 2, notoriety: 2 }, resources: { money: comebackAmount, reputation: 2 }, tendencies: { professionalism: 2, workEthic: 2 } },
        { id: "rebuild-negotiate", text: "Demander une prime uniquement en cas de victoire.", result: "Prime n\xE9goci\xE9e.", effects: { fightIq: 2, confidence: 1 }, resources: { money: Math.round(comebackAmount * 0.35), reputation: 1 }, tendencies: { risk: 2, professionalism: 1 } },
        { id: "rebuild-refuse", text: "Refuser et reconstruire sportivement.", result: "Priorit\xE9 sportive.", effects: { discipline: 3, technique: 2 }, resources: { money: -300, fatigue: 2 }, tendencies: { specialization: 2 } }
      ]
    };
  }
  const partnershipAmount = sportingPartnership ? Math.round(scaledAmount(6500, sportingNotoriety, season) * commercialMultiplier(context) / 50) * 50 : Math.round(scaledAmount(4200, mediaNotoriety, season) * mediaCommercialMultiplier(context) / 50) * 50;
  return {
    id: "adult-broad-partnership",
    year: 9,
    category: "M\xE9dias",
    title: sportingPartnership ? "Une marque grand public" : "Ta notori\xE9t\xE9 devient une activit\xE9",
    prompt: sportingPartnership ? `\u{1F310} Tes r\xE9sultats sportifs attirent une marque grand public qui offre ${partnershipAmount.toLocaleString("fr-FR")} \u20AC et une campagne continentale. Une clause lui permet toutefois d\u2019utiliser ton image pendant trois ans.` : `\u{1F310} Malgr\xE9 un parcours sportif irr\xE9gulier, ton audience n\xE9e des r\xE9seaux, des pol\xE9miques et des apparitions publiques vaut d\xE9sormais ${partnershipAmount.toLocaleString("fr-FR")} \u20AC pour une marque lifestyle. Le contrat d\xE9pend de ton activit\xE9 m\xE9diatique, pas de tes victoires.`,
    timeCost: 3,
    choices: [
      { id: "broad-sign", text: "Signer pour s\xE9curiser les revenus.", result: "Partenariat sign\xE9.", effects: { notoriety: 12, popularity: 7 }, resources: { money: partnershipAmount, reputation: 3, fatigue: 4 }, tendencies: { media: 4, professionalism: 1 } },
      { id: "broad-lawyer", text: "Payer un avocat pour ren\xE9gocier la clause.", result: "Clause r\xE9duite.", effects: { notoriety: 8, composure: 3 }, resources: { money: Math.round(partnershipAmount * 0.55) - 1800, reputation: 5 }, tendencies: { professionalism: 4, analysis: 2 } },
      { id: "broad-refuse", text: "Refuser de c\xE9der mon image aussi longtemps.", result: "Libert\xE9 conserv\xE9e.", effects: { discipline: 2, confidence: 2 }, resources: { reputation: 2 }, tendencies: { discretion: 2 } }
    ]
  };
}
function createFollowUpContractEvent(step, context, circuit) {
  const professionalContract = circuit.professionalPurses;
  const totalFights = context.record.wins + context.record.losses;
  const winRate = getWinRate(context.record);
  const strongRun = context.record.wins >= 6 && winRate >= 0.7;
  const difficultRun = context.record.losses >= 3 || totalFights >= 6 && winRate < 0.55;
  const offerLevel = strongRun ? "better" : difficultRun ? "lower" : "steady";
  const baseAmount = offerLevel === "better" ? 6200 : offerLevel === "lower" ? 1100 : 3200;
  const lateMultiplier = step === "final" ? 1.18 : 1;
  const amount = Math.max(
    offerLevel === "lower" ? 700 : 1500,
    Math.round(scaledAmount(baseAmount, context.sportingNotoriety ?? 0, step === "second" ? 3 : 5) * lateMultiplier / 50) * 50
  );
  const organization = professionalContract ? step === "second" ? circuit.continentalPromotion : circuit.eliteCircuit : step === "final" ? circuit.eliteCircuit : offerLevel === "better" ? circuit.developmentLeague : offerLevel === "lower" ? circuit.federation : circuit.nationalPromotion;
  const contractLabel = professionalContract ? "professionnel" : "sportif";
  const title = offerLevel === "better" ? "Une offre nettement sup\xE9rieure" : offerLevel === "lower" ? "Une offre sous conditions" : "Une nouvelle proposition";
  const performanceText = offerLevel === "better" ? `Depuis ton refus, ton bilan amateur de ${context.record.wins}-${context.record.losses} a pris de la valeur. ${organization}, une organisation concurrente, propose un meilleur contrat ${contractLabel}` : offerLevel === "lower" ? `Depuis ton refus, plusieurs d\xE9faites ont r\xE9duit ton pouvoir de n\xE9gociation. ${organization} propose malgr\xE9 tout un contrat ${contractLabel} plus court et moins r\xE9mun\xE9rateur` : `Deux saisons apr\xE8s ton refus, ton bilan amateur de ${context.record.wins}-${context.record.losses} reste cr\xE9dible. ${organization}, une nouvelle organisation, propose un contrat ${contractLabel} r\xE9\xE9valu\xE9`;
  const prefix = step === "second" ? "contract-second" : "contract-final";
  return {
    id: `adult-${prefix}`,
    year: step === "second" ? 6 : 8,
    category: "Finances",
    title,
    prompt: `\u{1F4C4} ${performanceText}. L\u2019offre garantit ${amount.toLocaleString("fr-FR")} \u20AC et adapte les prochaines oppositions \xE0 ton niveau actuel.`,
    timeCost: 3,
    choices: [
      {
        id: `${prefix}-sign`,
        text: `Accepter cette nouvelle offre ${contractLabel}.`,
        result: professionalContract ? "Passage professionnel." : "Parcours s\xE9curis\xE9.",
        effects: { notoriety: offerLevel === "better" ? 7 : 3, confidence: offerLevel === "lower" ? 1 : 3 },
        resources: { money: amount, reputation: offerLevel === "lower" ? 1 : 5, fatigue: 4 },
        tendencies: { professionalism: 4 },
        startsProfessionalCareer: professionalContract,
        activatesContract: true,
        newPath: `${organization} \xB7 contrat ${contractLabel}`
      },
      {
        id: `${prefix}-negotiate`,
        text: offerLevel === "lower" ? "Accepter avec une clause de sortie apr\xE8s deux victoires." : "N\xE9gocier une prime li\xE9e aux prochaines victoires.",
        result: "Accord ren\xE9goci\xE9.",
        effects: { fightIq: 2, composure: 2, notoriety: 2 },
        resources: { money: Math.round(amount * 0.62), reputation: 3 },
        tendencies: { professionalism: 3, analysis: 2 },
        startsProfessionalCareer: professionalContract,
        activatesContract: true,
        newPath: `${organization} \xB7 contrat \xE0 objectifs`
      },
      {
        id: `${prefix}-refuse`,
        text: "Refuser encore et poursuivre le circuit amateur.",
        result: "Offre d\xE9finitivement retir\xE9e.",
        effects: { discipline: 2, confidence: offerLevel === "lower" ? 0 : -2, notoriety: step === "final" ? -4 : -2 },
        resources: { reputation: step === "final" ? -8 : offerLevel === "better" ? -6 : -4 },
        tendencies: { risk: 2, specialization: 2 },
        newPath: `${context.currentPath} \xB7 ind\xE9pendant`
      }
    ]
  };
}
function fightChoices(season, opponent, opponentRating, purse, purseResources) {
  const sets = [
    [
      { suffix: "read", text: "Lire le d\xE9but avant d\u2019acc\xE9l\xE9rer.", effects: { fightIq: 3, defense: 2 }, focus: ["fightIq", "defense", "composure"] },
      { suffix: "pace", text: "Imposer imm\xE9diatement un rythme \xE9lev\xE9.", effects: { athleticism: 3, confidence: 2 }, focus: ["athleticism", "confidence", "resilience"] },
      { suffix: "craft", text: "Chercher la ma\xEEtrise technique.", effects: { technique: 4, discipline: 1 }, focus: ["technique", "discipline", "fightIq"] }
    ],
    [
      { suffix: "counter", text: "Attirer l\u2019adversaire dans mes contres.", effects: { defense: 3, composure: 2 }, focus: ["defense", "composure", "fightIq"] },
      { suffix: "body", text: "Construire le combat sur l\u2019usure.", effects: { resilience: 3, technique: 2 }, focus: ["resilience", "technique", "discipline"] },
      { suffix: "surprise", text: "Pr\xE9parer une strat\xE9gie inattendue.", effects: { fightIq: 4, confidence: 1 }, focus: ["fightIq", "confidence", "technique"] }
    ]
  ][season % 2];
  return sets.map((strategy, index) => ({
    id: `adult-fight-${season}-${strategy.suffix}`,
    text: strategy.text,
    result: "Combat disput\xE9.",
    effects: strategy.effects,
    resources: { ...purseResources, money: purse, fatigue: 13 + index * 3, health: index === 1 ? -3 : -1 },
    tendencies: index === 0 ? { analysis: 2 } : index === 1 ? { toughness: 2 } : { professionalism: 2 },
    fight: {
      opponent,
      opponentRating: opponentRating + index,
      focus: strategy.focus,
      volatility: index === 2 ? 0.08 : 0.04,
      prizeChance: purse === 0 ? 0.18 : void 0,
      prizeMoney: purse === 0 ? 800 + season * 350 : void 0
    }
  }));
}
function decisiveFightChoices(season, opponent, stage, opponentRating, purse, purseResources, context) {
  const grapplingStyle = ["bjj", "wrestling", "judo"].includes(context.style.id);
  const strikingStyle = ["boxing", "muay-thai", "kickboxing", "taekwondo"].includes(context.style.id);
  const groundBackground = ["bjj", "wrestling", "judo"].includes(context.background.style.id);
  const secondaryGround = context.secondarySports.some((sport) => /jjb|judo|lutte|grappling|mma/i.test(sport));
  const groundBonus = groundBackground ? 4 : secondaryGround ? 2 : context.style.id === "mma" ? 1 : -2;
  const strikingBonus = strikingStyle ? 3 : 0;
  const baseResources = { ...purseResources, money: purse };
  if (context.style.id === "mma") {
    return [
      { id: `adult-live-${season}-ko`, text: "Profiter de son visage ouvert pour chercher le KO.", result: "Assaut lanc\xE9.", resources: { ...baseResources, fatigue: 20, health: -5 }, tendencies: { risk: 4, media: 2 }, winEffects: { notoriety: 8, popularity: 6, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, lossResources: { health: -6 }, winResult: "ko spectaculaire !", lossResult: "contr\xE9 dans l\u2019\xE9change.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating + 2, focus: ["athleticism", "technique", "confidence"], bonus: strikingBonus, volatility: 0.1 } },
      { id: `adult-live-${season}-submission`, text: "Changer de niveau et chercher la soumission.", result: "Transition au sol.", resources: { ...baseResources, fatigue: 17, health: -3 }, tendencies: { versatility: 3, analysis: 2 }, winEffects: { grappling: 3, fightIq: 2, notoriety: 6 }, winResources: { reputation: 7 }, lossEffects: { confidence: -2 }, winResult: "soumission !", lossResult: "position renvers\xE9e.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating, focus: ["grappling", "fightIq", "technique"], bonus: groundBonus, volatility: 0.06 } },
      { id: `adult-live-${season}-safe`, text: "Rester prudent et prot\xE9ger l\u2019avantage.", result: "Gestion tactique.", resources: { ...baseResources, fatigue: 13, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { composure: 2, defense: 2, notoriety: 3 }, winResult: "victoire ma\xEEtris\xE9e.", lossResult: "d\xE9cision perdue.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating - 1, focus: ["defense", "composure", "fightIq"], volatility: 0.03 } }
    ];
  }
  if (grapplingStyle) {
    return [
      { id: `adult-live-${season}-finish`, text: context.style.id === "judo" ? "Tenter la projection pour ippon." : context.style.id === "wrestling" ? "Chercher la projection d\xE9cisive." : "Tout miser sur la soumission.", result: "Finale attaqu\xE9e.", resources: { ...baseResources, fatigue: 18, health: -2 }, tendencies: { risk: 4, specialization: 3 }, winEffects: { grappling: 3, notoriety: 7, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, winResult: context.style.id === "judo" ? "ippon !" : context.style.id === "wrestling" ? "projection d\xE9cisive !" : "soumission !", lossResult: "attaque renvers\xE9e.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating + 1, focus: ["grappling", "technique", "confidence"], bonus: groundBonus, volatility: 0.08 } },
      { id: `adult-live-${season}-control`, text: "Contr\xF4ler la position et construire le score.", result: "Contr\xF4le recherch\xE9.", resources: { ...baseResources, fatigue: 15 }, tendencies: { analysis: 3, professionalism: 2 }, winEffects: { grappling: 2, fightIq: 2, notoriety: 4 }, winResult: "titre remport\xE9 !", lossResult: "contr\xF4le \xE9chapp\xE9.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating, focus: ["grappling", "fightIq", "discipline"], bonus: groundBonus, volatility: 0.04 } },
      { id: `adult-live-${season}-safe`, text: "Fermer les espaces et attendre son erreur.", result: "Avantage prot\xE9g\xE9.", resources: { ...baseResources, fatigue: 12 }, tendencies: { professionalism: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: "victoire ma\xEEtris\xE9e.", lossResult: "p\xE9nalit\xE9 d\xE9cisive.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating - 1, focus: ["defense", "composure", "grappling"], volatility: 0.03 } }
    ];
  }
  return [
    { id: `adult-live-${season}-ko`, text: "Acc\xE9l\xE9rer pour terminer le combat avec \xE9clat.", result: "Assaut final.", resources: { ...baseResources, fatigue: 20, health: -5 }, tendencies: { risk: 4, media: 2 }, winEffects: { notoriety: 8, popularity: 6, confidence: 3 }, winResources: { reputation: 8 }, lossEffects: { confidence: -3 }, lossResources: { health: -6 }, winResult: "fin spectaculaire !", lossResult: "surpris en avan\xE7ant.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating + 2, focus: ["athleticism", "technique", "confidence"], bonus: strikingBonus, volatility: 0.1 } },
    { id: `adult-live-${season}-technical`, text: "Continuer \xE0 marquer sans rompre le plan.", result: "Pression ma\xEEtris\xE9e.", resources: { ...baseResources, fatigue: 16, health: -2 }, tendencies: { specialization: 3, analysis: 2 }, winEffects: { technique: 2, fightIq: 2, notoriety: 4 }, winResult: "victoire nette !", lossResult: "retour adverse.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating, focus: ["technique", "fightIq", "discipline"], volatility: 0.04 } },
    { id: `adult-live-${season}-safe`, text: "G\xE9rer la distance et s\xE9curiser la d\xE9cision.", result: "Avantage prot\xE9g\xE9.", resources: { ...baseResources, fatigue: 12, health: -2 }, tendencies: { professionalism: 3, analysis: 3 }, winEffects: { defense: 2, composure: 2, notoriety: 2 }, winResult: "victoire aux points.", lossResult: "d\xE9cision renvers\xE9e.", fight: { opponent: `${opponent} \xB7 ${stage}`, opponentRating: opponentRating - 1, focus: ["defense", "composure", "fightIq"], volatility: 0.03 } }
  ];
}
function createFightEvent(season, context, circuit, tier, seasonTarget = true) {
  const stageIndex = tier === "dominant" ? Math.min(season + 1, circuit.stages.length - 1) : tier === "competitive" ? Math.min(Math.floor((season + 1) / 2), circuit.stages.length - 1) : Math.min(Math.floor(season / 3), 1);
  const amateurStage = circuit.stages[stageIndex];
  const stage = context.isProfessional ? tier === "dominant" && season >= 5 ? `Ceinture continentale \xB7 ${circuit.continentalPromotion}` : tier === "dominant" && season >= 3 ? `Ceinture nationale \xB7 ${circuit.nationalPromotion}` : tier === "stagnant" ? `Carte r\xE9gionale professionnelle \xB7 ${circuit.nationalPromotion}` : `Combat professionnel \xB7 ${circuit.nationalPromotion}` : amateurStage;
  const continent = getCountryContinent(context.background.country.id);
  const opponentCountries = !context.isProfessional && stageIndex >= 2 ? countries.filter((country2) => getCountryContinent(country2.id) === continent) : [context.background.country];
  const opponentCountry = randomItem(opponentCountries);
  const opponent = `${randomItem(opponentCountry.firstNames)} ${randomItem(opponentCountry.lastNames)}`;
  const purseMultiplier = context.contractStatus === "cancelled" ? 0.3 : context.contractStatus === "probation" ? 0.6 : 1;
  const purse = circuit.professionalPurses && context.isProfessional ? Math.max(250, Math.round(scaledAmount(circuit.basePurse, context.sportingNotoriety ?? 0, season) * purseMultiplier * (seasonTarget ? 1 : 0.65) / 50) * 50) : 0;
  const opponentRating = context.isProfessional ? 57 + season * 2 + (tier === "dominant" ? 2 : tier === "stagnant" ? -2 : 0) : 52 + stageIndex * 4 + Math.floor(season / 2);
  const prompt = tier === "dominant" ? `\u{1F3C6} Ton invincibilit\xE9 acc\xE9l\xE8re naturellement les invitations. ${circuit.developmentLeague} te place directement sur le ${stage}.` : tier === "competitive" ? `\u{1F94A} Tes r\xE9sultats restent positifs. Une victoire contre ${opponent} peut installer durablement ton nom sur le ${stage}.` : `\u{1F501} ${circuit.developmentLeague} organise une nouvelle \xE9tape contre ${opponent}. Ce combat doit consolider les bases avant les affiches suivantes.`;
  const decisiveFight = seasonTarget && /ceinture|mondial|championnat du monde|grand slam|masters|coupe du monde/i.test(stage);
  const decisivePrompt = context.style.id === "mma" || ["boxing", "muay-thai", "kickboxing"].includes(context.style.id) ? `\u{1F94A} Troisi\xE8me reprise. ${opponent} est marqu\xE9 et ralentit, mais reste dangereux. Le titre se joue maintenant.` : `\u{1F3DF}\uFE0F La derni\xE8re minute commence. ${opponent} fatigue, mais une seule erreur peut encore d\xE9cider du titre.`;
  return {
    id: `adult-fight-${season}`,
    year: season + 3,
    category: "Sport",
    title: `${stage} \u2014 saison ${season + 1}`,
    prompt: decisiveFight ? decisivePrompt : prompt,
    timeCost: 3,
    choices: decisiveFight ? decisiveFightChoices(season, opponent, stage, opponentRating, purse, purse === 0 ? { reputation: 2 } : { reputation: 4 }, context) : fightChoices(season, `${opponent} \xB7 ${stage}`, opponentRating, purse, purse === 0 ? { reputation: 2 } : { reputation: 4 })
  };
}
function createReconstructionEvent(context) {
  const fights = context.record.wins + context.record.losses;
  const winRate = fights === 0 ? 0.5 : context.record.wins / fights;
  const mentalPressure = context.background.adolescence.id === "obsessive" || context.background.entourage.id === "demanding-parent" || context.traits.composure < 52;
  const lateDevelopment = context.background.origin.id === "late-reveal";
  const muayOverload = context.style.id === "muay-thai";
  const sportingStall = fights >= 3 && winRate < 0.5;
  if (!mentalPressure && !lateDevelopment && !muayOverload && !sportingStall) return null;
  const title = sportingStall ? "Reconstruire apr\xE8s les d\xE9faites" : mentalPressure ? "Sortir de la pression permanente" : muayOverload ? "Le corps r\xE9clame une autre cadence" : "Le potentiel tardif se r\xE9v\xE8le enfin";
  const prompt = sportingStall ? "\u{1F504} Les r\xE9sultats stagnent. Ton \xE9quipe propose de suspendre la course aux combats pour reconstruire une base coh\xE9rente." : mentalPressure ? "\u{1F9E0} La peur de d\xE9cevoir accompagne chaque s\xE9ance. Un pr\xE9parateur mental veut travailler sur ton rapport \xE0 l\u2019\xE9chec et aux attentes familiales." : muayOverload ? "\u{1FA7A} L\u2019encha\xEEnement des combats ralentit ta r\xE9cup\xE9ration. Le staff veut individualiser le calendrier sans abandonner la comp\xE9tition." : "\u{1F4C8} Tes progr\xE8s montrent que ton d\xE9veloppement n\u2019\xE9tait pas en retard, seulement diff\xE9rent. Un cycle personnalis\xE9 pourrait enfin exploiter ce potentiel.";
  return {
    id: `adult-reconstruction-${sportingStall ? "results" : mentalPressure ? "mental" : muayOverload ? "cadence" : "late"}`,
    year: 6,
    category: mentalPressure ? "Personnel" : "Sport",
    title,
    prompt,
    timeCost: 4,
    choices: [
      { id: "reconstruction-specialists", text: "Accepter un cycle complet avec des sp\xE9cialistes.", result: "Base reconstruite.", effects: { technique: 4, fightIq: 3, composure: 4, discipline: 2 }, resources: { money: -4500, fatigue: -12, health: 8, morale: 6 }, tendencies: { professionalism: 4, analysis: 4 }, newPath: `${context.currentPath} \xB7 cycle de reconstruction` },
      { id: "reconstruction-cross-training", text: "Changer d\u2019environnement et ajouter une autre discipline.", result: "Nouveaux rep\xE8res.", effects: { fightIq: 5, defense: 3, confidence: 2 }, resources: { money: -2500, fatigue: 5, family: -2 }, tendencies: { versatility: 5, risk: 2 }, opensMmaPath: true, secondarySport: context.style.id === "bjj" ? "Boxe anglaise" : "Jiu-jitsu br\xE9silien", newPath: `${context.currentPath} \xB7 reconstruction multidisciplinaire` },
      { id: "reconstruction-break", text: "Prendre plusieurs mois sans combat pour retrouver l\u2019envie.", result: "Pause assum\xE9e.", effects: { composure: 5, resilience: 3, athleticism: -1 }, resources: { money: -1800, fatigue: -20, health: 12, morale: 10, family: 6 }, tendencies: { familyFirst: 3, professionalism: 2 }, newPath: `${context.currentPath} \xB7 retour progressif` }
    ]
  };
}
function buildAdultCareerArc(context) {
  const baseCircuit = circuits[context.style.id] ?? circuits.mma;
  const locale = getCompetitionLocaleForLocation(
    context.background.residenceCountryId ?? context.background.country.id,
    context.background.residenceCountryName ?? context.background.country.title,
    context.style
  );
  const circuit = {
    ...baseCircuit,
    federation: locale.federation,
    developmentLeague: locale.nationalPromotion,
    stages: [
      locale.regionalChampionship,
      locale.nationalChampionship,
      locale.continentalChampionship,
      baseCircuit.developmentLeague,
      baseCircuit.eliteCircuit
    ],
    nationalPromotion: locale.nationalPromotion,
    continentalPromotion: locale.continentalPromotion
  };
  const tier = getPerformanceTier(context.record);
  const events = [];
  const excludedIds = new Set(context.excludedEventIds ?? []);
  const trainingNarrativeIds = /* @__PURE__ */ new Set([
    "adult-rhythm",
    "first-staff",
    "hidden-fatigue",
    "sleep-routine",
    "viral-training"
  ]);
  const fameCandidates = notorietyEvents.filter(
    (candidate) => (candidate.minNotoriety ?? 0) <= context.traits.notoriety && !excludedIds.has(`adult-life-${candidate.id}`)
  );
  const ordinaryCandidates = lifeEvents.filter((candidate) => !excludedIds.has(`adult-life-${candidate.id}`));
  const trainingCandidates = [...fameCandidates, ...ordinaryCandidates].filter((candidate) => trainingNarrativeIds.has(candidate.id));
  const variedCandidates = [...fameCandidates, ...ordinaryCandidates].filter((candidate) => !trainingNarrativeIds.has(candidate.id));
  const trainingNarrative = random() < 0.3 ? shuffled(trainingCandidates).slice(0, 1) : [];
  const narrativeSequence = shuffled([
    ...shuffled(variedCandidates).slice(0, 4 - trainingNarrative.length),
    ...trainingNarrative
  ]).slice(0, 4);
  const fallbackNarrative = variedCandidates[0] ?? ordinaryCandidates[0] ?? lifeEvents[0];
  const specialCampSeason = random() < 0.7 ? Math.floor(random() * 7) : -1;
  const narrativeSeasons = /* @__PURE__ */ new Set([0, 2, 4, 6]);
  const firstExpatriation = createExpatriationEvent(context, 1);
  const secondExpatriation = createExpatriationEvent(context, 2);
  for (let season = 0; season < 7; season += 1) {
    if (firstExpatriation?.year === season && !excludedIds.has(firstExpatriation.id)) events.push(firstExpatriation);
    if (secondExpatriation?.year === season && !excludedIds.has(secondExpatriation.id)) events.push(secondExpatriation);
    const narrativeEvent = narrativeSequence.length > 0 ? narrativeSequence[Math.floor(season / 2) % narrativeSequence.length] : fallbackNarrative;
    const reconstructionEvent = season === 3 ? createReconstructionEvent(context) : null;
    const fightCount = getAnnualFightCount(context.style.id, "adult");
    const fights = Array.from({ length: fightCount }, (_, fightIndex) => {
      const seasonTarget = fightIndex === fightCount - 1;
      const fight = diversifyFightEvent(
        createFightEvent(season, context, circuit, tier, seasonTarget),
        context.style.id,
        season * fightCount + fightIndex,
        seasonTarget
      );
      const fightNumber = fightIndex + 1;
      const scheduledFight = {
        ...fight,
        id: `adult-fight-${season}-${fightNumber}`,
        eventType: "fight",
        competitionName: fight.competitionName ?? fight.title,
        title: `${fight.title} \xB7 ${getFightMonth(fightIndex, fightCount)}`,
        timeCost: getFightTimeCost(fightCount, "adult"),
        choices: fight.choices.map((choice) => ({ ...choice, id: `${choice.id}-${fightNumber}` }))
      };
      return expandMajorFightRounds(scheduledFight, context.style.id, Boolean(context.isProfessional));
    }).flat();
    const narrative = reconstructionEvent ?? createLifeEvent(season, context, narrativeEvent);
    const careerEvent = createContractEvent(season, context, circuit, tier);
    const specialCamp = season === specialCampSeason ? diversifyCampEvent(createCampEvent(season, context.style), season) : null;
    if (narrativeSeasons.has(season) || reconstructionEvent) events.push(narrative);
    if (specialCamp) events.push(specialCamp);
    events.push(
      careerEvent,
      ...addBreathersBeforeFightGroups(fights, context.style.id, "adult", season + 3, season * 8, {
        money: context.money ?? 0,
        notoriety: Math.max(context.sportingNotoriety ?? 0, context.mediaNotoriety ?? 0),
        isProfessional: context.isProfessional ?? false
      })
    );
  }
  return dedupeCareerEvents(events);
}

// src/physicalData.ts
var divisionsByStyle = {
  mma: [
    { id: "fly", title: "Poids mouche", limitKg: 56.7 },
    { id: "bantam", title: "Poids coq", limitKg: 61.2 },
    { id: "feather", title: "Poids plume", limitKg: 65.8 },
    { id: "light", title: "Poids l\xE9ger", limitKg: 70.3 },
    { id: "welter", title: "Poids welter", limitKg: 77.1 },
    { id: "middle", title: "Poids moyen", limitKg: 83.9 },
    { id: "light-heavy", title: "Poids mi-lourd", limitKg: 93 },
    { id: "heavy", title: "Poids lourd", limitKg: 120.2 }
  ],
  boxing: [
    { id: "m55", title: "M55 kg", limitKg: 55 },
    { id: "m60", title: "M60 kg", limitKg: 60 },
    { id: "m65", title: "M65 kg", limitKg: 65 },
    { id: "m70", title: "M70 kg", limitKg: 70 },
    { id: "m75", title: "M75 kg", limitKg: 75 },
    { id: "m80", title: "M80 kg", limitKg: 80 },
    { id: "m90", title: "M90 kg", limitKg: 90 },
    { id: "super-heavy", title: "Super-lourds (+90 kg)", limitKg: 115 }
  ],
  wrestling: [
    { id: "w57", title: "57 kg", limitKg: 57 },
    { id: "w65", title: "65 kg", limitKg: 65 },
    { id: "w74", title: "74 kg", limitKg: 74 },
    { id: "w86", title: "86 kg", limitKg: 86 },
    { id: "w97", title: "97 kg", limitKg: 97 },
    { id: "w125", title: "125 kg", limitKg: 125 }
  ],
  judo: [
    { id: "j60", title: "-60 kg", limitKg: 60 },
    { id: "j66", title: "-66 kg", limitKg: 66 },
    { id: "j73", title: "-73 kg", limitKg: 73 },
    { id: "j81", title: "-81 kg", limitKg: 81 },
    { id: "j90", title: "-90 kg", limitKg: 90 },
    { id: "j100", title: "-100 kg", limitKg: 100 }
  ],
  taekwondo: [
    { id: "t58", title: "-58 kg", limitKg: 58 },
    { id: "t68", title: "-68 kg", limitKg: 68 },
    { id: "t80", title: "-80 kg", limitKg: 80 },
    { id: "t87", title: "-87 kg", limitKg: 87 },
    { id: "t95", title: "+87 kg", limitKg: 95 }
  ],
  bjj: [
    { id: "b64", title: "Plume", limitKg: 64 },
    { id: "b70", title: "L\xE9ger", limitKg: 70 },
    { id: "b76", title: "Moyen-l\xE9ger", limitKg: 76 },
    { id: "b82", title: "Moyen", limitKg: 82.3 },
    { id: "b88", title: "Mi-lourd", limitKg: 88.3 },
    { id: "b94", title: "Lourd", limitKg: 94.3 },
    { id: "b100", title: "Super-lourd", limitKg: 100.5 }
  ],
  "muay-thai": [
    { id: "mt57", title: "-57 kg", limitKg: 57 },
    { id: "mt60", title: "-60 kg", limitKg: 60 },
    { id: "mt63", title: "-63,5 kg", limitKg: 63.5 },
    { id: "mt67", title: "-67 kg", limitKg: 67 },
    { id: "mt71", title: "-71 kg", limitKg: 71 },
    { id: "mt75", title: "-75 kg", limitKg: 75 },
    { id: "mt81", title: "-81 kg", limitKg: 81 }
  ],
  kickboxing: [
    { id: "kb57", title: "-57 kg", limitKg: 57 },
    { id: "kb60", title: "-60 kg", limitKg: 60 },
    { id: "kb63", title: "-63,5 kg", limitKg: 63.5 },
    { id: "kb67", title: "-67 kg", limitKg: 67 },
    { id: "kb71", title: "-71 kg", limitKg: 71 },
    { id: "kb75", title: "-75 kg", limitKg: 75 },
    { id: "kb81", title: "-81 kg", limitKg: 81 }
  ]
};
function heightRange(limitKg) {
  if (limitKg <= 58) return [160, 171];
  if (limitKg <= 66) return [165, 177];
  if (limitKg <= 74) return [170, 183];
  if (limitKg <= 82) return [175, 188];
  if (limitKg <= 93) return [180, 194];
  return [185, 203];
}
function getWeightClasses(style) {
  return (divisionsByStyle[style.id] ?? divisionsByStyle.mma).map((division) => ({
    id: `${style.id}-${division.id}`,
    title: division.title,
    limitKg: division.limitKg,
    heightRange: heightRange(division.limitKg),
    description: division.id === "super-heavy" ? "Cat\xE9gorie de comp\xE9tition r\xE9serv\xE9e aux combattants de plus de 90 kg." : `Cat\xE9gorie de comp\xE9tition jusqu\u2019\xE0 ${division.limitKg.toLocaleString("fr-FR")} kg.`,
    detail: "La taille et le poids naturel seront g\xE9n\xE9r\xE9s de mani\xE8re coh\xE9rente avec ce gabarit.",
    effects: division.limitKg <= 66 ? { athleticism: 2, technique: 1 } : division.limitKg >= 90 ? { athleticism: 3, defense: -1 } : { athleticism: 1, resilience: 1 }
  }));
}
function generatePhysicalProfile(weightClass) {
  const [minimumHeight, maximumHeight] = weightClass.heightRange;
  const heightCm = minimumHeight + Math.floor(random() * (maximumHeight - minimumHeight + 1));
  const naturalWeightKg = Math.round(weightClass.limitKg * (1.035 + random() * 0.035) * 10) / 10;
  return {
    weightClass,
    heightCm,
    naturalWeightKg,
    competitionWeightKg: weightClass.limitKg
  };
}

// work/contract-regression.ts
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
var professionalStyles = /* @__PURE__ */ new Set(["mma", "boxing", "muay-thai", "kickboxing", "bjj"]);
var country = countries.find((item) => item.id === "france");
var origin = origins[0];
var adolescence = adolescences[0];
var entourage = familyEntourages[0];
for (const style of fightingStyles) {
  initializeRandom(20260810);
  const amateurStart = getAmateurStarts(style)[0];
  const physical = generatePhysicalProfile(getWeightClasses(style)[0]);
  const traits = calculateTraits([country, style, origin, adolescence, entourage, amateurStart]);
  const background = { country, style, homeCity: country.cities[0], origin, adolescence, entourage, amateurStart, physical };
  const baseContext = {
    background,
    style,
    traits,
    secondarySports: [],
    currentPath: amateurStart.title,
    mmaPathUnlocked: false,
    isProfessional: false,
    contractStatus: "none",
    money: 900,
    sportingNotoriety: 12,
    mediaNotoriety: 4
  };
  const firstEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 4, losses: 0 },
    choiceHistory: []
  });
  const firstOffer = firstEvents.find((event) => event.id === "adult-first-contract");
  const firstOrganization = firstOffer?.choices[0].newPath?.split(" \xB7 ")[0];
  const firstRefusal = firstOffer?.choices.find((choice) => choice.id === "contract-refuse");
  assert((firstRefusal?.resources?.reputation ?? 0) <= -4, `${style.title}: refuser le premier contrat doit avoir une cons\xE9quence visible.`);
  const strongEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 8, losses: 1 },
    choiceHistory: ["contract-refuse"]
  });
  const strongOffer = strongEvents.find((event) => event.id === "adult-contract-second");
  assert(Boolean(strongOffer), `${style.title}: la deuxi\xE8me offre doit arriver apr\xE8s un premier refus.`);
  assert(strongOffer?.title === "Une offre nettement sup\xE9rieure", `${style.title}: une s\xE9rie gagnante doit am\xE9liorer la deuxi\xE8me offre.`);
  assert(Boolean(strongOffer?.choices[0].activatesContract), `${style.title}: signer doit activer le contrat.`);
  assert(Boolean(strongOffer?.choices[0].startsProfessionalCareer) === professionalStyles.has(style.id), `${style.title}: le statut professionnel doit respecter la discipline.`);
  const secondOrganization = strongOffer?.choices[0].newPath?.split(" \xB7 ")[0];
  assert(firstOrganization !== secondOrganization, `${style.title}: une organisation refus\xE9e ne doit pas proposer imm\xE9diatement le m\xEAme contrat.`);
  const difficultEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 3, losses: 4 },
    choiceHistory: ["contract-refuse"]
  });
  const difficultOffer = difficultEvents.find((event) => event.id === "adult-contract-second");
  assert(difficultOffer?.title === "Une offre sous conditions", `${style.title}: les d\xE9faites doivent r\xE9duire la qualit\xE9 de la deuxi\xE8me offre.`);
  assert((difficultOffer?.choices[0].resources?.money ?? 0) < (strongOffer?.choices[0].resources?.money ?? 0), `${style.title}: l'offre difficile doit \xEAtre moins r\xE9mun\xE9ratrice.`);
  const finalEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 10, losses: 2 },
    choiceHistory: ["contract-refuse", "contract-second-refuse"]
  });
  const finalOffer = finalEvents.find((event) => event.id === "adult-contract-final");
  assert(Boolean(finalOffer), `${style.title}: un deuxi\xE8me refus doit ouvrir une derni\xE8re relance.`);
  const finalOrganization = finalOffer?.choices[0].newPath?.split(" \xB7 ")[0];
  assert(finalOrganization !== secondOrganization, `${style.title}: la derni\xE8re relance doit venir d'une autre organisation.`);
  const finalRefusal = finalOffer?.choices.find((choice) => choice.id === "contract-final-refuse");
  assert((finalRefusal?.resources?.reputation ?? 0) <= -8, `${style.title}: refuser trois offres doit lourdement affecter la r\xE9putation.`);
  const activeEvents = buildAdultCareerArc({
    ...baseContext,
    record: { wins: 10, losses: 2 },
    contractStatus: "active",
    choiceHistory: ["contract-refuse"]
  });
  assert(!activeEvents.some((event) => event.id === "adult-contract-second" || event.id === "adult-contract-final"), `${style.title}: aucun doublon de contrat ne doit appara\xEEtre avec un contrat actif.`);
}
console.log("\u2713 Relances de contrat valid\xE9es pour toutes les disciplines");
