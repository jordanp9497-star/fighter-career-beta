import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

export type Language = 'fr' | 'en' | 'es'

const languageStorageKey = 'fighter-career-language-v1'

type Translation = { en: string; es: string }

const exactTranslations: Record<string, Translation> = {
  'Votre carrière. Vos choix. Votre héritage.': { en: 'Your career. Your choices. Your legacy.', es: 'Tu carrera. Tus decisiones. Tu legado.' },
  'Forge your legacy': { en: 'Forge your legacy', es: 'Forja tu legado' },
  'Commencez amateur. Façonnez votre style, gérez chaque camp et prenez les bonnes décisions round après round.': { en: 'Start as an amateur. Shape your style, manage every camp and make the right decisions round after round.', es: 'Empieza como amateur. Moldea tu estilo, gestiona cada campamento y toma las decisiones correctas asalto tras asalto.' },
  'Une carrière différente à chaque partie.': { en: 'A different career every time you play.', es: 'Una carrera diferente en cada partida.' },
  'années de carrière': { en: 'career years', es: 'años de carrera' },
  'choix tactiques à chaque round': { en: 'tactical choices each round', es: 'decisiones tácticas por asalto' },
  'Des choix uniques qui façonneront votre légende': { en: 'Unique choices that will shape your legend', es: 'Decisiones únicas que forjarán tu leyenda' },
  'place au sommet': { en: 'place at the top', es: 'lugar en la cima' },
  'Nouvelle carrière': { en: 'New career', es: 'Nueva carrera' },
  'Continuer la carrière': { en: 'Continue career', es: 'Continuar la carrera' },
  'Qu’est-ce que Fighter Career ?': { en: 'What is Fighter Career?', es: '¿Qué es Fighter Career?' },
  'À propos du jeu et de son créateur': { en: 'About the game and its creator', es: 'Sobre el juego y su creador' },
  'Tableau des légendes': { en: 'Legends leaderboard', es: 'Clasificación de leyendas' },
  'Les dix plus grandes carrières disputées sur cet appareil. Le classement est déjà prêt à accueillir les comptes joueurs.': { en: 'The ten greatest careers played on this device. The leaderboard is already ready for future player accounts.', es: 'Las diez mejores carreras jugadas en este dispositivo. La clasificación ya está preparada para las futuras cuentas de jugadores.' },
  'Place à conquérir': { en: 'Spot waiting to be claimed', es: 'Puesto por conquistar' },
  'Terminez une carrière pour inscrire votre combattant.': { en: 'Finish a career to add your fighter.', es: 'Termina una carrera para inscribir a tu luchador.' },
  'fortune': { en: 'net worth', es: 'patrimonio' },
  'ceinture': { en: 'belt', es: 'cinturón' },
  'ceintures': { en: 'belts', es: 'cinturones' },
  'défense': { en: 'defense', es: 'defensa' },
  'défenses': { en: 'defenses', es: 'defensas' },
  'Choisissez son pays d’origine': { en: 'Choose their country of origin', es: 'Elige su país de origen' },
  'Il définit son identité, sa ville natale et l’environnement sportif dans lequel il grandit.': { en: 'It defines their identity, hometown and the sporting environment in which they grow up.', es: 'Define su identidad, su ciudad natal y el entorno deportivo en el que crece.' },
  'Comment s’appelle votre combattant ?': { en: 'What is your fighter called?', es: '¿Cómo se llama tu luchador?' },
  'Choisissez librement son prénom et son nom, ou générez une identité cohérente avec son pays d’origine.': { en: 'Choose a first and last name, or generate an identity matching their country of origin.', es: 'Elige su nombre y apellido, o genera una identidad acorde con su país de origen.' },
  'Quel est son background sportif ?': { en: 'What is their sporting background?', es: '¿Cuál es su formación deportiva?' },
  'Son école d’origine définit son premier point fort. Toute sa carrière se déroulera ensuite en MMA.': { en: 'Their original school defines their first strength. Their entire career will then unfold in MMA.', es: 'Su escuela de origen define su primera fortaleza. Después, toda su carrera se desarrollará en MMA.' },
  'Dans quelle catégorie va-t-il évoluer ?': { en: 'Which weight class will they compete in?', es: '¿En qué categoría competirá?' },
  'Le gabarit détermine les adversaires, la gestion du poids et une partie de la préparation physique.': { en: 'Body type affects opponents, weight management and part of physical preparation.', es: 'El físico determina los rivales, la gestión del peso y parte de la preparación física.' },
  'D’où vient sa vocation ?': { en: 'Where did their calling come from?', es: '¿De dónde nace su vocación?' },
  'Son origine raconte la manière dont le sport est entré dans sa vie avant les premiers projecteurs.': { en: 'Their background tells how sport entered their life before the spotlight.', es: 'Su origen cuenta cómo el deporte entró en su vida antes de los focos.' },
  'Quel adolescent est-il devenu ?': { en: 'What kind of teenager did they become?', es: '¿En qué tipo de adolescente se convirtió?' },
  'Son comportement à seize ans façonne déjà sa personnalité, ses réactions et son rapport au travail.': { en: 'Their behavior at sixteen already shapes their personality, reactions and work ethic.', es: 'Su comportamiento a los dieciséis años ya moldea su personalidad, sus reacciones y su ética de trabajo.' },
  'Sur quelle famille peut-il compter ?': { en: 'What family can they rely on?', es: '¿Con qué familia puede contar?' },
  'Avant les coachs et les agents, ses proches déterminent son équilibre et la pression qu’il porte.': { en: 'Before coaches and agents, loved ones shape their balance and the pressure they carry.', es: 'Antes de los entrenadores y agentes, sus seres queridos determinan su equilibrio y la presión que soporta.' },
  'Où commence-t-il à s’entraîner sérieusement ?': { en: 'Where do they begin training seriously?', es: '¿Dónde empieza a entrenar en serio?' },
  'Ce choix structurera ses années amateurs et les premières portes qui pourront s’ouvrir devant lui.': { en: 'This choice will shape their amateur years and the first doors that may open.', es: 'Esta elección marcará sus años como amateur y las primeras puertas que podrán abrirse.' },
  'Le combattant est prêt': { en: 'The fighter is ready', es: 'El luchador está listo' },
  'Ses convictions ont dessiné un point de départ. Les statistiques et les trajectoires possibles sont maintenant révélées.': { en: 'Their convictions have shaped a starting point. Stats and possible paths are now revealed.', es: 'Sus convicciones han trazado un punto de partida. Ahora se revelan sus estadísticas y posibles trayectorias.' },
  'CRÉATION DU COMBATTANT': { en: 'FIGHTER CREATION', es: 'CREACIÓN DEL LUCHADOR' },
  'ÉTAPE': { en: 'STEP', es: 'PASO' },
  'Retour à l’accueil': { en: 'Back to home', es: 'Volver al inicio' },
  'Modifier le choix précédent': { en: 'Change previous choice', es: 'Cambiar la elección anterior' },
  'IDENTITÉ DU COMBATTANT': { en: 'FIGHTER IDENTITY', es: 'IDENTIDAD DEL LUCHADOR' },
  'PRÉNOM': { en: 'FIRST NAME', es: 'NOMBRE' },
  'NOM': { en: 'LAST NAME', es: 'APELLIDO' },
  'Prénom du combattant': { en: "Fighter's first name", es: 'Nombre del luchador' },
  'Nom du combattant': { en: "Fighter's last name", es: 'Apellido del luchador' },
  'Aléatoire': { en: 'Random', es: 'Aleatorio' },
  'Valider cette identité': { en: 'Confirm this identity', es: 'Confirmar esta identidad' },
  'Le nom choisi apparaîtra pendant les combats, dans le classement des légendes et sur la carte finale partageable.': { en: 'The chosen name will appear during fights, on the legends leaderboard and on the shareable final card.', es: 'El nombre elegido aparecerá durante los combates, en la clasificación de leyendas y en la tarjeta final para compartir.' },
  'PROFIL DE DÉPART': { en: 'STARTING PROFILE', es: 'PERFIL INICIAL' },
  'POTENTIEL À RÉVÉLER': { en: 'POTENTIAL TO UNLOCK', es: 'POTENCIAL POR REVELAR' },
  'Aucun don exceptionnel n’est encore visible. Le travail et les choix pourront écrire une grande carrière.': { en: 'No exceptional gift is visible yet. Hard work and choices can still build a great career.', es: 'Todavía no se aprecia ningún don excepcional. El trabajo y las decisiones aún pueden construir una gran carrera.' },
  'PERSONNALITÉ DU COMBATTANT': { en: 'FIGHTER PERSONALITY', es: 'PERSONALIDAD DEL LUCHADOR' },
  'Ces valeurs modifieront les conséquences des réponses narratives et l’accès aux badges de personnalité.': { en: 'These values affect the consequences of narrative answers and access to personality badges.', es: 'Estos valores modifican las consecuencias de las respuestas narrativas y el acceso a insignias de personalidad.' },
  'SON HISTOIRE': { en: 'THEIR STORY', es: 'SU HISTORIA' },
  'HORIZONS DE CARRIÈRE': { en: 'CAREER HORIZONS', es: 'HORIZONTES DE CARRERA' },
  'La structure amateur choisie décidera de la vitesse, des risques et des premières opportunités.': { en: 'The chosen amateur setup determines the pace, risks and first opportunities.', es: 'La estructura amateur elegida determinará el ritmo, los riesgos y las primeras oportunidades.' },
  'Commencer la carrière': { en: 'Start the career', es: 'Comenzar la carrera' },
  'Créer un autre combattant': { en: 'Create another fighter', es: 'Crear otro luchador' },
  'Pays': { en: 'Country', es: 'País' },
  'Background sportif': { en: 'Sporting background', es: 'Formación deportiva' },
  'Catégorie': { en: 'Weight class', es: 'Categoría' },
  'Origine': { en: 'Background', es: 'Origen' },
  'Adolescence': { en: 'Teenage years', es: 'Adolescencia' },
  'Entourage': { en: 'Inner circle', es: 'Entorno' },
  'Débuts amateurs': { en: 'Amateur beginnings', es: 'Inicios amateur' },
  'Traits révélés dans le profil final': { en: 'Traits revealed in the final profile', es: 'Rasgos revelados en el perfil final' },
  'ans': { en: 'years old', es: 'años' },
  'École de MMA': { en: 'MMA school', es: 'Escuela de MMA' },
  'École pied-poing': { en: 'Striking school', es: 'Escuela de striking' },
  'École de sol': { en: 'Grappling school', es: 'Escuela de suelo' },
  'Formation classique': { en: 'Traditional training', es: 'Formación clásica' },
  'Fils de sportif professionnel': { en: 'Child of a professional athlete', es: 'Hijo de un deportista profesional' },
  'Quartier populaire': { en: 'Working-class neighborhood', es: 'Barrio popular' },
  'Prodige du sport académique': { en: 'Academic sports prodigy', es: 'Prodigio del deporte académico' },
  'Révélé sur le tard': { en: 'Late bloomer', es: 'Revelación tardía' },
  'L’élève modèle': { en: 'The model student', es: 'El alumno ejemplar' },
  'L’obsédé de compétition': { en: 'The competition obsessive', es: 'El obsesionado con competir' },
  'Le solitaire observateur': { en: 'The observant loner', es: 'El solitario observador' },
  'Le rebelle': { en: 'The rebel', es: 'El rebelde' },
  'Le leader naturel': { en: 'The natural leader', es: 'El líder natural' },
  'L’équilibré': { en: 'The balanced one', es: 'El equilibrado' },
  'Famille encadrante': { en: 'Supportive family', es: 'Familia protectora' },
  'Parent très exigeant': { en: 'Highly demanding parent', es: 'Progenitor muy exigente' },
  'Famille discrète': { en: 'Low-key family', es: 'Familia discreta' },
  'Fratrie compétitive': { en: 'Competitive siblings', es: 'Hermanos competitivos' },
  'Famille qui se sacrifie': { en: 'Self-sacrificing family', es: 'Familia que se sacrifica' },
  'La bande du quartier': { en: 'The neighborhood crew', es: 'La pandilla del barrio' },
  'Club MMA axé compétition': { en: 'Competition-focused MMA gym', es: 'Club de MMA competitivo' },
  'Coach mentor': { en: 'Mentor coach', es: 'Entrenador mentor' },
  'Pôle sport-études MMA': { en: 'MMA sports academy', es: 'Centro académico de MMA' },
  'Petit club de quartier': { en: 'Small neighborhood gym', es: 'Pequeño club de barrio' },
  'Académie privée élite': { en: 'Elite private academy', es: 'Academia privada de élite' },
  'Salle indépendante': { en: 'Independent gym', es: 'Gimnasio independiente' },
  'Préparation': { en: 'Preparation', es: 'Preparación' },
  'Fatigue': { en: 'Fatigue', es: 'Fatiga' },
  'Notoriété': { en: 'Fame', es: 'Notoriedad' },
  'Finance': { en: 'Finances', es: 'Finanzas' },
  'Lifestyle': { en: 'Lifestyle', es: 'Estilo de vida' },
  'Entraînement': { en: 'Training', es: 'Entrenamiento' },
  'Récupération': { en: 'Recovery', es: 'Recuperación' },
  'Événement spécial': { en: 'Special event', es: 'Evento especial' },
  'Prochaine opposition': { en: 'Next matchup', es: 'Próximo combate' },
  'Championnat actuel': { en: 'Current league', es: 'Liga actual' },
  'Classement de la ligue': { en: 'League rankings', es: 'Clasificación de la liga' },
  'Votre statut': { en: 'Your status', es: 'Tu estado' },
  'Combat pour le titre': { en: 'Title fight', es: 'Combate por el título' },
  'Victoire': { en: 'Win', es: 'Victoria' },
  'Défaite': { en: 'Loss', es: 'Derrota' },
  'Provocation': { en: 'Trash talk', es: 'Provocación' },
  'Professionnalisme': { en: 'Professionalism', es: 'Profesionalidad' },
  'Loyauté': { en: 'Loyalty', es: 'Lealtad' },
  'Ambition': { en: 'Ambition', es: 'Ambición' },
  'Maîtrise de soi': { en: 'Self-control', es: 'Autocontrol' },
  'Sens du spectacle': { en: 'Showmanship', es: 'Sentido del espectáculo' },
  'Apprendre dès le départ à relier striking, lutte, cage et soumissions.': { en: 'Learn from the outset how to connect striking, wrestling, cage work and submissions.', es: 'Aprender desde el principio a conectar striking, lucha, trabajo contra la jaula y sumisiones.' },
  'Un profil équilibré sans domaine dominant. Il progressera partout, mais devra travailler davantage pour créer un vrai point fort.': { en: 'A balanced profile with no dominant area. They will improve everywhere, but must work harder to build a true strength.', es: 'Un perfil equilibrado sin un área dominante. Progresará en todo, pero deberá trabajar más para crear una auténtica fortaleza.' },
  'Construire une avance en boxe, kicks, déplacements et gestion de la distance.': { en: 'Build an early edge in boxing, kicks, footwork and distance management.', es: 'Construir una ventaja inicial en boxeo, patadas, desplazamientos y gestión de la distancia.' },
  'Son striking est déjà dangereux, mais la lutte défensive et le sol seront ses premiers grands chantiers.': { en: 'Their striking is already dangerous, but takedown defense and ground work will be the first major projects.', es: 'Su striking ya es peligroso, pero la defensa de derribos y el suelo serán sus primeros grandes retos.' },
  'Grandir dans la lutte, le JJB ou le judo pour contrôler, projeter et soumettre.': { en: 'Develop through wrestling, BJJ or judo to control, throw and submit opponents.', es: 'Crecer en lucha, BJJ o judo para controlar, proyectar y someter a los rivales.' },
  'Ses projections et son sol sont en avance. Il devra apprendre à entrer en distance et à survivre debout.': { en: 'Their throws and ground game are advanced. They must learn to close the distance and survive on the feet.', es: 'Sus proyecciones y su suelo están avanzados. Deberá aprender a cerrar la distancia y sobrevivir de pie.' },
  'Un apprentissage régulier dans le club local de la discipline choisie.': { en: 'Steady learning at a local gym in the chosen discipline.', es: 'Un aprendizaje constante en el club local de la disciplina elegida.' },
  'Une base saine, encadrée et sans raccourci.': { en: 'A healthy, structured foundation with no shortcuts.', es: 'Una base sólida, guiada y sin atajos.' },
  'Un nom connu, des portes déjà ouvertes et une comparaison permanente avec le parent.': { en: 'A familiar name, doors already open and constant comparison with a parent.', es: 'Un apellido conocido, puertas ya abiertas y una comparación permanente con su progenitor.' },
  'Le sport devient très tôt un refuge, un langage commun et une possibilité de s’élever.': { en: 'Sport quickly becomes a refuge, a shared language and a chance to rise.', es: 'El deporte se convierte pronto en refugio, lenguaje común y oportunidad para prosperar.' },
  'Repéré très jeune dans les compétitions scolaires et les programmes fédéraux.': { en: 'Spotted very young in school competitions and national development programs.', es: 'Detectado muy joven en competiciones escolares y programas federativos.' },
  'Longtemps ignoré, il vient seulement de montrer un potentiel que personne n’attendait.': { en: 'Long overlooked, they have only just shown potential nobody expected.', es: 'Ignorado durante mucho tiempo, acaba de mostrar un potencial que nadie esperaba.' },
  'Ponctuel, organisé et sérieux, il préfère la progression lente aux raccourcis.': { en: 'Punctual, organized and serious, they prefer steady progress to shortcuts.', es: 'Puntual, organizado y serio, prefiere el progreso constante a los atajos.' },
  'Tout devient un défi. Il travaille plus que les autres, mais vit très mal la défaite.': { en: 'Everything becomes a challenge. They work harder than anyone, but cope badly with defeat.', es: 'Todo se convierte en un reto. Trabaja más que los demás, pero lleva muy mal la derrota.' },
  'Il parle peu, analyse tout et développe seul une compréhension fine des autres.': { en: 'They speak little, analyze everything and develop a sharp understanding of others.', es: 'Habla poco, lo analiza todo y desarrolla una comprensión muy fina de los demás.' },
  'Il refuse l’autorité, prend des risques et s’est parfois construit dans les confrontations de rue.': { en: 'They reject authority, take risks and were partly shaped by confrontations in the street.', es: 'Rechaza la autoridad, asume riesgos y se ha forjado en parte en enfrentamientos callejeros.' },
  'Une personnalité forgée par le conflit, courageuse mais difficile à canaliser hors de la salle.': { en: 'A personality forged through conflict: brave, but difficult to control outside the gym.', es: 'Una personalidad forjada en el conflicto: valiente, pero difícil de controlar fuera del gimnasio.' },
  'Il rassemble les autres, attire l’attention et assume spontanément les responsabilités.': { en: 'They bring people together, command attention and naturally take responsibility.', es: 'Une a los demás, atrae la atención y asume responsabilidades de forma natural.' },
  'Sérieux à l’entraînement sans renoncer aux amis, aux études et à une vie normale.': { en: 'Serious in training without giving up friends, studies or a normal life.', es: 'Se toma en serio el entrenamiento sin renunciar a los amigos, los estudios ni una vida normal.' },
  'Des proches présents protègent son équilibre, ses études et ses premiers choix.': { en: 'Present and caring relatives protect their balance, studies and first decisions.', es: 'Una familia presente protege su equilibrio, sus estudios y sus primeras decisiones.' },
  'Des proches présents se sacrifient pour protéger son équilibre, ses études et ses premiers choix.': { en: 'A caring family makes sacrifices to protect their balance, studies and first decisions.', es: 'Una familia presente se sacrifica para proteger su equilibrio, sus estudios y sus primeras decisiones.' },
  'Chaque résultat est analysé et la réussite semble parfois être une obligation.': { en: 'Every result is analyzed and success can sometimes feel mandatory.', es: 'Cada resultado se analiza y el éxito puede parecer una obligación.' },
  'Chaque résultat est analysé dans une fratrie compétitive où la réussite semble être une obligation.': { en: 'Every result is analyzed in a competitive family where success feels mandatory.', es: 'Cada resultado se analiza en una familia competitiva donde triunfar parece una obligación.' },
  'Elle soutient son projet sans intervenir dans ses décisions sportives.': { en: 'They support the project without interfering in sporting decisions.', es: 'Apoya su proyecto sin intervenir en sus decisiones deportivas.' },
  'Les défis entre frères et sœurs ont construit une envie permanente de se dépasser.': { en: 'Challenges between siblings created a constant drive to improve.', es: 'Los retos entre hermanos crearon un deseo constante de superarse.' },
  'Chaque déplacement et chaque équipement représente un effort collectif important.': { en: 'Every trip and every piece of equipment represents a major collective sacrifice.', es: 'Cada viaje y cada equipamiento suponen un gran esfuerzo colectivo.' },
  'Ses amis sont devenus sa seconde famille : loyaux, passionnés et parfois envahissants.': { en: 'Friends became a second family: loyal, passionate and sometimes intrusive.', es: 'Sus amigos se han convertido en una segunda familia: leales, apasionados y a veces invasivos.' },
  'Un groupe amateur exigeant, des séances structurées et beaucoup de sparring.': { en: 'A demanding amateur team, structured sessions and plenty of sparring.', es: 'Un grupo amateur exigente, sesiones estructuradas y mucho sparring.' },
  'La progression sportive sera solide, avec une pression élevée avant chaque combat.': { en: 'Sporting progress will be strong, with intense pressure before every fight.', es: 'El progreso deportivo será sólido, con mucha presión antes de cada combate.' },
  'Une académie privée exigeante, des spécialistes, des installations modernes et beaucoup de sparring.': { en: 'A demanding private academy with specialists, modern facilities and plenty of sparring.', es: 'Una academia privada exigente, con especialistas, instalaciones modernas y mucho sparring.' },
  'La progression sportive sera solide et rapide, mais la concurrence interne maintiendra une forte pression.': { en: 'Sporting progress will be strong and fast, but internal competition will keep the pressure high.', es: 'El progreso deportivo será sólido y rápido, pero la competencia interna mantendrá una gran presión.' },
  'Un ancien professionnel suit personnellement son développement de jeune fighter.': { en: 'A former professional personally oversees the young fighter’s development.', es: 'Un antiguo profesional supervisa personalmente el desarrollo del joven fighter.' },
  'Les détails tactiques progresseront vite, mais le coach refusera de brûler les étapes.': { en: 'Tactical details will improve quickly, but the coach will refuse to rush the process.', es: 'Los detalles tácticos mejorarán rápido, pero el entrenador se negará a quemar etapas.' },
  'Entraînement, études, récupération et compétitions suivent un cadre très strict.': { en: 'Training, studies, recovery and competition follow a very strict structure.', es: 'Entrenamiento, estudios, recuperación y competiciones siguen una estructura muy estricta.' },
  'Un environnement idéal pour construire lentement un athlète complet.': { en: 'An ideal environment for steadily building a complete athlete.', es: 'Un entorno ideal para construir poco a poco un atleta completo.' },
  'Peu de moyens, une salle usée, mais une communauté qui refuse d’abandonner les siens.': { en: 'Limited resources and a worn-down gym, but a community that never abandons its own.', es: 'Pocos recursos y un gimnasio desgastado, pero una comunidad que nunca abandona a los suyos.' },
  'La progression sera lente et rude, avec la possibilité de créer une histoire inattendue.': { en: 'Progress will be slow and tough, with the chance to create an unexpected story.', es: 'El progreso será lento y duro, con la posibilidad de crear una historia inesperada.' },
  'Des spécialistes, des installations modernes et une recherche immédiate de performance.': { en: 'Specialists, modern facilities and an immediate focus on performance.', es: 'Especialistas, instalaciones modernas y un enfoque inmediato en el rendimiento.' },
  'Une ascension rapide est possible, mais les résultats à court terme décideront de tout.': { en: 'A rapid rise is possible, but short-term results will decide everything.', es: 'Es posible ascender rápidamente, pero los resultados a corto plazo lo decidirán todo.' },
  'Des profils très différents s’y entraînent ensemble sans suivre une doctrine unique.': { en: 'Very different profiles train together without following a single doctrine.', es: 'Perfiles muy distintos entrenan juntos sin seguir una doctrina única.' },
  'Un cadre libre pour corriger ses faiblesses et construire son propre MMA.': { en: 'A free environment to correct weaknesses and build a personal MMA style.', es: 'Un entorno libre para corregir debilidades y construir un estilo propio de MMA.' },
  'Créateur indépendant': { en: 'Independent creator', es: 'Creador independiente' },
  'États-Unis': { en: 'United States', es: 'Estados Unidos' },
  'Brésil': { en: 'Brazil', es: 'Brasil' },
  'Thaïlande': { en: 'Thailand', es: 'Tailandia' },
  'Japon': { en: 'Japan', es: 'Japón' },
  'Mexique': { en: 'Mexico', es: 'México' },
  'Royaume-Uni': { en: 'United Kingdom', es: 'Reino Unido' },
  'Allemagne': { en: 'Germany', es: 'Alemania' },
  'Espagne': { en: 'Spain', es: 'España' },
  'Italie': { en: 'Italy', es: 'Italia' },
  'Pays-Bas': { en: 'Netherlands', es: 'Países Bajos' },
  'Belgique': { en: 'Belgium', es: 'Bélgica' },
  'Irlande': { en: 'Ireland', es: 'Irlanda' },
  'Pologne': { en: 'Poland', es: 'Polonia' },
  'Croatie': { en: 'Croatia', es: 'Croacia' },
  'Suisse': { en: 'Switzerland', es: 'Suiza' },
  'Chine': { en: 'China', es: 'China' },
  'Russie': { en: 'Russia', es: 'Rusia' },
  'Maroc': { en: 'Morocco', es: 'Marruecos' },
  'Algérie': { en: 'Algeria', es: 'Argelia' },
  'Une formation polyvalente, technique et structurée.': { en: 'Versatile, technical and structured training.', es: 'Una formación versátil, técnica y estructurada.' },
  'Des infrastructures puissantes et une culture de la promotion.': { en: 'Powerful facilities and a strong culture of self-promotion.', es: 'Infraestructuras potentes y una gran cultura de la promoción.' },
  'Créativité, combat au sol et capacité à survivre aux moments difficiles.': { en: 'Creativity, ground fighting and the ability to survive difficult moments.', es: 'Creatividad, combate en el suelo y capacidad para sobrevivir a los momentos difíciles.' },
  'Une école exigeante fondée sur le striking, le rythme et la répétition.': { en: 'A demanding school built on striking, rhythm and repetition.', es: 'Una escuela exigente basada en el striking, el ritmo y la repetición.' },
  'Précision, maîtrise de soi et respect profond de la technique.': { en: 'Precision, self-control and a deep respect for technique.', es: 'Precisión, autocontrol y un profundo respeto por la técnica.' },
  'Une tradition de boxe, de courage et de combats spectaculaires.': { en: 'A tradition of boxing, courage and spectacular fights.', es: 'Una tradición de boxeo, coraje y combates espectaculares.' },
  'Du striking, de la confiance et une exposition médiatique précoce.': { en: 'Striking, confidence and early media exposure.', es: 'Striking, confianza y exposición mediática temprana.' },
  'Des clubs structurés, une préparation méthodique et un solide circuit amateur.': { en: 'Structured gyms, methodical preparation and a strong amateur circuit.', es: 'Clubes estructurados, preparación metódica y un sólido circuito amateur.' },
  'Une scène en développement portée par la mobilité, la technique et le caractère.': { en: 'A growing scene driven by mobility, technique and character.', es: 'Una escena en crecimiento impulsada por la movilidad, la técnica y el carácter.' },
  'Des écoles techniques, une forte identité locale et une progression par les clubs.': { en: 'Technical schools, a strong local identity and steady progress through the gyms.', es: 'Escuelas técnicas, una fuerte identidad local y una progresión basada en los clubes.' },
  'Une culture du pied-poing, de l’intensité et des salles très compétitives.': { en: 'A culture of kickboxing, intensity and highly competitive gyms.', es: 'Una cultura de kickboxing, intensidad y gimnasios muy competitivos.' },
  'Un circuit plus discret où la détermination et la mobilité internationale comptent beaucoup.': { en: 'A quieter circuit where determination and international mobility matter greatly.', es: 'Un circuito más discreto donde cuentan mucho la determinación y la movilidad internacional.' },
  'Un petit territoire connecté aux scènes française, néerlandaise et allemande.': { en: 'A small country connected to the French, Dutch and German scenes.', es: 'Un territorio pequeño conectado con las escenas francesa, neerlandesa y alemana.' },
  'Des clubs soudés, une culture de la boxe et un public passionné.': { en: 'Close-knit gyms, a boxing culture and passionate fans.', es: 'Clubes unidos, cultura del boxeo y un público apasionado.' },
  'Une préparation physique dure et une scène régionale particulièrement compétitive.': { en: 'Tough physical preparation and an especially competitive regional scene.', es: 'Una preparación física dura y una escena regional especialmente competitiva.' },
  'Un vivier réduit mais ambitieux, tourné rapidement vers les compétitions étrangères.': { en: 'A small but ambitious talent pool that quickly looks abroad for competition.', es: 'Una cantera pequeña pero ambiciosa que busca rápidamente competir en el extranjero.' },
  'D’excellentes infrastructures, mais un coût élevé et un circuit national limité.': { en: 'Excellent facilities, but high costs and a limited domestic circuit.', es: 'Excelentes instalaciones, pero costes elevados y un circuito nacional limitado.' },
  'Des écoles sportives exigeantes et une scène professionnelle en pleine expansion.': { en: 'Demanding sports schools and a rapidly expanding professional scene.', es: 'Escuelas deportivas exigentes y una escena profesional en plena expansión.' },
  'Une base physique robuste, de la lutte et une discipline rigoureuse.': { en: 'A powerful physical base, wrestling and strict discipline.', es: 'Una base física robusta, lucha y una disciplina rigurosa.' },
  'Une culture de kick-boxing portée par la détermination et le mental.': { en: 'A kickboxing culture powered by determination and mental strength.', es: 'Una cultura de kickboxing impulsada por la determinación y la fortaleza mental.' },
  'Une culture de boxe, de judo et de sports de combat portée par la rigueur et la diaspora.': { en: 'A culture of boxing, judo and combat sports strengthened by discipline and the diaspora.', es: 'Una cultura de boxeo, judo y deportes de combate reforzada por la disciplina y la diáspora.' },
  'Accepter le combat': { en: 'Accept the fight', es: 'Aceptar el combate' },
  'Refuser le combat': { en: 'Decline the fight', es: 'Rechazar el combate' },
  'Retour au menu': { en: 'Back to menu', es: 'Volver al menú' },
  'Un homme regarde votre compagne avec insistance en soirée…': { en: 'A man keeps staring at your partner during a night out…', es: 'Un hombre no deja de mirar a tu pareja durante una noche de fiesta…' },
  'Depuis votre premier titre, chaque sortie attire les regards. Un homme ne quitte pas votre compagne des yeux. Elle n’a rien demandé et reste parfaitement libre : la décision concerne seulement votre propre réaction.': { en: 'Since winning your first title, every outing draws attention. A man will not stop staring at your partner. She did nothing to invite it and remains entirely free: this decision is only about how you react.', es: 'Desde que ganaste tu primer título, cada salida atrae miradas. Un hombre no deja de mirar a tu pareja. Ella no lo ha provocado y es totalmente libre: esta decisión solo trata de cómo reaccionas tú.' },
  'Prendre sur vous': { en: 'Keep your composure', es: 'Mantener la calma' },
  'Elle est belle, les regards existent et cela ne justifie aucune confrontation. Vous gardez votre calme et profitez de la soirée.': { en: 'She is beautiful, people will look, and that does not justify a confrontation. You stay calm and enjoy the evening.', es: 'Es guapa, la gente mira y eso no justifica una confrontación. Mantienes la calma y disfrutas de la noche.' },
  'Aller le voir et le provoquer': { en: 'Confront and provoke him', es: 'Ir a encararlo y provocarlo' },
  'Vous cherchez l’explication devant toute la soirée. La tension va déboucher immédiatement sur une altercation jouée en trois rounds fictifs.': { en: 'You demand an explanation in front of everyone. The tension immediately turns into a three-round fictional fight.', es: 'Le pides explicaciones delante de todos. La tensión desemboca inmediatamente en una pelea ficticia de tres asaltos.' },
  'Continuer à faire le show': { en: 'Keep putting on a show', es: 'Seguir dando espectáculo' },
  'Vous êtes trop occupé à occuper la salle et ne calculez rien de la situation.': { en: 'You are too busy commanding the room to pay any attention to the situation.', es: 'Estás demasiado ocupado acaparando la atención como para fijarte en la situación.' },
  'Un cercle d’affaires local veut « faciliter » votre expansion': { en: 'A local business circle wants to “facilitate” your expansion', es: 'Un círculo empresarial local quiere «facilitar» tu expansión' },
  'Un intermédiaire très courtois propose du capital, des services de sécurité et des introductions sans jamais préciser l’origine des fonds. Le contrat contient des sociétés écrans et des clauses étonnamment vagues.': { en: 'A very courteous intermediary offers capital, security services and introductions without ever disclosing where the money comes from. The contract contains shell companies and strangely vague clauses.', es: 'Un intermediario muy cortés ofrece capital, seguridad y contactos sin revelar nunca el origen del dinero. El contrato contiene sociedades pantalla y cláusulas sospechosamente vagas.' },
  'Transmettre le dossier à votre avocat et refuser': { en: 'Send the file to your lawyer and refuse', es: 'Enviar el expediente a tu abogado y rechazarlo' },
  'Vous renoncez à l’argent facile, protégez votre réputation et gardez une comptabilité irréprochable.': { en: 'You turn down easy money, protect your reputation and keep spotless accounts.', es: 'Renuncias al dinero fácil, proteges tu reputación y mantienes unas cuentas impecables.' },
  'Décliner sans faire de bruit': { en: 'Quietly turn them down', es: 'Rechazarlo discretamente' },
  'Vous ne signez rien, mais refusez aussi d’alerter qui que ce soit afin de préserver vos relations locales.': { en: 'You sign nothing, but also choose not to alert anyone in order to preserve your local relationships.', es: 'No firmas nada, pero tampoco alertas a nadie para preservar tus relaciones locales.' },
  'Une soirée privée sur un yacht célèbre votre règne UTC': { en: 'A private yacht party celebrates your UTC reign', es: 'Una fiesta privada en un yate celebra tu reinado en UTC' },
  'Un producteur influent réunit acteurs, artistes et sponsors au large de Miami. La soirée peut renforcer votre aura, mais elle tombe au milieu d’une période où votre entourage attend de vous une discipline de champion.': { en: 'An influential producer brings actors, artists and sponsors together off Miami. The party can amplify your aura, but your entourage expects championship discipline from you.', es: 'Un productor influyente reúne a actores, artistas y patrocinadores frente a Miami. La fiesta puede reforzar tu aura, pero tu entorno espera de ti disciplina de campeón.' },
  'Y aller pour développer votre réseau': { en: 'Attend to build your network', es: 'Asistir para ampliar tu red' },
  'Faire une apparition sobre et repartir tôt': { en: 'Make a sober appearance and leave early', es: 'Hacer una aparición sobria y marcharse pronto' },
  'Refuser pour protéger le prochain camp': { en: 'Decline to protect the next camp', es: 'Rechazar para proteger el próximo campamento' },
  'Après la fête sur le yacht, un invité sort un sachet de poudre': { en: 'After the yacht party, a guest pulls out a bag of powder', es: 'Después de la fiesta en el yate, un invitado saca una bolsa de polvo' },
  'Vous êtes champion UTC, au centre de la soirée. À l’écart des caméras, quelqu’un vous tend le sachet en affirmant que « tout le monde ici le fait ». Ce choix peut redéfinir la fin de votre carrière.': { en: 'You are the UTC champion and the center of the party. Away from the cameras, someone offers you the bag and claims that “everyone here does it.” This choice could redefine the end of your career.', es: 'Eres campeón de UTC y el centro de la fiesta. Lejos de las cámaras, alguien te ofrece la bolsa afirmando que «aquí lo hace todo el mundo». Esta decisión puede redefinir el final de tu carrera.' },
  'Refuser et quitter immédiatement la soirée': { en: 'Refuse and leave the party immediately', es: 'Rechazarlo y abandonar la fiesta de inmediato' },
  'En prendre pour suivre le rythme de la soirée': { en: 'Take some to keep up with the party', es: 'Tomar para seguir el ritmo de la fiesta' },
  'Refuser, mais couvrir discrètement l’invité': { en: 'Refuse, but discreetly cover for the guest', es: 'Rechazarlo, pero encubrir discretamente al invitado' },
  'ALTERCATION PRIVÉE · COMBAT FICTIF': { en: 'PRIVATE ALTERCATION · FICTIONAL FIGHT', es: 'ALTERCADO PRIVADO · PELEA FICTICIA' },
  'Aucun salaire, aucun arbitre, aucune défaite possible · seules les conséquences médiatiques sont réelles.': { en: 'No purse, no referee and no chance of losing · only the media consequences are real.', es: 'Sin salario, sin árbitro y sin posibilidad de perder · solo son reales las consecuencias mediáticas.' },
  'LA SALLE VOUS REGARDE': { en: 'EVERYONE IS WATCHING', es: 'TODOS TE ESTÁN MIRANDO' },
  'Comment gérez-vous ce round ?': { en: 'How do you handle this round?', es: '¿Cómo gestionas este asalto?' },
  'LA VIDÉO FAIT LE TOUR DES RÉSEAUX': { en: 'THE VIDEO GOES VIRAL', es: 'EL VÍDEO SE HACE VIRAL' },
  'KO EN SOIRÉE': { en: 'NIGHTCLUB KO', es: 'KO EN LA FIESTA' },
  'BADGE DE PERSONNALITÉ DÉBLOQUÉ': { en: 'PERSONALITY BADGE UNLOCKED', es: 'INSIGNIA DE PERSONALIDAD DESBLOQUEADA' },
  'Assumer les conséquences': { en: 'Face the consequences', es: 'Asumir las consecuencias' },
  'Descente aux enfers': { en: 'Downfall', es: 'Descenso a los infiernos' },
  'OFFRE EXCEPTIONNELLE · UTC BMF': { en: 'EXCEPTIONAL OFFER · UTC BMF', es: 'OFERTA EXCEPCIONAL · UTC BMF' },
  'La ceinture des combattants les plus dangereux': { en: 'The belt for the most dangerous fighters', es: 'El cinturón de los luchadores más peligrosos' },
  'Vous êtes déjà champion UTC. La direction vous propose une double ceinture hors catégorie, réservée aux personnalités Bad Boy.': { en: 'You are already UTC champion. Management offers you a special second belt reserved for Bad Boy personalities.', es: 'Ya eres campeón de UTC. La dirección te ofrece un segundo cinturón especial reservado a personalidades Bad Boy.' },
  'Après votre échec à la ceinture UTC classique, votre aura Bad Boy ouvre une route alternative vers un titre mondial spécial.': { en: 'After failing to win the standard UTC belt, your Bad Boy aura opens an alternative route to a special world title.', es: 'Tras no conquistar el cinturón clásico de UTC, tu aura Bad Boy abre una ruta alternativa hacia un título mundial especial.' },
  'Accepter le combat BMF': { en: 'Accept the BMF fight', es: 'Aceptar el combate BMF' },
  'Refuser définitivement': { en: 'Decline permanently', es: 'Rechazar definitivamente' },
  'COMBAT POUR LA CEINTURE BMF': { en: 'FIGHT FOR THE BMF BELT', es: 'COMBATE POR EL CINTURÓN BMF' },
  'BADDEST ON THE PLANET': { en: 'BADDEST ON THE PLANET', es: 'EL MÁS DURO DEL PLANETA' },
  'TITRE SPÉCIAL UTC': { en: 'SPECIAL UTC TITLE', es: 'TÍTULO ESPECIAL UTC' },
  'TITRE SPÉCIAL DÉBLOQUÉ': { en: 'SPECIAL TITLE UNLOCKED', es: 'TÍTULO ESPECIAL DESBLOQUEADO' },
  'CEINTURE SPÉCIALE UTC · BMF': { en: 'SPECIAL UTC BELT · BMF', es: 'CINTURÓN ESPECIAL UTC · BMF' },
  'Baddest Motherfucker': { en: 'Baddest Motherfucker', es: 'Baddest Motherfucker' },
}

