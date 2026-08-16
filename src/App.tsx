import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Analytics } from '@vercel/analytics/react'
import CountryFlag from './CountryFlag'
import cageMmaVictoire from './assets/scenes/cage-mma-victoire.png'
import { getScoreColor } from './scoreColor'
import { generatePhysicalProfile, getWeightClasses, type PhysicalProfile, type WeightClassOption } from './physicalData'
import { getNotorietyLabel } from './careerProgression'
import { calculatePersonality, getChoicePersonalityEffects, getPersonalityArchetype, personalityLabels, type PersonalityKey, type PersonalityScores } from './fighterPersonality'
import { getRandomState, initializeRandom, restoreRandom, type RandomState } from './random'
import { loadLegendLeaderboard, type LegendLeaderboardEntry } from './legendLeaderboard'
import { LanguageSwitcher, useI18n } from './i18n'
import {
  adolescences,
  calculateTraits,
  countries,
  familyEntourages,
  fightingStyles,
  generateFighterName,
  generateIdentity,
  getAmateurStarts,
  origins,
  traitLabels,
  type ChoiceItem,
  type Country,
  type FighterIdentity,
  type FightingStyle,
  type TraitKey,
} from './gameData'

const MmaCareerGame = lazy(() => import('./MmaCareerGame'))
const BmfVictoryPreview = lazy(() => import('./MmaCareerGame').then((module) => ({ default: module.BmfVictoryPreview })))
const BoxingGalaVictoryPreview = lazy(() => import('./MmaCareerGame').then((module) => ({ default: module.BoxingGalaVictoryPreview })))
const DoubleUtcChampionPreview = lazy(() => import('./MmaCareerGame').then((module) => ({ default: module.DoubleUtcChampionPreview })))
const AnimationPreview = lazy(() => import('./MmaCareerGame').then((module) => ({ default: module.AnimationPreview })))

type Screen = 'home' | 'country' | 'identity' | 'style' | 'physique' | 'origin' | 'adolescence' | 'entourage' | 'amateur' | 'summary' | 'career'

const creationStepCount = 9

const setupSaveKey = 'fighter-career-setup-v2'
const progressSaveKey = 'fighter-career-progress-v2'

interface Selections {
  country: Country | null
  style: FightingStyle | null
  physical: PhysicalProfile | null
  origin: ChoiceItem | null
  adolescence: ChoiceItem | null
  entourage: ChoiceItem | null
  amateurStart: ChoiceItem | null
}

const emptySelections: Selections = {
  country: null,
  style: null,
  physical: null,
  origin: null,
  adolescence: null,
  entourage: null,
  amateurStart: null,
}

const screenDetails: Record<Exclude<Screen, 'home' | 'career'>, { step: number; title: string; subtitle: string }> = {
  country: {
    step: 1,
    title: 'Choisissez son pays d’origine',
    subtitle: 'Il définit son identité, sa ville natale et l’environnement sportif dans lequel il grandit.',
  },
  identity: {
    step: 2,
    title: 'Comment s’appelle votre combattant ?',
    subtitle: 'Choisissez librement son prénom et son nom, ou générez une identité cohérente avec son pays d’origine.',
  },
  style: {
    step: 3,
    title: 'Quel est son background sportif ?',
    subtitle: 'Son école d’origine définit son premier point fort. Toute sa carrière se déroulera ensuite en MMA.',
  },
  physique: {
    step: 4,
    title: 'Dans quelle catégorie va-t-il évoluer ?',
    subtitle: 'Le gabarit détermine les adversaires, la gestion du poids et une partie de la préparation physique.',
  },
  origin: {
    step: 5,
    title: 'D’où vient sa vocation ?',
    subtitle: 'Son origine raconte la manière dont le sport est entré dans sa vie avant les premiers projecteurs.',
  },
  adolescence: {
    step: 6,
    title: 'Quel adolescent est-il devenu ?',
    subtitle: 'Son comportement à seize ans façonne déjà sa personnalité, ses réactions et son rapport au travail.',
  },
  entourage: {
    step: 7,
    title: 'Sur quelle famille peut-il compter ?',
    subtitle: 'Avant les coachs et les agents, ses proches déterminent son équilibre et la pression qu’il porte.',
  },
  amateur: {
    step: 8,
    title: 'Où commence-t-il à s’entraîner sérieusement ?',
    subtitle: 'Ce choix structurera ses années amateurs et les premières portes qui pourront s’ouvrir devant lui.',
  },
  summary: {
    step: 9,
    title: 'Le combattant est prêt',
    subtitle: 'Ses convictions ont dessiné un point de départ. Les statistiques et les trajectoires possibles sont maintenant révélées.',
  },
}

