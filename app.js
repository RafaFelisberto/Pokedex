const API_BASE = "https://pokeapi.co/api/v2";
const POKEMON_LIMIT = 1025;
const CACHE_VERSION = 1;
const CACHE_TTL = 1000 * 60 * 60 * 24 * 7;
const DB_NAME = "pokedex-explorer";
const STORE_POKEMON = "pokemon";
const STORE_META = "meta";
const TEAM_SIZE = 6;
const COMPARE_SIZE = 4;
const SAVED_TEAMS_KEY = "pokedex-explorer-saved-teams";
const GAME_CACHE_KEY = "pokedex-explorer-game-cache";
const RANKING_CACHE_KEY = "pokedex-explorer-ranking-cache-v1";
const RANKING_BATCH_SIZE = 12;
const TIMELINE_CACHE_KEY = "pokedex-explorer-timeline-cache-v1";
const TIMELINE_BATCH_SIZE = 14;
const COBBLEVERSE_DATA_URL = "cobbleverse-spawns.json";
const COBBLEVERSE_SOURCE_URL = "https://www.lumyverse.com/cobbleverse/all-pokemon-spawn-in-cobbleverse/";
const COBBLEVERSE_PAGE_SIZE = 180;

const TYPE_LABELS = {
  normal: "Normal",
  fire: "Fogo",
  water: "Água",
  electric: "Elétrico",
  grass: "Planta",
  ice: "Gelo",
  fighting: "Lutador",
  poison: "Veneno",
  ground: "Terra",
  flying: "Voador",
  psychic: "Psíquico",
  bug: "Inseto",
  rock: "Pedra",
  ghost: "Fantasma",
  dragon: "Dragão",
  dark: "Sombrio",
  steel: "Aço",
  fairy: "Fada",
};

const TYPE_KEYS = Object.keys(TYPE_LABELS);
const COMPARE_COLORS = ["#e63d4f", "#2563eb", "#22a06b", "#f59e0b"];

const RANKING_MODES = [
  {
    key: "total",
    label: "Total de base stats",
    shortLabel: "BST",
    description: "Soma dos seis base stats.",
    scoreLabel: "Total",
    scoreFor: (entry) => entry.statTotal,
  },
  {
    key: "hp",
    label: "PS",
    shortLabel: "PS",
    description: "Maior base HP.",
    scoreLabel: "PS",
    scoreFor: (entry) => getRankingStat(entry, "hp"),
  },
  {
    key: "attack",
    label: "Ataque",
    shortLabel: "Atk",
    description: "Maior ataque físico base.",
    scoreLabel: "Ataque",
    scoreFor: (entry) => getRankingStat(entry, "attack"),
  },
  {
    key: "special-attack",
    label: "Ataque especial",
    shortLabel: "SpA",
    description: "Maior ataque especial base.",
    scoreLabel: "Atq. Esp.",
    scoreFor: (entry) => getRankingStat(entry, "special-attack"),
  },
  {
    key: "speed",
    label: "Velocidade",
    shortLabel: "Speed",
    description: "Maior velocidade base.",
    scoreLabel: "Veloc.",
    scoreFor: (entry) => getRankingStat(entry, "speed"),
  },
  {
    key: "physical-sweeper",
    label: "Função: sweeper físico",
    shortLabel: "Sweeper Fís.",
    description: "Ataque + velocidade para pressão ofensiva física.",
    scoreLabel: "Score",
    scoreFor: (entry) => getRankingStat(entry, "attack") * 1.15 + getRankingStat(entry, "speed"),
  },
  {
    key: "special-sweeper",
    label: "Função: sweeper especial",
    shortLabel: "Sweeper Esp.",
    description: "Ataque especial + velocidade para pressão ofensiva especial.",
    scoreLabel: "Score",
    scoreFor: (entry) => getRankingStat(entry, "special-attack") * 1.15 + getRankingStat(entry, "speed"),
  },
  {
    key: "tank",
    label: "Função: tank",
    shortLabel: "Tank",
    description: "PS, defesa e defesa especial para resistência geral.",
    scoreLabel: "Score",
    scoreFor: (entry) =>
      getRankingStat(entry, "hp") * 0.9 + getRankingStat(entry, "defense") + getRankingStat(entry, "special-defense"),
  },
  {
    key: "physical-wall",
    label: "Função: parede física",
    shortLabel: "Wall Fís.",
    description: "PS + defesa física.",
    scoreLabel: "Score",
    scoreFor: (entry) => getRankingStat(entry, "hp") + getRankingStat(entry, "defense") * 1.25,
  },
  {
    key: "special-wall",
    label: "Função: parede especial",
    shortLabel: "Wall Esp.",
    description: "PS + defesa especial.",
    scoreLabel: "Score",
    scoreFor: (entry) => getRankingStat(entry, "hp") + getRankingStat(entry, "special-defense") * 1.25,
  },
  {
    key: "mixed-attacker",
    label: "Função: atacante misto",
    shortLabel: "Misto",
    description: "Ataque, ataque especial e velocidade em equilíbrio ofensivo.",
    scoreLabel: "Score",
    scoreFor: (entry) =>
      getRankingStat(entry, "attack") + getRankingStat(entry, "special-attack") + getRankingStat(entry, "speed") * 0.55,
  },
];

const TYPE_CHART = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: {
    fire: 0.5,
    water: 2,
    grass: 0.5,
    poison: 0.5,
    ground: 2,
    flying: 0.5,
    bug: 0.5,
    rock: 2,
    dragon: 0.5,
    steel: 0.5,
  },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: {
    normal: 2,
    ice: 2,
    poison: 0.5,
    flying: 0.5,
    psychic: 0.5,
    bug: 0.5,
    rock: 2,
    ghost: 0,
    dark: 2,
    steel: 2,
    fairy: 0.5,
  },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug: {
    fire: 0.5,
    grass: 2,
    fighting: 0.5,
    poison: 0.5,
    flying: 0.5,
    psychic: 2,
    ghost: 0.5,
    dark: 2,
    steel: 0.5,
    fairy: 0.5,
  },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

const STAT_LABELS = {
  hp: "PS",
  attack: "Ataque",
  defense: "Defesa",
  "special-attack": "Atq. Esp.",
  "special-defense": "Def. Esp.",
  speed: "Veloc.",
};

const METHOD_LABELS = {
  "level-up": "Nível",
  machine: "TM/HM",
  tutor: "Tutor",
  egg: "Ovo",
  "stadium-surfing-pikachu": "Evento",
  "light-ball-egg": "Ovo",
  "colosseum-purification": "Purificação",
  "xd-shadow": "Shadow",
  "xd-purification": "Purificação",
  "form-change": "Forma",
  "zygarde-cube": "Zygarde Cube",
};

const EVOLUTION_TRIGGER_LABELS = {
  "level-up": "nível",
  trade: "troca",
  "use-item": "item",
  shed: "casulo",
  spin: "giro",
  tower: "torre",
  "three-critical-hits": "3 críticos",
  "take-damage": "dano",
  other: "especial",
};

const FORM_CATEGORY_LABELS = {
  base: "Base",
  regional: "Regional",
  mega: "Mega",
  gigantamax: "Gigantamax",
  gender: "Genero",
  battle: "Batalha",
  special: "Especial",
};

const REGIONAL_FORM_LABELS = {
  alola: "Alola",
  galar: "Galar",
  hisui: "Hisui",
  paldea: "Paldea",
};

const TIMELINE_CATEGORIES = [
  { key: "all", label: "Todas as formas" },
  { key: "regional", label: FORM_CATEGORY_LABELS.regional },
  { key: "mega", label: FORM_CATEGORY_LABELS.mega },
  { key: "gigantamax", label: FORM_CATEGORY_LABELS.gigantamax },
  { key: "gender", label: FORM_CATEGORY_LABELS.gender },
  { key: "battle", label: FORM_CATEGORY_LABELS.battle },
  { key: "special", label: FORM_CATEGORY_LABELS.special },
];

const COBBLEVERSE_HABITATS = [
  { key: "all", label: "Todos os ambientes" },
  { key: "forest", label: "Forest / Taiga" },
  { key: "jungle", label: "Jungle" },
  { key: "plains", label: "Plains / Meadow" },
  { key: "mountain", label: "Montanhas" },
  { key: "desert", label: "Deserto / Badlands" },
  { key: "water", label: "Água / pesca" },
  { key: "cave", label: "Cavernas" },
  { key: "nether", label: "Nether" },
  { key: "end", label: "The End" },
  { key: "structure", label: "Estruturas" },
  { key: "weather", label: "Clima / horário" },
  { key: "evolution", label: "Evolução / item" },
  { key: "event", label: "Evento / especial" },
];

const COBBLEVERSE_RARITY_ORDER = ["Common", "Uncommon", "Rare", "Ultra-Rare"];

const GENERATION_TIMELINE = [
  {
    key: "1",
    years: "1996-1998",
    region: "Kanto",
    games: "Red / Blue / Yellow",
    milestone: "Base da Pokédex moderna, com 151 espécies e evolução linear clássica.",
  },
  {
    key: "2",
    years: "1999-2001",
    region: "Johto",
    games: "Gold / Silver / Crystal",
    milestone: "Bebês, amizade, Steel/Dark e evoluções conectando espécies antigas.",
  },
  {
    key: "3",
    years: "2002-2004",
    region: "Hoenn",
    games: "Ruby / Sapphire / Emerald",
    milestone: "Abilities, natures e uma separação mais forte entre ecossistemas regionais.",
  },
  {
    key: "4",
    years: "2006-2009",
    region: "Sinnoh",
    games: "Diamond / Pearl / Platinum",
    milestone: "Muitas evoluções de espécies antigas e formas ligadas a itens/locais.",
  },
  {
    key: "5",
    years: "2010-2012",
    region: "Unova",
    games: "Black / White",
    milestone: "Nova Pokédex regional extensa e formas sazonais/especiais mais visíveis.",
  },
  {
    key: "6",
    years: "2013-2014",
    region: "Kalos",
    games: "X / Y",
    milestone: "Mega Evolution estreia e reinterpreta várias espécies clássicas.",
  },
  {
    key: "7",
    years: "2016-2018",
    region: "Alola",
    games: "Sun / Moon",
    milestone: "Formas regionais ganham papel central com Alolan forms.",
  },
  {
    key: "8",
    years: "2019-2022",
    region: "Galar / Hisui",
    games: "Sword / Shield / Legends: Arceus",
    milestone: "Gigantamax, formas Galarian e variantes Hisuian expandem o conceito.",
  },
  {
    key: "9",
    years: "2022-2024",
    region: "Paldea",
    games: "Scarlet / Violet",
    milestone: "Formas Paldean, paradoxos e convergências reforçam variações ecológicas.",
  },
];

const VERSION_GROUP_ORDER = [
  "red-blue",
  "yellow",
  "gold-silver",
  "crystal",
  "ruby-sapphire",
  "emerald",
  "firered-leafgreen",
  "diamond-pearl",
  "platinum",
  "heartgold-soulsilver",
  "black-white",
  "colosseum",
  "xd",
  "black-2-white-2",
  "x-y",
  "omega-ruby-alpha-sapphire",
  "sun-moon",
  "ultra-sun-ultra-moon",
  "lets-go-pikachu-lets-go-eevee",
  "sword-shield",
  "brilliant-diamond-and-shining-pearl",
  "legends-arceus",
  "scarlet-violet",
];

const GAME_FILTERS = [
  { key: "all", label: "Todos os jogos", generation: "Todas", region: "Pokédex completa" },
  { key: "red-blue", label: "Red / Blue", generation: "Gen I", region: "Kanto" },
  { key: "yellow", label: "Yellow", generation: "Gen I", region: "Kanto" },
  { key: "gold-silver", label: "Gold / Silver", generation: "Gen II", region: "Johto" },
  { key: "crystal", label: "Crystal", generation: "Gen II", region: "Johto" },
  { key: "ruby-sapphire", label: "Ruby / Sapphire", generation: "Gen III", region: "Hoenn" },
  { key: "emerald", label: "Emerald", generation: "Gen III", region: "Hoenn" },
  { key: "firered-leafgreen", label: "FireRed / LeafGreen", generation: "Gen III", region: "Kanto" },
  { key: "diamond-pearl", label: "Diamond / Pearl", generation: "Gen IV", region: "Sinnoh" },
  { key: "platinum", label: "Platinum", generation: "Gen IV", region: "Sinnoh" },
  { key: "heartgold-soulsilver", label: "HeartGold / SoulSilver", generation: "Gen IV", region: "Johto" },
  { key: "black-white", label: "Black / White", generation: "Gen V", region: "Unova" },
  { key: "black-2-white-2", label: "Black 2 / White 2", generation: "Gen V", region: "Unova" },
  { key: "x-y", label: "X / Y", generation: "Gen VI", region: "Kalos" },
  { key: "omega-ruby-alpha-sapphire", label: "Omega Ruby / Alpha Sapphire", generation: "Gen VI", region: "Hoenn" },
  { key: "sun-moon", label: "Sun / Moon", generation: "Gen VII", region: "Alola" },
  { key: "ultra-sun-ultra-moon", label: "Ultra Sun / Ultra Moon", generation: "Gen VII", region: "Alola" },
  { key: "lets-go-pikachu-lets-go-eevee", label: "Let's Go Pikachu / Eevee", generation: "Gen VII", region: "Kanto" },
  { key: "sword-shield", label: "Sword / Shield", generation: "Gen VIII", region: "Galar" },
  { key: "brilliant-diamond-and-shining-pearl", label: "Brilliant Diamond / Shining Pearl", generation: "Gen VIII", region: "Sinnoh" },
  { key: "legends-arceus", label: "Legends: Arceus", generation: "Gen VIII", region: "Hisui" },
  { key: "scarlet-violet", label: "Scarlet / Violet", generation: "Gen IX", region: "Paldea" },
];

const GENERATIONS = [
  { key: "all", label: "Todos", range: [1, POKEMON_LIMIT] },
  { key: "1", label: "Gen I", range: [1, 151] },
  { key: "2", label: "Gen II", range: [152, 251] },
  { key: "3", label: "Gen III", range: [252, 386] },
  { key: "4", label: "Gen IV", range: [387, 493] },
  { key: "5", label: "Gen V", range: [494, 649] },
  { key: "6", label: "Gen VI", range: [650, 721] },
  { key: "7", label: "Gen VII", range: [722, 809] },
  { key: "8", label: "Gen VIII", range: [810, 905] },
  { key: "9", label: "Gen IX", range: [906, 1025] },
];

const GENERATION_ROMAN_TO_KEY = {
  i: "1",
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
  ix: "9",
};

const FALLBACK_POKEMON = [
  { id: 1, name: "bulbasaur", types: ["grass", "poison"] },
  { id: 4, name: "charmander", types: ["fire"] },
  { id: 7, name: "squirtle", types: ["water"] },
  { id: 25, name: "pikachu", types: ["electric"] },
  { id: 39, name: "jigglypuff", types: ["normal", "fairy"] },
  { id: 94, name: "gengar", types: ["ghost", "poison"] },
  { id: 143, name: "snorlax", types: ["normal"] },
  { id: 149, name: "dragonite", types: ["dragon", "flying"] },
  { id: 150, name: "mewtwo", types: ["psychic"] },
  { id: 448, name: "lucario", types: ["fighting", "steel"] },
  { id: 658, name: "greninja", types: ["water", "dark"] },
  { id: 778, name: "mimikyu", types: ["ghost", "fairy"] },
].map(enrichPokemon);

const detailCache = new Map();
const typeDamageCache = new Map();

const state = {
  activeSection: "pokedex",
  allPokemon: [],
  filteredPokemon: [],
  query: "",
  generation: "all",
  gameFilter: "all",
  gameSearch: "",
  gameAvailability: new Map(),
  isGameLoading: false,
  type: "all",
  view: "grid",
  isLoading: false,
  selectedPokemonId: null,
  currentDetailTeamPokemon: null,
  currentDetailComparePokemon: null,
  team: [],
  compare: [],
  ranking: {
    mode: "total",
    type: "all",
    generation: "all",
    limit: 25,
    entries: [],
    candidates: [],
    loadedAt: 0,
    isLoading: false,
  },
  timeline: {
    generation: "all",
    category: "all",
    isLoading: false,
  },
  cobbleverse: {
    data: [],
    meta: null,
    query: "",
    generation: "all",
    rarity: "all",
    source: "all",
    habitat: "all",
    isLoading: true,
  },
  teamName: "",
  savedTeams: readSavedTeams(),
};

const rankingStatsCache = new Map();
const timelineFormsCache = new Map();

