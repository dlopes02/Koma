import type { CatalogPreviewCardCopy, Locale } from './types';

type CatalogCardText = Pick<
  CatalogPreviewCardCopy,
  'title' | 'runtime' | 'genres' | 'credit' | 'synopsis'
>;

type CatalogCardEntry = Pick<
  CatalogPreviewCardCopy,
  'id' | 'formatKey' | 'year' | 'score' | 'progress' | 'statusKey'
> &
  Record<Locale, CatalogCardText>;

const FORMAT_LABELS: Record<
  Locale,
  Record<CatalogPreviewCardCopy['formatKey'], string>
> = {
  pt: { movie: 'Filme', tv: 'Série', anime: 'Anime' },
  en: { movie: 'Movie', tv: 'TV Series', anime: 'Anime' },
};

const STATUS_LABELS: Record<
  Locale,
  Record<CatalogPreviewCardCopy['statusKey'], string>
> = {
  pt: { completed: 'Concluído', watching: 'A ver', planned: 'Planeado' },
  en: { completed: 'Completed', watching: 'Watching', planned: 'Planned' },
};

/**
 * Landing "Unified Library" pool: 5 sets of 6 (2 movies, 2 series, 2 anime
 * each), so every set keeps all the format tabs populated.
 */
const CATALOG_POOL: readonly CatalogCardEntry[] = [
  // Set 1
  {
    id: 'frieren',
    formatKey: 'anime',
    year: '2023',
    score: '10',
    progress: '28 / 28',
    statusKey: 'completed',
    pt: {
      title: 'Sousou no Frieren',
      runtime: '28 ep. · 24 min',
      genres: 'Aventura · Drama · Fantasia',
      credit: 'Estúdio Madhouse',
      synopsis:
        'Décadas depois de derrotar o Rei Demónio, uma maga elfa que sobrevive aos companheiros parte para compreender os humanos que mal conheceu.',
    },
    en: {
      title: 'Sousou no Frieren',
      runtime: '28 eps · 24 min',
      genres: 'Adventure · Drama · Fantasy',
      credit: 'Studio Madhouse',
      synopsis:
        'Decades after defeating the Demon King, an elven mage who outlives her companions sets out to understand the humans she barely got to know.',
    },
  },
  {
    id: 'dune-2',
    formatKey: 'movie',
    year: '2024',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Dune: Part Two',
      runtime: '2 h 47 min',
      genres: 'Ficção científica · Aventura',
      credit: 'Realização: Denis Villeneuve',
      synopsis:
        'Paul Atreides junta-se a Chani e aos Fremen para vingar a família, enquanto tenta evitar o futuro terrível que só ele consegue prever.',
    },
    en: {
      title: 'Dune: Part Two',
      runtime: '2h 47m',
      genres: 'Sci-fi · Adventure',
      credit: 'Directed by Denis Villeneuve',
      synopsis:
        'Paul Atreides joins Chani and the Fremen to avenge his family, while trying to prevent the terrible future only he can foresee.',
    },
  },
  {
    id: 'severance',
    formatKey: 'tv',
    year: '2022',
    score: '9',
    progress: '16 / 19',
    statusKey: 'watching',
    pt: {
      title: 'Severance',
      runtime: '2 temporadas · ~50 min',
      genres: 'Thriller · Mistério · Ficção científica',
      credit: 'Criação: Dan Erickson',
      synopsis:
        'Na Lumon, as memórias do trabalho estão separadas das da vida pessoal, até que o mistério por trás da empresa começa a vir ao de cima.',
    },
    en: {
      title: 'Severance',
      runtime: '2 seasons · ~50 min',
      genres: 'Thriller · Mystery · Sci-fi',
      credit: 'Created by Dan Erickson',
      synopsis:
        'Lumon employees have their work memories split from their personal lives, until the mystery behind the company starts to surface.',
    },
  },
  {
    id: 'past-lives',
    formatKey: 'movie',
    year: '2023',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Past Lives',
      runtime: '1 h 46 min',
      genres: 'Drama · Romance',
      credit: 'Realização: Celine Song',
      synopsis:
        'Dois amigos de infância separados pela emigração reencontram-se em Nova Iorque, vinte anos depois, e confrontam as escolhas que fizeram.',
    },
    en: {
      title: 'Past Lives',
      runtime: '1h 46m',
      genres: 'Drama · Romance',
      credit: 'Directed by Celine Song',
      synopsis:
        'Two childhood friends separated by emigration reunite in New York twenty years later and face fate and the choices they made.',
    },
  },
  {
    id: 'shogun',
    formatKey: 'tv',
    year: '2024',
    score: '9',
    progress: '10 / 10',
    statusKey: 'completed',
    pt: {
      title: 'Shōgun',
      runtime: '10 ep. · ~60 min',
      genres: 'Drama · História · Guerra',
      credit: 'Criação: Rachel Kondo e Justin Marks',
      synopsis:
        'No Japão de 1600, o senhor Toranaga luta pela sobrevivência quando um navegador inglês naufragado lhe traz segredos capazes de mudar a guerra.',
    },
    en: {
      title: 'Shōgun',
      runtime: '10 eps · ~60 min',
      genres: 'Drama · History · War',
      credit: 'Created by Rachel Kondo and Justin Marks',
      synopsis:
        'In Japan in 1600, Lord Toranaga fights to survive when a shipwrecked English navigator brings secrets that could tip the coming war.',
    },
  },
  {
    id: 'apothecary',
    formatKey: 'anime',
    year: '2023',
    score: '9',
    progress: '18 / 24',
    statusKey: 'watching',
    pt: {
      title: 'Kusuriya no Hitorigoto',
      runtime: '24 ep. · 23 min',
      genres: 'Mistério · Drama · Histórico',
      credit: 'OLM e TOHO animation STUDIO',
      synopsis:
        'Maomao, uma jovem boticária vendida ao palácio imperial, usa o que sabe de venenos e remédios para resolver mistérios da corte.',
    },
    en: {
      title: 'The Apothecary Diaries',
      runtime: '24 eps · 23 min',
      genres: 'Mystery · Drama · Historical',
      credit: 'OLM and TOHO animation STUDIO',
      synopsis:
        'Maomao, a young apothecary sold into the imperial palace, uses her knowledge of poisons and medicine to solve court mysteries.',
    },
  },
  // Set 2
  {
    id: 'fma-brotherhood',
    formatKey: 'anime',
    year: '2009',
    score: '10',
    progress: '64 / 64',
    statusKey: 'completed',
    pt: {
      title: 'Fullmetal Alchemist: Brotherhood',
      runtime: '64 ep. · 25 min',
      genres: 'Ação · Aventura · Fantasia',
      credit: 'Estúdio Bones',
      synopsis:
        'Depois de uma transmutação proibida correr mal, os irmãos Elric procuram a Pedra Filosofal para recuperar o que perderam.',
    },
    en: {
      title: 'Fullmetal Alchemist: Brotherhood',
      runtime: '64 eps · 25 min',
      genres: 'Action · Adventure · Fantasy',
      credit: 'Studio Bones',
      synopsis:
        'After a forbidden transmutation goes wrong, the Elric brothers search for the Philosopher’s Stone to win back what they lost.',
    },
  },
  {
    id: 'oppenheimer',
    formatKey: 'movie',
    year: '2023',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Oppenheimer',
      runtime: '3 h 1 min',
      genres: 'Drama · História · Guerra',
      credit: 'Realização: Christopher Nolan',
      synopsis:
        'O físico J. Robert Oppenheimer lidera a criação da primeira bomba atómica e enfrenta depois o peso do que ajudou a libertar.',
    },
    en: {
      title: 'Oppenheimer',
      runtime: '3h 1m',
      genres: 'Drama · History · War',
      credit: 'Directed by Christopher Nolan',
      synopsis:
        'Physicist J. Robert Oppenheimer leads the creation of the first atomic bomb, then faces the weight of what he helped unleash.',
    },
  },
  {
    id: 'the-bear',
    formatKey: 'tv',
    year: '2022',
    score: '9',
    progress: '28 / 46',
    statusKey: 'watching',
    pt: {
      title: 'The Bear',
      runtime: '5 temporadas · 46 ep.',
      genres: 'Drama · Comédia',
      credit: 'Criação: Christopher Storer',
      synopsis:
        'Um jovem chef da alta cozinha regressa a Chicago para gerir a loja de sanduíches da família, entre dívidas, luto e caos.',
    },
    en: {
      title: 'The Bear',
      runtime: '5 seasons · 46 eps',
      genres: 'Drama · Comedy',
      credit: 'Created by Christopher Storer',
      synopsis:
        'A young fine-dining chef returns to Chicago to run the family sandwich shop, amid debts, grief and kitchen chaos.',
    },
  },
  {
    id: 'parasite',
    formatKey: 'movie',
    year: '2019',
    score: '10',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Parasite',
      runtime: '2 h 13 min',
      genres: 'Thriller · Comédia · Drama',
      credit: 'Realização: Bong Joon Ho',
      synopsis:
        'Uma família sem recursos infiltra-se, um a um, na casa de uma família rica, até que um segredo faz tudo descarrilar.',
    },
    en: {
      title: 'Parasite',
      runtime: '2h 13m',
      genres: 'Thriller · Comedy · Drama',
      credit: 'Directed by Bong Joon Ho',
      synopsis:
        'A struggling family works its way into a wealthy household one by one, until a buried secret sends everything off the rails.',
    },
  },
  {
    id: 'andor',
    formatKey: 'tv',
    year: '2022',
    score: '9',
    progress: '24 / 24',
    statusKey: 'completed',
    pt: {
      title: 'Andor',
      runtime: '2 temporadas · 24 ep.',
      genres: 'Ficção científica · Ação · Guerra',
      credit: 'Criação: Tony Gilroy',
      synopsis:
        'Cassian Andor passa de ladrão fugitivo a peça central da rebelião, enquanto o Império aperta o controlo sobre a galáxia.',
    },
    en: {
      title: 'Andor',
      runtime: '2 seasons · 24 eps',
      genres: 'Sci-fi · Action · War',
      credit: 'Created by Tony Gilroy',
      synopsis:
        'Cassian Andor goes from fugitive thief to a key figure of the rebellion as the Empire tightens its grip on the galaxy.',
    },
  },
  {
    id: 'steins-gate',
    formatKey: 'anime',
    year: '2011',
    score: '9',
    progress: '24 / 24',
    statusKey: 'completed',
    pt: {
      title: 'Steins;Gate',
      runtime: '24 ep. · 24 min',
      genres: 'Ficção científica · Thriller · Drama',
      credit: 'Estúdio White Fox',
      synopsis:
        'Um autoproclamado cientista louco descobre como enviar mensagens para o passado e paga caro por cada alteração.',
    },
    en: {
      title: 'Steins;Gate',
      runtime: '24 eps · 24 min',
      genres: 'Sci-fi · Thriller · Drama',
      credit: 'Studio White Fox',
      synopsis:
        'A self-styled mad scientist finds a way to send messages into the past and pays dearly for every change.',
    },
  },
  // Set 3
  {
    id: 'attack-on-titan',
    formatKey: 'anime',
    year: '2013',
    score: '9',
    progress: '25 / 25',
    statusKey: 'completed',
    pt: {
      title: 'Shingeki no Kyojin',
      runtime: '25 ep. · 24 min',
      genres: 'Ação · Drama · Mistério',
      credit: 'Estúdio WIT',
      synopsis:
        'Numa humanidade cercada por muralhas, Eren Yeager jura exterminar os Titãs depois de estes lhe destruírem a casa.',
    },
    en: {
      title: 'Attack on Titan',
      runtime: '25 eps · 24 min',
      genres: 'Action · Drama · Mystery',
      credit: 'WIT Studio',
      synopsis:
        'With humanity penned behind walls, Eren Yeager vows to wipe out the Titans after they destroy his home.',
    },
  },
  {
    id: 'poor-things',
    formatKey: 'movie',
    year: '2023',
    score: '8',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Poor Things',
      runtime: '2 h 21 min',
      genres: 'Ficção científica · Romance · Comédia',
      credit: 'Realização: Yorgos Lanthimos',
      synopsis:
        'Trazida de volta à vida por um cirurgião excêntrico, Bella Baxter parte à descoberta do mundo sem as amarras do seu tempo.',
    },
    en: {
      title: 'Poor Things',
      runtime: '2h 21m',
      genres: 'Sci-fi · Romance · Comedy',
      credit: 'Directed by Yorgos Lanthimos',
      synopsis:
        'Brought back to life by an eccentric surgeon, Bella Baxter sets out to discover the world free of the constraints of her time.',
    },
  },
  {
    id: 'succession',
    formatKey: 'tv',
    year: '2018',
    score: '10',
    progress: '39 / 39',
    statusKey: 'completed',
    pt: {
      title: 'Succession',
      runtime: '4 temporadas · 39 ep.',
      genres: 'Drama · Comédia',
      credit: 'Criação: Jesse Armstrong',
      synopsis:
        'Os filhos de um magnata dos media disputam o controlo do império da família enquanto o pai se recusa a largá-lo.',
    },
    en: {
      title: 'Succession',
      runtime: '4 seasons · 39 eps',
      genres: 'Drama · Comedy',
      credit: 'Created by Jesse Armstrong',
      synopsis:
        'A media tycoon’s children fight for control of the family empire while their father refuses to let it go.',
    },
  },
  {
    id: 'spider-verse',
    formatKey: 'movie',
    year: '2023',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Spider-Man: Across the Spider-Verse',
      runtime: '2 h 20 min',
      genres: 'Animação · Ação · Aventura',
      credit: 'Joaquim Dos Santos, Kemp Powers e Justin K. Thompson',
      synopsis:
        'Miles Morales atravessa o multiverso e entra em choque com a sociedade de Spider-People que o protege.',
    },
    en: {
      title: 'Spider-Man: Across the Spider-Verse',
      runtime: '2h 20m',
      genres: 'Animation · Action · Adventure',
      credit: 'Joaquim Dos Santos, Kemp Powers and Justin K. Thompson',
      synopsis:
        'Miles Morales crosses the multiverse and clashes with the society of Spider-People sworn to protect it.',
    },
  },
  {
    id: 'arcane',
    formatKey: 'tv',
    year: '2021',
    score: '9',
    progress: '18 / 18',
    statusKey: 'completed',
    pt: {
      title: 'Arcane',
      runtime: '2 temporadas · 18 ep.',
      genres: 'Animação · Ação · Ficção científica',
      credit: 'Criação: Christian Linke e Alex Yee',
      synopsis:
        'Entre a cidade rica de Piltover e o submundo de Zaun, duas irmãs acabam em lados opostos de uma guerra.',
    },
    en: {
      title: 'Arcane',
      runtime: '2 seasons · 18 eps',
      genres: 'Animation · Action · Sci-fi',
      credit: 'Created by Christian Linke and Alex Yee',
      synopsis:
        'Between the wealthy city of Piltover and the undercity of Zaun, two sisters end up on opposite sides of a war.',
    },
  },
  {
    id: 'vinland-saga',
    formatKey: 'anime',
    year: '2019',
    score: '9',
    progress: '14 / 24',
    statusKey: 'watching',
    pt: {
      title: 'Vinland Saga',
      runtime: '24 ep. · 24 min',
      genres: 'Ação · Aventura · Drama',
      credit: 'Estúdio WIT',
      synopsis:
        'O jovem Thorfinn cresce entre mercenários vikings, movido pela vingança contra o homem que matou o pai.',
    },
    en: {
      title: 'Vinland Saga',
      runtime: '24 eps · 24 min',
      genres: 'Action · Adventure · Drama',
      credit: 'WIT Studio',
      synopsis:
        'Young Thorfinn grows up among Viking mercenaries, driven by revenge against the man who killed his father.',
    },
  },
  // Set 4
  {
    id: 'cowboy-bebop',
    formatKey: 'anime',
    year: '1998',
    score: '9',
    progress: '26 / 26',
    statusKey: 'completed',
    pt: {
      title: 'Cowboy Bebop',
      runtime: '26 ep. · 24 min',
      genres: 'Ação · Aventura · Ficção científica',
      credit: 'Estúdio Sunrise',
      synopsis:
        'A tripulação da nave Bebop persegue criminosos pelo sistema solar, sempre com o passado no encalço.',
    },
    en: {
      title: 'Cowboy Bebop',
      runtime: '26 eps · 24 min',
      genres: 'Action · Adventure · Sci-fi',
      credit: 'Studio Sunrise',
      synopsis:
        'The crew of the Bebop chases bounties across the solar system, with their pasts never far behind.',
    },
  },
  {
    id: 'everything-everywhere',
    formatKey: 'movie',
    year: '2022',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Everything Everywhere All at Once',
      runtime: '2 h 20 min',
      genres: 'Ação · Aventura · Ficção científica',
      credit: 'Daniel Kwan e Daniel Scheinert',
      synopsis:
        'A dona de uma lavandaria em apuros com as Finanças tem de saltar entre universos para salvar tudo, incluindo a família.',
    },
    en: {
      title: 'Everything Everywhere All at Once',
      runtime: '2h 20m',
      genres: 'Action · Adventure · Sci-fi',
      credit: 'Daniel Kwan and Daniel Scheinert',
      synopsis:
        'A laundromat owner in trouble with the tax office must leap between universes to save everything, her family included.',
    },
  },
  {
    id: 'the-last-of-us',
    formatKey: 'tv',
    year: '2023',
    score: '9',
    progress: '12 / 16',
    statusKey: 'watching',
    pt: {
      title: 'The Last of Us',
      runtime: '2 temporadas · 16 ep.',
      genres: 'Drama',
      credit: 'Criação: Craig Mazin e Neil Druckmann',
      synopsis:
        'Vinte anos após uma pandemia devastar o mundo, Joel tem de atravessar os Estados Unidos com Ellie, de 14 anos.',
    },
    en: {
      title: 'The Last of Us',
      runtime: '2 seasons · 16 eps',
      genres: 'Drama',
      credit: 'Created by Craig Mazin and Neil Druckmann',
      synopsis:
        'Twenty years after a pandemic wrecks the world, Joel must cross the United States with 14-year-old Ellie.',
    },
  },
  {
    id: 'anatomy-of-a-fall',
    formatKey: 'movie',
    year: '2023',
    score: '8',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Anatomy of a Fall',
      runtime: '2 h 31 min',
      genres: 'Thriller · Mistério · Crime',
      credit: 'Realização: Justine Triet',
      synopsis:
        'Quando o marido morre numa queda, uma escritora torna-se suspeita e o julgamento disseca o casamento dos dois.',
    },
    en: {
      title: 'Anatomy of a Fall',
      runtime: '2h 31m',
      genres: 'Thriller · Mystery · Crime',
      credit: 'Directed by Justine Triet',
      synopsis:
        'When her husband dies in a fall, a novelist becomes a suspect and the trial takes their marriage apart.',
    },
  },
  {
    id: 'dark',
    formatKey: 'tv',
    year: '2017',
    score: '9',
    progress: '26 / 26',
    statusKey: 'completed',
    pt: {
      title: 'Dark',
      runtime: '3 temporadas · 26 ep.',
      genres: 'Mistério · Ficção científica · Crime',
      credit: 'Criação: Baran bo Odar e Jantje Friese',
      synopsis:
        'O desaparecimento de uma criança numa pequena cidade alemã revela segredos de quatro famílias através do tempo.',
    },
    en: {
      title: 'Dark',
      runtime: '3 seasons · 26 eps',
      genres: 'Mystery · Sci-fi · Crime',
      credit: 'Created by Baran bo Odar and Jantje Friese',
      synopsis:
        'A child’s disappearance in a small German town exposes the secrets of four families across time.',
    },
  },
  {
    id: 'death-note',
    formatKey: 'anime',
    year: '2006',
    score: '9',
    progress: '37 / 37',
    statusKey: 'completed',
    pt: {
      title: 'Death Note',
      runtime: '37 ep. · 23 min',
      genres: 'Mistério · Thriller · Sobrenatural',
      credit: 'Estúdio Madhouse',
      synopsis:
        'Um estudante brilhante encontra um caderno que mata quem lá for escrito e enfrenta o detetive conhecido por L.',
    },
    en: {
      title: 'Death Note',
      runtime: '37 eps · 23 min',
      genres: 'Mystery · Thriller · Supernatural',
      credit: 'Studio Madhouse',
      synopsis:
        'A brilliant student finds a notebook that kills anyone named in it and faces off against the detective known as L.',
    },
  },
  // Set 5
  {
    id: 'jujutsu-kaisen',
    formatKey: 'anime',
    year: '2020',
    score: '8',
    progress: '17 / 24',
    statusKey: 'watching',
    pt: {
      title: 'Jujutsu Kaisen',
      runtime: '24 ep. · 24 min',
      genres: 'Ação · Drama · Sobrenatural',
      credit: 'Estúdio MAPPA',
      synopsis:
        'Depois de engolir o dedo amaldiçoado de um demónio, Yuji Itadori entra numa escola de feiticeiros que combatem maldições.',
    },
    en: {
      title: 'Jujutsu Kaisen',
      runtime: '24 eps · 24 min',
      genres: 'Action · Drama · Supernatural',
      credit: 'Studio MAPPA',
      synopsis:
        'After swallowing a demon’s cursed finger, Yuji Itadori joins a school of sorcerers who fight curses.',
    },
  },
  {
    id: 'perfect-days',
    formatKey: 'movie',
    year: '2023',
    score: '9',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'Perfect Days',
      runtime: '2 h 4 min',
      genres: 'Drama',
      credit: 'Realização: Wim Wenders',
      synopsis:
        'Um homem que limpa casas de banho públicas em Tóquio vive uma rotina serena de música, livros e árvores.',
    },
    en: {
      title: 'Perfect Days',
      runtime: '2h 4m',
      genres: 'Drama',
      credit: 'Directed by Wim Wenders',
      synopsis:
        'A man who cleans public toilets in Tokyo lives a quiet routine of music, books and trees.',
    },
  },
  {
    id: 'better-call-saul',
    formatKey: 'tv',
    year: '2015',
    score: '9',
    progress: '63 / 63',
    statusKey: 'completed',
    pt: {
      title: 'Better Call Saul',
      runtime: '6 temporadas · 63 ep.',
      genres: 'Crime · Drama',
      credit: 'Criação: Vince Gilligan e Peter Gould',
      synopsis:
        'O advogado Jimmy McGill transforma-se, decisão a decisão, no esquivo Saul Goodman que Breaking Bad deu a conhecer.',
    },
    en: {
      title: 'Better Call Saul',
      runtime: '6 seasons · 63 eps',
      genres: 'Crime · Drama',
      credit: 'Created by Vince Gilligan and Peter Gould',
      synopsis:
        'Lawyer Jimmy McGill turns, choice by choice, into the slippery Saul Goodman that Breaking Bad introduced.',
    },
  },
  {
    id: 'the-batman',
    formatKey: 'movie',
    year: '2022',
    score: '8',
    progress: '1 / 1',
    statusKey: 'completed',
    pt: {
      title: 'The Batman',
      runtime: '2 h 57 min',
      genres: 'Crime · Mistério · Thriller',
      credit: 'Realização: Matt Reeves',
      synopsis:
        'No segundo ano como vigilante, Bruce Wayne segue as pistas do Riddler e descobre a podridão de Gotham.',
    },
    en: {
      title: 'The Batman',
      runtime: '2h 57m',
      genres: 'Crime · Mystery · Thriller',
      credit: 'Directed by Matt Reeves',
      synopsis:
        'In his second year as a vigilante, Bruce Wayne follows the Riddler’s clues into the rot at the heart of Gotham.',
    },
  },
  {
    id: 'chernobyl',
    formatKey: 'tv',
    year: '2019',
    score: '10',
    progress: '5 / 5',
    statusKey: 'completed',
    pt: {
      title: 'Chernobyl',
      runtime: 'Minissérie · 5 ep.',
      genres: 'Drama',
      credit: 'Criação: Craig Mazin',
      synopsis:
        'O desastre nuclear de 1986 visto por quem tentou contê-lo, contra o relógio e contra as mentiras do Estado.',
    },
    en: {
      title: 'Chernobyl',
      runtime: 'Miniseries · 5 eps',
      genres: 'Drama',
      credit: 'Created by Craig Mazin',
      synopsis:
        'The 1986 nuclear disaster through those who fought to contain it, against the clock and against state lies.',
    },
  },
  {
    id: 'mob-psycho',
    formatKey: 'anime',
    year: '2016',
    score: '9',
    progress: '12 / 12',
    statusKey: 'completed',
    pt: {
      title: 'Mob Psycho 100',
      runtime: '12 ep. · 24 min',
      genres: 'Ação · Comédia · Sobrenatural',
      credit: 'Estúdio Bones',
      synopsis:
        'Um rapaz tímido com poderes psíquicos enormes tenta crescer como pessoa sem deixar as emoções explodirem.',
    },
    en: {
      title: 'Mob Psycho 100',
      runtime: '12 eps · 24 min',
      genres: 'Action · Comedy · Supernatural',
      credit: 'Studio Bones',
      synopsis:
        'A shy boy with immense psychic powers tries to grow as a person without letting his emotions explode.',
    },
  },
];

export function buildCatalogCards(locale: Locale): CatalogPreviewCardCopy[] {
  return CATALOG_POOL.map(({ pt, en, ...base }) => ({
    ...base,
    ...(locale === 'en' ? en : pt),
    formatLabel: FORMAT_LABELS[locale][base.formatKey],
    statusLabel: STATUS_LABELS[locale][base.statusKey],
  }));
}