const previousScreen: Partial<Record<Screen, Screen>> = {
  identity: 'country',
  style: 'identity',
  physique: 'style',
  origin: 'physique',
  adolescence: 'origin',
  entourage: 'adolescence',
  amateur: 'entourage',
  summary: 'amateur',
}

interface CareerSetupSave {
  identity: FighterIdentity
  selections: Selections
  random: RandomState
}

function loadCareerSetup(): CareerSetupSave | null {
  try {
    const serialized = localStorage.getItem(setupSaveKey)
    return serialized ? JSON.parse(serialized) as CareerSetupSave : null
  } catch {
    return null
  }
}

function App() {
  const { language, locale } = useI18n()
  const [screen, setScreen] = useState<Screen>('home')
  const [countrySearch, setCountrySearch] = useState('')
  const [identity, setIdentity] = useState<FighterIdentity | null>(null)
  const [selections, setSelections] = useState<Selections>(emptySelections)
  const [savedCareerAvailable, setSavedCareerAvailable] = useState(() => Boolean(loadCareerSetup() && localStorage.getItem(progressSaveKey)))
  const [legends, setLegends] = useState<LegendLeaderboardEntry[]>(loadLegendLeaderboard)

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 })
    if (screen === 'home') setLegends(loadLegendLeaderboard())
  }, [screen])

  const amateurStarts = useMemo(
    () => (selections.style ? getAmateurStarts(selections.style) : []),
    [selections.style],
  )
  const weightClasses = useMemo(
    () => (selections.style ? getWeightClasses(selections.style) : []),
    [selections.style],
  )

  const traits = useMemo(
    () =>
      calculateTraits([
        selections.country,
        selections.style,
        selections.physical?.weightClass ?? null,
        selections.origin,
        selections.adolescence,
        selections.entourage,
        selections.amateurStart,
        identity?.rareTrait ?? null,
      ]),
    [identity, selections],
  )
  const personality = useMemo(
    () => calculatePersonality([
      selections.country,
      selections.style,
      selections.physical?.weightClass ?? null,
      selections.origin,
      selections.adolescence,
      selections.entourage,
      selections.amateurStart,
    ]),
    [selections],
  )

  function startCareer() {
    if (savedCareerAvailable && !window.confirm('Commencer une nouvelle carrière effacera la sauvegarde actuelle. Continuer ?')) return
    localStorage.removeItem(setupSaveKey)
    localStorage.removeItem(progressSaveKey)
    initializeRandom()
    setSavedCareerAvailable(false)
    setIdentity(null)
    setSelections(emptySelections)
    setScreen('country')
  }

  function beginCareer() {
    if (!identity) return
    localStorage.setItem(setupSaveKey, JSON.stringify({ identity, selections, random: getRandomState() }))
    setScreen('career')
  }

  function continueSavedCareer() {
    const saved = loadCareerSetup()
    if (!saved) return
    const progress = localStorage.getItem(progressSaveKey)
    if (progress) {
      try {
        const parsed = JSON.parse(progress) as { random?: RandomState }
        if (parsed.random) restoreRandom(parsed.random)
      } catch {
        initializeRandom()
      }
    }
    setIdentity(saved.identity)
    setSelections(saved.selections)
    setScreen('career')
  }

  function returnToMainMenu() {
    setSavedCareerAvailable(Boolean(loadCareerSetup() && localStorage.getItem(progressSaveKey)))
    setScreen('home')
  }

  function resetCareerForLanguageChange() {
    localStorage.removeItem(setupSaveKey)
    localStorage.removeItem(progressSaveKey)
    initializeRandom()
    setSavedCareerAvailable(false)
    setIdentity(null)
    setSelections(emptySelections)
    setCountrySearch('')
    setScreen('home')
  }

  function chooseCountry(country: Country) {
    setSelections({ ...emptySelections, country })
    setIdentity(generateIdentity(country))
    setScreen('identity')
  }

  function updateFighterName(field: 'firstName' | 'lastName', value: string) {
    setIdentity((current) => current ? { ...current, [field]: value.slice(0, 32) } : current)
  }

  function randomizeFighterName() {
    if (!selections.country) return
    const fighterName = generateFighterName(selections.country)
    setIdentity((current) => current ? { ...current, ...fighterName } : current)
  }

  function confirmFighterName() {
    if (!identity?.firstName.trim() || !identity.lastName.trim()) return
    setIdentity((current) => current ? {
      ...current,
      firstName: current.firstName.trim(),
      lastName: current.lastName.trim(),
    } : current)
    setScreen('style')
  }

  function chooseStyle(style: FightingStyle) {
    setSelections((current) => ({
      ...current,
      style,
      physical: null,
      origin: null,
      adolescence: null,
      entourage: null,
      amateurStart: null,
    }))
    setScreen('physique')
  }

  function choosePhysical(weightClass: WeightClassOption) {
    setSelections((current) => ({ ...current, physical: generatePhysicalProfile(weightClass) }))
    setScreen('origin')
  }

  function chooseOption(
    key: 'origin' | 'adolescence' | 'entourage' | 'amateurStart',
    option: ChoiceItem,
    next: Screen,
  ) {
    setSelections((current) => ({ ...current, [key]: option }))
    setScreen(next)
  }

  function goBack() {
    const destination = previousScreen[screen]
    if (destination) setScreen(destination)
  }

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'bmf-victory') {
    return <Suspense fallback={<main className="app-shell"><p className="career-loading">Préparation de la célébration BMF…</p></main>}><BmfVictoryPreview /></Suspense>
  }

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'boxing-gala-victory') {
    return <Suspense fallback={<main className="app-shell"><p className="career-loading">Préparation du gala mondial…</p></main>}><BoxingGalaVictoryPreview /></Suspense>
  }

  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'double-utc-champion') {
    return <Suspense fallback={<main className="app-shell"><p className="career-loading">Préparation du couronnement ultime…</p></main>}><DoubleUtcChampionPreview /></Suspense>
  }

  const animationPreview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('preview') : null
  if (animationPreview?.startsWith('motion-')) {
    return <Suspense fallback={<main className="app-shell"><p className="career-loading">Chargement de l’aperçu animé…</p></main>}><AnimationPreview kind={animationPreview.slice(7)} /></Suspense>
  }

  if (screen === 'home') {
    const creatorMessage = language === 'en'
      ? "Hello, I'm Jordan. I'm 32 years old, an independent creator and a lifelong MMA fan. I developed this game on my own, using my imagination and my tools. AI was, of course, a major help, but the idea is to recreate the rise of a fighter with as much diversity as reality allows and as many possible paths as we can imagine. I hope you enjoy it! Please remember that this is not the final version yet: improvements and new narrative arcs are added every day. Enjoy!"
      : language === 'es'
        ? 'Hola, soy Jordan. Tengo 32 años, soy creador independiente y un apasionado del MMA. He desarrollado este juego por mi cuenta, con mi imaginación y mis herramientas. Por supuesto, la IA me ha ayudado mucho, pero la idea es reproducir el ascenso de un luchador con tanta diversidad como permita la realidad y tantos caminos posibles como podamos imaginar. ¡Espero que lo disfrutéis! Tened en cuenta que esta todavía no es la versión final: cada día se añaden mejoras y nuevos arcos narrativos. ¡A disfrutar!'
        : "Bonjour, moi, c’est Jordan. J’ai 32 ans, je suis créateur indépendant et passionné de MMA. J’ai développé ce jeu seul, avec mon imagination et mes outils. Bien entendu, l’IA m’a beaucoup aidé. Mon objectif est de reproduire l’ascension d’un combattant avec toute la diversité, les choix et les trajectoires que permet la réalité. J’espère que vous prendrez plaisir à y jouer ! Cette version est encore en développement : des améliorations et de nouveaux arcs narratifs sont ajoutés chaque jour. Bonne carrière !"
    return (
      <main className="home" style={{ '--home-scene': `url(${cageMmaVictoire})` } as CSSProperties}>
        <LanguageSwitcher requiresCareerReset={savedCareerAvailable} onResetCareer={resetCareerForLanguageChange} />
        <section className="hero" aria-labelledby="game-title">
          <p className="overline">Votre carrière. Vos choix. Votre héritage.</p>
          <h1 id="game-title">Fighter Career</h1>
          <p className="subtitle">Forge your legacy</p>
          <p className="home-teaser">
            Commencez amateur. Façonnez votre style, gérez chaque camp et prenez les bonnes décisions round après round.
            {' '}<strong>Une carrière différente à chaque partie.</strong>
          </p>
          <div className="home-features" aria-label="Points forts du jeu">
            <span><b>25+</b><small>années de carrière</small></span>
            <span className="home-feature-legend"><small>Des choix uniques qui façonneront votre légende</small></span>
            <span><b>1</b><small>place au sommet</small></span>
          </div>
          <div className="home-actions">
            <button className="primary-button" type="button" onClick={startCareer}>Nouvelle carrière</button>
            {savedCareerAvailable ? <button className="secondary-button" type="button" onClick={continueSavedCareer}>Continuer la carrière</button> : null}
          </div>
          <details className="about-fighter-career">
            <summary>
              <span><small>À propos du jeu et de son créateur</small><strong>Qu’est-ce que Fighter Career ?</strong></span>
            </summary>
            <div><p>{creatorMessage}</p><span>Jordan · Créateur indépendant</span></div>
          </details>
        </section>
        <details className="legend-leaderboard">
          <summary>
            <span><small>HALL OF FAME · TOP 10</small><strong>Tableau des légendes</strong></span>
            <b aria-hidden="true">+</b>
          </summary>
          <div className="legend-leaderboard-content">
          <header>
            <div><p>HALL OF FAME</p><h2 id="legend-title">Tableau des légendes</h2></div>
            <span>TOP 10</span>
          </header>
          <p className="legend-intro">Les dix plus grandes carrières disputées sur cet appareil. Le classement est déjà prêt à accueillir les comptes joueurs.</p>
          <div className="legend-list" role="table" aria-label="Top 10 des légendes">
            {Array.from({ length: 10 }, (_, index) => {
              const legend = legends[index]
              return (
                <div className={`legend-row rank-${index + 1} ${legend ? '' : 'empty'}`} role="row" key={legend?.id ?? `empty-${index}`}>
                  <b role="cell">{String(index + 1).padStart(2, '0')}</b>
                  {legend ? (
                    <>
                      <span role="cell"><strong>{legend.fighterName}{legend.nickname ? ` « ${legend.nickname} »` : ''}</strong><small>{legend.countryName} · {legend.peakLeague}</small></span>
                      <span role="cell"><strong>{legend.wins}-{legend.losses}</strong><small>{legend.belts.length} ceinture{legend.belts.length > 1 ? 's' : ''} · {legend.titleDefenses} défense{legend.titleDefenses > 1 ? 's' : ''}</small></span>
                      <span role="cell"><strong>{new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 0, style: 'currency', currency: 'EUR' }).format(Math.round(legend.fortune))}</strong><small>fortune</small></span>
                      <em role="cell">{legend.score}</em>
                    </>
                  ) : (
                    <span className="legend-vacant" role="cell"><strong>Place à conquérir</strong><small>Terminez une carrière pour inscrire votre combattant.</small></span>
                  )}
                </div>
              )
            })}
          </div>
          </div>
        </details>
        <Analytics />
      </main>
    )
  }

  if (screen === 'career') {
    if (
      !identity
      || !selections.country
      || !selections.style
      || !selections.physical
      || !selections.origin
      || !selections.adolescence
      || !selections.entourage
      || !selections.amateurStart
    ) return null

    return (
      <>
        <LanguageSwitcher requiresCareerReset onResetCareer={resetCareerForLanguageChange} placement="career" />
        <Suspense fallback={<main className="app-shell"><p className="career-loading">Ouverture de la carrière…</p></main>}>
        <MmaCareerGame
          identity={identity}
          style={selections.style}
          physical={selections.physical}
          background={{
            country: selections.country,
            style: selections.style,
            homeCity: identity.city,
            origin: selections.origin,
            adolescence: selections.adolescence,
            entourage: selections.entourage,
            amateurStart: selections.amateurStart,
          }}
          initialTraits={traits}
          initialPersonality={personality}
          onReturnToMenu={returnToMainMenu}
        />
        </Suspense>
        <Analytics />
      </>
    )
  }

  const details = screenDetails[screen]

  return (
    <main className="career-shell">
      <LanguageSwitcher requiresCareerReset={Boolean(identity || selections.country)} onResetCareer={resetCareerForLanguageChange} />
      {identity && selections.country ? (
        <FighterBanner identity={identity} selections={selections} />
      ) : null}

      <div className="career-content">
        <div className="progress-row" aria-label={`Étape ${details.step} sur ${creationStepCount}`}>
          <span>CRÉATION DU COMBATTANT</span>
          <span>{details.step} / {creationStepCount}</span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <span style={{ width: `${(details.step / creationStepCount) * 100}%` }} />
        </div>

        <header className="screen-header">
          <p className="step-label">ÉTAPE {details.step}</p>
          <h2>{details.title}</h2>
          <p>{details.subtitle}</p>
        </header>

        {screen === 'country' ? (
          <>
          <label className="country-search">
            <span>Rechercher un pays</span>
            <input value={countrySearch} onChange={(event) => setCountrySearch(event.target.value)} placeholder="France, Brésil, Japon…" />
          </label>
          <OptionGrid className="country-grid">
            {countries.filter((country) => `${country.title} ${country.detail}`.toLocaleLowerCase().includes(countrySearch.trim().toLocaleLowerCase())).map((country) => (
              <ChoiceCard key={country.id} option={country} icon={country.flag} countryFlag onSelect={() => chooseCountry(country)} />
            ))}
          </OptionGrid>
          </>
        ) : null}

        {screen === 'identity' && identity && selections.country ? (
          <form className="fighter-name-setup" onSubmit={(event) => { event.preventDefault(); confirmFighterName() }}>
            <div className="fighter-name-preview">
              <CountryFlag countryId={selections.country.id} countryName={selections.country.title} className="fighter-name-flag" />
              <span>IDENTITÉ DU COMBATTANT</span>
              <strong>{identity.firstName.trim() || 'Prénom'} {identity.lastName.trim() || 'Nom'}</strong>
              <small>{identity.city} · {selections.country.title}</small>
            </div>
            <div className="fighter-name-fields">
              <label>
                <span>PRÉNOM</span>
                <input
                  type="text"
                  value={identity.firstName}
                  onChange={(event) => updateFighterName('firstName', event.target.value)}
                  maxLength={32}
                  autoComplete="given-name"
                  autoFocus
                  placeholder="Prénom du combattant"
                  aria-label="Prénom du combattant"
                />
              </label>
              <label>
                <span>NOM</span>
                <input
                  type="text"
                  value={identity.lastName}
                  onChange={(event) => updateFighterName('lastName', event.target.value)}
                  maxLength={32}
                  autoComplete="family-name"
                  placeholder="Nom du combattant"
                  aria-label="Nom du combattant"
                />
              </label>
            </div>
            <div className="fighter-name-actions">
              <button className="secondary-button" type="button" onClick={randomizeFighterName}>↻ Aléatoire</button>
              <button className="primary-button" type="submit" disabled={!identity.firstName.trim() || !identity.lastName.trim()}>Valider cette identité</button>
            </div>
            <p>Le nom choisi apparaîtra pendant les combats, dans le classement des légendes et sur la carte finale partageable.</p>
          </form>
        ) : null}

        {screen === 'style' ? (
          <OptionGrid>
            {fightingStyles.map((style) => (
              <ChoiceCard key={style.id} option={style} icon={style.id === 'mma-school' ? '✦' : style.id === 'striking-school' ? '🥊' : '⬡'} onSelect={() => chooseStyle(style)} />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'physique' ? (
          <OptionGrid>
            {weightClasses.map((weightClass) => (
              <ChoiceCard
                key={weightClass.id}
                option={weightClass}
                icon="⚖️"
                onSelect={() => choosePhysical(weightClass)}
              />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'origin' ? (
          <OptionGrid>
            {origins.map((option) => (
              <ChoiceCard
                key={option.id}
                option={option}
                icon="⌂"
                onSelect={() => chooseOption('origin', option, 'adolescence')}
              />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'adolescence' ? (
          <OptionGrid>
            {adolescences.map((option) => (
              <ChoiceCard
                key={option.id}
                option={option}
                icon={option.id === 'rebel' ? '⚡' : '◇'}
                onSelect={() => chooseOption('adolescence', option, 'entourage')}
              />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'entourage' ? (
          <OptionGrid>
            {familyEntourages.map((option) => (
              <ChoiceCard
                key={option.id}
                option={option}
                icon="◉"
                onSelect={() => chooseOption('entourage', option, 'amateur')}
              />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'amateur' ? (
          <OptionGrid>
            {amateurStarts.map((option) => (
              <ChoiceCard
                key={option.id}
                option={option}
                icon="▣"
                onSelect={() => chooseOption('amateurStart', option, 'summary')}
              />
            ))}
          </OptionGrid>
        ) : null}

        {screen === 'summary' && identity && selections.country && selections.style && selections.physical ? (
          <CareerSummary
            identity={identity}
            selections={selections}
            traits={traits}
            personality={personality}
            onBegin={beginCareer}
            onRestart={startCareer}
          />
        ) : null}

        {previousScreen[screen] ? (
          <button className="back-button" type="button" onClick={goBack}>
            ← Modifier le choix précédent
          </button>
        ) : (
          <button className="back-button" type="button" onClick={() => setScreen('home')}>
            ← Retour à l’accueil
          </button>
        )}
      </div>
      <Analytics />
    </main>
  )
}

function FighterBanner({ identity, selections }: { identity: FighterIdentity; selections: Selections }) {
  const selectedItems = [
    selections.style,
    selections.physical?.weightClass,
    selections.origin,
    selections.adolescence,
    selections.entourage,
    selections.amateurStart,
  ].filter(Boolean) as ChoiceItem[]

  return (
    <aside className="fighter-banner" aria-label="Résumé du combattant">
      <div className="fighter-identity">
        {selections.country ? (
          <CountryFlag countryId={selections.country.id} countryName={selections.country.title} className="fighter-avatar" />
        ) : null}
        <div>
          <strong>{identity.firstName} {identity.lastName}</strong>
          <span>{identity.city} · {identity.age} ans{selections.physical ? ` · ${selections.physical.heightCm} cm` : ''}</span>
        </div>
      </div>

      <div className="selection-pills">
        <span>{selections.country?.title}</span>
        {selectedItems.map((item) => <span key={item.id}>{item.title}</span>)}
      </div>

      <p className="hidden-potential">Traits révélés dans le profil final</p>
    </aside>
  )
}

function OptionGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`option-grid ${className}`.trim()}>{children}</section>
}

function ChoiceCard({
  option,
  icon,
  countryFlag = false,
  onSelect,
}: {
  option: ChoiceItem
  icon: string
  countryFlag?: boolean
  onSelect: () => void
}) {
  const personalityEffects = Object.entries(getChoicePersonalityEffects(option))
    .filter(([, value]) => value !== 0)
    .sort((a, b) => Math.abs(b[1] ?? 0) - Math.abs(a[1] ?? 0))
    .slice(0, 4) as Array<[PersonalityKey, number]>
  return (
    <button className={`choice-card ${countryFlag ? 'country-card' : ''}`} type="button" onClick={onSelect}>
      {countryFlag ? (
        <CountryFlag countryId={option.id} countryName={option.title} className="choice-icon" />
      ) : (
        <span className="choice-icon" aria-hidden="true">{icon}</span>
      )}
      <span className="choice-copy">
        <strong>{option.title}</strong>
        <span>{option.description}</span>
        {option.detail ? <em>{option.detail}</em> : null}
        <span className="choice-personality-impact">
          {personalityEffects.map(([key, value]) => <b className={value > 0 ? 'positive' : 'negative'} key={key}>{value > 0 ? '+' : ''}{Math.round(value)} {personalityLabels[key]}</b>)}
        </span>
      </span>
      <span className="choice-arrow" aria-hidden="true">→</span>
    </button>
  )
}

function CareerSummary({
  identity,
  selections,
  traits,
  personality,
  onBegin,
  onRestart,
}: {
  identity: FighterIdentity
  selections: Selections
  traits: ReturnType<typeof calculateTraits>
  personality: PersonalityScores
  onBegin: () => void
  onRestart: () => void
}) {
  const profile =
    traits.fightIq >= traits.athleticism + 7
      ? 'Technicien tactique'
      : traits.athleticism >= traits.fightIq + 7
        ? 'Phénomène physique'
        : traits.fightIq >= 62 && traits.athleticism >= 62
          ? 'Combattant complet exceptionnel'
          : 'Profil équilibré'
  const personalityProfile = getPersonalityArchetype(personality)

  return (
    <section className="career-summary">
      <div className="summary-card identity-card">
        {selections.country ? (
          <CountryFlag countryId={selections.country.id} countryName={selections.country.title} className="summary-flag" />
        ) : null}
        <div>
          <p>PROFIL DE DÉPART</p>
          <h3>{identity.firstName} {identity.lastName}</h3>
          <span>{identity.city} · {identity.age} ans · {selections.style?.title}</span>
          {selections.physical ? <span>{Math.round(selections.physical.heightCm)} cm · {Math.round(selections.physical.naturalWeightKg)} kg naturel · {selections.physical.weightClass.title}</span> : null}
          <strong>{profile}</strong>
        </div>
      </div>

      {identity.rareTrait ? (
        <div className="rare-trait-card">
          <span>✦ {identity.rareTrait.rarity.toUpperCase()}</span>
          <h3>{identity.rareTrait.title}</h3>
          <p>{identity.rareTrait.description}</p>
        </div>
      ) : (
        <div className="potential-card">
          <span>POTENTIEL À RÉVÉLER</span>
          <p>Aucun don exceptionnel n’est encore visible. Le travail et les choix pourront écrire une grande carrière.</p>
        </div>
      )}

      <div className="trait-grid">
        {(Object.keys(traits) as TraitKey[]).map((key) => {
          const scoreColor = getScoreColor(traits[key])
          return (
            <div className="trait-card" key={key}>
              <div>
                <span>{traitLabels[key]}</span>
                <strong style={key === 'notoriety' ? undefined : { color: scoreColor }}>
                  {key === 'notoriety' ? getNotorietyLabel(traits[key]) : Math.round(traits[key])}
                </strong>
              </div>
              <div className="trait-track"><span style={{ width: `${traits[key]}%`, backgroundColor: scoreColor }} /></div>
            </div>
          )
        })}
      </div>

      <div className="personality-summary-card">
        <div><span>PERSONNALITÉ DU COMBATTANT</span><strong>{personalityProfile.title}</strong><small>Tendance secondaire : {personalityProfile.secondary}</small></div>
        <div>
          {(Object.keys(personality) as PersonalityKey[]).map((key) => <span key={key}><small>{personalityLabels[key]}</small><b>{Math.round(personality[key])}</b></span>)}
        </div>
        <p>Ces valeurs modifieront les conséquences des réponses narratives et l’accès aux badges de personnalité.</p>
      </div>

      <div className="journey-card">
        <p>SON HISTOIRE</p>
        <div>
          <JourneyItem label="Pays" value={selections.country?.title} />
          <JourneyItem label="Background sportif" value={selections.style?.title} />
          <JourneyItem label="Catégorie" value={selections.physical?.weightClass.title} />
          <JourneyItem label="Origine" value={selections.origin?.title} />
          <JourneyItem label="Adolescence" value={selections.adolescence?.title} />
          <JourneyItem label="Entourage" value={selections.entourage?.title} />
          <JourneyItem label="Débuts amateurs" value={selections.amateurStart?.title} />
        </div>
      </div>

      <div className="career-paths-card">
        <p>HORIZONS DE CARRIÈRE</p>
        <div>
          {selections.style?.careerPaths.map((path) => <span key={path}>{path}</span>)}
        </div>
        <small>La structure amateur choisie décidera de la vitesse, des risques et des premières opportunités.</small>
      </div>

      <button className="primary-button" type="button" onClick={onBegin}>
        Commencer la carrière
      </button>
      <button className="restart-button" type="button" onClick={onRestart}>Créer un autre combattant</button>
    </section>
  )
}

function JourneyItem({ label, value }: { label: string; value?: string }) {
  return <span><small>{label}</small>{value}</span>
}

export default App