const elements = {
  cacheStatus: document.querySelector("#cacheStatus"),
  clearCompare: document.querySelector("#clearCompare"),
  clearFilters: document.querySelector("#clearFilters"),
  clearGameFilter: document.querySelector("#clearGameFilter"),
  clearTeam: document.querySelector("#clearTeam"),
  cobbleverseEmptyState: document.querySelector("#cobbleverseEmptyState"),
  cobbleverseGenerationSelect: document.querySelector("#cobbleverseGenerationSelect"),
  cobbleverseGoPokedex: document.querySelector("#cobbleverseGoPokedex"),
  cobbleverseGrid: document.querySelector("#cobbleverseGrid"),
  cobbleverseHabitatSelect: document.querySelector("#cobbleverseHabitatSelect"),
  cobbleverseRaritySelect: document.querySelector("#cobbleverseRaritySelect"),
  cobbleverseSearchInput: document.querySelector("#cobbleverseSearchInput"),
  cobbleverseSourceLine: document.querySelector("#cobbleverseSourceLine"),
  cobbleverseSourceSelect: document.querySelector("#cobbleverseSourceSelect"),
  cobbleverseStats: document.querySelector("#cobbleverseStats"),
  cobbleverseSummary: document.querySelector("#cobbleverseSummary"),
  cobbleverseWorkspace: document.querySelector("#cobbleverseWorkspace"),
  compareFromTeam: document.querySelector("#compareFromTeam"),
  compareHighlights: document.querySelector("#compareHighlights"),
  compareRadar: document.querySelector("#compareRadar"),
  compareRadarCount: document.querySelector("#compareRadarCount"),
  compareSlots: document.querySelector("#compareSlots"),
  compareStatsTable: document.querySelector("#compareStatsTable"),
  compareSummary: document.querySelector("#compareSummary"),
  compareWeaknesses: document.querySelector("#compareWeaknesses"),
  compareWorkspace: document.querySelector("#compareWorkspace"),
  closeDetail: document.querySelector("#closeDetail"),
  coverageCount: document.querySelector("#coverageCount"),
  damageChart: document.querySelector("#damageChart"),
  detailAbilities: document.querySelector("#detailAbilities"),
  detailAddToCompare: document.querySelector("#detailAddToCompare"),
  detailAddToTeam: document.querySelector("#detailAddToTeam"),
  detailContent: document.querySelector("#detailContent"),
  detailError: document.querySelector("#detailError"),
  detailErrorClose: document.querySelector("#detailErrorClose"),
  detailErrorMessage: document.querySelector("#detailErrorMessage"),
  detailHeight: document.querySelector("#detailHeight"),
  detailLoading: document.querySelector("#detailLoading"),
  detailNumber: document.querySelector("#detailNumber"),
  detailOverlay: document.querySelector("#detailOverlay"),
  detailTitle: document.querySelector("#detailTitle"),
  detailTypeRow: document.querySelector("#detailTypeRow"),
  detailWeight: document.querySelector("#detailWeight"),
  emptyState: document.querySelector("#emptyState"),
  evolutionChain: document.querySelector("#evolutionChain"),
  evolutionTemplate: document.querySelector("#evolutionStageTemplate"),
  gameEmptyState: document.querySelector("#gameEmptyState"),
  gameFilters: document.querySelector("#gameFilters"),
  gameLoadingProgress: document.querySelector("#gameLoadingProgress"),
  gamePokemonGrid: document.querySelector("#gamePokemonGrid"),
  gameProgressBar: document.querySelector("#gameProgressBar"),
  gameProgressText: document.querySelector("#gameProgressText"),
  gameSearchInput: document.querySelector("#gameSearchInput"),
  gameSourceLine: document.querySelector("#gameSourceLine"),
  gameSummary: document.querySelector("#gameSummary"),
  gameTitle: document.querySelector("#gameTitle"),
  gameWorkspace: document.querySelector("#gameWorkspace"),
  formsGrid: document.querySelector("#formsGrid"),
  formsSection: document.querySelector("#formsSection"),
  formsSummary: document.querySelector("#formsSummary"),
  generationFilters: document.querySelector("#generationFilters"),
  loadingProgress: document.querySelector("#loadingProgress"),
  moveVersionSelect: document.querySelector("#moveVersionSelect"),
  movesTable: document.querySelector("#movesTable"),
  officialSprite: document.querySelector("#officialSprite"),
  pokemonGrid: document.querySelector("#pokemonGrid"),
  pokedexWorkspace: document.querySelector("#pokedexWorkspace"),
  progressBar: document.querySelector("#progressBar"),
  progressText: document.querySelector("#progressText"),
  radarChart: document.querySelector("#radarChart"),
  rankingCompareTop: document.querySelector("#rankingCompareTop"),
  rankingEmptyState: document.querySelector("#rankingEmptyState"),
  rankingGenerationSelect: document.querySelector("#rankingGenerationSelect"),
  rankingHighlights: document.querySelector("#rankingHighlights"),
  rankingLimitSelect: document.querySelector("#rankingLimitSelect"),
  rankingLoadingProgress: document.querySelector("#rankingLoadingProgress"),
  rankingModeSelect: document.querySelector("#rankingModeSelect"),
  rankingProgressBar: document.querySelector("#rankingProgressBar"),
  rankingProgressText: document.querySelector("#rankingProgressText"),
  rankingSourceLine: document.querySelector("#rankingSourceLine"),
  rankingSummary: document.querySelector("#rankingSummary"),
  rankingTable: document.querySelector("#rankingTable"),
  rankingTypeSelect: document.querySelector("#rankingTypeSelect"),
  rankingWorkspace: document.querySelector("#rankingWorkspace"),
  refreshData: document.querySelector("#refreshData"),
  refreshRanking: document.querySelector("#refreshRanking"),
  resetRankingFilters: document.querySelector("#resetRankingFilters"),
  resetCobbleverseFilters: document.querySelector("#resetCobbleverseFilters"),
  resetTimelineFilters: document.querySelector("#resetTimelineFilters"),
  resultSummary: document.querySelector("#resultSummary"),
  saveTeam: document.querySelector("#saveTeam"),
  savedTeamCount: document.querySelector("#savedTeamCount"),
  savedTeams: document.querySelector("#savedTeams"),
  searchInput: document.querySelector("#searchInput"),
  shinySprite: document.querySelector("#shinySprite"),
  scanTimelineForms: document.querySelector("#scanTimelineForms"),
  statBars: document.querySelector("#statBars"),
  statTotal: document.querySelector("#statTotal"),
  syncGameToPokedex: document.querySelector("#syncGameToPokedex"),
  template: document.querySelector("#pokemonCardTemplate"),
  teamCoverage: document.querySelector("#teamCoverage"),
  teamNameInput: document.querySelector("#teamNameInput"),
  teamSlots: document.querySelector("#teamSlots"),
  teamSummary: document.querySelector("#teamSummary"),
  teamTypeMix: document.querySelector("#teamTypeMix"),
  teamWeaknesses: document.querySelector("#teamWeaknesses"),
  teamWorkspace: document.querySelector("#teamWorkspace"),
  timelineCategorySelect: document.querySelector("#timelineCategorySelect"),
  timelineFormsCount: document.querySelector("#timelineFormsCount"),
  timelineFormsEmpty: document.querySelector("#timelineFormsEmpty"),
  timelineFormsGrid: document.querySelector("#timelineFormsGrid"),
  timelineGenerationSelect: document.querySelector("#timelineGenerationSelect"),
  timelineGoPokedex: document.querySelector("#timelineGoPokedex"),
  timelineList: document.querySelector("#timelineList"),
  timelineLoadingProgress: document.querySelector("#timelineLoadingProgress"),
  timelineProgressBar: document.querySelector("#timelineProgressBar"),
  timelineProgressText: document.querySelector("#timelineProgressText"),
  timelineStats: document.querySelector("#timelineStats"),
  timelineSummary: document.querySelector("#timelineSummary"),
  timelineWorkspace: document.querySelector("#timelineWorkspace"),
  toast: document.querySelector("#toast"),
  typeFilters: document.querySelector("#typeFilters"),
  viewButtons: document.querySelectorAll("[data-view]"),
  sectionTabs: document.querySelectorAll("[data-section]"),
  plannedTabs: document.querySelectorAll("[data-planned]"),
};

init();

async function init() {
  renderFilterControls();
  restoreGameAvailabilityCache();
  restoreRankingStatsCache();
  restoreTimelineFormsCache();
  renderGameFilters();
  renderGameResults();
  renderCompareBuilder();
  renderRankingControls();
  renderRankingResults();
  renderTimelineControls();
  renderTimeline();
  renderCobbleverseControls();
  renderCobbleverse();
  renderTeamBuilder();
  bindEvents();
  await Promise.all([loadData(), loadCobbleverseData()]);
  renderGameResults();
  renderCompareBuilder();
  renderRankingResults();
  renderTimeline();
  renderCobbleverseControls();
  renderCobbleverse();
  renderTeamBuilder();
}

function bindEvents() {
  elements.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    applyFilters();
  });

  elements.clearFilters.addEventListener("click", () => {
    state.query = "";
    state.generation = "all";
    state.gameFilter = "all";
    state.type = "all";
    elements.searchInput.value = "";
    renderFilterControls();
    renderGameFilters();
    applyFilters();
  });

  elements.clearGameFilter.addEventListener("click", () => selectGameFilter("all"));

  elements.gameSearchInput.addEventListener("input", (event) => {
    state.gameSearch = event.target.value.trim().toLowerCase();
    renderGameFilters();
  });

  elements.refreshData.addEventListener("click", () => loadData({ forceRefresh: true }));
  elements.closeDetail.addEventListener("click", closeDetail);
  elements.detailAddToCompare.addEventListener("click", () => {
    if (state.currentDetailComparePokemon) {
      addPokemonToCompare(state.currentDetailComparePokemon);
    }
  });
  elements.detailAddToTeam.addEventListener("click", () => {
    if (state.currentDetailTeamPokemon) {
      addPokemonToTeam(state.currentDetailTeamPokemon);
    }
  });
  elements.detailErrorClose.addEventListener("click", closeDetail);
  elements.detailOverlay.addEventListener("click", (event) => {
    if (event.target === elements.detailOverlay) {
      closeDetail();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.detailOverlay.hidden) {
      closeDetail();
    }
  });

  elements.viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      updateViewMode();
    });
  });

  elements.sectionTabs.forEach((button) => {
    button.addEventListener("click", () => {
      const section = button.dataset.section;
      if (section === "detail") {
        if (state.selectedPokemonId) {
          openPokemonDetail(state.selectedPokemonId);
        } else {
          showToast("Abra um Pokémon primeiro para acessar a ficha detalhada.");
        }
        return;
      }

      setActiveSection(section);
    });
  });

  elements.teamNameInput.addEventListener("input", (event) => {
    state.teamName = event.target.value.trim();
  });

  elements.clearTeam.addEventListener("click", () => {
    if (!state.team.length) {
      showToast("O time já está vazio.");
      return;
    }

    state.team = [];
    renderTeamBuilder();
    showToast("Time limpo.");
  });

  elements.saveTeam.addEventListener("click", saveCurrentTeam);
  elements.syncGameToPokedex.addEventListener("click", () => setActiveSection("pokedex"));
  elements.clearCompare.addEventListener("click", () => {
    if (!state.compare.length) {
      showToast("A comparação já está vazia.");
      return;
    }

    state.compare = [];
    renderCompareBuilder();
    showToast("Comparação limpa.");
  });
  elements.compareFromTeam.addEventListener("click", compareFromCurrentTeam);
  elements.refreshRanking.addEventListener("click", refreshRanking);
  elements.rankingCompareTop.addEventListener("click", compareTopRankingEntries);
  elements.resetRankingFilters.addEventListener("click", () => {
    state.ranking.mode = "total";
    state.ranking.type = "all";
    state.ranking.generation = "all";
    state.ranking.limit = 25;
    state.ranking.entries = [];
    state.ranking.candidates = [];
    elements.rankingLimitSelect.value = "25";
    renderRankingControls();
    renderRankingResults();
  });
  elements.rankingModeSelect.addEventListener("change", (event) => {
    state.ranking.mode = event.target.value;
    rerankCachedResults();
  });
  elements.rankingTypeSelect.addEventListener("change", (event) => {
    state.ranking.type = event.target.value;
    clearRankingResultsForFilterChange();
  });
  elements.rankingGenerationSelect.addEventListener("change", (event) => {
    state.ranking.generation = event.target.value;
    clearRankingResultsForFilterChange();
  });
  elements.rankingLimitSelect.addEventListener("change", (event) => {
    state.ranking.limit = Number(event.target.value) || 25;
    rerankCachedResults();
  });
  elements.scanTimelineForms.addEventListener("click", scanTimelineForms);
  elements.timelineGenerationSelect.addEventListener("change", (event) => {
    state.timeline.generation = event.target.value;
    renderTimeline();
  });
  elements.timelineCategorySelect.addEventListener("change", (event) => {
    state.timeline.category = event.target.value;
    renderTimeline();
  });
  elements.resetTimelineFilters.addEventListener("click", () => {
    state.timeline.generation = "all";
    state.timeline.category = "all";
    renderTimelineControls();
    renderTimeline();
  });
  elements.timelineGoPokedex.addEventListener("click", () => {
    state.generation = state.timeline.generation;
    renderFilterControls();
    applyFilters();
    setActiveSection("pokedex");
  });
  elements.cobbleverseSearchInput.addEventListener("input", (event) => {
    state.cobbleverse.query = event.target.value.trim().toLowerCase();
    renderCobbleverse();
  });
  elements.cobbleverseGenerationSelect.addEventListener("change", (event) => {
    state.cobbleverse.generation = event.target.value;
    renderCobbleverse();
  });
  elements.cobbleverseRaritySelect.addEventListener("change", (event) => {
    state.cobbleverse.rarity = event.target.value;
    renderCobbleverse();
  });
  elements.cobbleverseSourceSelect.addEventListener("change", (event) => {
    state.cobbleverse.source = event.target.value;
    renderCobbleverse();
  });
  elements.cobbleverseHabitatSelect.addEventListener("change", (event) => {
    state.cobbleverse.habitat = event.target.value;
    renderCobbleverse();
  });
  elements.resetCobbleverseFilters.addEventListener("click", () => {
    state.cobbleverse.query = "";
    state.cobbleverse.generation = "all";
    state.cobbleverse.rarity = "all";
    state.cobbleverse.source = "all";
    state.cobbleverse.habitat = "all";
    elements.cobbleverseSearchInput.value = "";
    renderCobbleverseControls();
    renderCobbleverse();
  });
  elements.cobbleverseGoPokedex.addEventListener("click", () => {
    const query = state.cobbleverse.query;
    const normalizedQuery = normalizeText(query);
    const queryLooksLikePokemon =
      normalizedQuery &&
      state.allPokemon.some(
        (pokemon) =>
          normalizeText(formatName(pokemon.name)).includes(normalizedQuery) ||
          String(pokemon.id).includes(normalizedQuery) ||
          pokemon.number.includes(normalizedQuery.replace("#", "")),
      );
    state.generation = state.cobbleverse.generation === "all" ? "all" : state.cobbleverse.generation;
    state.query = queryLooksLikePokemon ? query : "";
    elements.searchInput.value = state.query;
    renderFilterControls();
    applyFilters();
    setActiveSection("pokedex");
    if (normalizedQuery && !queryLooksLikePokemon) {
      showToast("Sincronizei a geração; busca por bioma ou condição fica na aba Cobbleverse.");
    }
  });

  elements.plannedTabs.forEach((button) => {
    button.addEventListener("click", () => {
      showToast(`${button.textContent} entra na ${button.dataset.planned}. A base das Etapas 1 a 4 já está pronta.`);
    });
  });
}

function setActiveSection(section) {
  state.activeSection = section;
  elements.pokedexWorkspace.hidden = section !== "pokedex";
  elements.teamWorkspace.hidden = section !== "team";
  elements.gameWorkspace.hidden = section !== "games";
  elements.compareWorkspace.hidden = section !== "compare";
  elements.rankingWorkspace.hidden = section !== "rankings";
  elements.timelineWorkspace.hidden = section !== "timeline";
  elements.cobbleverseWorkspace.hidden = section !== "cobbleverse";
  updateTabs();

  if (section === "team") {
    renderTeamBuilder();
  }

  if (section === "games") {
    renderGameFilters();
    renderGameResults();
  }

  if (section === "compare") {
    renderCompareBuilder();
  }

  if (section === "rankings") {
    renderRankingControls();
    renderRankingResults();
  }

  if (section === "timeline") {
    renderTimelineControls();
    renderTimeline();
  }

  if (section === "cobbleverse") {
    renderCobbleverseControls();
    renderCobbleverse();
  }
}

function updateTabs() {
  elements.sectionTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.section === state.activeSection);
  });
  elements.plannedTabs.forEach((button) => {
    button.classList.remove("is-active");
  });
}

function renderFilterControls() {
  elements.generationFilters.replaceChildren(
    ...GENERATIONS.map((generation) => {
      const button = document.createElement("button");
      const [start, end] = generation.range;
      button.className = `filter-chip${state.generation === generation.key ? " is-selected" : ""}`;
      button.type = "button";
      button.dataset.generation = generation.key;
      button.innerHTML = `<span>${generation.label}</span><span>${generation.key === "all" ? "1-1025" : `${start}-${end}`}</span>`;
      button.addEventListener("click", () => {
        state.generation = generation.key;
        renderFilterControls();
        applyFilters();
      });
      return button;
    }),
  );

  const allTypeButton = document.createElement("button");
  allTypeButton.className = `filter-chip${state.type === "all" ? " is-selected" : ""}`;
  allTypeButton.type = "button";
  allTypeButton.innerHTML = "<span>Todos</span><span>18</span>";
  allTypeButton.addEventListener("click", () => {
    state.type = "all";
    renderFilterControls();
    applyFilters();
  });

  const typeButtons = TYPE_KEYS.map((type) => {
    const button = document.createElement("button");
    button.className = `type-chip${state.type === type ? " is-selected" : ""}`;
    button.type = "button";
    button.textContent = TYPE_LABELS[type];
    button.style.setProperty("--type-color", `var(--type-${type})`);
    button.addEventListener("click", () => {
      state.type = type;
      renderFilterControls();
      applyFilters();
    });
    return button;
  });

  elements.typeFilters.replaceChildren(allTypeButton, ...typeButtons);
}

function renderGameFilters() {
  const query = normalizeText(state.gameSearch);
  const games = GAME_FILTERS.filter((game) => {
    if (!query) return true;
    return normalizeText(`${game.label} ${game.generation} ${game.region}`).includes(query);
  });

  elements.gameFilters.replaceChildren(
    ...games.map((game) => {
      const button = document.createElement("button");
      const availability = state.gameAvailability.get(game.key);
      const isSelected = state.gameFilter === game.key;
      button.className = `game-card${isSelected ? " is-selected" : ""}`;
      button.type = "button";
      button.disabled = state.isGameLoading && isSelected;

      const title = document.createElement("strong");
      title.textContent = game.label;

      const meta = document.createElement("span");
      meta.textContent =
        game.key === "all"
          ? "1025+ Pokémon"
          : availability
            ? `${availability.ids.size.toLocaleString("pt-BR")} Pokémon`
            : `${game.generation} • ${game.region}`;

      const source = document.createElement("em");
      source.textContent =
        game.key === "all"
          ? "Sem filtro"
          : availability
            ? `Cache ${formatRelativeTime(availability.savedAt)}`
            : "PokéAPI";

      button.replaceChildren(title, meta, source);
      button.addEventListener("click", () => selectGameFilter(game.key));
      return button;
    }),
  );
}

async function selectGameFilter(key) {
  state.gameFilter = key;

  if (key === "all") {
    setGameLoading(false);
    renderGameFilters();
    applyFilters();
    showToast("Filtro por jogo removido.");
    return;
  }

  const cached = state.gameAvailability.get(key);
  if (cached && Date.now() - cached.savedAt < CACHE_TTL) {
    renderGameFilters();
    applyFilters();
    showToast(`${getGameFilterByKey(key).label}: ${cached.ids.size.toLocaleString("pt-BR")} Pokémon.`);
    return;
  }

  setGameLoading(true, "Consultando PokéAPI...", 18);
  renderGameFilters();
  applyFilters();

  try {
    const availability = await fetchGameAvailability(key, updateGameProgress);
    state.gameAvailability.set(key, availability);
    writeGameAvailabilityCache();
    updateGameProgress(100, "Filtro pronto");
    applyFilters();
    showToast(`${getGameFilterByKey(key).label}: ${availability.ids.size.toLocaleString("pt-BR")} Pokémon disponíveis.`);
  } catch (error) {
    console.error(error);
    const fallback = buildFallbackGameAvailability(key);
    state.gameAvailability.set(key, fallback);
    writeGameAvailabilityCache();
    applyFilters();
    showToast("Não consegui consultar a PokéAPI agora. Usei um recorte por geração como fallback.");
  } finally {
    setGameLoading(false);
    renderGameFilters();
    renderGameResults();
  }
}