const fallbackRules: Record<Exclude<Language, 'fr'>, Array<[RegExp, string]>> = {
  en: [
    [/\bCombattant\b/gi, 'Fighter'], [/\bcombattant\b/gi, 'fighter'], [/\bcombat\b/gi, 'fight'],
    [/\bVictoires?\b/gi, 'Wins'], [/\bDéfaites?\b/gi, 'Losses'], [/\bClassement\b/gi, 'Ranking'],
    [/\bChampionnat\b/gi, 'League'], [/\bChampion\b/gi, 'Champion'], [/\bCeinture\b/gi, 'Belt'],
    [/\bContrat\b/gi, 'Contract'], [/\bOffre\b/gi, 'Offer'], [/\bSalaire\b/gi, 'Salary'],
    [/\bCashprize\b/gi, 'Prize money'], [/\bInvestissement\b/gi, 'Investment'], [/\bPatrimoine\b/gi, 'Net worth'],
    [/\bAdversaire\b/gi, 'Opponent'], [/\bProchain\b/gi, 'Next'], [/\bRound\b/gi, 'Round'],
    [/Accepter leur avance de/gi, 'Accept their advance of'],
    [/\bChoisir\b/gi, 'Choose'], [/\bAccepter\b/gi, 'Accept'], [/\bRefuser\b/gi, 'Decline'],
    [/\bContinuer\b/gi, 'Continue'], [/\bRevenir\b/gi, 'Return'], [/\bAmateur\b/gi, 'Amateur'],
    [/\bProfessionnel\b/gi, 'Professional'], [/\bNational\b/gi, 'National'], [/\bMondial\b/gi, 'World'],
    [/\bTitre\b/gi, 'Title'], [/\bNotoriété\b/gi, 'Fame'], [/\bTrésorerie\b/gi, 'Cash'],
    [/\bBlessure\b/gi, 'Injury'], [/\bRepos\b/gi, 'Rest'], [/\bPréparation\b/gi, 'Preparation'],
    [/\bFatigue\b/gi, 'Fatigue'], [/\bStriking\b/gi, 'Striking'], [/\bLutte\b/gi, 'Wrestling'], [/\bSol\b/gi, 'Ground game'],
    [/\bDéfense\b/gi, 'Defense'], [/\bCardio\b/gi, 'Cardio'], [/\bDate du fight\b/gi, 'Fight date'],
  ],
  es: [
    [/\bCombattant\b/gi, 'Luchador'], [/\bcombattant\b/gi, 'luchador'], [/\bcombat\b/gi, 'combate'],
    [/\bVictoires?\b/gi, 'Victorias'], [/\bDéfaites?\b/gi, 'Derrotas'], [/\bClassement\b/gi, 'Clasificación'],
    [/\bChampionnat\b/gi, 'Liga'], [/\bChampion\b/gi, 'Campeón'], [/\bCeinture\b/gi, 'Cinturón'],
    [/\bContrat\b/gi, 'Contrato'], [/\bOffre\b/gi, 'Oferta'], [/\bSalaire\b/gi, 'Salario'],
    [/\bCashprize\b/gi, 'Premio'], [/\bInvestissement\b/gi, 'Inversión'], [/\bPatrimoine\b/gi, 'Patrimonio'],
    [/\bAdversaire\b/gi, 'Rival'], [/\bProchain\b/gi, 'Próximo'], [/\bRound\b/gi, 'Asalto'],
    [/Accepter leur avance de/gi, 'Aceptar su anticipo de'],
    [/\bChoisir\b/gi, 'Elegir'], [/\bAccepter\b/gi, 'Aceptar'], [/\bRefuser\b/gi, 'Rechazar'],
    [/\bContinuer\b/gi, 'Continuar'], [/\bRevenir\b/gi, 'Volver'], [/\bAmateur\b/gi, 'Amateur'],
    [/\bProfessionnel\b/gi, 'Profesional'], [/\bNational\b/gi, 'Nacional'], [/\bMondial\b/gi, 'Mundial'],
    [/\bTitre\b/gi, 'Título'], [/\bNotoriété\b/gi, 'Notoriedad'], [/\bTrésorerie\b/gi, 'Tesorería'],
    [/\bBlessure\b/gi, 'Lesión'], [/\bRepos\b/gi, 'Descanso'], [/\bPréparation\b/gi, 'Preparación'],
    [/\bFatigue\b/gi, 'Fatiga'], [/\bStriking\b/gi, 'Striking'], [/\bLutte\b/gi, 'Lucha'], [/\bSol\b/gi, 'Suelo'],
    [/\bDéfense\b/gi, 'Defensa'], [/\bCardio\b/gi, 'Cardio'], [/\bDate du combate\b/gi, 'Fecha del combate'],
  ],
}