async function fetchGameAvailability(key, onProgress) {
  const game = getGameFilterByKey(key);
  onProgress(24, `Buscando ${game.label}...`);
  const versionGroup = await fetchJson(`${API_BASE}/version-group/${key}`);
  const pokedexes = versionGroup.pokedexes ?? [];

  if (!pokedexes.length) {
    return buildFallbackGameAvailability(key);
  }

  const collectedIds = new Set();
  const sourceDexes = [];

  const dexData = await Promise.all(
    pokedexes.map(async (pokedex, index) => {
      const data = await fetchJson(pokedex.url);
      onProgress(30 + Math.round(((index + 1) / pokedexes.length) * 62), formatName(pokedex.name));
      return data;
    }),
  );

  dexData.forEach((pokedex) => {
    sourceDexes.push(pokedex.name);
    pokedex.pokemon_entries.forEach((entry) => {
      const id = extractId(entry.pokemon_species.url);
      if (id >= 1 && id <= POKEMON_LIMIT) {
        collectedIds.add(id);
      }
    });
  });

  return {
    key,
    ids: collectedIds,
    savedAt: Date.now(),
    sourceDexes,
    source: "pokeapi",
  };
}

function buildFallbackGameAvailability(key) {
  const game = getGameFilterByKey(key);
  const generation = GENERATIONS.find((entry) => entry.label === game.generation);
  const [start, end] = generation?.range ?? [1, POKEMON_LIMIT];
  const ids = new Set();

  for (let id = start; id <= end; id += 1) {
    ids.add(id);
  }

  return {
    key,
    ids,
    savedAt: Date.now(),
    sourceDexes: [`${game.generation} fallback`],
    source: "fallback",
  };
}

function renderGameResults() {
  if (!elements.gamePokemonGrid) return;

  const activeGame = getGameFilterByKey(state.gameFilter);
  const availability = state.gameAvailability.get(state.gameFilter);
  const count = state.filteredPokemon.length;

  elements.gameTitle.textContent = activeGame.label;
  elements.gameSummary.textContent =
    state.gameFilter === "all"
      ? `${count.toLocaleString("pt-BR")} Pokémon na Pokédex completa. Escolha uma versão para cruzar com busca, geração e tipo.`
      : availability
        ? `${count.toLocaleString("pt-BR")} Pokémon encontrados para ${activeGame.label} com os filtros atuais.`
        : state.isGameLoading
          ? `Carregando as Pokédexes de ${activeGame.label} pela PokéAPI...`
          : `Selecione ${activeGame.label} para carregar a disponibilidade dessa versão.`;
  elements.gameSourceLine.textContent = formatGameSourceLine(activeGame, availability);

  renderPokemonList(elements.gamePokemonGrid, state.filteredPokemon);
  elements.gameEmptyState.hidden = count !== 0 || state.isGameLoading;
  elements.gamePokemonGrid.hidden = count === 0 || state.isGameLoading;
}

function formatGameSourceLine(game, availability) {
  if (game.key === "all") {
    return "Fonte: dataset base da PokéAPI, com busca e filtros locais.";
  }

  if (!availability) {
    return `Fonte: PokéAPI version-group/${game.key} + pokedex.`;
  }

  const sourceNames = availability.sourceDexes.length ? availability.sourceDexes.map(formatName).join(", ") : game.region;
  const sourceLabel = availability.source === "fallback" ? "fallback por geração" : "PokéAPI";
  return `Fonte: ${sourceLabel} • ${sourceNames}.`;
}

function setGameLoading(isLoading, message = "Carregando versão...", percent = 0) {
  state.isGameLoading = isLoading;
  elements.gameLoadingProgress.hidden = !isLoading;
  elements.syncGameToPokedex.disabled = isLoading;
  if (isLoading) {
    updateGameProgress(percent, message);
  }
}

function updateGameProgress(percent, text) {
  elements.gameProgressBar.style.width = `${percent}%`;
  elements.gameProgressText.textContent = text;
}

function restoreGameAvailabilityCache() {
  try {
    const raw = localStorage.getItem(GAME_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    Object.entries(parsed).forEach(([key, value]) => {
      if (!Array.isArray(value.ids) || !GAME_FILTERS.some((game) => game.key === key)) return;
      state.gameAvailability.set(key, {
        key,
        ids: new Set(value.ids.map(Number).filter((id) => id >= 1 && id <= POKEMON_LIMIT)),
        savedAt: Number(value.savedAt) || 0,
        sourceDexes: Array.isArray(value.sourceDexes) ? value.sourceDexes.map(String) : [],
        source: value.source === "fallback" ? "fallback" : "pokeapi",
      });
    });
  } catch (error) {
    console.warn("Cache de jogos indisponível.", error);
  }
}

function writeGameAvailabilityCache() {
  const serializable = {};
  state.gameAvailability.forEach((availability, key) => {
    serializable[key] = {
      ids: Array.from(availability.ids),
      savedAt: availability.savedAt,
      sourceDexes: availability.sourceDexes,
      source: availability.source,
    };
  });
  localStorage.setItem(GAME_CACHE_KEY, JSON.stringify(serializable));
}

function getGameFilterByKey(key) {
  return GAME_FILTERS.find((game) => game.key === key) ?? GAME_FILTERS[0];
}

async function loadCobbleverseData() {
  state.cobbleverse.isLoading = true;
  renderCobbleverse();

  try {
    const response = await fetch(COBBLEVERSE_DATA_URL);
    assertOk(response, "lista de spawns do Cobbleverse");
    const data = await response.json();
    state.cobbleverse.data = Array.isArray(data.pokemon) ? data.pokemon : [];
    state.cobbleverse.meta = data;
  } catch (error) {
    console.error(error);
    state.cobbleverse.data = [];
    state.cobbleverse.meta = null;
    showToast("Não consegui carregar o snapshot local do Cobbleverse.");
  } finally {
    state.cobbleverse.isLoading = false;
    renderCobbleverseControls();
    renderCobbleverse();
  }
}

function renderCobbleverseControls() {
  if (!elements.cobbleverseGenerationSelect) return;

  const generations = state.cobbleverse.meta?.summary?.generations ?? [];
  elements.cobbleverseGenerationSelect.replaceChildren(
    createSelectOption("all", "Todas as gerações", state.cobbleverse.generation),
    ...generations.map((generation) =>
      createSelectOption(generation.key, `${generation.label} - ${generation.region} (${generation.count})`, state.cobbleverse.generation),
    ),
  );

  const rarities = getCobbleverseRarities();
  elements.cobbleverseRaritySelect.replaceChildren(
    createSelectOption("all", "Todas as raridades", state.cobbleverse.rarity),
    ...rarities.map((rarity) => createSelectOption(rarity, rarity || "Sem raridade", state.cobbleverse.rarity)),
  );

  const sources = getCobbleverseSources();
  elements.cobbleverseSourceSelect.replaceChildren(
    createSelectOption("all", "Todas as fontes", state.cobbleverse.source),
    ...sources.map((source) => createSelectOption(source, source, state.cobbleverse.source)),
  );

  elements.cobbleverseHabitatSelect.replaceChildren(
    ...COBBLEVERSE_HABITATS.map((habitat) => createSelectOption(habitat.key, habitat.label, state.cobbleverse.habitat)),
  );
}

function renderCobbleverse() {
  if (!elements.cobbleverseGrid) return;

  if (state.cobbleverse.isLoading) {
    elements.cobbleverseSummary.textContent = "Carregando snapshot local da lista de spawns da Lumyverse...";
    elements.cobbleverseSourceLine.textContent = "Fonte: Lumyverse Cobbleverse spawn list.";
    elements.cobbleverseStats.replaceChildren();
    elements.cobbleverseGrid.replaceChildren();
    elements.cobbleverseEmptyState.hidden = true;
    return;
  }

  const filtered = getFilteredCobbleverseEntries();
  const shown = filtered.slice(0, COBBLEVERSE_PAGE_SIZE);
  const total = state.cobbleverse.data.length;
  const source = state.cobbleverse.meta?.source;
  const skipped = state.cobbleverse.meta?.summary?.skippedGenerations ?? [];

  elements.cobbleverseSummary.textContent = formatCobbleverseSummary(filtered.length, total);
  elements.cobbleverseSourceLine.textContent = source
    ? `Fonte: Lumyverse, snapshot de ${formatSnapshotDate(source.scrapedAt)}. ${formatCobbleverseSkipped(skipped)}`
    : "Fonte: Lumyverse Cobbleverse spawn list.";

  renderCobbleverseStats(filtered);
  elements.cobbleverseGrid.replaceChildren(...shown.map(createCobbleverseCard));
  elements.cobbleverseEmptyState.hidden = filtered.length !== 0;
  elements.cobbleverseGrid.hidden = filtered.length === 0;
}

function getFilteredCobbleverseEntries() {
  const query = normalizeText(state.cobbleverse.query);

  return state.cobbleverse.data.filter((entry) => {
    const matchesGeneration = state.cobbleverse.generation === "all" || entry.generation === state.cobbleverse.generation;
    const matchesRarity = state.cobbleverse.rarity === "all" || entry.rarity === state.cobbleverse.rarity;
    const matchesSource = state.cobbleverse.source === "all" || entry.source === state.cobbleverse.source;
    const matchesHabitat =
      state.cobbleverse.habitat === "all" || (Array.isArray(entry.habitats) && entry.habitats.includes(state.cobbleverse.habitat));
    const matchesQuery = !query || normalizeText(formatCobbleverseSearchText(entry)).includes(query);

    return matchesGeneration && matchesRarity && matchesSource && matchesHabitat && matchesQuery;
  });
}

function formatCobbleverseSearchText(entry) {
  return [
    entry.id,
    entry.sourceNumber,
    entry.number,
    entry.name,
    entry.source,
    entry.spawn,
    entry.rarity,
    entry.condition,
    entry.forms,
    entry.generationLabel,
    entry.region,
  ]
    .filter(Boolean)
    .join(" ");
}

function renderCobbleverseStats(filtered) {
  const sources = new Set(filtered.map((entry) => entry.source).filter(Boolean));
  const ultraRare = filtered.filter((entry) => normalizeText(entry.rarity).includes("ultra-rare")).length;
  const withForms = filtered.filter((entry) => entry.forms).length;
  const habitats = new Set(filtered.flatMap((entry) => entry.habitats ?? []));

  elements.cobbleverseStats.replaceChildren(
    createCobbleverseStat("Entradas", filtered.length.toLocaleString("pt-BR"), "linhas filtradas"),
    createCobbleverseStat("Ultra-Rare", ultraRare.toLocaleString("pt-BR"), "spawns raros"),
    createCobbleverseStat("Fontes", sources.size.toLocaleString("pt-BR"), "mods citados"),
    createCobbleverseStat("Formas", withForms.toLocaleString("pt-BR"), `${habitats.size} ambientes`),
  );
}

function createCobbleverseStat(label, value, detail) {
  const card = document.createElement("div");
  card.className = "cobbleverse-stat-card";

  const labelNode = document.createElement("span");
  labelNode.textContent = label;

  const valueNode = document.createElement("strong");
  valueNode.textContent = value;

  const detailNode = document.createElement("em");
  detailNode.textContent = detail;

  card.replaceChildren(labelNode, valueNode, detailNode);
  return card;
}

function createCobbleverseCard(entry) {
  const card = document.createElement("article");
  card.className = "cobbleverse-card";
  card.tabIndex = 0;
  card.dataset.id = entry.id;

  const top = document.createElement("div");
  top.className = "cobbleverse-card-top";

  const number = document.createElement("span");
  number.className = "pokemon-number";
  number.textContent = `#${entry.number}`;

  const region = document.createElement("span");
  region.className = "generation-tag";
  region.textContent = `${entry.generationLabel} - ${entry.region}`;

  top.replaceChildren(number, region);

  const body = document.createElement("div");
  body.className = "cobbleverse-card-body";

  const sprite = document.createElement("img");
  sprite.className = "cobbleverse-sprite";
  sprite.alt = `${entry.name} oficial`;
  sprite.loading = "lazy";
  sprite.src = officialSpriteForId(entry.id);
  sprite.onerror = () => {
    sprite.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${entry.id}.png`;
  };

  const info = document.createElement("div");
  info.className = "cobbleverse-info";

  const title = document.createElement("h2");
  title.textContent = entry.name;

  const badges = document.createElement("div");
  badges.className = "cobbleverse-badges";
  badges.replaceChildren(
    createCobbleverseBadge(entry.rarity || "Sem raridade", "rarity"),
    createCobbleverseBadge(entry.source || "Fonte não informada", "source"),
  );

  info.replaceChildren(title, badges);
  body.replaceChildren(sprite, info);

  const location = document.createElement("div");
  location.className = "cobbleverse-location";
  location.replaceChildren(
    createCobbleverseField("Spawn", entry.spawn || "Sem spawn direto publicado."),
    createCobbleverseField("Condição", entry.condition || "Sem condição extra."),
  );

  if (entry.forms) {
    location.append(createCobbleverseField("Formas", entry.forms));
  }

  const tags = document.createElement("div");
  tags.className = "cobbleverse-tags";
  const habitatTags = (entry.habitats ?? []).slice(0, 5).map((habitat) => {
    const tag = document.createElement("span");
    tag.className = "cobbleverse-tag";
    tag.textContent = getCobbleverseHabitatLabel(habitat);
    return tag;
  });
  tags.replaceChildren(...habitatTags);

  card.replaceChildren(top, body, location, tags);
  card.addEventListener("click", () => openPokemonDetail(entry.id));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      card.click();
    }
  });
  return card;
}

function createCobbleverseBadge(text, tone) {
  const badge = document.createElement("span");
  badge.className = `cobbleverse-badge is-${tone}`;
  badge.textContent = text;
  return badge;
}

function createCobbleverseField(label, value) {
  const field = document.createElement("div");
  field.className = "cobbleverse-field";

  const labelNode = document.createElement("span");
  labelNode.textContent = label;

  const valueNode = document.createElement("strong");
  valueNode.textContent = value;

  field.replaceChildren(labelNode, valueNode);
  return field;
}

function getCobbleverseRarities() {
  const rarities = [...new Set(state.cobbleverse.data.map((entry) => entry.rarity).filter(Boolean))];
  return rarities.sort((a, b) => {
    const aIndex = COBBLEVERSE_RARITY_ORDER.indexOf(a);
    const bIndex = COBBLEVERSE_RARITY_ORDER.indexOf(b);
    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex) || a.localeCompare(b);
  });
}

function getCobbleverseSources() {
  return [...new Set(state.cobbleverse.data.map((entry) => entry.source).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function getCobbleverseHabitatLabel(key) {
  return COBBLEVERSE_HABITATS.find((habitat) => habitat.key === key)?.label ?? formatName(key);
}

function formatCobbleverseSummary(count, total) {
  const parts = [`${count.toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")} entradas de spawn`];
  if (count > COBBLEVERSE_PAGE_SIZE) {
    parts.push(`mostrando primeiras ${COBBLEVERSE_PAGE_SIZE.toLocaleString("pt-BR")}`);
  }
  if (state.cobbleverse.query) {
    parts.push(`busca "${state.cobbleverse.query}"`);
  }
  return `${parts.join(" - ")}.`;
}

function formatCobbleverseSkipped(skipped) {
  if (!Array.isArray(skipped) || !skipped.length) {
    return "Todas as seções com tabela foram importadas.";
  }

  const labels = skipped.map((entry) => `${getGenerationLabelForKey(entry.generation)} (${entry.region})`).join(", ");
  return `Sem tabela publicada para ${labels}.`;
}

function formatSnapshotDate(value) {
  if (!value) return "data desconhecida";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

async function loadData({ forceRefresh = false } = {}) {
  setLoading(true, "Consultando cache local...", 8);

  try {
    if (!forceRefresh) {
      const cached = await readPokemonCache();
      if (cached?.pokemon?.length) {
        state.allPokemon = cached.pokemon;
        setCacheStatus("live", `Cache local: ${formatRelativeTime(cached.savedAt)}`);
        applyFilters();

        if (Date.now() - cached.savedAt < CACHE_TTL) {
          setLoading(false);
          return;
        }
      }
    }

    setCacheStatus("loading", "Atualizando PokéAPI...");
    const pokemon = await fetchPokedexDataset(updateProgress);
    state.allPokemon = pokemon;
    await writePokemonCache(pokemon);
    setCacheStatus("live", `Cache local: ${pokemon.length} Pokémon`);
    applyFilters();
  } catch (error) {
    console.error(error);
    if (!state.allPokemon.length) {
      state.allPokemon = FALLBACK_POKEMON;
      setCacheStatus("error", "Modo offline");
      applyFilters();
      showToast("A PokéAPI não respondeu agora. Usei uma amostra local para manter a interface navegável.");
    } else {
      setCacheStatus("error", "Falha ao atualizar");
      showToast("Não consegui atualizar a PokéAPI, então mantive os dados em cache.");
    }
  } finally {
    setLoading(false);
  }
}

async function fetchPokedexDataset(onProgress) {
  onProgress(12, "Buscando lista de Pokémon...");
  const listResponse = await fetch(`${API_BASE}/pokemon?limit=${POKEMON_LIMIT}`);
  assertOk(listResponse, "lista de Pokémon");
  const listData = await listResponse.json();

  const basePokemon = listData.results
    .map((entry) => {
      const id = extractId(entry.url);
      return enrichPokemon({
        id,
        name: entry.name,
        types: [],
      });
    })
    .filter((pokemon) => pokemon.id >= 1 && pokemon.id <= POKEMON_LIMIT)
    .sort((a, b) => a.id - b.id);

  const typeMap = new Map(basePokemon.map((pokemon) => [pokemon.id, []]));
  const knownIds = new Set(basePokemon.map((pokemon) => pokemon.id));

  onProgress(30, "Mapeando tipos...");
  const typeResponses = await Promise.all(
    TYPE_KEYS.map(async (type, index) => {
      const response = await fetch(`${API_BASE}/type/${type}`);
      assertOk(response, `tipo ${type}`);
      const data = await response.json();
      onProgress(30 + Math.round(((index + 1) / TYPE_KEYS.length) * 55), `Tipo: ${TYPE_LABELS[type]}`);
      return { type, data };
    }),
  );

  typeResponses.forEach(({ type, data }) => {
    data.pokemon.forEach(({ pokemon }) => {
      const id = extractId(pokemon.url);
      if (knownIds.has(id)) {
        typeMap.get(id).push(type);
      }
    });
  });

  onProgress(92, "Organizando grade...");
  return basePokemon.map((pokemon) =>
    enrichPokemon({
      ...pokemon,
      types: typeMap.get(pokemon.id) ?? [],
    }),
  );
}

function applyFilters() {
  const activeGeneration = GENERATIONS.find((generation) => generation.key === state.generation) ?? GENERATIONS[0];
  const activeGameAvailability = state.gameAvailability.get(state.gameFilter);
  const [start, end] = activeGeneration.range;
  const query = normalizeText(state.query);

  state.filteredPokemon = state.allPokemon.filter((pokemon) => {
    const matchesGeneration = pokemon.id >= start && pokemon.id <= end;
    const matchesGame = state.gameFilter === "all" || activeGameAvailability?.ids.has(pokemon.id);
    const matchesType = state.type === "all" || pokemon.types.includes(state.type);
    const matchesQuery =
      !query ||
      normalizeText(pokemon.name).includes(query) ||
      String(pokemon.id).includes(query) ||
      pokemon.number.includes(query.replace("#", ""));

    return matchesGeneration && matchesGame && matchesType && matchesQuery;
  });

  renderPokemon();
  renderGameResults();
  updateSummary();
}

function renderPokemon() {
  renderPokemonList(elements.pokemonGrid, state.filteredPokemon);
  elements.emptyState.hidden = state.filteredPokemon.length !== 0;
  elements.pokemonGrid.hidden = state.filteredPokemon.length === 0;
  updateViewMode();
}

function renderPokemonList(container, pokemonList) {
  const fragment = document.createDocumentFragment();

  pokemonList.forEach((pokemon) => {
    const card = elements.template.content.firstElementChild.cloneNode(true);
    const sprite = card.querySelector(".pokemon-sprite");
    const addButton = card.querySelector(".add-to-team");
    const compareButton = card.querySelector(".compare-pokemon");
    card.dataset.id = pokemon.id;
    card.querySelector(".pokemon-number").textContent = `#${pokemon.number}`;
    card.querySelector(".generation-tag").textContent = pokemon.generationLabel;
    card.querySelector(".pokemon-name").textContent = formatName(pokemon.name);
    compareButton.title = `Comparar ${formatName(pokemon.name)}`;
    compareButton.setAttribute("aria-label", `Comparar ${formatName(pokemon.name)}`);
    addButton.title = `Adicionar ${formatName(pokemon.name)} ao time`;
    addButton.setAttribute("aria-label", `Adicionar ${formatName(pokemon.name)} ao time`);
    sprite.src = pokemon.sprite;
    sprite.alt = `${formatName(pokemon.name)} oficial`;
    sprite.onerror = () => {
      sprite.src = pokemon.fallbackSprite;
    };
    card.querySelector(".type-row").replaceChildren(...pokemon.types.map(createTypeBadge));
    compareButton.addEventListener("click", (event) => {
      event.stopPropagation();
      addPokemonToCompareById(pokemon.id);
    });
    addButton.addEventListener("click", (event) => {
      event.stopPropagation();
      addPokemonToTeam(pokemon);
    });
    card.addEventListener("click", () => {
      openPokemonDetail(pokemon.id);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        card.click();
      }
    });
    fragment.append(card);
  });

  container.replaceChildren(fragment);
}

function addPokemonToTeamById(id) {
  const pokemon = findPokemonById(id);
  if (!pokemon) {
    showToast("Não encontrei esse Pokémon na lista carregada.");
    return;
  }

  addPokemonToTeam(pokemon);
}

function addPokemonToTeam(pokemon) {
  if (state.team.length >= TEAM_SIZE) {
    showToast("O time já tem 6 Pokémon. Remova um slot antes de adicionar outro.");
    return;
  }

  if (state.team.some((member) => member.id === pokemon.id)) {
    showToast(`${formatName(pokemon.name)} já está no time.`);
    return;
  }

  state.team = [...state.team, pokemon];
  renderTeamBuilder();
  showToast(`${formatName(pokemon.name)} entrou no time (${state.team.length}/6).`);
}

function removeTeamMember(index) {
  const removed = state.team[index];
  state.team = state.team.filter((_, memberIndex) => memberIndex !== index);
  renderTeamBuilder();

  if (removed) {
    showToast(`${formatName(removed.name)} saiu do time.`);
  }
}

function renderTeamBuilder() {
  if (!elements.teamSlots) return;

  const count = state.team.length;
  if (document.activeElement !== elements.teamNameInput) {
    elements.teamNameInput.value = state.teamName;
  }

  elements.saveTeam.disabled = count === 0;
  elements.clearTeam.disabled = count === 0;
  elements.teamSummary.textContent =
    count === 0
      ? "Adicione Pokémon pela lista ou pela ficha detalhada para começar a montar o time."
      : `${count}/6 Pokémon selecionados. A análise usa os tipos do time para cobertura ofensiva e defesa coletiva.`;

  renderTeamSlots();
  renderTeamAnalysis();
  renderSavedTeams();

  if (state.currentDetailTeamPokemon) {
    updateDetailTeamButton(state.currentDetailTeamPokemon.id);
  }

  if (state.currentDetailComparePokemon) {
    updateDetailCompareButton(state.currentDetailComparePokemon.id);
  }
}

function renderTeamSlots() {
  const slots = Array.from({ length: TEAM_SIZE }, (_, index) => {
    const pokemon = state.team[index];
    return pokemon ? createTeamMemberSlot(pokemon, index) : createEmptyTeamSlot(index);
  });

  elements.teamSlots.replaceChildren(...slots);
}

function createEmptyTeamSlot(index) {
  const button = document.createElement("button");
  button.className = "team-slot is-empty";
  button.type = "button";
  button.innerHTML = `
    <span class="empty-slot-number">${index + 1}</span>
    <strong>Slot livre</strong>
    <span>Buscar na Pokédex</span>
  `;
  button.addEventListener("click", () => setActiveSection("pokedex"));
  return button;
}

function createTeamMemberSlot(pokemon, index) {
  const card = document.createElement("article");
  card.className = "team-slot";

  const removeButton = document.createElement("button");
  removeButton.className = "mini-icon-button";
  removeButton.type = "button";
  removeButton.title = `Remover ${formatName(pokemon.name)}`;
  removeButton.setAttribute("aria-label", `Remover ${formatName(pokemon.name)}`);
  removeButton.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M5 12h14" />
    </svg>
  `;
  removeButton.addEventListener("click", (event) => {
    event.stopPropagation();
    removeTeamMember(index);
  });

  const image = document.createElement("img");
  image.src = pokemon.sprite;
  image.alt = `${formatName(pokemon.name)} oficial`;
  image.onerror = () => {
    image.src = pokemon.fallbackSprite;
  };

  const body = document.createElement("div");
  body.className = "team-slot-body";

  const number = document.createElement("span");
  number.className = "pokemon-number";
  number.textContent = `#${pokemon.number}`;

  const title = document.createElement("h2");
  title.textContent = formatName(pokemon.name);

  const typeRow = document.createElement("div");
  typeRow.className = "type-row";
  typeRow.replaceChildren(...pokemon.types.map(createTypeBadge));

  body.replaceChildren(number, title, typeRow);
  card.replaceChildren(removeButton, image, body);
  card.addEventListener("click", () => openPokemonDetail(pokemon.id));
  return card;
}

function renderTeamAnalysis() {
  const analysis = buildTeamAnalysis(state.team);
  const covered = analysis.coverage.filter((entry) => entry.multiplier > 1);
  elements.coverageCount.textContent = `${covered.length}/18`;
  renderTeamCoverage(analysis.coverage);
  renderTeamWeaknesses(analysis.defense);
  renderTeamTypeMix(analysis.typeMix);
}

function buildTeamAnalysis(team) {
  const attackTypes = [...new Set(team.flatMap((pokemon) => pokemon.types))];
  const coverage = TYPE_KEYS.map((defendingType) => {
    const candidates = attackTypes.map((attackingType) => ({
      type: attackingType,
      multiplier: getAttackMultiplier(attackingType, [defendingType]),
    }));
    const multiplier = candidates.length ? Math.max(...candidates.map((entry) => entry.multiplier)) : 0;

    return {
      type: defendingType,
      multiplier,
      attackers: candidates.filter((entry) => entry.multiplier === multiplier).map((entry) => entry.type),
    };
  }).sort((a, b) => b.multiplier - a.multiplier || TYPE_LABELS[a.type].localeCompare(TYPE_LABELS[b.type], "pt-BR"));

  const defense = TYPE_KEYS.map((attackingType) => {
    const members = team.map((pokemon) => ({
      pokemon,
      multiplier: getAttackMultiplier(attackingType, pokemon.types),
    }));

    return {
      type: attackingType,
      weak: members.filter((entry) => entry.multiplier > 1),
      resist: members.filter((entry) => entry.multiplier > 0 && entry.multiplier < 1),
      immune: members.filter((entry) => entry.multiplier === 0),
    };
  }).sort((a, b) => {
    const aSupport = a.resist.length + a.immune.length;
    const bSupport = b.resist.length + b.immune.length;
    return b.weak.length - a.weak.length || aSupport - bSupport || TYPE_LABELS[a.type].localeCompare(TYPE_LABELS[b.type], "pt-BR");
  });

  const typeMix = TYPE_KEYS.map((type) => ({
    type,
    count: team.filter((pokemon) => pokemon.types.includes(type)).length,
  })).filter((entry) => entry.count > 0);

  return { coverage, defense, typeMix };
}

function renderTeamCoverage(coverage) {
  if (!state.team.length) {
    elements.teamCoverage.replaceChildren(createMutedMessage("A cobertura aparece quando o primeiro Pokémon entra no time."));
    return;
  }

  const strong = coverage.filter((entry) => entry.multiplier > 1);
  const gaps = coverage.filter((entry) => entry.multiplier <= 1);
  elements.teamCoverage.replaceChildren(
    createAnalysisGroup("Super efetivo", strong, "coverage"),
    createAnalysisGroup("Sem pressão forte", gaps, "coverage"),
  );
}

function renderTeamWeaknesses(defense) {
  if (!state.team.length) {
    elements.teamWeaknesses.replaceChildren(createMutedMessage("Os alertas defensivos aparecem quando o time começa a ganhar forma."));
    return;
  }

  const risks = defense.filter((entry) => entry.weak.length > 0);
  if (!risks.length) {
    elements.teamWeaknesses.replaceChildren(createMutedMessage("Nenhuma fraqueza coletiva detectada."));
    return;
  }

  elements.teamWeaknesses.replaceChildren(
    ...risks.slice(0, 10).map((entry) => {
      const row = document.createElement("div");
      row.className = `weakness-row${entry.weak.length >= 3 ? " is-danger" : ""}`;
      row.style.setProperty("--type-color", `var(--type-${entry.type})`);

      const label = document.createElement("span");
      label.className = "weakness-type";
      label.textContent = TYPE_LABELS[entry.type];

      const stats = document.createElement("span");
      stats.textContent = `${entry.weak.length} fraco(s) • ${entry.resist.length} resiste(m) • ${entry.immune.length} imune(s)`;

      row.replaceChildren(label, stats);
      return row;
    }),
  );
}

function renderTeamTypeMix(typeMix) {
  if (!state.team.length) {
    elements.teamTypeMix.replaceChildren(createMutedMessage("Os tipos do time aparecem aqui."));
    return;
  }

  elements.teamTypeMix.replaceChildren(
    ...typeMix.map((entry) => {
      const badge = document.createElement("span");
      badge.className = "type-count-badge";
      badge.style.setProperty("--type-color", `var(--type-${entry.type})`);
      badge.textContent = `${TYPE_LABELS[entry.type]} ×${entry.count}`;
      return badge;
    }),
  );
}

function createAnalysisGroup(title, entries, context) {
  const group = document.createElement("div");
  group.className = "analysis-group";

  const heading = document.createElement("h3");
  heading.textContent = title;

  const row = document.createElement("div");
  row.className = "effect-grid";

  if (entries.length) {
    row.replaceChildren(...entries.map((entry) => createTeamEffectBadge(entry, context)));
  } else {
    row.append(createMutedMessage("Nenhum"));
  }

  group.replaceChildren(heading, row);
  return group;
}

function createTeamEffectBadge(entry, context) {
  const badge = document.createElement("span");
  badge.className = `team-effect-badge${entry.multiplier <= 1 ? " is-muted" : ""}`;
  badge.style.setProperty("--type-color", `var(--type-${entry.type})`);
  badge.title =
    context === "coverage" && entry.attackers.length
      ? `Melhor resposta: ${entry.attackers.map((type) => TYPE_LABELS[type]).join(", ")}`
      : "";

  const label = document.createElement("span");
  label.textContent = TYPE_LABELS[entry.type];

  const multiplier = document.createElement("em");
  multiplier.textContent = formatMultiplier(entry.multiplier);

  badge.replaceChildren(label, multiplier);
  return badge;
}

function createMutedMessage(text) {
  const message = document.createElement("p");
  message.className = "muted-message";
  message.textContent = text;
  return message;
}

function getAttackMultiplier(attackingType, defendingTypes) {
  return defendingTypes.reduce((multiplier, defendingType) => multiplier * (TYPE_CHART[attackingType]?.[defendingType] ?? 1), 1);
}

async function addPokemonToCompareById(id) {
  const numericId = Number(id);
  if (state.compare.some((pokemon) => pokemon.id === numericId)) {
    showToast("Esse Pokémon já está na comparação.");
    return;
  }

  if (state.compare.length >= COMPARE_SIZE) {
    showToast("A comparação já tem 4 Pokémon. Remova um slot antes de adicionar outro.");
    return;
  }

  showToast("Carregando dados para comparação...");

  try {
    const detail = await getPokemonDetail(numericId);
    addPokemonToCompare(buildComparePokemon(detail));
  } catch (error) {
    console.error(error);
    showToast("Não consegui carregar os stats desse Pokémon agora.");
  }
}

function addPokemonToCompare(pokemon) {
  if (!pokemon) return;

  if (state.compare.length >= COMPARE_SIZE) {
    showToast("A comparação já tem 4 Pokémon. Remova um slot antes de adicionar outro.");
    return;
  }

  if (state.compare.some((member) => member.id === pokemon.id)) {
    showToast(`${formatName(pokemon.name)} já está na comparação.`);
    return;
  }

  state.compare = [...state.compare, pokemon];
  renderCompareBuilder();
  updateDetailCompareButton(pokemon.id);
  showToast(`${formatName(pokemon.name)} entrou na comparação (${state.compare.length}/4).`);
}

function removeCompareMember(index) {
  const removed = state.compare[index];
  state.compare = state.compare.filter((_, memberIndex) => memberIndex !== index);
  renderCompareBuilder();

  if (removed) {
    showToast(`${formatName(removed.name)} saiu da comparação.`);
  }
}

async function compareFromCurrentTeam() {
  if (!state.team.length) {
    showToast("Monte ou carregue um time antes de comparar.");
    return;
  }

  showToast("Preparando comparação com o time atual...");

  try {
    const details = await Promise.all(state.team.slice(0, COMPARE_SIZE).map((pokemon) => getPokemonDetail(pokemon.id)));
    state.compare = details.map(buildComparePokemon);
    setActiveSection("compare");
    renderCompareBuilder();
    showToast(`${state.compare.length} Pokémon do time entraram na comparação.`);
  } catch (error) {
    console.error(error);
    showToast("Não consegui carregar todos os dados do time para comparação.");
  }
}

function buildComparePokemon(detail) {
  return {
    id: detail.id,
    speciesId: detail.speciesId,
    name: detail.name,
    number: detail.number,
    formNumber: detail.formNumber,
    generationLabel: detail.generationLabel,
    types: detail.types,
    sprite: detail.officialSprite,
    fallbackSprite: detail.fallbackSprite,
    stats: detail.stats,
    statTotal: detail.statTotal,
    height: detail.height,
    weight: detail.weight,
    abilities: detail.abilities,
    damageProfile: detail.damageProfile,
  };
}

function renderCompareBuilder() {
  if (!elements.compareSlots) return;

  const count = state.compare.length;
  elements.clearCompare.disabled = count === 0;
  elements.compareFromTeam.disabled = state.team.length === 0;
  elements.compareRadarCount.textContent = `${count}/4`;
  elements.compareSummary.textContent =
    count === 0
      ? "Adicione Pokémon pela lista ou pela ficha para comparar stats, tipos e fraquezas lado a lado."
      : `${count}/4 Pokémon selecionados. O radar sobreposto destaca diferenças de base stats.`;

  renderCompareSlots();
  renderCompareRadar();
  renderCompareStatsTable();
  renderCompareInsights();
  renderCompareWeaknesses();

  if (state.currentDetailComparePokemon) {
    updateDetailCompareButton(state.currentDetailComparePokemon.id);
  }
}

function renderCompareSlots() {
  const slots = Array.from({ length: COMPARE_SIZE }, (_, index) => {
    const pokemon = state.compare[index];
    return pokemon ? createCompareSlot(pokemon, index) : createEmptyCompareSlot(index);
  });

  elements.compareSlots.replaceChildren(...slots);
}

function createEmptyCompareSlot(index) {
  const button = document.createElement("button");
  button.className = "compare-slot is-empty";
  button.type = "button";
  button.innerHTML = `
    <span class="empty-slot-number">${index + 1}</span>
    <strong>Slot livre</strong>
    <span>Adicionar da Pokédex</span>
  `;
  button.addEventListener("click", () => setActiveSection("pokedex"));
  return button;
}

function createCompareSlot(pokemon, index) {
  const card = document.createElement("article");
  card.className = "compare-slot";
  card.style.setProperty("--compare-color", COMPARE_COLORS[index]);

  const removeButton = document.createElement("button");
  removeButton.className = "mini-icon-button";
  removeButton.type = "button";
  removeButton.title = `Remover ${formatName(pokemon.name)} da comparação`;
  removeButton.setAttribute("aria-label", `Remover ${formatName(pokemon.name)} da comparação`);
  removeButton.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M5 12h14" />
    </svg>
  `;
  removeButton.addEventListener("click", (event) => {
    event.stopPropagation();
    removeCompareMember(index);
  });

  const image = document.createElement("img");
  image.src = pokemon.sprite;
  image.alt = `${formatName(pokemon.name)} oficial`;
  image.onerror = () => {
    image.src = pokemon.fallbackSprite;
  };

  const body = document.createElement("div");
  body.className = "compare-slot-body";

  const number = document.createElement("span");
  number.className = "pokemon-number";
  number.textContent = pokemon.formNumber ? `#${pokemon.number} / F${pokemon.formNumber}` : `#${pokemon.number}`;

  const title = document.createElement("h2");
  title.textContent = formatName(pokemon.name);

  const total = document.createElement("strong");
  total.textContent = `BST ${pokemon.statTotal}`;

  const typeRow = document.createElement("div");
  typeRow.className = "type-row";
  typeRow.replaceChildren(...pokemon.types.map(createTypeBadge));

  body.replaceChildren(number, title, total, typeRow);
  card.replaceChildren(removeButton, image, body);
  card.addEventListener("click", () => openPokemonDetail(pokemon.id));
  return card;
}

function renderCompareRadar() {
  if (!state.compare.length) {
    elements.compareRadar.replaceChildren(createMutedMessage("O radar sobreposto aparece quando você adiciona o primeiro Pokémon."));
    return;
  }

  const center = 140;
  const radius = 88;
  const maxStat = 255;
  const statKeys = Object.keys(STAT_LABELS);
  const angleForIndex = (index) => -Math.PI / 2 + (index / statKeys.length) * Math.PI * 2;
  const pointFor = (index, statRadius) => {
    const angle = angleForIndex(index);
    return [center + Math.cos(angle) * statRadius, center + Math.sin(angle) * statRadius];
  };
  const valueFor = (pokemon, key) => pokemon.stats.find((stat) => stat.key === key)?.value ?? 0;

  const grid = [0.25, 0.5, 0.75, 1]
    .map((scale) => `<polygon class="compare-radar-grid" points="${statKeys.map((_, index) => pointFor(index, radius * scale).join(",")).join(" ")}" />`)
    .join("");
  const axes = statKeys
    .map((_, index) => {
      const [x, y] = pointFor(index, radius);
      return `<line class="compare-radar-axis" x1="${center}" y1="${center}" x2="${x}" y2="${y}" />`;
    })
    .join("");
  const labels = statKeys
    .map((key, index) => {
      const [x, y] = pointFor(index, radius + 30);
      return `<text class="compare-radar-label" x="${x}" y="${y + 3}">${STAT_LABELS[key]}</text>`;
    })
    .join("");
  const polygons = state.compare
    .map((pokemon, index) => {
      const points = statKeys
        .map((key, statIndex) => pointFor(statIndex, (Math.min(valueFor(pokemon, key), maxStat) / maxStat) * radius).join(","))
        .join(" ");
      return `<polygon class="compare-radar-area" style="--compare-color: ${COMPARE_COLORS[index]}" points="${points}" />`;
    })
    .join("");
  const legend = state.compare
    .map(
      (pokemon, index) => `
        <span class="compare-legend-item">
          <i style="--compare-color: ${COMPARE_COLORS[index]}"></i>
          ${escapeHtml(formatName(pokemon.name))}
        </span>
      `,
    )
    .join("");

  elements.compareRadar.innerHTML = `
    <div class="compare-radar-figure">
      <svg viewBox="0 0 280 280" role="img" aria-label="Radar de stats sobrepostos">
        ${grid}
        ${axes}
        ${polygons}
        ${labels}
      </svg>
    </div>
    <div class="compare-legend">${legend}</div>
  `;
}

function renderCompareStatsTable() {
  if (!state.compare.length) {
    elements.compareStatsTable.replaceChildren(createMutedMessage("A tabela aparece quando houver Pokémon selecionados."));
    return;
  }

  const rows = Object.entries(STAT_LABELS).map(([key, label]) => ({
    key,
    label,
    values: state.compare.map((pokemon) => pokemon.stats.find((stat) => stat.key === key)?.value ?? 0),
  }));
  rows.push({
    key: "total",
    label: "Total",
    values: state.compare.map((pokemon) => pokemon.statTotal),
  });

  const headers = state.compare
    .map((pokemon, index) => `<th style="--compare-color: ${COMPARE_COLORS[index]}">${escapeHtml(formatName(pokemon.name))}</th>`)
    .join("");
  const body = rows
    .map((row) => {
      const best = Math.max(...row.values);
      const cells = row.values
        .map((value) => `<td class="${value === best ? "is-best" : ""}">${value}</td>`)
        .join("");
      return `<tr><th>${escapeHtml(row.label)}</th>${cells}</tr>`;
    })
    .join("");

  elements.compareStatsTable.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Stat</th>
          ${headers}
        </tr>
      </thead>
      <tbody>${body}</tbody>
    </table>
  `;
}

function renderCompareInsights() {
  if (!state.compare.length) {
    elements.compareHighlights.replaceChildren(createMutedMessage("Os destaques aparecem quando a comparação começa."));
    return;
  }

  const insights = [
    createCompareLeader("Maior total", state.compare, (pokemon) => pokemon.statTotal, "BST"),
    createCompareLeader("Mais veloz", state.compare, (pokemon) => getCompareStat(pokemon, "speed"), "Veloc."),
    createCompareLeader("Ataque físico", state.compare, (pokemon) => getCompareStat(pokemon, "attack"), "Ataque"),
    createCompareLeader("Ataque especial", state.compare, (pokemon) => getCompareStat(pokemon, "special-attack"), "Atq. Esp."),
    createCompareLeader("Mais resistente", state.compare, (pokemon) => getCompareBulk(pokemon), "PS+Def"),
  ];

  const uniqueTypes = [...new Set(state.compare.flatMap((pokemon) => pokemon.types))];
  insights.push({
    label: "Tipos únicos",
    pokemon: { name: uniqueTypes.map((type) => TYPE_LABELS[type]).join(", ") || "Nenhum" },
    value: uniqueTypes.length,
    unit: "/18",
  });

  elements.compareHighlights.replaceChildren(...insights.map(createCompareInsightCard));
}

function createCompareLeader(label, pokemonList, scoreFor, unit) {
  const leader = pokemonList.reduce((best, pokemon) => (scoreFor(pokemon) > scoreFor(best) ? pokemon : best), pokemonList[0]);
  return {
    label,
    pokemon: leader,
    value: scoreFor(leader),
    unit,
  };
}

function createCompareInsightCard(insight) {
  const card = document.createElement("div");
  card.className = "compare-insight";

  const label = document.createElement("span");
  label.textContent = insight.label;

  const title = document.createElement("strong");
  title.textContent = formatName(insight.pokemon.name);

  const value = document.createElement("em");
  value.textContent = `${insight.value} ${insight.unit}`;

  card.replaceChildren(label, title, value);
  return card;
}

function getCompareStat(pokemon, key) {
  return pokemon.stats.find((stat) => stat.key === key)?.value ?? 0;
}

function getCompareBulk(pokemon) {
  return getCompareStat(pokemon, "hp") + getCompareStat(pokemon, "defense") + getCompareStat(pokemon, "special-defense");
}

function renderCompareWeaknesses() {
  if (!state.compare.length) {
    elements.compareWeaknesses.replaceChildren(createMutedMessage("As fraquezas comparadas aparecem aqui."));
    return;
  }

  const rows = TYPE_KEYS.map((type) => {
    const members = state.compare.map((pokemon) => ({
      pokemon,
      multiplier: pokemon.damageProfile.find((entry) => entry.type === type)?.multiplier ?? getAttackMultiplier(type, pokemon.types),
    }));

    return {
      type,
      weak: members.filter((entry) => entry.multiplier > 1),
      resist: members.filter((entry) => entry.multiplier > 0 && entry.multiplier < 1),
      immune: members.filter((entry) => entry.multiplier === 0),
    };
  })
    .filter((entry) => entry.weak.length)
    .sort((a, b) => b.weak.length - a.weak.length || a.resist.length + a.immune.length - (b.resist.length + b.immune.length));

  if (!rows.length) {
    elements.compareWeaknesses.replaceChildren(createMutedMessage("Nenhuma fraqueza relevante nos selecionados."));
    return;
  }

  elements.compareWeaknesses.replaceChildren(
    ...rows.slice(0, 10).map((entry) => {
      const row = document.createElement("div");
      row.className = `weakness-row${entry.weak.length >= 2 ? " is-danger" : ""}`;
      row.style.setProperty("--type-color", `var(--type-${entry.type})`);

      const label = document.createElement("span");
      label.className = "weakness-type";
      label.textContent = TYPE_LABELS[entry.type];

      const stats = document.createElement("span");
      stats.textContent = `${entry.weak.length} fraco(s) - ${entry.resist.length} resiste(m) - ${entry.immune.length} imune(s)`;

      row.replaceChildren(label, stats);
      return row;
    }),
  );
}

function renderRankingControls() {
  if (!elements.rankingModeSelect) return;

  elements.rankingModeSelect.replaceChildren(
    ...RANKING_MODES.map((mode) => {
      const option = document.createElement("option");
      option.value = mode.key;
      option.textContent = mode.label;
      option.selected = mode.key === state.ranking.mode;
      return option;
    }),
  );

  elements.rankingTypeSelect.replaceChildren(
    createSelectOption("all", "Todos os tipos", state.ranking.type),
    ...TYPE_KEYS.map((type) => createSelectOption(type, TYPE_LABELS[type], state.ranking.type)),
  );

  elements.rankingGenerationSelect.replaceChildren(
    ...GENERATIONS.map((generation) => createSelectOption(generation.key, generation.label, state.ranking.generation)),
  );

  elements.rankingLimitSelect.value = String(state.ranking.limit);
}

function createSelectOption(value, label, selectedValue) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  option.selected = value === selectedValue;
  return option;
}

function clearRankingResultsForFilterChange() {
  state.ranking.entries = [];
  state.ranking.candidates = [];
  state.ranking.loadedAt = 0;
  renderRankingResults();
}

function rerankCachedResults() {
  if (state.ranking.entries.length) {
    state.ranking.entries = sortRankingEntries(state.ranking.entries);
  }

  renderRankingResults();
}

async function refreshRanking() {
  if (!state.allPokemon.length || state.isLoading) {
    showToast("Aguarde a Pokédex base terminar de carregar.");
    return;
  }

  const candidates = getRankingCandidates();
  state.ranking.candidates = candidates;

  if (!candidates.length) {
    state.ranking.entries = [];
    renderRankingResults();
    showToast("Nenhum Pokémon encontrado para esse recorte.");
    return;
  }

  setRankingLoading(true, "Preparando ranking...", 4);
  elements.rankingTable.replaceChildren();
  elements.rankingEmptyState.hidden = true;

  try {
    const entries = [];
    let failed = 0;

    for (let index = 0; index < candidates.length; index += RANKING_BATCH_SIZE) {
      const batch = candidates.slice(index, index + RANKING_BATCH_SIZE);
      const loaded = await Promise.all(
        batch.map(async (pokemon) => {
          try {
            return await getRankingStatsForPokemon(pokemon);
          } catch (error) {
            console.warn("Falha ao carregar stats para ranking.", pokemon.id, error);
            failed += 1;
            return null;
          }
        }),
      );

      entries.push(...loaded.filter(Boolean));
      const done = Math.min(index + batch.length, candidates.length);
      const percent = 8 + Math.round((done / candidates.length) * 88);
      updateRankingProgress(percent, `Carregando stats ${done}/${candidates.length}`);
    }

    state.ranking.entries = sortRankingEntries(entries);
    state.ranking.loadedAt = Date.now();
    writeRankingStatsCache();
    renderRankingResults();

    const mode = getRankingMode();
    const message = failed
      ? `Ranking gerado com ${entries.length} Pokémon; ${failed} falharam.`
      : `Ranking de ${mode.shortLabel} gerado com ${entries.length} Pokémon.`;
    showToast(message);
  } catch (error) {
    console.error(error);
    showToast("Não consegui gerar o ranking agora.");
  } finally {
    setRankingLoading(false);
  }
}

function getRankingCandidates() {
  const activeGeneration = GENERATIONS.find((generation) => generation.key === state.ranking.generation) ?? GENERATIONS[0];
  const [start, end] = activeGeneration.range;

  return state.allPokemon.filter((pokemon) => {
    const matchesGeneration = pokemon.id >= start && pokemon.id <= end;
    const matchesType = state.ranking.type === "all" || pokemon.types.includes(state.ranking.type);
    return matchesGeneration && matchesType;
  });
}

function getRankingMode() {
  return RANKING_MODES.find((mode) => mode.key === state.ranking.mode) ?? RANKING_MODES[0];
}

function sortRankingEntries(entries) {
  const mode = getRankingMode();
  return entries
    .map((entry) => ({
      ...entry,
      rankingScore: mode.scoreFor(entry),
    }))
    .sort((a, b) => b.rankingScore - a.rankingScore || b.statTotal - a.statTotal || a.id - b.id);
}

async function getRankingStatsForPokemon(pokemon) {
  const id = Number(pokemon.id);

  if (detailCache.has(id)) {
    const detail = detailCache.get(id);
    const entry = buildRankingEntryFromDetail(detail);
    rankingStatsCache.set(id, entry);
    return entry;
  }

  if (rankingStatsCache.has(id)) {
    return hydrateRankingEntry(rankingStatsCache.get(id), pokemon);
  }

  const data = await fetchJson(`${API_BASE}/pokemon/${id}`);
  const stats = data.stats.map(({ base_stat: value, stat }) => ({
    key: stat.name,
    label: STAT_LABELS[stat.name] ?? formatName(stat.name),
    value,
  }));
  const statMap = Object.fromEntries(stats.map((stat) => [stat.key, stat.value]));
  const statTotal = stats.reduce((sum, stat) => sum + stat.value, 0);
  const entry = {
    id,
    speciesId: id,
    name: data.name,
    number: String(id).padStart(4, "0"),
    generationLabel: pokemon.generationLabel ?? getGenerationLabel(id),
    types: data.types.sort((a, b) => a.slot - b.slot).map(({ type }) => type.name),
    sprite:
      data.sprites?.other?.["official-artwork"]?.front_default ??
      pokemon.sprite ??
      officialSpriteForId(id),
    fallbackSprite: data.sprites?.front_default ?? pokemon.fallbackSprite,
    stats,
    statMap,
    statTotal,
  };

  rankingStatsCache.set(id, entry);
  return entry;
}

function buildRankingEntryFromDetail(detail) {
  const statMap = Object.fromEntries(detail.stats.map((stat) => [stat.key, stat.value]));
  return {
    id: detail.id,
    speciesId: detail.speciesId,
    name: detail.name,
    number: detail.number,
    generationLabel: detail.generationLabel,
    types: detail.types,
    sprite: detail.officialSprite,
    fallbackSprite: detail.fallbackSprite,
    stats: detail.stats,
    statMap,
    statTotal: detail.statTotal,
  };
}

function hydrateRankingEntry(entry, pokemon) {
  const statMap = entry.statMap ?? Object.fromEntries((entry.stats ?? []).map((stat) => [stat.key, stat.value]));
  return {
    ...entry,
    id: Number(entry.id),
    number: entry.number ?? String(entry.id).padStart(4, "0"),
    generationLabel: entry.generationLabel ?? pokemon?.generationLabel ?? getGenerationLabel(entry.id),
    types: entry.types?.length ? entry.types : (pokemon?.types ?? []),
    sprite: entry.sprite ?? pokemon?.sprite ?? officialSpriteForId(entry.id),
    fallbackSprite:
      entry.fallbackSprite ??
      pokemon?.fallbackSprite ??
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${entry.id}.png`,
    statMap,
    statTotal: entry.statTotal ?? Object.values(statMap).reduce((sum, value) => sum + value, 0),
  };
}

function getRankingStat(entry, key) {
  return entry.statMap?.[key] ?? entry.stats?.find((stat) => stat.key === key)?.value ?? 0;
}

function setRankingLoading(isLoading, message = "Preparando ranking...", percent = 0) {
  state.ranking.isLoading = isLoading;
  elements.rankingLoadingProgress.hidden = !isLoading;
  elements.refreshRanking.disabled = isLoading;
  elements.rankingCompareTop.disabled = isLoading || !state.ranking.entries.length;
  elements.rankingModeSelect.disabled = isLoading;
  elements.rankingTypeSelect.disabled = isLoading;
  elements.rankingGenerationSelect.disabled = isLoading;
  elements.rankingLimitSelect.disabled = isLoading;

  if (isLoading) {
    updateRankingProgress(percent, message);
  }
}

function updateRankingProgress(percent, text) {
  elements.rankingProgressBar.style.width = `${percent}%`;
  elements.rankingProgressText.textContent = text;
}

function renderRankingResults() {
  if (!elements.rankingTable) return;

  const entries = state.ranking.entries.slice(0, state.ranking.limit);
  const candidates = state.ranking.candidates.length ? state.ranking.candidates : getRankingCandidates();
  const mode = getRankingMode();
  const typeLabel = state.ranking.type === "all" ? "todos os tipos" : TYPE_LABELS[state.ranking.type];
  const generation = GENERATIONS.find((entry) => entry.key === state.ranking.generation) ?? GENERATIONS[0];

  elements.rankingCompareTop.disabled = state.ranking.isLoading || !entries.length;
  elements.rankingSummary.textContent = entries.length
    ? `${entries.length} de ${state.ranking.entries.length} Pokémon no ranking por ${mode.shortLabel}.`
    : "Escolha tipo, geração e função para descobrir os maiores destaques.";
  elements.rankingSourceLine.textContent = entries.length
    ? `${mode.description} Recorte: ${generation.label}, ${typeLabel}. Cache de stats: ${rankingStatsCache.size.toLocaleString("pt-BR")} Pokémon.`
    : "Fonte: PokéAPI pokemon/{id}, com cache local de stats.";
  elements.rankingEmptyState.hidden = entries.length !== 0;
  elements.rankingTable.hidden = entries.length === 0;

  renderRankingHighlights(entries, candidates.length, mode);
  renderRankingTable(entries, mode);
}

function renderRankingHighlights(entries, candidateCount, mode) {
  if (!entries.length) {
    elements.rankingHighlights.replaceChildren();
    return;
  }

  const top = entries[0];
  const averageScore = entries.reduce((sum, entry) => sum + entry.rankingScore, 0) / entries.length;
  const averageTotal = entries.reduce((sum, entry) => sum + entry.statTotal, 0) / entries.length;
  const topTypes = getTopRankingTypes(entries);

  const cards = [
    { label: "Líder", value: formatName(top.name), detail: `${formatRankingScore(top.rankingScore)} ${mode.scoreLabel}` },
    { label: "Recorte", value: `${candidateCount.toLocaleString("pt-BR")} Pokémon`, detail: `${entries.length} exibidos` },
    { label: "Média do top", value: formatRankingScore(averageScore), detail: `${Math.round(averageTotal)} BST médio` },
    {
      label: "Tipo dominante",
      value: topTypes[0] ? TYPE_LABELS[topTypes[0].type] : "Misto",
      detail: topTypes[0] ? `${topTypes[0].count} aparições no top` : "Sem repetição",
    },
  ].map(createRankingHighlightCard);

  elements.rankingHighlights.replaceChildren(...cards);
}

function createRankingHighlightCard(item) {
  const card = document.createElement("div");
  card.className = "ranking-highlight";

  const label = document.createElement("span");
  label.textContent = item.label;

  const value = document.createElement("strong");
  value.textContent = item.value;

  const detail = document.createElement("em");
  detail.textContent = item.detail;

  card.replaceChildren(label, value, detail);
  return card;
}

function getTopRankingTypes(entries) {
  const counts = new Map();
  entries.forEach((entry) => {
    entry.types.forEach((type) => counts.set(type, (counts.get(type) ?? 0) + 1));
  });

  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || TYPE_LABELS[a.type].localeCompare(TYPE_LABELS[b.type]));
}

function renderRankingTable(entries, mode) {
  if (!entries.length) {
    elements.rankingTable.replaceChildren();
    return;
  }

  const table = document.createElement("table");
  table.innerHTML = `
    <thead>
      <tr>
        <th>#</th>
        <th>Pokémon</th>
        <th>${escapeHtml(mode.scoreLabel)}</th>
        <th>Total</th>
        <th>PS</th>
        <th>Atk</th>
        <th>Def</th>
        <th>SpA</th>
        <th>SpD</th>
        <th>Vel.</th>
        <th>Ações</th>
      </tr>
    </thead>
  `;

  const tbody = document.createElement("tbody");
  tbody.replaceChildren(...entries.map((entry, index) => createRankingRow(entry, index, mode)));
  table.append(tbody);
  elements.rankingTable.replaceChildren(table);
}

function createRankingRow(entry, index, mode) {
  const row = document.createElement("tr");

  const rank = document.createElement("td");
  rank.className = "ranking-position";
  rank.textContent = `#${index + 1}`;

  const pokemonCell = document.createElement("td");
  const pokemonButton = document.createElement("button");
  pokemonButton.className = "ranking-pokemon-button";
  pokemonButton.type = "button";
  pokemonButton.addEventListener("click", () => openPokemonDetail(entry.id));

  const sprite = document.createElement("img");
  sprite.src = entry.sprite;
  sprite.alt = `${formatName(entry.name)} oficial`;
  sprite.onerror = () => {
    sprite.src = entry.fallbackSprite;
  };

  const pokemonInfo = document.createElement("span");
  pokemonInfo.className = "ranking-pokemon-info";

  const name = document.createElement("strong");
  name.textContent = formatName(entry.name);

  const meta = document.createElement("span");
  meta.textContent = `#${entry.number} - ${entry.generationLabel}`;

  const typeRow = document.createElement("span");
  typeRow.className = "type-row";
  typeRow.replaceChildren(...entry.types.map(createTypeBadge));

  pokemonInfo.replaceChildren(name, meta, typeRow);
  pokemonButton.replaceChildren(sprite, pokemonInfo);
  pokemonCell.append(pokemonButton);

  const score = document.createElement("td");
  score.className = "ranking-score";
  score.textContent = formatRankingScore(entry.rankingScore);

  const total = document.createElement("td");
  total.textContent = entry.statTotal;

  const statCells = ["hp", "attack", "defense", "special-attack", "special-defense", "speed"].map((key) => {
    const cell = document.createElement("td");
    cell.textContent = getRankingStat(entry, key);
    if (mode.key === key) {
      cell.className = "is-ranked-stat";
    }
    return cell;
  });

  const actions = document.createElement("td");
  const actionWrap = document.createElement("span");
  actionWrap.className = "ranking-row-actions";

  const compareButton = document.createElement("button");
  compareButton.className = "mini-icon-button";
  compareButton.type = "button";
  compareButton.title = `Comparar ${formatName(entry.name)}`;
  compareButton.setAttribute("aria-label", `Comparar ${formatName(entry.name)}`);
  compareButton.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M4 18V8m8 10V4m8 14v-7" />
    </svg>
  `;
  compareButton.addEventListener("click", () => addPokemonToCompare(rankingEntryToComparePokemon(entry)));

  const detailButton = document.createElement("button");
  detailButton.className = "mini-icon-button";
  detailButton.type = "button";
  detailButton.title = `Abrir ficha de ${formatName(entry.name)}`;
  detailButton.setAttribute("aria-label", `Abrir ficha de ${formatName(entry.name)}`);
  detailButton.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  `;
  detailButton.addEventListener("click", () => openPokemonDetail(entry.id));

  actionWrap.replaceChildren(compareButton, detailButton);
  actions.append(actionWrap);

  row.replaceChildren(rank, pokemonCell, score, total, ...statCells, actions);
  return row;
}

function formatRankingScore(score) {
  return Number.isInteger(score) ? String(score) : String(Math.round(score));
}

function rankingEntryToComparePokemon(entry) {
  return {
    id: entry.id,
    speciesId: entry.speciesId ?? entry.id,
    name: entry.name,
    number: entry.number,
    formNumber: "",
    generationLabel: entry.generationLabel,
    types: entry.types,
    sprite: entry.sprite,
    fallbackSprite: entry.fallbackSprite,
    stats: entry.stats,
    statTotal: entry.statTotal,
    height: 0,
    weight: 0,
    abilities: [],
    damageProfile: [],
  };
}

function compareTopRankingEntries() {
  const topEntries = state.ranking.entries.slice(0, COMPARE_SIZE);
  if (!topEntries.length) {
    showToast("Gere um ranking antes de comparar o top 4.");
    return;
  }

  state.compare = topEntries.map(rankingEntryToComparePokemon);
  setActiveSection("compare");
  renderCompareBuilder();
  showToast(`${state.compare.length} Pokémon do ranking entraram na comparação.`);
}

function restoreRankingStatsCache() {
  try {
    const raw = localStorage.getItem(RANKING_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return;

    parsed.forEach((entry) => {
      if (!entry?.id || !Array.isArray(entry.stats)) return;
      rankingStatsCache.set(Number(entry.id), hydrateRankingEntry(entry));
    });
  } catch (error) {
    console.warn("Cache de ranking indisponível.", error);
  }
}

function writeRankingStatsCache() {
  const entries = Array.from(rankingStatsCache.values()).map((entry) => ({
    id: entry.id,
    speciesId: entry.speciesId ?? entry.id,
    name: entry.name,
    number: entry.number,
    generationLabel: entry.generationLabel,
    types: entry.types,
    sprite: entry.sprite,
    fallbackSprite: entry.fallbackSprite,
    stats: entry.stats,
    statMap: entry.statMap,
    statTotal: entry.statTotal,
  }));
  localStorage.setItem(RANKING_CACHE_KEY, JSON.stringify(entries));
}

function renderTimelineControls() {
  if (!elements.timelineGenerationSelect) return;

  elements.timelineGenerationSelect.replaceChildren(
    ...GENERATIONS.map((generation) => createSelectOption(generation.key, generation.label, state.timeline.generation)),
  );

  elements.timelineCategorySelect.replaceChildren(
    ...TIMELINE_CATEGORIES.map((category) => createSelectOption(category.key, category.label, state.timeline.category)),
  );
}

function renderTimeline() {
  if (!elements.timelineList) return;

  const visibleForms = getVisibleTimelineForms();
  const cachedForms = getTimelineForms();
  const scannedSpecies = getTimelineScannedSpeciesCount();
  const selectedGeneration = GENERATIONS.find((generation) => generation.key === state.timeline.generation) ?? GENERATIONS[0];
  const selectedCategory = TIMELINE_CATEGORIES.find((category) => category.key === state.timeline.category) ?? TIMELINE_CATEGORIES[0];

  elements.timelineGoPokedex.disabled = state.timeline.isLoading;
  elements.timelineSummary.textContent =
    cachedForms.length === 0
      ? "Veja a progressão das gerações e catalogue formas alternativas pela PokéAPI quando quiser aprofundar."
      : `${visibleForms.length.toLocaleString("pt-BR")} formas visíveis de ${cachedForms.length.toLocaleString("pt-BR")} catalogadas.`;

  renderTimelineStats(visibleForms, scannedSpecies, selectedGeneration, selectedCategory);
  renderTimelineList(visibleForms);
  renderTimelineForms(visibleForms);
}

function renderTimelineStats(forms, scannedSpecies, selectedGeneration, selectedCategory) {
  const speciesCount =
    state.timeline.generation === "all" ? state.allPokemon.length : countSpeciesForGeneration(state.timeline.generation);
  const introGenerations = new Set(forms.map((form) => form.introGenerationKey));
  const regionalCount = forms.filter((form) => form.categoryKey === "regional").length;

  const cards = [
    {
      label: "Espécies no recorte",
      value: speciesCount ? speciesCount.toLocaleString("pt-BR") : "0",
      detail: selectedGeneration.label,
    },
    {
      label: "Espécies varridas",
      value: scannedSpecies.toLocaleString("pt-BR"),
      detail: "cache de timeline",
    },
    {
      label: "Formas filtradas",
      value: forms.length.toLocaleString("pt-BR"),
      detail: selectedCategory.label,
    },
    {
      label: "Gerações afetadas",
      value: introGenerations.size.toLocaleString("pt-BR"),
      detail: regionalCount ? `${regionalCount} regionais` : "formas especiais",
    },
  ].map(createTimelineStatCard);

  elements.timelineStats.replaceChildren(...cards);
}

function createTimelineStatCard(item) {
  const card = document.createElement("div");
  card.className = "timeline-stat-card";

  const label = document.createElement("span");
  label.textContent = item.label;

  const value = document.createElement("strong");
  value.textContent = item.value;

  const detail = document.createElement("em");
  detail.textContent = item.detail;

  card.replaceChildren(label, value, detail);
  return card;
}

function renderTimelineList(forms) {
  const cards = GENERATION_TIMELINE.map((generation) => createTimelineGenerationCard(generation, forms));
  elements.timelineList.replaceChildren(...cards);
}

function createTimelineGenerationCard(timelineGeneration, visibleForms) {
  const generation = GENERATIONS.find((entry) => entry.key === timelineGeneration.key);
  const formsIntroduced = visibleForms.filter((form) => form.introGenerationKey === timelineGeneration.key);
  const categoryCounts = getTimelineCategoryCounts(formsIntroduced);
  const typeCounts = getGenerationTypeCounts(timelineGeneration.key).slice(0, 3);
  const speciesCount = countSpeciesForGeneration(timelineGeneration.key);

  const card = document.createElement("article");
  card.className = "timeline-generation-card";

  const marker = document.createElement("span");
  marker.className = "timeline-marker";
  marker.textContent = generation?.label ?? `Gen ${timelineGeneration.key}`;

  const body = document.createElement("div");
  body.className = "timeline-generation-body";

  const header = document.createElement("div");
  header.className = "timeline-generation-header";

  const titleWrap = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = `${generation?.label ?? "Gen ?"} - ${timelineGeneration.region}`;
  const meta = document.createElement("span");
  meta.textContent = `${timelineGeneration.years} • ${timelineGeneration.games}`;
  titleWrap.replaceChildren(title, meta);

  const count = document.createElement("strong");
  count.textContent = `${speciesCount} espécies`;
  header.replaceChildren(titleWrap, count);

  const milestone = document.createElement("p");
  milestone.textContent = timelineGeneration.milestone;

  const tags = document.createElement("div");
  tags.className = "timeline-tags";
  const typeTags = typeCounts.map(({ type, count: typeCount }) => {
    const tag = document.createElement("span");
    tag.className = "timeline-tag";
    tag.textContent = `${TYPE_LABELS[type]} ${typeCount}`;
    return tag;
  });
  const formTags = categoryCounts.length
    ? categoryCounts.map(({ categoryKey, count: formCount }) => {
        const tag = document.createElement("span");
        tag.className = "timeline-tag is-form";
        tag.textContent = `${FORM_CATEGORY_LABELS[categoryKey] ?? formatName(categoryKey)} ${formCount}`;
        return tag;
      })
    : [
        (() => {
          const tag = document.createElement("span");
          tag.className = "timeline-tag is-muted";
          tag.textContent = "Catalogação pendente";
          return tag;
        })(),
      ];

  tags.replaceChildren(...typeTags, ...formTags);
  body.replaceChildren(header, milestone, tags);
  card.replaceChildren(marker, body);
  return card;
}

function getTimelineCategoryCounts(forms) {
  const counts = new Map();
  forms.forEach((form) => counts.set(form.categoryKey, (counts.get(form.categoryKey) ?? 0) + 1));
  return Array.from(counts.entries())
    .map(([categoryKey, count]) => ({ categoryKey, count }))
    .sort((a, b) => b.count - a.count || a.categoryKey.localeCompare(b.categoryKey));
}

function getGenerationTypeCounts(generationKey) {
  const generation = GENERATIONS.find((entry) => entry.key === generationKey);
  if (!generation || generation.key === "all") return [];

  const [start, end] = generation.range;
  const counts = new Map();
  state.allPokemon
    .filter((pokemon) => pokemon.id >= start && pokemon.id <= end)
    .forEach((pokemon) => {
      pokemon.types.forEach((type) => counts.set(type, (counts.get(type) ?? 0) + 1));
    });

  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || TYPE_LABELS[a.type].localeCompare(TYPE_LABELS[b.type]));
}

function renderTimelineForms(forms) {
  elements.timelineFormsCount.textContent = forms.length.toLocaleString("pt-BR");
  elements.timelineFormsEmpty.hidden = forms.length !== 0;
  elements.timelineFormsGrid.hidden = forms.length === 0;

  if (!forms.length) {
    elements.timelineFormsGrid.replaceChildren();
    return;
  }

  elements.timelineFormsGrid.replaceChildren(...forms.slice(0, 120).map(createTimelineFormCard));
}

function createTimelineFormCard(form) {
  const button = document.createElement("button");
  button.className = "timeline-form-card";
  button.type = "button";
  button.addEventListener("click", () => openPokemonDetail(form.id));

  const sprite = document.createElement("img");
  sprite.src = form.sprite;
  sprite.alt = `${formatName(form.formName)} oficial`;
  sprite.onerror = () => {
    sprite.src = form.fallbackSprite;
  };

  const body = document.createElement("span");
  body.className = "timeline-form-body";

  const title = document.createElement("strong");
  title.textContent = formatName(form.formName);

  const species = document.createElement("span");
  species.textContent = `${formatName(form.speciesName)} • ${form.introGenerationLabel}`;

  const tags = document.createElement("span");
  tags.className = "timeline-form-tags";

  const category = document.createElement("em");
  category.textContent = form.categoryLabel;

  const note = document.createElement("em");
  note.textContent = form.categoryNote;

  tags.replaceChildren(category, note);
  body.replaceChildren(title, species, tags);
  button.replaceChildren(sprite, body);
  return button;
}

async function scanTimelineForms() {
  if (!state.allPokemon.length || state.isLoading) {
    showToast("Aguarde a Pokédex base terminar de carregar.");
    return;
  }

  const candidates = getTimelineSpeciesCandidates();
  if (!candidates.length) {
    showToast("Nenhuma espécie encontrada para catalogar.");
    return;
  }

  setTimelineLoading(true, "Preparando catalogação...", 4);

  try {
    const forms = [];
    const sourceKey = state.timeline.generation;
    let failed = 0;

    for (let index = 0; index < candidates.length; index += TIMELINE_BATCH_SIZE) {
      const batch = candidates.slice(index, index + TIMELINE_BATCH_SIZE);
      const loaded = await Promise.all(
        batch.map(async (pokemon) => {
          try {
            return await getTimelineFormsForSpecies(pokemon);
          } catch (error) {
            console.warn("Falha ao catalogar formas.", pokemon.id, error);
            failed += 1;
            return [];
          }
        }),
      );

      forms.push(...loaded.flat());
      const done = Math.min(index + batch.length, candidates.length);
      const percent = 8 + Math.round((done / candidates.length) * 88);
      updateTimelineProgress(percent, `Catalogando espécies ${done}/${candidates.length}`);
    }

    timelineFormsCache.set(sourceKey, {
      sourceKey,
      savedAt: Date.now(),
      speciesIds: candidates.map((pokemon) => pokemon.id),
      forms: uniqueTimelineForms(forms),
    });
    writeTimelineFormsCache();
    renderTimeline();

    const message = failed
      ? `Timeline catalogada com ${forms.length} formas; ${failed} espécies falharam.`
      : `Timeline catalogada com ${forms.length} formas alternativas.`;
    showToast(message);
  } catch (error) {
    console.error(error);
    showToast("Não consegui catalogar as formas agora.");
  } finally {
    setTimelineLoading(false);
  }
}

function getTimelineSpeciesCandidates() {
  const generation = GENERATIONS.find((entry) => entry.key === state.timeline.generation) ?? GENERATIONS[0];
  const [start, end] = generation.range;
  return state.allPokemon.filter((pokemon) => pokemon.id >= start && pokemon.id <= end);
}

async function getTimelineFormsForSpecies(pokemon) {
  const species = await fetchJson(`${API_BASE}/pokemon-species/${pokemon.id}`);
  const speciesGenerationKey = generationKeyFromApiName(species.generation?.name) ?? getGenerationKeyForId(pokemon.id);
  const varieties = Array.isArray(species.varieties) ? species.varieties : [];

  return varieties
    .filter((variety) => !variety.is_default)
    .map((variety) => {
      const formName = variety.pokemon?.name ?? "";
      const formId = extractId(variety.pokemon?.url);
      const category = classifyForm(formName, false);
      const introGenerationKey = inferFormIntroGeneration(formName, speciesGenerationKey, category.key);
      return {
        id: formId,
        speciesId: pokemon.id,
        speciesName: species.name ?? pokemon.name,
        formName,
        categoryKey: category.key,
        categoryLabel: category.label,
        categoryNote: category.note,
        speciesGenerationKey,
        speciesGenerationLabel: getGenerationLabelForKey(speciesGenerationKey),
        introGenerationKey,
        introGenerationLabel: getGenerationLabelForKey(introGenerationKey),
        sprite: officialSpriteForId(formId),
        fallbackSprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${formId}.png`,
      };
    })
    .filter((form) => form.id && form.formName);
}

function inferFormIntroGeneration(name, speciesGenerationKey, categoryKey) {
  const normalized = name.toLowerCase();
  if (categoryKey === "mega" || normalized.includes("-primal")) return "6";
  if (categoryKey === "gigantamax" || normalized.includes("-gmax")) return "8";
  if (normalized.includes("-alola")) return "7";
  if (normalized.includes("-galar") || normalized.includes("-hisui")) return "8";
  if (normalized.includes("-paldea")) return "9";
  if (normalized.includes("-totem") || normalized.includes("-battle-bond") || normalized.includes("-ash")) return "7";
  if (normalized.includes("-crowned") || normalized.includes("-eternamax")) return "8";
  if (normalized.includes("-starter") || normalized.includes("-artisan")) return "9";
  return speciesGenerationKey ?? "all";
}

function getVisibleTimelineForms() {
  return getTimelineForms()
    .filter((form) => state.timeline.generation === "all" || form.speciesGenerationKey === state.timeline.generation)
    .filter((form) => state.timeline.category === "all" || form.categoryKey === state.timeline.category)
    .sort(
      (a, b) =>
        Number(a.introGenerationKey) - Number(b.introGenerationKey) ||
        a.categoryKey.localeCompare(b.categoryKey) ||
        a.speciesId - b.speciesId ||
        a.id - b.id,
    );
}

function getTimelineForms() {
  return uniqueTimelineForms(Array.from(timelineFormsCache.values()).flatMap((entry) => entry.forms ?? []));
}

function uniqueTimelineForms(forms) {
  const byId = new Map();
  forms.forEach((form) => {
    if (form?.id) byId.set(Number(form.id), { ...form, id: Number(form.id), speciesId: Number(form.speciesId) });
  });
  return Array.from(byId.values());
}

function getTimelineScannedSpeciesCount() {
  const speciesIds = new Set();
  timelineFormsCache.forEach((entry) => {
    (entry.speciesIds ?? []).forEach((id) => speciesIds.add(Number(id)));
  });
  return speciesIds.size;
}

function countSpeciesForGeneration(generationKey) {
  const generation = GENERATIONS.find((entry) => entry.key === generationKey);
  if (!generation || generation.key === "all") return state.allPokemon.length;
  const [start, end] = generation.range;
  return state.allPokemon.filter((pokemon) => pokemon.id >= start && pokemon.id <= end).length || end - start + 1;
}

function setTimelineLoading(isLoading, message = "Catalogando formas...", percent = 0) {
  state.timeline.isLoading = isLoading;
  elements.timelineLoadingProgress.hidden = !isLoading;
  elements.scanTimelineForms.disabled = isLoading;
  elements.timelineGenerationSelect.disabled = isLoading;
  elements.timelineCategorySelect.disabled = isLoading;
  elements.timelineGoPokedex.disabled = isLoading;

  if (isLoading) {
    updateTimelineProgress(percent, message);
  }
}

function updateTimelineProgress(percent, text) {
  elements.timelineProgressBar.style.width = `${percent}%`;
  elements.timelineProgressText.textContent = text;
}

function restoreTimelineFormsCache() {
  try {
    const raw = localStorage.getItem(TIMELINE_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    Object.entries(parsed).forEach(([key, value]) => {
      if (!Array.isArray(value.forms)) return;
      timelineFormsCache.set(key, {
        sourceKey: key,
        savedAt: Number(value.savedAt) || 0,
        speciesIds: Array.isArray(value.speciesIds) ? value.speciesIds.map(Number).filter(Boolean) : [],
        forms: uniqueTimelineForms(value.forms),
      });
    });
  } catch (error) {
    console.warn("Cache de timeline indisponível.", error);
  }
}

function writeTimelineFormsCache() {
  const serializable = {};
  timelineFormsCache.forEach((entry, key) => {
    serializable[key] = {
      savedAt: entry.savedAt,
      speciesIds: entry.speciesIds,
      forms: entry.forms,
    };
  });
  localStorage.setItem(TIMELINE_CACHE_KEY, JSON.stringify(serializable));
}

function saveCurrentTeam() {
  if (!state.team.length) {
    showToast("Adicione pelo menos um Pokémon antes de salvar.");
    return;
  }

  const timestamp = new Date();
  const name =
    state.teamName ||
    `Time ${timestamp.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ${timestamp.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  const savedTeam = {
    id: window.crypto?.randomUUID?.() ?? `team-${Date.now()}`,
    name,
    pokemonIds: state.team.map((pokemon) => pokemon.id),
    pokemon: state.team.map(compactTeamPokemon),
    createdAt: Date.now(),
  };

  state.teamName = name;
  state.savedTeams = [savedTeam, ...state.savedTeams].slice(0, 20);
  writeSavedTeams();
  renderTeamBuilder();
  showToast(`${name} salvo localmente.`);
}

function compactTeamPokemon(pokemon) {
  return {
    id: pokemon.id,
    speciesId: pokemon.speciesId ?? pokemon.id,
    name: pokemon.name,
    types: pokemon.types,
    number: pokemon.number,
    generationLabel: pokemon.generationLabel,
    sprite: pokemon.sprite,
    fallbackSprite: pokemon.fallbackSprite,
  };
}

function renderSavedTeams() {
  elements.savedTeamCount.textContent = state.savedTeams.length.toLocaleString("pt-BR");

  if (!state.savedTeams.length) {
    elements.savedTeams.replaceChildren(createMutedMessage("Times salvos ficam neste navegador."));
    return;
  }

  elements.savedTeams.replaceChildren(
    ...state.savedTeams.map((savedTeam) => {
      const row = document.createElement("div");
      row.className = "saved-team-row";

      const loadButton = document.createElement("button");
      loadButton.className = "saved-team-load";
      loadButton.type = "button";

      const title = document.createElement("strong");
      title.textContent = savedTeam.name;

      const summary = document.createElement("span");
      summary.textContent = savedTeam.pokemon.map((pokemon) => formatName(findPokemonById(pokemon.id)?.name ?? pokemon.name)).join(", ");

      loadButton.replaceChildren(title, summary);
      loadButton.addEventListener("click", () => loadSavedTeam(savedTeam.id));

      const deleteButton = document.createElement("button");
      deleteButton.className = "mini-icon-button";
      deleteButton.type = "button";
      deleteButton.title = `Excluir ${savedTeam.name}`;
      deleteButton.setAttribute("aria-label", `Excluir ${savedTeam.name}`);
      deleteButton.innerHTML = `
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
        </svg>
      `;
      deleteButton.addEventListener("click", () => deleteSavedTeam(savedTeam.id));

      row.replaceChildren(loadButton, deleteButton);
      return row;
    }),
  );
}

function loadSavedTeam(id) {
  const savedTeam = state.savedTeams.find((team) => team.id === id);
  if (!savedTeam) return;

  const loadedTeam = savedTeam.pokemon.map((pokemon) => findPokemonById(pokemon.id) ?? pokemon).filter(Boolean);
  state.team = loadedTeam.slice(0, TEAM_SIZE);
  state.teamName = savedTeam.name;
  setActiveSection("team");
  renderTeamBuilder();

  if (loadedTeam.length !== savedTeam.pokemon.length) {
    showToast("Carreguei o que está disponível no cache atual.");
  } else {
    showToast(`${savedTeam.name} carregado.`);
  }
}

function deleteSavedTeam(id) {
  state.savedTeams = state.savedTeams.filter((team) => team.id !== id);
  writeSavedTeams();
  renderSavedTeams();
  showToast("Time salvo excluído.");
}

function readSavedTeams() {
  try {
    const raw = localStorage.getItem(SAVED_TEAMS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((team) => team?.id && Array.isArray(team.pokemonIds))
      .map((team) => {
        const pokemonIds = team.pokemonIds.map(Number).filter(Boolean).slice(0, TEAM_SIZE);
        const pokemon = Array.isArray(team.pokemon)
          ? team.pokemon.map(normalizeSavedPokemon).filter(Boolean).slice(0, TEAM_SIZE)
          : pokemonIds.map(createSavedPokemonPlaceholder);

        return {
          id: String(team.id),
          name: String(team.name || "Time salvo").slice(0, 36),
          pokemonIds,
          pokemon,
          createdAt: Number(team.createdAt) || Date.now(),
        };
      });
  } catch (error) {
    console.warn("Times salvos indisponíveis.", error);
    return [];
  }
}

function normalizeSavedPokemon(pokemon) {
  const id = Number(pokemon?.id);
  if (!id) return null;
  const speciesId = Number(pokemon.speciesId) || id;
  const name = String(pokemon.name || `#${id}`);
  const types = Array.isArray(pokemon.types) ? pokemon.types.filter((type) => TYPE_KEYS.includes(type)) : [];

  return {
    id,
    speciesId,
    name,
    types,
    number: String(pokemon.number || speciesId).padStart(4, "0"),
    generationLabel: pokemon.generationLabel || getGenerationLabel(speciesId),
    sprite: pokemon.sprite || officialSpriteForId(id),
    fallbackSprite: pokemon.fallbackSprite || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
  };
}

function createSavedPokemonPlaceholder(id) {
  return {
    id,
    speciesId: id,
    name: `#${id}`,
    types: [],
    number: String(id).padStart(4, "0"),
    generationLabel: getGenerationLabel(id),
    sprite: officialSpriteForId(id),
    fallbackSprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,
  };
}

function writeSavedTeams() {
  localStorage.setItem(SAVED_TEAMS_KEY, JSON.stringify(state.savedTeams));
}

function findPokemonById(id) {
  return state.allPokemon.find((pokemon) => pokemon.id === Number(id)) ?? FALLBACK_POKEMON.find((pokemon) => pokemon.id === Number(id));
}

async function openPokemonDetail(id) {
  state.selectedPokemonId = id;
  state.currentDetailTeamPokemon = null;
  state.currentDetailComparePokemon = null;
  elements.detailOverlay.hidden = false;
  document.body.classList.add("has-detail");
  setDetailLoading(true);

  try {
    const detail = await getPokemonDetail(id);
    renderPokemonDetail(detail);
  } catch (error) {
    console.error(error);
    renderDetailError("Não consegui carregar a ficha detalhada pela PokéAPI agora.");
  }
}

function closeDetail() {
  elements.detailOverlay.hidden = true;
  document.body.classList.remove("has-detail");
}

function setDetailLoading(isLoading) {
  elements.detailLoading.hidden = !isLoading;
  elements.detailContent.hidden = isLoading;
  elements.detailError.hidden = true;
}

function renderDetailError(message) {
  elements.detailLoading.hidden = true;
  elements.detailContent.hidden = true;
  elements.detailError.hidden = false;
  elements.detailErrorMessage.textContent = message;
}

async function getPokemonDetail(id) {
  if (detailCache.has(id)) {
    return detailCache.get(id);
  }

  const pokemon = await fetchJson(`${API_BASE}/pokemon/${id}`);
  const species = await fetchJson(pokemon.species.url);
  const [evolution, damageRelations, varieties] = await Promise.all([
    fetchJson(species.evolution_chain.url),
    Promise.all(
      pokemon.types
        .sort((a, b) => a.slot - b.slot)
        .map(({ type }) => getTypeDamageRelations(type.name)),
    ),
    loadPokemonVarieties(species.varieties ?? [], pokemon),
  ]);

  const detail = buildPokemonDetail(pokemon, species, evolution, damageRelations, varieties);
  detailCache.set(id, detail);
  return detail;
}

async function fetchJson(url) {
  const response = await fetch(url);
  assertOk(response, url);
  return response.json();
}

async function getTypeDamageRelations(type) {
  if (typeDamageCache.has(type)) {
    return typeDamageCache.get(type);
  }

  const data = await fetchJson(`${API_BASE}/type/${type}`);
  typeDamageCache.set(type, data.damage_relations);
  return data.damage_relations;
}

async function loadPokemonVarieties(varieties, currentPokemon) {
  if (!Array.isArray(varieties) || !varieties.length) {
    return [buildFormSummary(currentPokemon, { is_default: true }, currentPokemon.id)];
  }

  const forms = await Promise.all(
    varieties.map(async (variety) => {
      try {
        const varietyId = extractId(variety.pokemon.url);
        const pokemon = varietyId === currentPokemon.id ? currentPokemon : await fetchJson(variety.pokemon.url);
        return buildFormSummary(pokemon, variety, currentPokemon.id);
      } catch (error) {
        console.warn("Forma alternativa indisponivel.", variety.pokemon?.name, error);
        return null;
      }
    }),
  );

  return forms.filter(Boolean).sort(sortPokemonForms);
}

function buildFormSummary(pokemon, variety, currentId) {
  const types = pokemon.types.sort((a, b) => a.slot - b.slot).map(({ type }) => type.name);
  const category = classifyForm(pokemon.name, variety.is_default);
  const officialSprite =
    pokemon.sprites?.other?.["official-artwork"]?.front_default ??
    pokemon.sprites?.front_default ??
    officialSpriteForId(pokemon.id);

  return {
    id: pokemon.id,
    name: pokemon.name,
    isDefault: Boolean(variety.is_default),
    isCurrent: pokemon.id === currentId,
    category: category.key,
    categoryLabel: category.label,
    categoryNote: category.note,
    types,
    statTotal: pokemon.stats.reduce((sum, stat) => sum + stat.base_stat, 0),
    sprite: officialSprite,
    fallbackSprite: pokemon.sprites?.front_default ?? officialSprite,
  };
}

function sortPokemonForms(a, b) {
  if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
  const categoryScore = formCategoryScore(a.category) - formCategoryScore(b.category);
  if (categoryScore !== 0) return categoryScore;
  return a.id - b.id;
}

function formCategoryScore(category) {
  const score = ["base", "regional", "mega", "gigantamax", "gender", "battle", "special"].indexOf(category);
  return score === -1 ? 99 : score;
}

function classifyForm(name, isDefault) {
  if (isDefault) {
    return { key: "base", label: FORM_CATEGORY_LABELS.base, note: "Forma padrao" };
  }

  const normalized = name.toLowerCase();
  const regionalKey = Object.keys(REGIONAL_FORM_LABELS).find((region) => normalized.includes(`-${region}`));
  if (regionalKey) {
    return { key: "regional", label: FORM_CATEGORY_LABELS.regional, note: REGIONAL_FORM_LABELS[regionalKey] };
  }

  if (normalized.includes("-mega")) {
    const note = normalized.endsWith("-mega-x") ? "Mega X" : normalized.endsWith("-mega-y") ? "Mega Y" : "Mega";
    return { key: "mega", label: FORM_CATEGORY_LABELS.mega, note };
  }

  if (normalized.includes("-gmax")) {
    return { key: "gigantamax", label: FORM_CATEGORY_LABELS.gigantamax, note: "Gigantamax" };
  }

  if (normalized.includes("-female")) {
    return { key: "gender", label: FORM_CATEGORY_LABELS.gender, note: "Feminina" };
  }

  if (normalized.includes("-male")) {
    return { key: "gender", label: FORM_CATEGORY_LABELS.gender, note: "Masculina" };
  }

  const battleMarkers = [
    "-totem",
    "-battle-bond",
    "-ash",
    "-crowned",
    "-eternamax",
    "-origin",
    "-therian",
    "-incarnate",
    "-zen",
    "-blade",
    "-school",
    "-complete",
  ];
  if (battleMarkers.some((marker) => normalized.includes(marker))) {
    return { key: "battle", label: FORM_CATEGORY_LABELS.battle, note: "Forma de batalha" };
  }

  return { key: "special", label: FORM_CATEGORY_LABELS.special, note: "Forma especial" };
}

function buildPokemonDetail(pokemon, species, evolution, damageRelations, varieties) {
  const types = pokemon.types.sort((a, b) => a.slot - b.slot).map(({ type }) => type.name);
  const stats = pokemon.stats.map(({ base_stat: value, stat }) => ({
    key: stat.name,
    label: STAT_LABELS[stat.name] ?? formatName(stat.name),
    value,
  }));
  const speciesId = Number(species.id) || extractId(pokemon.species?.url) || pokemon.id;
  const officialSprite =
    pokemon.sprites?.other?.["official-artwork"]?.front_default ??
    pokemon.sprites?.front_default ??
    officialSpriteForId(pokemon.id);
  const shinySprite =
    pokemon.sprites?.other?.["official-artwork"]?.front_shiny ??
    pokemon.sprites?.front_shiny ??
    officialSpriteForId(pokemon.id);
  const fallbackSprite = pokemon.sprites?.front_default ?? officialSprite;
  const generationLabel = formatSpeciesGeneration(species.generation?.name) ?? getGenerationLabel(speciesId);

  return {
    id: pokemon.id,
    speciesId,
    name: pokemon.name,
    number: String(speciesId).padStart(4, "0"),
    formNumber: pokemon.id !== speciesId ? String(pokemon.id).padStart(4, "0") : "",
    types,
    height: pokemon.height,
    weight: pokemon.weight,
    abilities: pokemon.abilities.map(({ ability, is_hidden: isHidden }) => ({
      name: ability.name,
      isHidden,
    })),
    officialSprite,
    shinySprite,
    fallbackSprite,
    stats,
    statTotal: stats.reduce((sum, stat) => sum + stat.value, 0),
    evolutionPaths: extractEvolutionPaths(evolution.chain),
    damageProfile: buildDamageProfile(damageRelations),
    movesByVersion: buildMovesByVersion(pokemon.moves),
    generation: species.generation?.name,
    generationLabel,
    varieties,
    teamPokemon: {
      id: pokemon.id,
      speciesId,
      name: pokemon.name,
      types,
      number: String(speciesId).padStart(4, "0"),
      generationLabel,
      sprite: officialSprite,
      fallbackSprite,
    },
  };
}

function renderPokemonDetail(detail) {
  setDetailLoading(false);
  state.currentDetailTeamPokemon = detail.teamPokemon;
  state.currentDetailComparePokemon = buildComparePokemon(detail);
  state.selectedPokemonId = detail.id;
  elements.detailTitle.textContent = formatName(detail.name);
  elements.detailNumber.textContent = detail.formNumber
    ? `#${detail.number} - Forma #${detail.formNumber} - ${detail.generationLabel}`
    : `#${detail.number} - ${detail.generationLabel}`;
  elements.officialSprite.src = detail.officialSprite;
  elements.officialSprite.alt = `${formatName(detail.name)} oficial`;
  elements.officialSprite.onerror = () => {
    elements.officialSprite.src = detail.fallbackSprite;
  };
  elements.shinySprite.src = detail.shinySprite;
  elements.shinySprite.alt = `${formatName(detail.name)} shiny`;
  elements.shinySprite.onerror = () => {
    elements.shinySprite.src = detail.fallbackSprite;
  };
  elements.detailHeight.textContent = `${(detail.height / 10).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })} m`;
  elements.detailWeight.textContent = `${(detail.weight / 10).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })} kg`;
  elements.detailAbilities.textContent = detail.abilities
    .map((ability) => `${formatName(ability.name)}${ability.isHidden ? " (oculta)" : ""}`)
    .join(", ");
  elements.detailTypeRow.replaceChildren(...detail.types.map(createTypeBadge));

  renderPokemonForms(detail);
  renderRadarChart(detail.stats);
  renderStatBars(detail.stats);
  elements.statTotal.textContent = `Total ${detail.statTotal}`;
  renderEvolutionChain(detail.evolutionPaths);
  renderDamageChart(detail.damageProfile);
  renderMovesSection(detail.movesByVersion);
  updateDetailTeamButton(detail.teamPokemon.id);
  updateDetailCompareButton(detail.id);
}

function renderPokemonForms(detail) {
  const forms = detail.varieties ?? [];
  const hasAlternativeForms = forms.some((form) => !form.isDefault);
  elements.formsSection.hidden = !hasAlternativeForms;

  if (!hasAlternativeForms) {
    elements.formsGrid.replaceChildren();
    elements.formsSummary.textContent = "";
    return;
  }

  elements.formsSummary.textContent = `${forms.length} formas catalogadas`;
  elements.formsGrid.replaceChildren(...forms.map(createFormCard));
}

function createFormCard(form) {
  const button = document.createElement("button");
  button.className = `form-card${form.isCurrent ? " is-current" : ""}`;
  button.type = "button";
  button.disabled = form.isCurrent;
  button.title = form.isCurrent ? `${formatName(form.name)} selecionado` : `Abrir ${formatName(form.name)}`;

  const image = document.createElement("img");
  image.src = form.sprite;
  image.alt = formatName(form.name);
  image.loading = "lazy";
  image.onerror = () => {
    image.src = form.fallbackSprite;
  };

  const body = document.createElement("span");
  body.className = "form-card-body";

  const title = document.createElement("strong");
  title.textContent = formatName(form.name);

  const meta = document.createElement("span");
  meta.className = "form-card-meta";
  meta.textContent = form.isCurrent
    ? `${form.categoryLabel} atual`
    : `${form.categoryLabel} - ${form.categoryNote}`;

  const typeRow = document.createElement("span");
  typeRow.className = "type-row";
  typeRow.replaceChildren(...form.types.map(createTypeBadge));

  const total = document.createElement("em");
  total.textContent = `BST ${form.statTotal}`;

  body.replaceChildren(title, meta, typeRow, total);
  button.replaceChildren(image, body);

  button.addEventListener("click", () => openPokemonDetail(form.id));
  return button;
}

function updateDetailTeamButton(id) {
  const isInTeam = state.team.some((pokemon) => pokemon.id === id);
  const isFull = state.team.length >= TEAM_SIZE;
  elements.detailAddToTeam.disabled = isInTeam || (!isInTeam && isFull);
  elements.detailAddToTeam.textContent = isInTeam ? "No time" : isFull ? "Time cheio" : "Adicionar ao time";
}

function updateDetailCompareButton(id) {
  const isInCompare = state.compare.some((pokemon) => pokemon.id === id);
  const isFull = state.compare.length >= COMPARE_SIZE;
  elements.detailAddToCompare.disabled = isInCompare || (!isInCompare && isFull);
  elements.detailAddToCompare.textContent = isInCompare ? "Comparando" : isFull ? "Comparação cheia" : "Comparar";
}

function renderRadarChart(stats) {
  const center = 120;
  const radius = 78;
  const maxStat = 255;
  const angleForIndex = (index) => -Math.PI / 2 + (index / stats.length) * Math.PI * 2;
  const pointFor = (index, statRadius) => {
    const angle = angleForIndex(index);
    return [center + Math.cos(angle) * statRadius, center + Math.sin(angle) * statRadius];
  };

  const grid = [0.25, 0.5, 0.75, 1]
    .map((scale) => `<polygon class="radar-grid" points="${stats.map((_, index) => pointFor(index, radius * scale).join(",")).join(" ")}" />`)
    .join("");
  const axes = stats
    .map((_, index) => {
      const [x, y] = pointFor(index, radius);
      return `<line class="radar-axis" x1="${center}" y1="${center}" x2="${x}" y2="${y}" />`;
    })
    .join("");
  const areaPoints = stats
    .map((stat, index) => pointFor(index, (Math.min(stat.value, maxStat) / maxStat) * radius).join(","))
    .join(" ");
  const dots = stats
    .map((stat, index) => {
      const [x, y] = pointFor(index, (Math.min(stat.value, maxStat) / maxStat) * radius);
      return `<circle class="radar-dot" cx="${x}" cy="${y}" r="4" />`;
    })
    .join("");
  const labels = stats
    .map((stat, index) => {
      const [x, y] = pointFor(index, radius + 26);
      return `<text class="radar-label" x="${x}" y="${y + 3}">${stat.label}</text>`;
    })
    .join("");

  elements.radarChart.innerHTML = `
    <svg viewBox="0 0 240 240" role="img" aria-label="Radar de base stats">
      ${grid}
      ${axes}
      <polygon class="radar-area" points="${areaPoints}" />
      ${dots}
      ${labels}
    </svg>
  `;
}

function renderStatBars(stats) {
  elements.statBars.replaceChildren(
    ...stats.map((stat) => {
      const row = document.createElement("div");
      row.className = "stat-row";

      const label = document.createElement("span");
      label.textContent = stat.label;

      const value = document.createElement("strong");
      value.textContent = stat.value;

      const track = document.createElement("div");
      track.className = "stat-track";
      track.style.setProperty("--stat-width", `${Math.min(100, (stat.value / 180) * 100)}%`);

      const fill = document.createElement("span");
      track.append(fill);
      row.replaceChildren(label, value, track);
      return row;
    }),
  );
}

function renderEvolutionChain(paths) {
  if (!paths.length) {
    elements.evolutionChain.textContent = "Sem cadeia de evolução disponível.";
    return;
  }

  elements.evolutionChain.replaceChildren(
    ...paths.map((path) => {
      const row = document.createElement("div");
      row.className = "evolution-path";

      path.forEach((stage, index) => {
        if (index > 0) {
          row.append(createEvolutionLink(stage.details));
        }
        row.append(createEvolutionStage(stage));
      });

      return row;
    }),
  );
}

function createEvolutionStage(stage) {
  const node = elements.evolutionTemplate.content.firstElementChild.cloneNode(true);
  const image = node.querySelector("img");
  image.src = officialSpriteForId(stage.id);
  image.alt = formatName(stage.name);
  node.querySelector("span").textContent = formatName(stage.name);
  return node;
}

function createEvolutionLink(details) {
  const link = document.createElement("span");
  link.className = "evolution-link";
  link.innerHTML = `
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  `;

  const label = document.createElement("span");
  label.textContent = formatEvolutionDetails(details);
  link.append(label);
  return link;
}

function renderDamageChart(profile) {
  const groups = [
    { title: "Fraquezas", items: profile.filter((entry) => entry.multiplier > 1) },
    { title: "Resistências", items: profile.filter((entry) => entry.multiplier > 0 && entry.multiplier < 1) },
    { title: "Imunidades", items: profile.filter((entry) => entry.multiplier === 0) },
    { title: "Neutro", items: profile.filter((entry) => entry.multiplier === 1) },
  ];

  elements.damageChart.replaceChildren(
    ...groups.map((group) => {
      const wrapper = document.createElement("div");
      wrapper.className = "damage-group";

      const title = document.createElement("h4");
      title.textContent = group.title;

      const row = document.createElement("div");
      row.className = "damage-row";

      if (group.items.length) {
        row.replaceChildren(...group.items.map(createDamageBadge));
      } else {
        const empty = document.createElement("span");
        empty.className = "summary";
        empty.textContent = "Nenhum";
        row.append(empty);
      }

      wrapper.replaceChildren(title, row);
      return wrapper;
    }),
  );
}

function createDamageBadge(entry) {
  const badge = document.createElement("span");
  badge.className = "damage-badge";
  badge.style.setProperty("--type-color", `var(--type-${entry.type})`);

  const label = document.createElement("span");
  label.textContent = TYPE_LABELS[entry.type] ?? entry.type;

  const multiplier = document.createElement("em");
  multiplier.textContent = formatMultiplier(entry.multiplier);

  badge.replaceChildren(label, multiplier);
  return badge;
}

function renderMovesSection(versions) {
  elements.moveVersionSelect.onchange = null;

  if (!versions.length) {
    elements.moveVersionSelect.replaceChildren();
    elements.movesTable.textContent = "Nenhum movimento disponível para este Pokémon.";
    return;
  }

  elements.moveVersionSelect.replaceChildren(
    ...versions.map((version) => {
      const option = document.createElement("option");
      option.value = version.key;
      option.textContent = `${version.label} (${version.moves.length})`;
      return option;
    }),
  );

  const defaultVersion = versions[versions.length - 1];
  elements.moveVersionSelect.value = defaultVersion.key;
  renderMovesTable(defaultVersion.moves);
  elements.moveVersionSelect.onchange = () => {
    const selected = versions.find((version) => version.key === elements.moveVersionSelect.value) ?? defaultVersion;
    renderMovesTable(selected.moves);
  };
}

function renderMovesTable(moves) {
  if (!moves.length) {
    elements.movesTable.textContent = "Nenhum movimento listado nesta versão.";
    return;
  }

  const rows = moves
    .map(
      (move) => `
        <tr>
          <td>${escapeHtml(formatName(move.name))}</td>
          <td>${escapeHtml(move.method)}</td>
          <td>${escapeHtml(move.level)}</td>
        </tr>
      `,
    )
    .join("");

  elements.movesTable.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Movimento</th>
          <th>Método</th>
          <th>Nível</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function extractEvolutionPaths(chain) {
  const paths = [];

  function visit(node, currentPath) {
    const stage = {
      id: extractId(node.species.url),
      name: node.species.name,
      details: node.evolution_details ?? [],
    };
    const nextPath = [...currentPath, stage];

    if (!node.evolves_to.length) {
      paths.push(nextPath);
      return;
    }

    node.evolves_to.forEach((child) => visit(child, nextPath));
  }

  visit(chain, []);
  return paths;
}

function formatEvolutionDetails(details) {
  const detail = details?.[0];
  if (!detail) {
    return "base";
  }

  const pieces = [EVOLUTION_TRIGGER_LABELS[detail.trigger?.name] ?? formatName(detail.trigger?.name ?? "especial")];
  if (detail.min_level) pieces.push(`Nv. ${detail.min_level}`);
  if (detail.item) pieces.push(formatName(detail.item.name));
  if (detail.held_item) pieces.push(`segura ${formatName(detail.held_item.name)}`);
  if (detail.known_move) pieces.push(formatName(detail.known_move.name));
  if (detail.known_move_type) pieces.push(TYPE_LABELS[detail.known_move_type.name] ?? formatName(detail.known_move_type.name));
  if (detail.min_happiness) pieces.push(`amizade ${detail.min_happiness}`);
  if (detail.min_beauty) pieces.push(`beleza ${detail.min_beauty}`);
  if (detail.min_affection) pieces.push(`afeição ${detail.min_affection}`);
  if (detail.time_of_day) pieces.push(detail.time_of_day);
  if (detail.location) pieces.push(formatName(detail.location.name));
  if (detail.needs_overworld_rain) pieces.push("chuva");
  if (detail.turn_upside_down) pieces.push("invertido");
  return pieces.join(" • ");
}

function buildDamageProfile(damageRelations) {
  const multipliers = Object.fromEntries(TYPE_KEYS.map((type) => [type, 1]));

  damageRelations.forEach((relations) => {
    relations.no_damage_from.forEach(({ name }) => {
      multipliers[name] = 0;
    });
    relations.half_damage_from.forEach(({ name }) => {
      multipliers[name] *= 0.5;
    });
    relations.double_damage_from.forEach(({ name }) => {
      multipliers[name] *= 2;
    });
  });

  return TYPE_KEYS.map((type) => ({ type, multiplier: multipliers[type] }))
    .filter((entry) => entry.multiplier !== undefined)
    .sort((a, b) => b.multiplier - a.multiplier || TYPE_LABELS[a.type].localeCompare(TYPE_LABELS[b.type], "pt-BR"));
}

function buildMovesByVersion(moves) {
  const versions = new Map();

  moves.forEach(({ move, version_group_details: details }) => {
    details.forEach((detail) => {
      const key = detail.version_group.name;
      if (!versions.has(key)) {
        versions.set(key, {
          key,
          label: formatVersionGroup(key),
          moves: [],
        });
      }

      versions.get(key).moves.push({
        name: move.name,
        method: METHOD_LABELS[detail.move_learn_method.name] ?? formatName(detail.move_learn_method.name),
        level: detail.level_learned_at ? `Lv. ${detail.level_learned_at}` : "-",
        methodKey: detail.move_learn_method.name,
        sortLevel: detail.level_learned_at || 999,
      });
    });
  });

  return Array.from(versions.values())
    .map((version) => ({
      ...version,
      moves: version.moves.sort((a, b) => {
        const methodScore = methodOrder(a.methodKey) - methodOrder(b.methodKey);
        if (methodScore !== 0) return methodScore;
        if (a.sortLevel !== b.sortLevel) return a.sortLevel - b.sortLevel;
        return a.name.localeCompare(b.name);
      }),
    }))
    .sort((a, b) => versionOrder(a.key) - versionOrder(b.key));
}

function methodOrder(method) {
  return ["level-up", "machine", "tutor", "egg"].indexOf(method) === -1
    ? 5
    : ["level-up", "machine", "tutor", "egg"].indexOf(method);
}

function versionOrder(key) {
  const index = VERSION_GROUP_ORDER.indexOf(key);
  return index === -1 ? 999 : index;
}

function formatVersionGroup(key) {
  return key
    .split("-")
    .map((part) => (part.length === 1 ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1)))
    .join(" / ")
    .replace("And", "&");
}

function formatMultiplier(multiplier) {
  if (multiplier === 0) return "x0";
  if (multiplier === 0.25) return "x0.25";
  if (multiplier === 0.5) return "x0.5";
  if (multiplier === 1) return "x1";
  if (multiplier === 2) return "x2";
  if (multiplier === 4) return "x4";
  return `x${multiplier}`;
}

function officialSpriteForId(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function createTypeBadge(type) {
  const badge = document.createElement("span");
  badge.className = "type-badge";
  badge.textContent = TYPE_LABELS[type] ?? type;
  badge.style.setProperty("--type-color", `var(--type-${type})`);
  return badge;
}

function updateSummary() {
  const total = state.allPokemon.length;
  const filtered = state.filteredPokemon.length;
  const pieces = [`${filtered.toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")} Pokémon`];

  if (state.type !== "all") {
    pieces.push(`tipo ${TYPE_LABELS[state.type]}`);
  }

  if (state.generation !== "all") {
    const generation = GENERATIONS.find((entry) => entry.key === state.generation);
    pieces.push(generation.label);
  }

  if (state.gameFilter !== "all") {
    pieces.push(getGameFilterByKey(state.gameFilter).label);
  }

  if (state.query) {
    pieces.push(`busca "${state.query}"`);
  }

  elements.resultSummary.textContent = `${pieces.join(" • ")}.`;
}

function updateViewMode() {
  elements.pokemonGrid.classList.toggle("is-list", state.view === "list");
  elements.viewButtons.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.view === state.view);
  });
}

function enrichPokemon(pokemon) {
  return {
    ...pokemon,
    number: String(pokemon.id).padStart(4, "0"),
    generationLabel: getGenerationLabel(pokemon.id),
    sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokemon.id}.png`,
    fallbackSprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`,
  };
}

function getGenerationLabel(id) {
  const generation = GENERATIONS.find((entry) => entry.key !== "all" && id >= entry.range[0] && id <= entry.range[1]);
  return generation?.label ?? "Gen ?";
}

function getGenerationKeyForId(id) {
  const generation = GENERATIONS.find((entry) => entry.key !== "all" && id >= entry.range[0] && id <= entry.range[1]);
  return generation?.key ?? "all";
}

function getGenerationLabelForKey(key) {
  const generation = GENERATIONS.find((entry) => entry.key === key);
  return generation?.label ?? "Gen ?";
}

function generationKeyFromApiName(generationName) {
  if (!generationName) return null;
  const roman = generationName.split("-").pop()?.toLowerCase();
  return roman ? GENERATION_ROMAN_TO_KEY[roman] ?? null : null;
}

function formatSpeciesGeneration(generationName) {
  if (!generationName) return null;
  const roman = generationName.split("-").pop()?.toUpperCase();
  return roman ? `Gen ${roman}` : null;
}

function formatName(name) {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function extractId(url) {
  const match = String(url ?? "").match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : 0;
}

function assertOk(response, label) {
  if (!response.ok) {
    throw new Error(`Falha ao carregar ${label}: ${response.status}`);
  }
}

function updateProgress(percent, text) {
  elements.progressBar.style.width = `${percent}%`;
  elements.progressText.textContent = text;
}

function setLoading(isLoading, message = "Carregando...", percent = 0) {
  state.isLoading = isLoading;
  elements.refreshData.disabled = isLoading;
  elements.loadingProgress.hidden = !isLoading;
  if (isLoading) {
    updateProgress(percent, message);
  }
}

function setCacheStatus(kind, label) {
  elements.cacheStatus.classList.remove("is-live", "is-loading", "is-error");
  if (kind) {
    elements.cacheStatus.classList.add(`is-${kind}`);
  }
  elements.cacheStatus.lastChild.textContent = ` ${label}`;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 3200);
}

function formatRelativeTime(savedAt) {
  const minutes = Math.max(1, Math.round((Date.now() - savedAt) / 60000));
  if (minutes < 60) {
    return `${minutes} min atrás`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours} h atrás`;
  }
  return `${Math.round(hours / 24)} d atrás`;
}

async function readPokemonCache() {
  try {
    const db = await openDb();
    const [meta, pokemon] = await Promise.all([getFromStore(db, STORE_META, "dataset"), getAllFromStore(db, STORE_POKEMON)]);
    db.close();

    if (meta?.version === CACHE_VERSION && pokemon.length) {
      return {
        savedAt: meta.savedAt,
        pokemon: pokemon.sort((a, b) => a.id - b.id).map(enrichPokemon),
      };
    }
  } catch (error) {
    console.warn("IndexedDB indisponível, tentando localStorage.", error);
  }

  const rawCache = localStorage.getItem("pokedex-explorer-cache");
  if (!rawCache) {
    return null;
  }

  const parsed = JSON.parse(rawCache);
  if (parsed.version !== CACHE_VERSION || !Array.isArray(parsed.pokemon)) {
    return null;
  }

  return {
    savedAt: parsed.savedAt,
    pokemon: parsed.pokemon.map(enrichPokemon),
  };
}

async function writePokemonCache(pokemon) {
  const compactPokemon = pokemon.map(({ id, name, types }) => ({ id, name, types }));
  const meta = {
    key: "dataset",
    version: CACHE_VERSION,
    savedAt: Date.now(),
    count: compactPokemon.length,
  };

  try {
    const db = await openDb();
    await replaceStoreContent(db, compactPokemon, meta);
    db.close();
    return;
  } catch (error) {
    console.warn("IndexedDB indisponível, usando localStorage.", error);
  }

  localStorage.setItem(
    "pokedex-explorer-cache",
    JSON.stringify({
      version: CACHE_VERSION,
      savedAt: meta.savedAt,
      pokemon: compactPokemon,
    }),
  );
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, CACHE_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_POKEMON)) {
        db.createObjectStore(STORE_POKEMON, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getFromStore(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAllFromStore(db, storeName) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

function replaceStoreContent(db, pokemon, meta) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_POKEMON, STORE_META], "readwrite");
    const pokemonStore = transaction.objectStore(STORE_POKEMON);
    const metaStore = transaction.objectStore(STORE_META);

    pokemonStore.clear();
    metaStore.put(meta);
    pokemon.forEach((entry) => pokemonStore.put(entry));

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