export function translateText(value: string, language: Language) {
  if (language === 'fr' || !value.trim()) return value
  const leading = value.match(/^\s*/)?.[0] ?? ''
  const trailing = value.match(/\s*$/)?.[0] ?? ''
  const core = value.trim()
  const exact = exactTranslations[core]?.[language]
  if (exact) return `${leading}${exact}${trailing}`
  let translated = core
  for (const [pattern, replacement] of fallbackRules[language]) translated = translated.replace(pattern, replacement)
  return `${leading}${translated}${trailing}`
}

interface I18nValue {
  language: Language
  locale: string
  setLanguage: (language: Language) => void
  t: (text: string) => string
}

const I18nContext = createContext<I18nValue>({ language: 'fr', locale: 'fr-FR', setLanguage: () => undefined, t: (text) => text })

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(languageStorageKey)
    return saved === 'en' || saved === 'es' ? saved : 'fr'
  })
  const setLanguage = useCallback((next: Language) => {
    localStorage.setItem(languageStorageKey, next)
    setLanguageState(next)
  }, [])
  const t = useCallback((text: string) => translateText(text, language), [language])
  const locale = language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'fr-FR'

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dataset.language = language
  }, [language])

  const value = useMemo(() => ({ language, locale, setLanguage, t }), [language, locale, setLanguage, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

export function LanguageSwitcher({ requiresCareerReset = false, onResetCareer, placement = 'default' }: { requiresCareerReset?: boolean; onResetCareer?: () => void; placement?: 'default' | 'career' }) {
  const { language, setLanguage } = useI18n()
  const [pendingLanguage, setPendingLanguage] = useState<Language | null>(null)
  const requestLanguage = (next: Language) => {
    if (next === language) return
    if (requiresCareerReset) {
      setPendingLanguage(next)
      return
    }
    setLanguage(next)
  }
  const confirmLanguageChange = () => {
    if (!pendingLanguage) return
    onResetCareer?.()
    setLanguage(pendingLanguage)
    setPendingLanguage(null)
  }
  const confirmationCopy = language === 'en'
    ? 'Are you sure you want to change language? Your current career will be reset.'
    : language === 'es'
      ? '¿Seguro que quieres cambiar de idioma? La carrera actual se reiniciará.'
      : 'Êtes-vous sûr de vouloir changer de langue ? La carrière sera remise à zéro.'
  return (
    <>
      <nav className={`language-switcher${placement === 'career' ? ' language-switcher-career' : ''}`} aria-label="Language · Idioma · Langue">
        {(['fr', 'en', 'es'] as Language[]).map((item) => (
          <button key={item} type="button" className={language === item ? 'active' : ''} aria-pressed={language === item} onClick={() => requestLanguage(item)}>
            {item.toUpperCase()}
          </button>
        ))}
      </nav>
      {pendingLanguage ? (
        <div className="language-confirmation-backdrop" role="presentation">
          <section className="language-confirmation" role="alertdialog" aria-modal="true" aria-labelledby="language-confirmation-title" aria-describedby="language-confirmation-message">
            <span>LANGUAGE · IDIOMA · LANGUE</span>
            <h2 id="language-confirmation-title">{language === 'en' ? 'Restart the career?' : language === 'es' ? '¿Reiniciar la carrera?' : 'Recommencer la carrière ?'}</h2>
            <p id="language-confirmation-message">{confirmationCopy}</p>
            <small>{language === 'en' ? `New language: ${pendingLanguage.toUpperCase()}` : language === 'es' ? `Nuevo idioma: ${pendingLanguage.toUpperCase()}` : `Nouvelle langue : ${pendingLanguage.toUpperCase()}`}</small>
            <div>
              <button type="button" className="secondary" onClick={() => setPendingLanguage(null)}>{language === 'en' ? 'Cancel' : language === 'es' ? 'Cancelar' : 'Annuler'}</button>
              <button type="button" className="confirm" onClick={confirmLanguageChange}>{language === 'en' ? 'Change language and restart' : language === 'es' ? 'Cambiar idioma y reiniciar' : 'Changer de langue et recommencer'}</button>
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}

export function LocalizedContent({ children }: { children: ReactNode }) {
  const { language, t } = useI18n()
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root || language === 'fr') return
    const translateElement = (scope: Node) => {
      if (scope.nodeType === Node.TEXT_NODE) {
        const value = scope.nodeValue ?? ''
        const translated = t(value)
        if (translated !== value) scope.nodeValue = translated
        return
      }
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node) {
        const parent = node.parentElement
        const value = node.nodeValue ?? ''
        const translated = t(value)
        if (parent && !['SCRIPT', 'STYLE'].includes(parent.tagName) && translated !== value) node.nodeValue = translated
        node = walker.nextNode()
      }
      if (!(scope instanceof Element)) return
      const elements = [scope, ...scope.querySelectorAll<HTMLElement>('[placeholder], [aria-label], [title]')]
      elements.forEach((element) => {
        if (!(element instanceof HTMLElement)) return
        for (const attribute of ['placeholder', 'aria-label', 'title']) {
          const value = element.getAttribute(attribute)
          if (value) element.setAttribute(attribute, t(value))
        }
      })
    }
    translateElement(root)
    const observer = new MutationObserver((mutations) => {
      observer.disconnect()
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') translateElement(mutation.target)
        mutation.addedNodes.forEach(translateElement)
      }
      observer.observe(root, { childList: true, characterData: true, subtree: true })
    })
    observer.observe(root, { childList: true, characterData: true, subtree: true })
    return () => observer.disconnect()
  }, [language, t])
  return <div className="localized-root" data-language={language} key={language} ref={rootRef}>{children}</div>
}
