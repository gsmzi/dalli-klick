import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { bilderList } from "virtual:bilder-list";
import Finale from "./Finale.jsx";
import PhoneRemote from "./PhoneRemote.jsx";
import TvWaiting from "./TvWaiting.jsx";
import TvQr from "./TvQr.jsx";
import { disconnectTv, startPhoneLink, useTvLink } from "./tvLink.js";
import { useTvReceiver, useTvSender } from "./tvSync.js";
import { useCompact, usePortrait, enterMobileFullscreen, useWakeLock, isTvBrowser } from "./mobile.js";
import { unlockAudio, playStep, playSolve, playAward, playFinale } from "./sounds.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Dictionary mapping image names to German solution terms
const GERMAN_IMAGE_TRANSLATIONS = {
  acoustic_guitar: "Akustikgitarre",
  acropolis_athens: "Akropolis (Athen)",
  african_elephant: "Afrikanischer Elefant",
  airplane: "Flugzeug",
  alarm_clock: "Wecker",
  astronaut_space: "Astronaut im Weltall",
  aurora: "Polarlichter (Aurora)",
  balloons: "Heißluftballons über dem See",
  banana_bunch: "Bananen",
  bengal_tiger: "Königstiger (Bengal-Tiger)",
  big_ben: "Big Ben (London)",
  birthday_cake: "Geburtstagstorte",
  blue_bicycle: "Blaues Fahrrad",
  brandenburg_gate: "Brandenburger Tor (Berlin)",
  brick_house: "Backsteinhaus",
  butterfly: "Schmetterling",
  cable_car: "Seilbahn",
  cactus: "Kaktus",
  camel: "Kamel",
  car: "Roter Sportwagen",
  castle: "Burg (auf einem Hügel)",
  chameleon: "Chamäleon",
  chess_board: "Schachbrett",
  christ_redeemer: "Christusstatue (Rio de Janeiro)",
  coffee_mug: "Kaffeetasse",
  cologne_cathedral: "Kölner Dom",
  coral: "Korallenriff",
  croissant: "Croissant",
  cruise_ship: "Kreuzfahrtschiff",
  cute_snowman: "Schneemann",
  dog: "Hund am Strand",
  dolphin: "Delfin",
  donut: "Donut",
  dragon: "Drache",
  eagle: "Adler",
  eiffel: "Eiffelturm (Paris)",
  emperor_penguin: "Kaiserpinguin",
  excavator: "Bagger",
  ferris_wheel: "Riesenrad",
  fire_engine: "Feuerwehrauto",
  flamingo: "Flamingo",
  fluffy_rabbit: "Flauschiger Hase",
  fly_agaric: "Fliegenpilz",
  fresh_strawberry: "Frische Erdbeere",
  giant_panda: "Großer Panda (Riesenpanda)",
  giraffe: "Giraffe",
  giza_pyramids: "Pyramiden von Gizeh",
  golden_gate: "Golden Gate Bridge (San Francisco)",
  golden_retriever: "Golden Retriever",
  grand_piano: "Konzertflügel",
  great_wall: "Chinesische Mauer",
  hamburger: "Hamburger",
  havana: "Havanna (Oldtimer Kuba)",
  hedgehog: "Igel",
  hippo: "Nilpferd (Flusspferd)",
  hourglass: "Sanduhr",
  ice_cream_cone: "Eiswaffel",
  igloo: "Iglu",
  jellyfish: "Qualle",
  kangaroo: "Känguru",
  kitten: "Kätzchen",
  koala: "Koala",
  ladybug: "Marienkäfer",
  lavender_balloon: "Heißluftballon über Lavendelfeld",
  library: "Bibliothek",
  lighthouse_cliff: "Leuchtturm an der Steilküste",
  lion: "Löwe",
  machu_picchu: "Machu Picchu (Peru)",
  meerkat: "Erdmännchen",
  moon: "Mondlandung (Astronaut auf dem Mond)",
  mount_fuji: "Mount Fuji (Japan)",
  oak_tree: "Eichenbaum",
  oasis: "Wüstenoase",
  octopus: "Krake (Oktopus)",
  open_book: "Aufgeschlagenes Buch",
  peacock: "Pfau",
  pineapple: "Ananas",
  pizza: "Pizza",
  polar_bear: "Eisbär",
  pretzel: "Brezel",
  red_apple: "Roter Apfel",
  red_fox: "Rotfuchs",
  red_squirrel: "Eichhörnchen",
  rescue_helicopter: "Rettungshubschrauber",
  roller_coaster: "Achterbahn",
  rome_colosseum: "Kolosseum (Rom)",
  sailboat: "Segelboot",
  school_bus: "Schulbus",
  scooter: "Motorroller",
  sea_turtle: "Meeresschildkröte",
  soccer_ball: "Fußball",
  space_rocket: "Weltraumrakete",
  statue_liberty: "Freiheitsstatue (New York)",
  steam_locomotive: "Dampflokomotive",
  stonehenge: "Stonehenge",
  swan: "Schwan",
  sydney_opera: "Opernhaus Sydney",
  tabby_cat: "Getigerte Katze",
  taj_mahal: "Taj Mahal",
  tall_ship: "Historisches Segelschiff",
  tent_camping: "Zelt (Camping)",
  toucan: "Tukan",
  tower_bridge: "Tower Bridge (London)",
  tower_pisa: "Schiefer Turm von Pisa",
  tractor: "Traktor",
  train: "Zug / Eisenbahn",
  trumpet: "Trompete",
  umbrella: "Regenschirm",
  venice_gondola: "Venedig (Gondel)",
  village: "Bergdorf im Winter",
  vintage_camera: "Fotoapparat (Kamera)",
  violin: "Geige (Violine)",
  volcano: "Vulkan",
  waterfall: "Wasserfall",
  watermelon: "Wassermelone",
  windmill: "Windmühle",
  wise_owl: "Eule",
  yellow_car: "Gelber Sportwagen",
  yellow_sunflower: "Sonnenblume",
  zebra: "Zebra",
};

const GERMAN_WORD_TRANSLATIONS = {
  guitar: "Gitarre",
  acoustic: "Akustik",
  airplane: "Flugzeug",
  plane: "Flugzeug",
  alarm: "Wecker",
  clock: "Uhr",
  bicycle: "Fahrrad",
  bike: "Fahrrad",
  house: "Haus",
  brick: "Backstein",
  coffee: "Kaffee",
  mug: "Tasse",
  cup: "Tasse",
  balloons: "Luftballons",
  balloon: "Ballon",
  butterfly: "Schmetterling",
  car: "Auto",
  castle: "Schloss",
  palace: "Palast",
  dog: "Hund",
  puppy: "Welpe",
  cat: "Katze",
  kitten: "Kätzchen",
  dragon: "Drache",
  eagle: "Adler",
  bird: "Vogel",
  ocean: "Ozean",
  sea: "Meer",
  island: "Insel",
  beach: "Strand",
  sunrise: "Sonnenaufgang",
  sunset: "Sonnenuntergang",
  city: "Stadt",
  skyline: "Skyline",
  pyramid: "Pyramide",
  pyramids: "Pyramiden",
  bridge: "Brücke",
  wall: "Mauer",
  lavender: "Lavendel",
  library: "Bibliothek",
  lighthouse: "Leuchtturm",
  cliff: "Klippe",
  moon: "Mond",
  sun: "Sonne",
  star: "Stern",
  space: "Weltall",
  squirrel: "Eichhörnchen",
  locomotive: "Lokomotive",
  train: "Zug",
  village: "Dorf",
  mountain: "Berg",
  mountains: "Berge",
  waterfall: "Wasserfall",
  owl: "Eule",
  rabbit: "Hase",
  bunny: "Häschen",
  tree: "Baum",
  forest: "Wald",
  book: "Buch",
  apple: "Apfel",
  soccer: "Fußball",
  football: "Fußball",
  ball: "Ball",
  sunflower: "Sonnenblume",
  flower: "Blume",
  flowers: "Blumen",
  panda: "Panda",
  penguin: "Pinguin",
  tiger: "Tiger",
  fox: "Fuchs",
  snowman: "Schneemann",
  strawberry: "Erdbeere",
  ship: "Schiff",
  helicopter: "Hubschrauber",
  truck: "LKW",
  engine: "Feuerwehr",
  gate: "Tor",
  tower: "Turm",
  acropolis: "Akropolis",
  cathedral: "Dom",
  cone: "Waffel",
  elephant: "Elefant",
  flamingo: "Flamingo",
  giraffe: "Giraffe",
  ice: "Eis",
  koala: "Koala",
  piano: "Klavier",
  pretzel: "Brezel",
  rocket: "Rakete",
  tractor: "Traktor",
  bear: "Bär",
  lion: "Löwe",
  polar: "Eis",
  cactus: "Kaktus",
  cruise: "Kreuzfahrt",
  dolphin: "Delfin",
  gondola: "Gondel",
  hamburger: "Hamburger",
  peacock: "Pfau",
  pineapple: "Ananas",
  scooter: "Motorroller",
  venice: "Venedig",
  windmill: "Windmühle",
  volcano: "Vulkan",
  birthday: "Geburtstag",
  board: "Brett",
  bus: "Bus",
  cake: "Torte",
  camera: "Kamera",
  chess: "Schach",
  croissant: "Croissant",
  donut: "Donut",
  ferris: "Riesenrad",
  hedgehog: "Igel",
  hippo: "Nilpferd",
  hourglass: "Sanduhr",
  jellyfish: "Qualle",
  kangaroo: "Känguru",
  ladybug: "Marienkäfer",
  school: "Schule",
  toucan: "Tukan",
  trumpet: "Trompete",
  turtle: "Schildkröte",
  umbrella: "Regenschirm",
  vintage: "Retro",
  violin: "Geige",
  watermelon: "Wassermelone",
  wheel: "Rad",
  zebra: "Zebra",
  agaric: "Pilz",
  camping: "Camping",
  excavator: "Bagger",
  sailboat: "Segelboot",
  tent: "Zelt",
  cable: "Seil",
  camel: "Kamel",
  meerkat: "Erdmännchen",
  octopus: "Krake",
  swan: "Schwan",
  banana: "Banane",
  bunch: "Staude",
  coaster: "Achterbahn",
  igloo: "Iglu",
  roller: "Achterbahn",
  red: "Rot",
  blue: "Blau",
  yellow: "Gelb",
  green: "Grün",
  white: "Weiß",
  black: "Schwarz",
  golden: "Gold",
  big: "Groß",
  small: "Klein",
};

// Helper to format image names cleanly in German
export function formatImageName(name) {
  if (!name) return "";
  let key = name.replace(/\.[^/.]+$/, "");
  key = key.replace(/_\d{10,}$/, "");
  key = key.replace(/^dalli_generated_/i, "");
  key = key.replace(/^dalli_/i, "");
  key = key.toLowerCase().trim();

  // Direct match in German translations
  if (GERMAN_IMAGE_TRANSLATIONS[key]) {
    return GERMAN_IMAGE_TRANSLATIONS[key];
  }

  // Tokenized word-level German mapping
  const words = key.split(/[_-]+/).filter(Boolean);
  if (words.length === 0) return name;

  const translatedWords = words.map((w) => {
    const lower = w.toLowerCase();
    if (GERMAN_WORD_TRANSLATIONS[lower]) {
      return GERMAN_WORD_TRANSLATIONS[lower];
    }
    return w.charAt(0).toUpperCase() + w.slice(1);
  });

  return translatedWords.join(" ");
}

const addRoundedRectPath = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

function makeRandomOrder(tileCount, seed = 1) {
  let s = seed >>> 0;
  const rnd = () => (s = (1664525 * s + 1013904223) >>> 0) / 2 ** 32;

  const arr = Array.from({ length: tileCount }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeSpiralOrder(tileN, direction = "outside-in", seed = 1) {
  const order = [];
  let top = 0;
  let bottom = tileN - 1;
  let left = 0;
  let right = tileN - 1;

  while (top <= bottom && left <= right) {
    for (let x = left; x <= right; x++) order.push(top * tileN + x);
    for (let y = top + 1; y <= bottom; y++) order.push(y * tileN + right);
    if (top < bottom) {
      for (let x = right - 1; x >= left; x--) order.push(bottom * tileN + x);
    }
    if (left < right) {
      for (let y = bottom - 1; y > top; y--) order.push(y * tileN + left);
    }
    top += 1;
    bottom -= 1;
    left += 1;
    right -= 1;
  }

  const baseOrder = direction === "inside-out" ? order.slice().reverse() : order;
  const rotation = baseOrder.length ? seed % baseOrder.length : 0;
  return baseOrder.slice(rotation).concat(baseOrder.slice(0, rotation));
}

function makeSegmentOrder(segments, seed = 1) {
  return makeRandomOrder(segments, seed);
}

function createRng(seed = 1) {
  let s = seed >>> 0;
  return () => (s = (1664525 * s + 1013904223) >>> 0) / 2 ** 32;
}

// Volle Punktzahl, solange höchstens der erste Schritt aufgedeckt ist; voll aufgedeckt gibt es 1 Punkt
function pointsForStep(stepIndex, stepsTotal, maxPoints = 20) {
  const t = clamp((stepIndex - 1) / Math.max(stepsTotal - 1, 1), 0, 1);
  const pts = Math.round(lerp(maxPoints, 1, t));
  return clamp(pts, 1, maxPoints);
}

const MAX_IMAGE_W = 3840;
const MAX_IMAGE_H = 2160;

// Team-Tasten: F, L, N, R und P sind Steuertasten und werden übersprungen
const TEAM_KEYS = ["A", "B", "C", "D", "E", "G", "H", "I"];
const TEAM_COLORS = {
  A: "#60a5fa",
  B: "#f87171",
  C: "#4ade80",
  D: "#facc15",
  E: "#c084fc",
  G: "#fb923c",
  H: "#2dd4bf",
  I: "#f472b6",
};

function makeTeam(key, name, score = 0) {
  return { key, name: name || `Team ${key}`, color: TEAM_COLORS[key] || "#94a3b8", score };
}

function nextFreeTeamKey(teams) {
  const used = new Set(teams.map((t) => t.key));
  return TEAM_KEYS.find((k) => !used.has(k)) || null;
}

// Teams aus gespeichertem Stand übernehmen (auch altes Format { name: "A", score })
function normalizeTeams(list) {
  const result = [];
  for (const t of list) {
    if (!t || typeof t !== "object") continue;
    const oldStyleKey = !t.key && typeof t.name === "string" && t.name.length === 1 ? t.name.toUpperCase() : null;
    let key = TEAM_KEYS.includes(t.key) ? t.key : TEAM_KEYS.includes(oldStyleKey) ? oldStyleKey : null;
    if (!key || result.some((r) => r.key === key)) key = nextFreeTeamKey(result);
    if (!key) break;
    const name = typeof t.name === "string" && t.name.trim() && !oldStyleKey ? t.name.trim().slice(0, 24) : null;
    result.push(makeTeam(key, name, Number(t.score) || 0));
  }
  return result;
}

const REVEAL_MODES = [
  {
    id: "GRID_RANDOM",
    label: "🔲 Zufälliges Raster",
    description: "Klassisches Dalli-Klick-Feeling: Kacheln ploppen an zufälligen Positionen auf.",
  },
  {
    id: "WEDGES_RADIAL",
    label: "🍰 Tortenstücke (Radial)",
    description: "Enthüllung kreisförmig wie bei einer Uhr oder Torte im Zufallsmuster.",
  },
  {
    id: "SPIRAL_GRID",
    label: "🌀 Spirale",
    description: "Kacheln decken das Bild spiralförmig von außen nach innen (oder umgekehrt) auf.",
  },
  {
    id: "ZOOM_OUT",
    label: "🔍 Zoom-out",
    description: "Startet stark vergrößert an einer zufälligen Stelle und zoomt Schritt für Schritt heraus.",
  },
  {
    id: "BLUR_ONLY",
    label: "🌫️ Nur Unschärfe",
    description: "Das ganze Bild ist von Anfang an zu sehen, aber grob verpixelt, und wird immer schärfer.",
  },
];

const ALL_REVEAL_MODE_IDS = REVEAL_MODES.map((m) => m.id);
const VALID_REVEAL_MODE_IDS = new Set(ALL_REVEAL_MODE_IDS);

function normalizeSelectedRevealModes(list) {
  if (!Array.isArray(list)) return [...ALL_REVEAL_MODE_IDS];
  const unique = new Set(list.filter((id) => VALID_REVEAL_MODE_IDS.has(id)));
  const ordered = ALL_REVEAL_MODE_IDS.filter((id) => unique.has(id));
  return ordered.length ? ordered : [...ALL_REVEAL_MODE_IDS];
}

function pickRandomRevealMode(modes, excludeMode = null) {
  const valid = normalizeSelectedRevealModes(modes);
  if (valid.length <= 1) return valid[0] || "GRID_RANDOM";
  const pool =
    excludeMode && valid.length >= 3
      ? valid.filter((id) => id !== excludeMode)
      : valid;
  return pool[Math.floor(Math.random() * pool.length)];
}

const headerBtn = {
  fontSize: "0.8rem",
  padding: "4px 9px",
  background: "#1e293b",
  borderColor: "rgba(255,255,255,0.15)",
  whiteSpace: "nowrap",
};

// Zum Abtippen am Fernseher, ohne https:// und Parameter
const pageAddress = (window.location.host + window.location.pathname).replace(/\/(index\.html)?$/, "");

const SYNC_CHANNEL = "dalliklick_sync_channel";
const STORAGE_KEY = "dalliklick_sync_state";

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Standardbilder in zufälliger Reihenfolge, damit sich die Abfolge nicht einprägt
function makeDefaultFiles() {
  return shuffleArray(
    (bilderList || []).map((name) => ({
      name,
      url: `./bilder/${name}`,
      isDefault: true,
    }))
  );
}

// Gespeicherten Spielstand (Punkte, Bildreihenfolge, Einstellungen) nach dem Neuladen wiederherstellen.
// Selbst hochgeladene Bilder überleben ein Neuladen nicht und werden verworfen.
function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return null;

    const available = new Set(bilderList || []);
    const savedFiles = Array.isArray(saved.files) ? saved.files : [];
    const files = savedFiles
      .filter((f) => f && f.isDefault && available.has(f.name))
      .map((f) => ({ name: f.name, url: `./bilder/${f.name}`, isDefault: true }));
    if (!files.length) return null;

    const currentName = savedFiles[saved.current]?.name;
    const currentIdx = files.findIndex((f) => f.name === currentName);
    const teams = Array.isArray(saved.teams) ? normalizeTeams(saved.teams) : null;

    return {
      ...saved,
      files,
      current: currentIdx >= 0 ? currentIdx : 0,
      stepIndex: currentIdx >= 0 ? saved.stepIndex : 0,
      lastAward: currentIdx >= 0 ? saved.lastAward ?? null : null,
      teams: teams && teams.length ? teams : null,
    };
  } catch {
    return null;
  }
}

const pick = (saved, key, type, fallback) =>
  saved && typeof saved[key] === type ? saved[key] : fallback;

export default function App() {
  const role = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("role") : null;
  const isControllerWindow = role === "controller";
  // Fernseher: zeigt nur an, was das Handy schickt. "?role=main" erzwingt dort die normale Ansicht
  const isTv = role === "tv" || (!role && isTvBrowser);

  const canvasRef = useRef(null);
  const offscreenRef = useRef(null);
  const fileInputRef = useRef(null);
  const startScreenFileInputRef = useRef(null);
  const channelRef = useRef(null);
  const childWindowRef = useRef(null);

  const defaultImagesCount = (bilderList || []).length;

  // Nur das Hauptfenster stellt den Spielstand wieder her; die Konsole holt ihn sich per Sync
  const [saved] = useState(() => (isControllerWindow || isTv ? null : loadSavedState()));

  const [files, setFiles] = useState(() => saved?.files || makeDefaultFiles());

  const [current, setCurrent] = useState(() => pick(saved, "current", "number", 0));
  const [img, setImg] = useState(null);
  const [isGameActive, setIsGameActive] = useState(false);
  const [hasStartedBefore, setHasStartedBefore] = useState(() => pick(saved, "hasStartedBefore", "boolean", false));
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showSolutionModal, setShowSolutionModal] = useState(false);
  const smallScreen = useCompact();
  const compact = smallScreen && !isTv;
  const portrait = usePortrait();
  const [showHelp, setShowHelp] = useState(!compact);
  const [showTvHelp, setShowTvHelp] = useState(false);
  const [showGameMenu, setShowGameMenu] = useState(false);
  const [showThumbs, setShowThumbs] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [autoPaused, setAutoPaused] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [syncStatus, setSyncStatus] = useState("connected");
  const tv = useTvLink();
  const tvConnected = !isTv && (tv.status === "connected" || tv.status === "lost");

  const [teams, setTeams] = useState(
    () =>
      saved?.teams || [makeTeam("A"), makeTeam("B")]
  );

  // settings
  const [tileN, setTileN] = useState(() => pick(saved, "tileN", "number", 18));
  const [revealMode, setRevealMode] = useState(() => {
    const m = pick(saved, "revealMode", "string", "GRID_RANDOM");
    return VALID_REVEAL_MODE_IDS.has(m) ? m : "GRID_RANDOM";
  });
  const [randomModeEnabled, setRandomModeEnabled] = useState(() =>
    pick(saved, "randomModeEnabled", "boolean", false)
  );
  const [selectedRevealModes, setSelectedRevealModes] = useState(() =>
    normalizeSelectedRevealModes(saved?.selectedRevealModes)
  );
  const [spiralDirection, setSpiralDirection] = useState(() => pick(saved, "spiralDirection", "string", "outside-in"));
  const [wedgeSegments, setWedgeSegments] = useState(() => pick(saved, "wedgeSegments", "number", 18));
  const [stepsTotal, setStepsTotal] = useState(() => pick(saved, "stepsTotal", "number", 20));
  const [stepIndex, setStepIndex] = useState(() => pick(saved, "stepIndex", "number", 0));
  const [disturb, setDisturb] = useState(() => pick(saved, "disturb", "number", 10));
  const [showHud, setShowHud] = useState(() => pick(saved, "showHud", "boolean", true));
  const [lastAward, setLastAward] = useState(() => saved?.lastAward ?? null);
  const [seed, setSeed] = useState(() => pick(saved, "seed", "number", 1));
  const [autoInterval, setAutoInterval] = useState(() => pick(saved, "autoInterval", "number", 0));
  const [soundOn, setSoundOn] = useState(() => pick(saved, "soundOn", "boolean", true));

  const tileCount = tileN * tileN;
  const canStart = files.length > 0;

  const isUsingDefaultOnly = useMemo(() => {
    return files.length === defaultImagesCount && files.every((f) => f.isDefault);
  }, [files, defaultImagesCount]);

  const revealDurationMs = 420;
  const lastStepRef = useRef({ index: 0, prevIndex: 0, time: 0 });

  const currentFile = files[current] || null;
  const nextFile = files.length > 1 ? files[(current + 1) % files.length] : null;

  const currentSolutionName = currentFile ? formatImageName(currentFile.name) : "";
  const nextSolutionName = nextFile ? formatImageName(nextFile.name) : "";

  // State ref to provide fresh state across bridge / listeners without stale closures
  const stateRef = useRef({});
  stateRef.current = {
    current,
    stepIndex,
    stepsTotal,
    teams,
    lastAward,
    revealMode,
    randomModeEnabled,
    selectedRevealModes,
    spiralDirection,
    wedgeSegments,
    disturb,
    tileN,
    showHud,
    isGameActive,
    hasStartedBefore,
    seed,
    files,
    showFinale,
    autoInterval,
    autoPaused,
    soundOn,
  };

  // Helper to apply incoming state update
  const applyRemoteState = useCallback((remoteState) => {
    if (!remoteState) return;
    if (typeof remoteState.current === "number") setCurrent(remoteState.current);
    if (typeof remoteState.stepIndex === "number") setStepIndex(remoteState.stepIndex);
    if (typeof remoteState.stepsTotal === "number") setStepsTotal(remoteState.stepsTotal);
    if (Array.isArray(remoteState.teams)) setTeams(remoteState.teams);
    if (remoteState.lastAward !== undefined) setLastAward(remoteState.lastAward);
    if (remoteState.revealMode && VALID_REVEAL_MODE_IDS.has(remoteState.revealMode)) {
      setRevealMode(remoteState.revealMode);
    }
    if (typeof remoteState.randomModeEnabled === "boolean") {
      setRandomModeEnabled(remoteState.randomModeEnabled);
    }
    if (Array.isArray(remoteState.selectedRevealModes)) {
      setSelectedRevealModes(normalizeSelectedRevealModes(remoteState.selectedRevealModes));
    }
    if (remoteState.spiralDirection) setSpiralDirection(remoteState.spiralDirection);
    if (typeof remoteState.wedgeSegments === "number") setWedgeSegments(remoteState.wedgeSegments);
    if (typeof remoteState.disturb === "number") setDisturb(remoteState.disturb);
    if (typeof remoteState.tileN === "number") setTileN(remoteState.tileN);
    if (typeof remoteState.showHud === "boolean") setShowHud(remoteState.showHud);
    if (typeof remoteState.isGameActive === "boolean") setIsGameActive(remoteState.isGameActive);
    if (typeof remoteState.hasStartedBefore === "boolean") setHasStartedBefore(remoteState.hasStartedBefore);
    if (typeof remoteState.seed === "number") setSeed(remoteState.seed);
    if (Array.isArray(remoteState.files) && remoteState.files.length > 0) setFiles(remoteState.files);
    if (typeof remoteState.showFinale === "boolean") setShowFinale(remoteState.showFinale);
    if (typeof remoteState.autoInterval === "number") setAutoInterval(remoteState.autoInterval);
    if (typeof remoteState.autoPaused === "boolean") setAutoPaused(remoteState.autoPaused);
    if (typeof remoteState.soundOn === "boolean") setSoundOn(remoteState.soundOn);
    setSyncStatus("connected");
  }, []);

  // Multi-layer broadcast function
  const publishSync = useCallback((type = "ACTION_EXECUTE") => {
    if (isTv) return;
    const currentState = stateRef.current;
    const fullPayload = { type, state: currentState, fromController: isControllerWindow, timestamp: Date.now() };

    // 1. Direct window bridge
    try {
      if (isControllerWindow && window.opener && window.opener.__dalliMainUpdate) {
        window.opener.__dalliMainUpdate(currentState);
      }
      if (!isControllerWindow && childWindowRef.current && !childWindowRef.current.closed && childWindowRef.current.__dalliControllerUpdate) {
        childWindowRef.current.__dalliControllerUpdate(currentState);
      }
    } catch (e) {}

    // 2. window.postMessage with targetOrigin = "*"
    try {
      if (window.opener) {
        window.opener.postMessage({ type: "DALLI_SYNC_MSG", payload: fullPayload }, "*");
      }
      if (childWindowRef.current && !childWindowRef.current.closed) {
        childWindowRef.current.postMessage({ type: "DALLI_SYNC_MSG", payload: fullPayload }, "*");
      }
    } catch (e) {}

    // 3. BroadcastChannel
    try {
      if (channelRef.current) {
        channelRef.current.postMessage(fullPayload);
      }
    } catch (e) {}

    // 4. localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentState));
    } catch (e) {}
  }, [isControllerWindow, isTv]);

  const sendTvState = useTvSender(tvConnected, stateRef);
  useTvReceiver(isTv, applyRemoteState);

  // Wurde die Seite über den QR-Code des Fernsehers geöffnet, wird sie zur Steuerung
  useEffect(() => {
    if (!isTv && !isControllerWindow) startPhoneLink();
  }, [isTv, isControllerWindow]);

  // Vollbild und Ton erlaubt der Browser am Fernseher erst nach einem Druck auf OK
  useEffect(() => {
    if (!isTv) return undefined;
    const onConfirm = (e) => {
      if (e.type === "keydown" && e.key !== "Enter") return;
      unlockAudio();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    };
    document.addEventListener("click", onConfirm);
    document.addEventListener("keydown", onConfirm);
    return () => {
      document.removeEventListener("click", onConfirm);
      document.removeEventListener("keydown", onConfirm);
    };
  }, [isTv]);

  // Als Fernbedienung wird das Handy hochkant gehalten: Vollbild samt Querformat-Sperre verlassen
  useEffect(() => {
    if (tvConnected && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [tvConnected]);

  // Set up Direct JS Bridge on window objects
  useEffect(() => {
    if (typeof window === "undefined" || isTv) return;

    if (isControllerWindow) {
      window.__dalliControllerUpdate = (newState) => {
        applyRemoteState(newState);
      };
      try {
        if (window.opener && window.opener.__dalliRegisterController) {
          window.opener.__dalliRegisterController(window);
        }
      } catch (e) {}
    } else {
      window.__dalliMainUpdate = (newState) => {
        applyRemoteState(newState);
      };
      window.__dalliRegisterController = (controllerWin) => {
        childWindowRef.current = controllerWin;
        try {
          if (controllerWin.__dalliControllerUpdate) {
            controllerWin.__dalliControllerUpdate(stateRef.current);
          }
        } catch (e) {}
      };
    }
  }, [isControllerWindow, isTv, applyRemoteState]);

  // Initialize sync channels, postMessage & storage listeners
  useEffect(() => {
    if (isTv) return undefined;
    if (isControllerWindow) {
      try {
        if (window.opener && window.opener.__dalliMainGetState) {
          const s = window.opener.__dalliMainGetState();
          if (s) applyRemoteState(s);
        }
      } catch (e) {}

      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          applyRemoteState(parsed);
        }
      } catch (e) {}
    } else {
      window.__dalliMainGetState = () => stateRef.current;
    }

    // Ein Hauptfenster hört nur auf die Konsole. Zwei offene Hauptfenster (z. B. nach dem Scannen
    // des QR-Codes am Fernseher) würden sich sonst endlos gegenseitig ihren Stand schicken.
    const accepts = (payload) => payload.state && (isControllerWindow || payload.fromController);

    let ch = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        ch = new BroadcastChannel(SYNC_CHANNEL);
        channelRef.current = ch;

        ch.onmessage = (event) => {
          const data = event.data || {};
          if (data.type === "REQUEST_STATE") {
            if (!isControllerWindow) {
              ch.postMessage({ type: "STATE_SYNC", state: stateRef.current });
            }
          } else if (accepts(data)) {
            applyRemoteState(data.state);
          }
        };

        if (isControllerWindow) {
          ch.postMessage({ type: "REQUEST_STATE" });
        }
      } catch (e) {}
    }

    const onWindowMessage = (e) => {
      if (e.data && e.data.type === "DALLI_SYNC_MSG" && e.data.payload) {
        if (accepts(e.data.payload)) {
          applyRemoteState(e.data.payload.state);
        }
      }
    };
    window.addEventListener("message", onWindowMessage);

    const onStorage = (e) => {
      if (isControllerWindow && e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          applyRemoteState(parsed);
        } catch (err) {}
      }
    };
    window.addEventListener("storage", onStorage);

    let interval = null;
    if (isControllerWindow) {
      interval = setInterval(() => {
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage({ type: "DALLI_SYNC_PING" }, "*");
            if (window.opener.__dalliMainGetState) {
              applyRemoteState(window.opener.__dalliMainGetState());
            }
          } else if (ch) {
            ch.postMessage({ type: "REQUEST_STATE" });
          }
        } catch (e) {}
      }, 1000);
    }

    return () => {
      if (ch) ch.close();
      window.removeEventListener("message", onWindowMessage);
      window.removeEventListener("storage", onStorage);
      if (interval) clearInterval(interval);
    };
  }, [isControllerWindow, isTv, applyRemoteState]);

  // Sync state changes from main window to storage & channels
  useEffect(() => {
    if (!isControllerWindow && !isTv) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      } catch (e) {}
      publishSync("STATE_UPDATE");
      sendTvState();
    }
  }, [
    current,
    stepIndex,
    stepsTotal,
    teams,
    lastAward,
    revealMode,
    randomModeEnabled,
    selectedRevealModes,
    spiralDirection,
    wedgeSegments,
    disturb,
    tileN,
    showHud,
    isGameActive,
    hasStartedBefore,
    seed,
    files,
    showFinale,
    autoInterval,
    autoPaused,
    soundOn,
    isControllerWindow,
    isTv,
    publishSync,
    sendTvState,
  ]);

  // Reveal orders
  const revealOrder = useMemo(() => {
    if (revealMode === "SPIRAL_GRID") {
      return makeSpiralOrder(tileN, spiralDirection, seed);
    }
    return makeRandomOrder(tileCount, seed);
  }, [tileN, tileCount, revealMode, spiralDirection, seed]);

  const wedgeOrder = useMemo(
    () => makeSegmentOrder(wedgeSegments, seed),
    [wedgeSegments, seed]
  );

  // load image when current changes
  useEffect(() => {
    const f = files[current];
    if (!f?.url) {
      setImg(null);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      // Sehr große Bilder (z. B. Handyfotos) auf maximal 4K verkleinern: spart Rechenzeit beim Zeichnen
      const scale = Math.min(1, MAX_IMAGE_W / image.naturalWidth, MAX_IMAGE_H / image.naturalHeight);
      if (scale < 1) {
        const c = document.createElement("canvas");
        c.width = Math.round(image.naturalWidth * scale);
        c.height = Math.round(image.naturalHeight * scale);
        const cctx = c.getContext("2d");
        cctx.imageSmoothingQuality = "high";
        cctx.drawImage(image, 0, 0, c.width, c.height);
        setImg(c);
      } else {
        setImg(image);
      }
    };
    image.src = f.url;
    return () => {
      cancelled = true;
    };
  }, [files, current]);

  // Nächstes Bild vorladen, damit es im WLAN oder Mobilfunk ohne Wartezeit erscheint
  const nextUrl = nextFile?.url;
  useEffect(() => {
    if (isGameActive && nextUrl) new Image().src = nextUrl;
  }, [isGameActive, nextUrl]);

  useWakeLock(isTv || (isGameActive && !isControllerWindow));

  // cleanup object URLs
  useEffect(() => {
    return () => {
      files.forEach((f) => {
        if (!f.isDefault && f.url) {
          URL.revokeObjectURL(f.url);
        }
      });
    };
  }, []);

  // Action Handlers
  const nextStep = useCallback(() => {
    setStepIndex((prev) => {
      const nextVal = clamp(prev + 1, 0, stepsTotal);
      stateRef.current.stepIndex = nextVal;
      publishSync("ACTION_NEXT_STEP");
      return nextVal;
    });
  }, [stepsTotal, publishSync]);

  const prevStep = useCallback(() => {
    setStepIndex((prev) => {
      const nextVal = clamp(prev - 1, 0, stepsTotal);
      stateRef.current.stepIndex = nextVal;
      publishSync("ACTION_PREV_STEP");
      return nextVal;
    });
  }, [stepsTotal, publishSync]);

  const solveRound = useCallback(() => {
    setStepIndex(stepsTotal);
    stateRef.current.stepIndex = stepsTotal;
    publishSync("ACTION_SOLVE");
  }, [stepsTotal, publishSync]);

  const rollRevealModeIfRandom = useCallback((excludeCurrent = true) => {
    if (!stateRef.current.randomModeEnabled) return;
    const nextMode = pickRandomRevealMode(
      stateRef.current.selectedRevealModes,
      excludeCurrent ? stateRef.current.revealMode : null
    );
    setRevealMode(nextMode);
    stateRef.current.revealMode = nextMode;
  }, []);

  const resetRound = useCallback(() => {
    setStepIndex(0);
    setSeed((x) => x + 1);
    setLastAward(null);
    stateRef.current.stepIndex = 0;
    stateRef.current.seed += 1;
    stateRef.current.lastAward = null;
    setAutoPaused(false);
    stateRef.current.autoPaused = false;
    rollRevealModeIfRandom(true);
    publishSync("ACTION_RESET_ROUND");
  }, [publishSync, rollRevealModeIfRandom]);

  const openFinale = useCallback(() => {
    setShowFinale(true);
    stateRef.current.showFinale = true;
    publishSync("ACTION_FINALE");
  }, [publishSync]);

  const closeFinale = useCallback(() => {
    setShowFinale(false);
    stateRef.current.showFinale = false;
    publishSync("ACTION_FINALE");
  }, [publishSync]);

  const isLastImage = files.length > 0 && current === files.length - 1;

  const nextImage = useCallback(() => {
    if (!files.length) return;
    // Nach dem letzten Bild kommt die Siegerehrung statt wieder Bild 1
    if (current === files.length - 1) {
      openFinale();
      return;
    }
    const nextIdx = (current + 1) % files.length;
    setCurrent(nextIdx);
    setStepIndex(0);
    setSeed((x) => x + 1);
    setLastAward(null);

    stateRef.current.current = nextIdx;
    stateRef.current.stepIndex = 0;
    stateRef.current.seed += 1;
    stateRef.current.lastAward = null;
    setAutoPaused(false);
    stateRef.current.autoPaused = false;
    rollRevealModeIfRandom(true);
    publishSync("ACTION_NEXT_IMAGE");
  }, [current, files.length, publishSync, openFinale, rollRevealModeIfRandom]);

  const selectImage = useCallback((idx) => {
    setCurrent(idx);
    setStepIndex(0);
    setSeed((x) => x + 1);
    setLastAward(null);
    setHasStartedBefore(true);

    stateRef.current.current = idx;
    stateRef.current.stepIndex = 0;
    stateRef.current.seed += 1;
    stateRef.current.lastAward = null;
    stateRef.current.hasStartedBefore = true;
    setAutoPaused(false);
    stateRef.current.autoPaused = false;
    rollRevealModeIfRandom(true);
    publishSync("ACTION_SET_IMAGE");
  }, [publishSync, rollRevealModeIfRandom]);

  const awardTeam = useCallback((teamIdx) => {
    // Pro Bild nur eine Punktevergabe; Korrektur über "Rückgängig"
    if (lastAward) return;
    const pts = pointsForStep(stepIndex, stepsTotal, 20);
    const stepBefore = stepIndex;
    const awardObj = { teamIdx, pts, stepIndexBefore: stepBefore };
    setLastAward(awardObj);

    const updatedTeams = teams.map((x, i) =>
      i === teamIdx ? { ...x, score: x.score + pts, _lastAward: Date.now() } : x
    );
    setTeams(updatedTeams);
    setStepIndex(stepsTotal);

    stateRef.current.lastAward = awardObj;
    stateRef.current.teams = updatedTeams;
    stateRef.current.stepIndex = stepsTotal;
    publishSync("ACTION_AWARD_TEAM");
  }, [lastAward, stepIndex, stepsTotal, teams, publishSync]);

  const undoLastAward = useCallback(() => {
    if (!lastAward) return;
    const la = lastAward;
    const updatedTeams = teams.map((x, i) =>
      i === la.teamIdx ? { ...x, score: x.score - la.pts, _lastAward: Date.now() } : x
    );
    setTeams(updatedTeams);
    setStepIndex(la.stepIndexBefore);
    setLastAward(null);

    stateRef.current.teams = updatedTeams;
    stateRef.current.stepIndex = la.stepIndexBefore;
    stateRef.current.lastAward = null;
    publishSync("ACTION_UNDO_AWARD");
  }, [lastAward, teams, publishSync]);

  // Leertaste: nächster Schritt; ist das Bild schon aufgedeckt, weiter zum nächsten Bild
  const advance = useCallback(() => {
    if (stateRef.current.stepIndex >= stepsTotal) {
      // Kurze Sperre, damit ein doppelter Tastendruck das gelöste Bild nicht sofort überspringt
      if (performance.now() - lastStepRef.current.time < 700) return;
      nextImage();
    } else {
      nextStep();
    }
  }, [stepsTotal, nextImage, nextStep]);

  const toggleAutoPause = useCallback(() => {
    const val = !stateRef.current.autoPaused;
    setAutoPaused(val);
    stateRef.current.autoPaused = val;
    publishSync("ACTION_EXECUTE");
  }, [publishSync]);

  const toggleSound = useCallback(() => {
    const val = !stateRef.current.soundOn;
    setSoundOn(val);
    stateRef.current.soundOn = val;
    if (val) unlockAudio();
    publishSync("ACTION_EXECUTE");
  }, [publishSync]);

  const toggleFullscreen = useCallback(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  }, []);

  // Keyboard controls
  useEffect(() => {
    if (isTv) return undefined;
    const onKey = (e) => {
      if (!isGameActive && !isControllerWindow) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, select, textarea")) return;
      if (showFinale) {
        if (e.key === "Escape") closeFinale();
        return;
      }
      if (!isControllerWindow) unlockAudio();
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        advance();
      } else if (e.key.toLowerCase() === "p") {
        toggleAutoPause();
      } else if (e.key.toLowerCase() === "m") {
        toggleSound();
      } else if (e.key.toLowerCase() === "n") {
        nextImage();
      } else if (e.key.toLowerCase() === "r") {
        resetRound();
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "l") {
        solveRound();
      } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) {
        undoLastAward();
      } else {
        const k = e.key.toUpperCase();
        const idx = teams.findIndex((t) => t.key === k);
        if (idx >= 0) awardTeam(idx);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    isGameActive,
    isControllerWindow,
    advance,
    toggleAutoPause,
    toggleSound,
    nextImage,
    resetRound,
    toggleFullscreen,
    solveRound,
    undoLastAward,
    awardTeam,
    teams,
    showFinale,
    closeFinale,
    isTv,
  ]);

  useEffect(() => {
    lastStepRef.current = { index: stepIndex, prevIndex: lastStepRef.current.index, time: performance.now() };
  }, [stepIndex]);

  // Automatisches Aufdecken (läuft nur im Beamer-Fenster bzw. auf dem Handy, nicht auf dem Fernseher)
  useEffect(() => {
    if (isControllerWindow || isTv || !isGameActive || autoInterval <= 0) return undefined;
    if (autoPaused || showFinale || lastAward || stepIndex >= stepsTotal) return undefined;
    const id = setTimeout(() => nextStep(), autoInterval * 1000);
    return () => clearTimeout(id);
  }, [isControllerWindow, isTv, isGameActive, autoInterval, autoPaused, showFinale, lastAward, stepIndex, stepsTotal, nextStep]);

  // Soundeffekte im Beamer-Fenster, ausgelöst durch Zustandsänderungen (auch wenn die Konsole steuert)
  const prevSoundStateRef = useRef({ stepIndex, lastAward, showFinale, current });
  useEffect(() => {
    const prev = prevSoundStateRef.current;
    prevSoundStateRef.current = { stepIndex, lastAward, showFinale, current };
    // Ist der Fernseher verbunden, spielt er die Töne
    if (isControllerWindow || tvConnected || !soundOn || !isGameActive) return;
    if (showFinale && !prev.showFinale) return playFinale();
    if (lastAward && !prev.lastAward) return playAward();
    if (current !== prev.current || stepIndex <= prev.stepIndex) return;
    if (stepIndex >= stepsTotal) playSolve();
    else playStep(stepIndex / stepsTotal);
  }, [stepIndex, lastAward, showFinale, current, soundOn, isGameActive, isControllerWindow, tvConnected, stepsTotal]);

  useEffect(() => {
    if (isControllerWindow) return undefined;
    window.addEventListener("pointerdown", unlockAudio);
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, [isControllerWindow]);

  // Main Canvas Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isControllerWindow) return;
    const ctx = canvas.getContext("2d");

    if (!offscreenRef.current) offscreenRef.current = document.createElement("canvas");
    const off = offscreenRef.current;
    const offCtx = off.getContext("2d");

    // Gezeichnet wird nur bei Änderungen und während Animationen (schont Laptop und Akku)
    let raf = 0;
    const schedule = () => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          draw();
        });
      }
    };

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = isTv ? 1 : window.devicePixelRatio || 1; // Fernseher haben wenig Rechenleistung
      const nextW = Math.max(1, Math.floor(w * dpr));
      const nextH = Math.max(1, Math.floor(h * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, w, h);

      if (!img) {
        ctx.fillStyle = "#ddd";
        ctx.font = "20px system-ui";
        ctx.fillText(isTv ? "Bild wird vom Handy übertragen …" : "Bilder laden, dann Space drücken …", 20, 40);
        return;
      }

      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.min(w / iw, h / ih);
      const dw = Math.round(iw * scale);
      const dh = Math.round(ih * scale);
      const dx = Math.round((w - dw) / 2);
      const dy = Math.round((h - dh) / 2);

      const { time: lastStepTime, prevIndex = stepIndex } = lastStepRef.current;
      const stepProgress = clamp((performance.now() - lastStepTime) / revealDurationMs, 0, 1);
      const easedProgress = 1 - (1 - stepProgress) ** 3;
      const isWholeImageMode = revealMode === "BLUR_ONLY" || revealMode === "ZOOM_OUT";

      // Fortschritt gleitet weich vom vorigen zum aktuellen Schritt (nur vorwärts)
      const targetProgress = clamp(stepIndex / stepsTotal, 0, 1);
      const fromProgress = prevIndex < stepIndex ? clamp(prevIndex / stepsTotal, 0, 1) : targetProgress;
      const revealProgress = lerp(fromProgress, targetProgress, easedProgress);
      const revealFade = 1 - revealProgress;

      let t = clamp(disturb / 10, 0, 1);
      let pixelScale;
      let blurPx;
      if (revealMode === "BLUR_ONLY") {
        // Ganzes Bild sichtbar, aber grob verpixelt; wird geometrisch schärfer
        const strength = Math.max(t, 0.35);
        const minScale = lerp(0.2, 0.015, strength);
        pixelScale = minScale ** revealFade;
        blurPx = lerp(3, 14, strength) * revealFade * revealFade;
        t = strength;
      } else {
        if (revealMode === "ZOOM_OUT") t *= 0.5; // beim Zoom ist der Ausschnitt die Hauptschwierigkeit
        pixelScale = lerp(1.0, lerp(1.0, 0.05, t), revealFade);
        blurPx = lerp(0, 14, t) * revealFade;
      }
      const pw = Math.max(1, Math.floor(dw * pixelScale));
      const ph = Math.max(1, Math.floor(dh * pixelScale));

      // Zoom-out: startet stark vergrößert an einem zufälligen Punkt und zoomt Schritt für Schritt heraus
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (revealMode === "ZOOM_OUT") {
        const zoomRng = createRng(seed * 389 + 7);
        const fx = lerp(0.3, 0.7, zoomRng());
        const fy = lerp(0.3, 0.7, zoomRng());
        const zoom = 10 ** revealFade;
        sw = iw / zoom;
        sh = ih / zoom;
        sx = clamp(fx * iw - sw / 2, 0, iw - sw);
        sy = clamp(fy * ih - sh / 2, 0, ih - sh);
      }

      off.width = pw;
      off.height = ph;
      offCtx.imageSmoothingEnabled = true;
      offCtx.clearRect(0, 0, pw, ph);
      offCtx.drawImage(img, sx, sy, sw, sh, 0, 0, pw, ph);

      ctx.save();
      ctx.beginPath();

      const tilesToShow = Math.floor((stepIndex / stepsTotal) * tileCount);
      const prevTiles = Math.floor((Math.max(stepIndex - 1, 0) / stepsTotal) * tileCount);
      // Nach Abschluss der letzten Animation das Bild komplett ohne Maske zeigen
      const fullyRevealed = stepIndex >= stepsTotal && stepProgress >= 1;

      const randForTile = (idx) => {
        const x = Math.sin((idx + seed * 131) * 12.9898) * 43758.5453;
        return x - Math.floor(x);
      };

      if (fullyRevealed || isWholeImageMode) {
        ctx.rect(dx, dy, dw, dh);
      } else if (revealMode === "WEDGES_RADIAL") {
        const segmentsToShow = Math.floor((stepIndex / stepsTotal) * wedgeSegments);
        const prevSegments = Math.floor((Math.max(stepIndex - 1, 0) / stepsTotal) * wedgeSegments);
        const incomingSegments = Math.max(segmentsToShow - prevSegments, 0);
        const revealSegments = Math.max(segmentsToShow, 0);
        const centerX = dx + dw / 2;
        const centerY = dy + dh / 2;
        const radius = Math.hypot(dw, dh) / 2 + 2;
        const baseRng = createRng(seed * 173 + wedgeSegments);
        const angleOffset = baseRng() * Math.PI * 2;
        const segmentAngle = (Math.PI * 2) / wedgeSegments;

        for (let i = 0; i < revealSegments; i++) {
          const segIdx = wedgeOrder[i];
          const startAngle = angleOffset + segIdx * segmentAngle;
          const endAngle = startAngle + segmentAngle;
          ctx.moveTo(centerX, centerY);
          ctx.arc(centerX, centerY, radius, startAngle, endAngle);
          ctx.closePath();
        }

        if (incomingSegments > 0 && stepProgress < 1) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.fillStyle = `rgba(120, 220, 255, ${0.35 * (1 - easedProgress)})`;
          for (let i = prevSegments; i < segmentsToShow; i++) {
            const segIdx = wedgeOrder[i];
            const startAngle = angleOffset + segIdx * segmentAngle;
            const endAngle = startAngle + segmentAngle;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius * 1.02, startAngle, endAngle);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      } else {
        const tileW = dw / tileN;
        const tileH = dh / tileN;

        for (let i = 0; i < prevTiles; i++) {
          const idx = revealOrder[i];
          const tx = idx % tileN;
          const ty = Math.floor(idx / tileN);
          const x0 = dx + tx * tileW;
          const y0 = dy + ty * tileH;
          const r = lerp(4, Math.min(tileW, tileH) * 0.3, randForTile(idx)) * revealFade;
          addRoundedRectPath(ctx, x0, y0, tileW + 0.5, tileH + 0.5, r);
        }

        const popScale = lerp(0.25, 1.08, easedProgress);
        const rotScale = lerp(0.18, 0, easedProgress);

        for (let i = prevTiles; i < tilesToShow; i++) {
          const idx = revealOrder[i];
          const tx = idx % tileN;
          const ty = Math.floor(idx / tileN);
          const x0 = dx + tx * tileW;
          const y0 = dy + ty * tileH;
          const cx = x0 + tileW / 2;
          const cy = y0 + tileH / 2;
          const rand = randForTile(idx);
          const scale = popScale * (0.9 + rand * 0.2);
          const rot = (rand - 0.5) * rotScale;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          const w = tileW * scale;
          const h = tileH * scale;
          const r = lerp(6, Math.min(w, h) * 0.35, rand);
          addRoundedRectPath(ctx, -w * 0.5, -h * 0.5, w, h, r);
          ctx.restore();
        }
      }

      ctx.clip();

      const canBlur = typeof ctx.filter === "string";

      if (canBlur && blurPx > 0.05) {
        ctx.filter = `blur(${blurPx.toFixed(2)}px)`;
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, dx, dy, dw, dh);

      if (canBlur) {
        ctx.filter = "none";
      }

      const noiseStrength = lerp(0.08, 0.45, t) * revealFade;
      if (noiseStrength > 0.01) {
        const rng = createRng(seed * 997 + stepIndex * 911);
        const area = dw * dh;
        const density = lerp(0.0008, 0.006, t) * revealFade;
        const count = Math.floor(area * density);
        for (let i = 0; i < count; i++) {
          const size = lerp(2, 6, rng());
          const x = dx + rng() * (dw - size);
          const y = dy + rng() * (dh - size);
          const r = Math.floor(80 + rng() * 175);
          const g = Math.floor(80 + rng() * 175);
          const b = Math.floor(80 + rng() * 175);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${noiseStrength})`;
          ctx.fillRect(x, y, size, size);
        }
      }

      ctx.restore();

      if (stepProgress < 1) schedule();
    };

    draw();
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
    };
  }, [
    img,
    tileN,
    tileCount,
    revealOrder,
    wedgeOrder,
    revealMode,
    spiralDirection,
    wedgeSegments,
    stepIndex,
    stepsTotal,
    disturb,
    seed,
    isControllerWindow,
    isTv,
    tvConnected,
    isGameActive,
  ]);

  const onPickFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const mapped = picked.map((f) => ({
      name: f.name,
      url: `./bilder/${f.name}`,
      isDefault: false,
    }));
    setFiles(mapped);
    setCurrent(0);
    setSeed((x) => x + 1);
    setStepIndex(0);
    setHasStartedBefore(false);
    e.target.value = null;

    stateRef.current.files = mapped;
    stateRef.current.current = 0;
    stateRef.current.stepIndex = 0;
    stateRef.current.hasStartedBefore = false;
    rollRevealModeIfRandom(false);
    publishSync("ACTION_EXECUTE");
  };

  const onAddFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const mapped = picked.map((f) => ({
      name: f.name,
      url: URL.createObjectURL(f),
      isDefault: false,
    }));
    const updated = [...files, ...mapped];
    setFiles(updated);
    e.target.value = null;

    stateRef.current.files = updated;
    publishSync("ACTION_EXECUTE");
  };

  const resetToDefaultImages = () => {
    const defaults = makeDefaultFiles();
    setFiles(defaults);
    setCurrent(0);
    setSeed((x) => x + 1);
    setStepIndex(0);
    setHasStartedBefore(false);

    stateRef.current.files = defaults;
    stateRef.current.current = 0;
    stateRef.current.stepIndex = 0;
    stateRef.current.hasStartedBefore = false;
    rollRevealModeIfRandom(false);
    publishSync("ACTION_EXECUTE");
  };

  const shuffleFiles = () => {
    const shuffled = shuffleArray(files);
    setFiles(shuffled);
    setSeed((s) => s + 1);
    setCurrent(0);
    setStepIndex(0);
    setHasStartedBefore(false);

    stateRef.current.files = shuffled;
    stateRef.current.current = 0;
    stateRef.current.stepIndex = 0;
    stateRef.current.hasStartedBefore = false;
    rollRevealModeIfRandom(false);
    publishSync("ACTION_EXECUTE");
  };

  const addTeam = () => {
    const key = nextFreeTeamKey(teams);
    if (!key) return;
    const updated = [...teams, makeTeam(key)];
    setTeams(updated);
    stateRef.current.teams = updated;
    publishSync("ACTION_EXECUTE");
  };

  const removeTeam = (idx) => {
    if (teams.length <= 1) return;
    const updated = teams.filter((_, i) => i !== idx);
    setTeams(updated);
    stateRef.current.teams = updated;
    publishSync("ACTION_EXECUTE");
  };

  const renameTeam = (idx, name) => {
    const updated = teams.map((t, i) => (i === idx ? { ...t, name: name.slice(0, 24) } : t));
    setTeams(updated);
    stateRef.current.teams = updated;
    publishSync("ACTION_EXECUTE");
  };

  const resetScores = () => {
    const updated = teams.map((x) => ({ ...x, score: 0 }));
    setTeams(updated);
    stateRef.current.teams = updated;
    publishSync("ACTION_EXECUTE");
  };

  const resumeGame = () => {
    if (compact && !tvConnected) enterMobileFullscreen();
    setIsGameActive(true);
    setHasStartedBefore(true);
    stateRef.current.isGameActive = true;
    stateRef.current.hasStartedBefore = true;
    publishSync("ACTION_EXECUTE");
  };

  const startNewGameFromBeginning = () => {
    const hasScores = teams.some((t) => t.score !== 0);
    if (hasScores && !window.confirm("Neues Spiel starten? Der bisherige Punktestand wird auf 0 gesetzt.")) {
      return;
    }
    if (compact && !tvConnected) enterMobileFullscreen();
    const clearedTeams = teams.map((t) => makeTeam(t.key, t.name, 0));
    setTeams(clearedTeams);
    stateRef.current.teams = clearedTeams;
    setCurrent(0);
    setStepIndex(0);
    setSeed((x) => x + 1);
    setLastAward(null);
    setIsGameActive(true);
    setHasStartedBefore(true);
    setShowFinale(false);
    setAutoPaused(false);

    stateRef.current.showFinale = false;
    stateRef.current.autoPaused = false;
    stateRef.current.current = 0;
    stateRef.current.stepIndex = 0;
    stateRef.current.seed += 1;
    stateRef.current.lastAward = null;
    stateRef.current.isGameActive = true;
    stateRef.current.hasStartedBefore = true;
    rollRevealModeIfRandom(false);
    publishSync("ACTION_EXECUTE");
  };

  const backToMenu = () => {
    setShowGameMenu(false);
    setIsGameActive(false);
    stateRef.current.isGameActive = false;
    publishSync("ACTION_EXECUTE");
  };

  const openControllerWindow = () => {
    const base = window.location.href.split("?")[0].split("#")[0];
    const url = `${base}?role=controller`;
    const win = window.open(
      url,
      "dalli_controller_window",
      "width=1060,height=780,menubar=no,toolbar=no,location=no,status=no"
    );
    childWindowRef.current = win;
  };

  const copySolutionList = () => {
    const text = files
      .map((f, i) => `${i + 1}. ${formatImageName(f.name)}`)
      .join("\n");
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 2000);
    });
  };

  // Einstellung setzen und an die Konsole übertragen
  const setSetting = (key, setter, value) => {
    setter(value);
    stateRef.current[key] = value;
    publishSync("ACTION_EXECUTE");
  };

  const setRandomMode = (enabled) => {
    setRandomModeEnabled(enabled);
    stateRef.current.randomModeEnabled = enabled;
    if (enabled) {
      const pool = normalizeSelectedRevealModes(stateRef.current.selectedRevealModes);
      if (!pool.includes(stateRef.current.revealMode)) {
        const nextMode = pickRandomRevealMode(pool);
        setRevealMode(nextMode);
        stateRef.current.revealMode = nextMode;
      }
    }
    publishSync("ACTION_EXECUTE");
  };

  const toggleRevealModeInMix = (modeId) => {
    const currentPool = normalizeSelectedRevealModes(stateRef.current.selectedRevealModes);
    let nextPool;
    if (currentPool.includes(modeId)) {
      if (currentPool.length <= 1) return;
      nextPool = currentPool.filter((id) => id !== modeId);
    } else {
      nextPool = ALL_REVEAL_MODE_IDS.filter((id) => id === modeId || currentPool.includes(id));
    }
    setSelectedRevealModes(nextPool);
    stateRef.current.selectedRevealModes = nextPool;
    if (!nextPool.includes(stateRef.current.revealMode)) {
      const nextMode = pickRandomRevealMode(nextPool);
      setRevealMode(nextMode);
      stateRef.current.revealMode = nextMode;
    }
    publishSync("ACTION_EXECUTE");
  };

  const selectAllRevealModes = () => {
    const all = [...ALL_REVEAL_MODE_IDS];
    setSelectedRevealModes(all);
    stateRef.current.selectedRevealModes = all;
    publishSync("ACTION_EXECUTE");
  };

  const currentRevealModeLabel =
    revealMode === "SPIRAL_GRID"
      ? `Spirale (${spiralDirection === "outside-in" ? "Außen→Innen" : "Innen→Außen"})`
      : (REVEAL_MODES.find((m) => m.id === revealMode)?.label || "").replace(/^\S+\s/, "");

  const revealModeLabel =
    randomModeEnabled && selectedRevealModes.length >= 2
      ? selectedRevealModes.length === ALL_REVEAL_MODE_IDS.length
        ? `🎲 Zufalls-Mix (alle ${selectedRevealModes.length} Modi)`
        : `🎲 Zufalls-Mix (${selectedRevealModes.length} Modi)`
      : currentRevealModeLabel;

  const activeModes = randomModeEnabled ? selectedRevealModes : [revealMode];
  const hasSpiralMode = activeModes.includes("SPIRAL_GRID");
  const hasGridMode = activeModes.includes("GRID_RANDOM") || hasSpiralMode;
  const hasWedgeMode = activeModes.includes("WEDGES_RADIAL");

  return (
    <>
      {/* ==========================================
          DEDICATED PRINT CONTAINER (FOR HIGH QUALITY PDFS)
          ========================================== */}
      {!isTv && <div id="solution-print-area">
        <div className="print-header">
          <h1>🎯 Dalli Klick – Spielleiter-Lösungsliste</h1>
          <p>{files.length} Bilder in Spielreihenfolge</p>
        </div>
        <div className="print-grid">
          {files.map((f, i) => (
            <div key={f.url + i} className="print-card">
              <span className="print-number">#{i + 1}</span>
              {/* Erst laden, wenn die Liste geöffnet wird: spart beim Start rund 13 MB */}
              <img loading={showSolutionModal ? "eager" : "lazy"} src={f.url} alt={f.name} className="print-img" />
              <div className="print-title">{formatImageName(f.name)}</div>
            </div>
          ))}
        </div>
      </div>}

      {/* ==========================================
          SCREEN VIEWS (INTERACTIVE APP)
          ========================================== */}
      {isControllerWindow ? (
        /* VIEW 1: PRESENTER / CONTROLLER WINDOW */
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            background: "#0c0e14",
            color: "#f1f5f9",
            padding: 16,
            boxSizing: "border-box",
          }}
        >
          {/* Presenter Top Bar */}
          <header
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 18px",
              background: "#131826",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: 12,
              marginBottom: 16,
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: "1.5rem" }}>🖥️</span>
              <div>
                <strong style={{ fontSize: "1.1rem", color: "#818cf8" }}>Spielleiter-Konsole</strong>
                <div style={{ fontSize: "0.8rem", color: syncStatus === "connected" ? "#4ade80" : "#facc15" }}>
                  {syncStatus === "connected" ? "🟢 Live synchronisiert mit Hauptfenster" : "🟡 Synchronisiere..."}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                onClick={() => {
                  if (window.opener) {
                    try {
                      window.opener.focus();
                    } catch (e) {}
                  }
                }}
                style={{ fontSize: "0.85rem", background: "#1e293b" }}
                title="Zum Beamer/Hauptfenster wechseln"
              >
                📺 Zum Hauptfenster
              </button>
              <button
                onClick={() => {
                  if (window.opener && window.opener.__dalliMainGetState) {
                    applyRemoteState(window.opener.__dalliMainGetState());
                  }
                  if (channelRef.current) {
                    channelRef.current.postMessage({ type: "REQUEST_STATE" });
                  }
                }}
                style={{ fontSize: "0.85rem", background: "#1e293b" }}
                title="Aktualisiert die Synchronisation"
              >
                🔄 Sync
              </button>
              {!showFinale && (
                <button
                  onClick={openFinale}
                  style={{ fontSize: "0.85rem", background: "#422006", borderColor: "#a16207", color: "#fde68a" }}
                  title="Spiel beenden und Siegerehrung auf dem Beamer zeigen"
                >
                  🏆 Finale
                </button>
              )}
            </div>
          </header>

          {/* Presenter Grid Layout */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.2fr 1fr",
              gap: 16,
              flex: 1,
            }}
          >
            {/* Left Column: Uncensored Current Image & Big Control Actions */}
            <div
              style={{
                background: "#131826",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 14,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 }}>
                <span style={{ fontSize: "0.85rem", color: "#94a3b8", fontWeight: 700 }}>
                  AKTUELLES BILD #{current + 1} VON {files.length}
                </span>
                <span style={{ fontSize: "0.95rem", color: "#4ade80", fontWeight: 800 }}>
                  {pointsForStep(stepIndex, stepsTotal, 20)} Punkte verfügbar
                </span>
              </div>

              {showFinale && (
                <div
                  style={{
                    background: "rgba(161, 98, 7, 0.25)",
                    border: "2px solid #ca8a04",
                    borderRadius: 12,
                    padding: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <strong style={{ color: "#fde68a" }}>🏆 Die Siegerehrung läuft auf dem Beamer.</strong>
                  <button onClick={closeFinale} style={{ background: "#1e293b", fontSize: "0.85rem" }}>
                    ◀ Zurück zum Spiel (Esc)
                  </button>
                </div>
              )}

              {/* Unblurred Solution Banner */}
              <div
                style={{
                  background: "linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.9) 100%)",
                  border: "2px solid #6366f1",
                  borderRadius: 12,
                  padding: 12,
                  display: "flex",
                  gap: 14,
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 90,
                    height: 90,
                    borderRadius: 8,
                    overflow: "hidden",
                    background: "#000",
                    flexShrink: 0,
                    border: "1px solid rgba(255,255,255,0.2)",
                  }}
                >
                  {currentFile && (
                    <img
                      src={currentFile.url}
                      alt={currentFile.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "0.78rem", color: "#a5b4fc", textTransform: "uppercase", fontWeight: 700 }}>
                    Gesuchte Lösung:
                  </div>
                  <div style={{ fontSize: "1.45rem", fontWeight: 900, color: "#fff", margin: "2px 0 4px", wordBreak: "break-word" }}>
                    {currentSolutionName || "—"}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    Datei: {currentFile?.name}
                  </div>
                </div>
              </div>

              {/* Step Progress Bar */}
              <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: 12, borderRadius: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 6 }}>
                  <span>Aufdeck-Fortschritt{randomModeEnabled ? ` · ${currentRevealModeLabel}` : ""}:</span>
                  <strong>{stepIndex} / {stepsTotal} Schritte ({Math.round((stepIndex / stepsTotal) * 100)}%)</strong>
                </div>
                <div style={{ width: "100%", height: 10, background: "#1e293b", borderRadius: 5, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(stepIndex / stepsTotal) * 100}%`,
                      height: "100%",
                      background: "linear-gradient(90deg, #6366f1, #4ade80)",
                      transition: "width 0.2s",
                    }}
                  />
                </div>
              </div>

              {/* Big Action Controls */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button
                  onClick={advance}
                  style={{
                    gridColumn: "1 / -1",
                    padding: "16px",
                    background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                    border: "none",
                    fontSize: "1.15rem",
                    fontWeight: 800,
                    boxShadow: "0 4px 15px rgba(99, 102, 241, 0.4)",
                  }}
                >
                  {stepIndex >= stepsTotal
                    ? isLastImage
                      ? "🏆 Zum Finale (Space)"
                      : "➡️ Weiter zum nächsten Bild (Space)"
                    : "⏭️ Nächster Schritt aufdecken (Space)"}
                </button>

                {autoInterval > 0 && (
                  <button
                    onClick={toggleAutoPause}
                    style={{
                      gridColumn: "1 / -1",
                      padding: "10px",
                      background: autoPaused ? "#422006" : "#052e16",
                      borderColor: autoPaused ? "#a16207" : "#16a34a",
                      color: autoPaused ? "#fde68a" : "#bbf7d0",
                    }}
                  >
                    {autoPaused ? `▶ Automatik fortsetzen (P) · alle ${autoInterval} s` : `⏸ Automatik pausieren (P) · alle ${autoInterval} s`}
                  </button>
                )}

                <button
                  onClick={solveRound}
                  style={{ padding: "12px", background: "#059669", borderColor: "#10b981", fontSize: "0.95rem" }}
                >
                  💡 Sofort auflösen (L)
                </button>

                <button
                  onClick={nextImage}
                  style={{ padding: "12px", background: "#252e42", fontSize: "0.95rem" }}
                >
                  {isLastImage ? "🏆 Zum Finale (N)" : "➡️ Nächstes Bild (N)"}
                </button>

                <button
                  onClick={prevStep}
                  style={{ padding: "8px", background: "#1e293b", fontSize: "0.85rem" }}
                >
                  ◀ Schritt zurück
                </button>

                <button
                  onClick={resetRound}
                  style={{ padding: "8px", background: "#1e293b", fontSize: "0.85rem" }}
                >
                  🔄 Runde neu starten (R)
                </button>
              </div>

              {/* Next Image Teaser */}
              {nextFile && (
                <div
                  style={{
                    marginTop: "auto",
                    background: "rgba(15, 23, 42, 0.5)",
                    border: "1px dashed rgba(255, 255, 255, 0.15)",
                    borderRadius: 10,
                    padding: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
                    <img src={nextFile.url} alt={nextFile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>⏭️ Als Nächstes kommt:</div>
                    <strong style={{ fontSize: "0.92rem", color: "#cbd5e1" }}>{nextSolutionName}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Teams, Scores & Quick Jump Image List */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {/* Teams & Points awarding */}
              <div
                style={{
                  background: "#131826",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 14,
                  padding: 16,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <strong style={{ fontSize: "0.95rem" }}>👥 Teams & Punktevergabe</strong>
                  {lastAward && (
                    <button
                      onClick={undoLastAward}
                      style={{ fontSize: "0.78rem", padding: "3px 8px", background: "#450a0a", color: "#fecaca", border: "1px solid #991b1b" }}
                    >
                      ↩ Rückgängig (Strg+Z)
                    </button>
                  )}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(teams.length, 3)}, 1fr)`, gap: 10 }}>
                  {teams.map((t, i) => (
                    <div
                      key={t.key}
                      style={{
                        background: "#181f30",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderTop: `4px solid ${t.color}`,
                        borderRadius: 10,
                        padding: 10,
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontSize: "0.85rem", color: t.color, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
                      <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "#4ade80", margin: "2px 0" }}>
                        {t.score}
                      </div>
                      <button
                        onClick={() => awardTeam(i)}
                        disabled={!!lastAward}
                        title={lastAward ? "Für dieses Bild wurden schon Punkte vergeben (Rückgängig zum Korrigieren)" : undefined}
                        style={{
                          width: "100%",
                          padding: "6px 0",
                          fontSize: "0.8rem",
                          background: "#312e81",
                          borderColor: "#6366f1",
                          color: "#fff",
                        }}
                      >
                        {lastAward
                          ? lastAward.teamIdx === i
                            ? `✓ +${lastAward.pts} Pkt`
                            : "—"
                          : `+ ${pointsForStep(stepIndex, stepsTotal, 20)} Pkt (${t.key})`}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Image Jump Selector */}
              <div
                style={{
                  background: "#131826",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 14,
                  padding: 16,
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                  maxHeight: "380px",
                }}
              >
                <strong style={{ fontSize: "0.95rem", marginBottom: 8 }}>
                  🖼️ Schnellwahl Bild ({files.length})
                </strong>
                <div
                  style={{
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    paddingRight: 4,
                  }}
                >
                  {files.map((f, i) => {
                    const isActive = i === current;
                    return (
                      <div
                        key={f.url + i}
                        onClick={() => selectImage(i)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "6px 10px",
                          borderRadius: 8,
                          background: isActive ? "rgba(99, 102, 241, 0.25)" : "#181f30",
                          border: isActive ? "1px solid #6366f1" : "1px solid transparent",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
                          <img src={f.url} alt={f.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        </div>
                        <span style={{ fontSize: "0.85rem", fontWeight: isActive ? 700 : 500, color: isActive ? "#fff" : "#cbd5e1" }}>
                          #{i + 1} {formatImageName(f.name)}
                        </span>
                        {isActive && (
                          <span style={{ marginLeft: "auto", fontSize: "0.72rem", background: "#4ade80", color: "#000", padding: "1px 5px", borderRadius: 4, fontWeight: 700 }}>
                            AKTIV
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isTv && !isGameActive ? (
        <TvWaiting teams={teams} link={tv} />
      ) : !isGameActive ? (
        /* VIEW 2: START SCREEN */
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            background: "radial-gradient(ellipse at top, #141b2d 0%, #0c0e14 70%)",
            color: "#f1f5f9",
            paddingBottom: 40,
          }}
        >
          {/* Top Header */}
          <header
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: compact ? "10px 16px" : "16px 28px",
              background: "rgba(15, 23, 42, 0.85)",
              backdropFilter: "blur(12px)",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              position: compact ? "static" : "sticky",
              top: 0,
              zIndex: 20,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: "1.8rem" }}>🎯</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: "1.25rem", letterSpacing: "0.5px" }}>
                  DALLI KLICK <span style={{ color: "#818cf8" }}>MODERN</span>
                </div>
                <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                  Interaktives Bilderrätsel für Teams & Partys
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              {/* Am Handy gibt es kein Zweitfenster, und die Lösungsliste wäre auf dem Fernseher zu sehen */}
              {!compact && (
                <>
                  <button
                    onClick={() => setShowSolutionModal(true)}
                    style={{ fontSize: "0.88rem", background: "#1e293b", borderColor: "#6366f1", color: "#e0e7ff" }}
                  >
                    📋 Spielleiter-Lösungsliste
                  </button>

                  <button
                    onClick={openControllerWindow}
                    style={{ fontSize: "0.88rem", background: "#312e81", borderColor: "#818cf8", color: "#fff" }}
                    title="Öffnet ein zweites Steuerungs-Fenster für den Moderator"
                  >
                    🖥️ Spielleiter-Konsole (Zweitfenster)
                  </button>

                  {tv.status === "off" && (
                    <button
                      onClick={() => window.location.assign("?role=tv")}
                      style={{ fontSize: "0.88rem", background: "#14532d", borderColor: "#16a34a", color: "#fff" }}
                      title="Dieser Bildschirm zeigt das Spiel, gesteuert wird mit dem Handy"
                    >
                      📱 Mit dem Handy steuern
                    </button>
                  )}
                </>
              )}

              <button
                onClick={() => setShowHelp(!showHelp)}
                style={{
                  fontSize: "0.88rem",
                  background: showHelp ? "#1e293b" : "transparent",
                  borderColor: "rgba(255,255,255,0.15)",
                  color: "#cbd5e1",
                }}
              >
                ❓ {showHelp ? "Anleitung" : "Hilfe"}
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main
            style={{
              flex: 1,
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr)",
              placeItems: "center",
              padding: compact ? "14px 12px" : "24px 16px",
            }}
          >
            <div
              className="start-stack"
              style={{
                width: "min(960px, 100%)",
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr)",
                gap: compact ? 14 : 24,
              }}
            >
              {tv.status !== "off" && (
                <div style={{ order: -1, display: "grid", gap: 8, background: "#131826", border: "1px solid rgba(74, 222, 128, 0.4)", borderRadius: 16, padding: 14 }}>
                  <strong style={{ color: tv.status === "connected" ? "#4ade80" : "#fbbf24" }}>
                    📺 {tv.status === "connected" ? "Mit dem Fernseher verbunden" : tv.status === "lost" ? "Fernseher antwortet nicht" : "Verbinde mit dem Fernseher …"}
                  </strong>
                  <span style={{ fontSize: "0.88rem", color: "#cbd5e1" }}>
                    {tv.status === "connected"
                      ? "Der Fernseher zeigt das Bild und den Punktestand. Nach dem Start wird das Handy zur Steuerung."
                      : "Die Spielseite muss auf dem Fernseher geöffnet bleiben. Sonst dort neu öffnen und den QR-Code noch einmal scannen."}
                  </span>
                  <button className="menu-btn" onClick={disconnectTv}>{tv.status === "connecting" ? "Abbrechen" : "Trennen"}</button>
                </div>
              )}

              {compact && tv.status === "off" && (
                <div style={{ order: -1, background: "#131826", border: "1px solid rgba(74, 222, 128, 0.4)", borderRadius: 16, padding: 14, fontSize: "0.9rem", color: "#cbd5e1" }}>
                  <strong style={{ color: "#f1f5f9" }}>📺 Fernseher als Anzeige, Handy als Steuerung</strong>
                  <ol style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                    <li>Am Fernseher im Internet-Browser <strong style={{ color: "#a5b4fc", overflowWrap: "anywhere" }}>{pageAddress}</strong> öffnen.</li>
                    <li>Den QR-Code auf dem Fernseher mit der Handykamera scannen.</li>
                  </ol>
                </div>
              )}

              {compact && tv.status === "off" && (
                <div style={{ order: -1, background: "#131826", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: 14 }}>
                  <button
                    onClick={() => setShowTvHelp((v) => !v)}
                    aria-expanded={showTvHelp}
                    style={{ width: "100%", background: "transparent", border: "none", justifyContent: "space-between", padding: 0 }}
                  >
                    <span>Fernseher ohne Browser? Bildschirm spiegeln</span>
                    <span>{showTvHelp ? "▲" : "▼"}</span>
                  </button>
                  {showTvHelp && (
                    <div style={{ fontSize: "0.88rem", color: "#cbd5e1", marginTop: 10 }}>
                      <p style={{ margin: "0 0 8px" }}>Handy und Fernseher müssen im selben WLAN sein.</p>
                      <p style={{ margin: "0 0 8px" }}>
                        <strong>Android:</strong> Schnelleinstellungen öffnen und „Smart View“, „Bildschirm übertragen“ oder „Streamen“ antippen, dann den Fernseher wählen.
                      </p>
                      <p style={{ margin: "0 0 8px" }}>
                        <strong>iPhone:</strong> Kontrollzentrum öffnen, „Bildschirmsynchronisierung“ antippen, Fernseher wählen (braucht AirPlay oder Apple TV). Für Vollbild vorher in Safari über „Teilen“ → „Zum Home-Bildschirm“ und das Spiel von dort starten.
                      </p>
                      <p style={{ margin: 0 }}>
                        Danach das Spiel starten und das Handy quer halten. Der Fernseher zeigt dasselbe wie das Handy, deshalb steht die Lösung erst nach dem Auflösen da.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Help / Game Rules Card */}
              {showHelp && (
                <div
                  style={{
                    background: "linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)",
                    border: "1px solid rgba(99, 102, 241, 0.35)",
                    borderRadius: 16,
                    padding: "20px 24px",
                    boxShadow: "0 8px 30px rgba(0, 0, 0, 0.35)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                    <span style={{ fontSize: "1.3rem" }}>💡</span>
                    <h2 style={{ margin: 0, fontSize: "1.15rem", color: "#e2e8f0" }}>
                      So funktioniert das Spiel (Spielanleitung)
                    </h2>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: 16,
                      fontSize: "0.9rem",
                      color: "#cbd5e1",
                      lineHeight: 1.45,
                    }}
                  >
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: 14, borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                      <strong style={{ color: "#38bdf8", display: "block", marginBottom: 4 }}>1. Verdecktes Bild</strong>
                      Ein geheimes Motiv ist hinter Kacheln oder Masken verborgen.
                    </div>
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: 14, borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                      <strong style={{ color: "#38bdf8", display: "block", marginBottom: 4 }}>2. Aufdecken</strong>
                      Mit der <kbd>Leertaste</kbd> (oder automatisch) wird das Bild schrittweise sichtbar. Ist es ganz aufgedeckt, geht es mit der Leertaste zum nächsten Bild.
                    </div>
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: 14, borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                      <strong style={{ color: "#38bdf8", display: "block", marginBottom: 4 }}>3. Erraten & Rufen</strong>
                      Wer das Motiv zuerst erkennt, ruft die Lösung. Punkte per Team-Taste (<kbd>A</kbd>, <kbd>B</kbd>, …) vergeben.
                    </div>
                    <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: 14, borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                      <strong style={{ color: "#4ade80", display: "block", marginBottom: 4 }}>4. Schnelligkeit zählt</strong>
                      Je früher (mit weniger Aufdeck-Schritten) gelöst wird, desto mehr Punkte gibt es (bis zu 20 Pkt)!
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1: Images */}
              <div
                style={{
                  background: "#131826",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 16,
                  padding: "24px",
                  display: "grid",
                  gap: 16,
                  boxShadow: "0 4px 24px rgba(0, 0, 0, 0.25)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          background: "#4f46e5",
                          color: "#fff",
                          width: 26,
                          height: 26,
                          borderRadius: "50%",
                          display: "inline-grid",
                          placeItems: "center",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                        }}
                      >
                        1
                      </span>
                      <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Bildauswahl</h2>
                    </div>
                    <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: "0.92rem" }}>
                      Du kannst <strong>ohne Vorbereitung sofort loslegen</strong>: Die mitgelieferten Standardbilder sind bereits geladen.
                    </p>
                  </div>

                  {/* Status Badge */}
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "6px 14px",
                      borderRadius: 20,
                      background: isUsingDefaultOnly ? "rgba(34, 197, 94, 0.15)" : "rgba(99, 102, 241, 0.15)",
                      border: isUsingDefaultOnly ? "1px solid rgba(34, 197, 94, 0.4)" : "1px solid rgba(99, 102, 241, 0.4)",
                      color: isUsingDefaultOnly ? "#4ade80" : "#a5b4fc",
                      fontWeight: 600,
                      fontSize: "0.88rem",
                    }}
                  >
                    <span>{isUsingDefaultOnly ? "✅" : "📁"}</span>
                    <span>
                      {isUsingDefaultOnly
                        ? `${files.length} Standard-Bilder aktiv (Sofort startklar!)`
                        : `${files.length} Bilder in der Spielliste`}
                    </span>
                  </div>
                </div>

                {/* Quick Image Preview Bar */}
                {files.length > 0 && (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        overflowX: "auto",
                        padding: "8px 0",
                      }}
                    >
                      {files.slice(0, 7).map((f, i) => {
                        const isCurrentlyActive = i === current && hasStartedBefore;
                        return (
                          <div
                            key={f.url + i}
                            onClick={() => selectImage(i)}
                            style={{
                              width: 80,
                              height: 80,
                              borderRadius: 10,
                              overflow: "hidden",
                              border: isCurrentlyActive
                                ? "2px solid #4ade80"
                                : "1px solid rgba(255,255,255,0.15)",
                              flexShrink: 0,
                              background: "#090d16",
                              position: "relative",
                              cursor: "pointer",
                            }}
                            title={showThumbs ? `Bild ${i + 1}: ${formatImageName(f.name)} (Klicken zum Auswählen)` : `Bild ${i + 1} (Klicken zum Auswählen)`}
                          >
                            <img
                              src={f.url}
                              alt=""
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                filter: showThumbs ? "none" : "blur(12px) saturate(0.6)",
                                transform: showThumbs ? "none" : "scale(1.25)",
                                transition: "filter 0.25s",
                              }}
                            />
                            {isCurrentlyActive && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: 2,
                                  left: 2,
                                  background: "#4ade80",
                                  color: "#000",
                                  fontSize: "9px",
                                  fontWeight: "bold",
                                  padding: "1px 4px",
                                  borderRadius: 4,
                                }}
                              >
                                AKTIV
                              </span>
                            )}
                            <span
                              style={{
                                position: "absolute",
                                bottom: 2,
                                right: 4,
                                background: "rgba(0,0,0,0.7)",
                                fontSize: "10px",
                                padding: "1px 4px",
                                borderRadius: 4,
                                color: "#fff",
                              }}
                            >
                              #{i + 1}
                            </span>
                          </div>
                        );
                      })}

                      <button
                        onClick={() => setShowThumbs((v) => !v)}
                        title="Vorschaubilder sind verschwommen, damit auf dem Beamer nichts verraten wird"
                        style={{
                          width: 80,
                          height: 80,
                          borderRadius: 10,
                          background: showThumbs ? "rgba(239, 68, 68, 0.15)" : "rgba(30, 41, 59, 0.8)",
                          border: showThumbs ? "1px solid rgba(239, 68, 68, 0.5)" : "1px dashed rgba(255,255,255,0.25)",
                          color: showThumbs ? "#fca5a5" : "#94a3b8",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          flexShrink: 0,
                          padding: 4,
                          textAlign: "center",
                        }}
                      >
                        <span style={{ fontSize: "1.1rem", marginBottom: 2 }}>{showThumbs ? "🙈" : "👁️"}</span>
                        {showThumbs ? "Verdecken" : "Spoiler zeigen"}
                      </button>

                      {files.length > 7 && (
                        <button
                          onClick={() => setShowPreviewModal(true)}
                          style={{
                            width: 80,
                            height: 80,
                            borderRadius: 10,
                            background: "rgba(30, 41, 59, 0.8)",
                            border: "1px dashed rgba(255,255,255,0.25)",
                            color: "#94a3b8",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            flexShrink: 0,
                            padding: 4,
                            textAlign: "center",
                          }}
                        >
                          <span style={{ fontSize: "1.1rem", marginBottom: 2 }}>➕</span>
                          +{files.length - 7} weitere
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons for Images */}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
                  <button
                    onClick={() => setShowPreviewModal(true)}
                    style={{ background: "#252e42", borderColor: "rgba(255,255,255,0.15)" }}
                  >
                    🖼️ Alle {files.length} Bilder ansehen & sortieren
                  </button>

                  <button
                    onClick={() => setShowSolutionModal(true)}
                    style={{ background: "#252e42", borderColor: "#6366f1" }}
                  >
                    📋 Spielleiter-Lösungsliste
                  </button>

                  <button
                    onClick={shuffleFiles}
                    style={{ background: "#252e42", borderColor: "rgba(255,255,255,0.15)" }}
                    title="Mischt die Bilderreihenfolge per Zufall"
                  >
                    🔀 Reihenfolge zufällig mischen
                  </button>

                  <button
                    onClick={() => startScreenFileInputRef.current?.click()}
                    style={{ background: "#1e293b", borderColor: "#4f46e5" }}
                    title="Eigene Bilder von deiner Festplatte hinzufügen"
                  >
                    ➕ Eigene Bilder hochladen…
                  </button>
                  <input
                    ref={startScreenFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: "none" }}
                    onChange={onAddFiles}
                  />

                  {!isUsingDefaultOnly && (
                    <button
                      onClick={resetToDefaultImages}
                      style={{
                        background: "transparent",
                        borderColor: "rgba(239, 68, 68, 0.4)",
                        color: "#fca5a5",
                      }}
                      title={`Setzt die Bilderliste zurück auf die ${defaultImagesCount} mitgelieferten Standardbilder`}
                    >
                      ↩ Zurück zu Standard-Bildern ({defaultImagesCount})
                    </button>
                  )}
                </div>
              </div>

              {/* Step 2: Game Mode & Rules */}
              <div
                style={{
                  background: "#131826",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 16,
                  padding: "24px",
                  display: "grid",
                  gap: 20,
                  boxShadow: "0 4px 24px rgba(0, 0, 0, 0.25)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          background: "#4f46e5",
                          color: "#fff",
                          width: 26,
                          height: 26,
                          borderRadius: "50%",
                          display: "inline-grid",
                          placeItems: "center",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                        }}
                      >
                        2
                      </span>
                      <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Aufdeck-Modus & Effekte</h2>
                    </div>
                    <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: "0.92rem" }}>
                      {randomModeEnabled
                        ? "Wähle mehrere Aufdeckarten aus – für jedes Bild wird zufällig eine davon angewendet."
                        : "Wähle das Muster, in dem die Bilder verdeckt und Schritt für Schritt enthüllt werden."}
                    </p>
                  </div>

                  {/* Single vs. Random-Mix Toggle */}
                  <div
                    role="group"
                    aria-label="Auswahlart der Aufdeck-Modi"
                    style={{
                      display: "inline-flex",
                      background: "#0f172a",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                      borderRadius: 10,
                      padding: 3,
                      gap: 4,
                    }}
                  >
                    <button
                      type="button"
                      aria-pressed={!randomModeEnabled}
                      onClick={() => setRandomMode(false)}
                      style={{
                        fontSize: "0.84rem",
                        padding: "6px 12px",
                        borderRadius: 7,
                        border: "none",
                        background: !randomModeEnabled ? "#4f46e5" : "transparent",
                        color: !randomModeEnabled ? "#fff" : "#94a3b8",
                      }}
                    >
                      Einzelner Modus
                    </button>
                    <button
                      type="button"
                      aria-pressed={randomModeEnabled}
                      onClick={() => setRandomMode(true)}
                      style={{
                        fontSize: "0.84rem",
                        padding: "6px 12px",
                        borderRadius: 7,
                        border: "none",
                        background: randomModeEnabled ? "#4f46e5" : "transparent",
                        color: randomModeEnabled ? "#fff" : "#94a3b8",
                      }}
                    >
                      🎲 Zufalls-Mix
                    </button>
                  </div>
                </div>

                {/* Random-Mix Summary Bar */}
                {randomModeEnabled && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                      background: "rgba(79, 70, 229, 0.14)",
                      border: "1px solid rgba(99, 102, 241, 0.4)",
                      borderRadius: 10,
                      padding: "10px 14px",
                      fontSize: "0.88rem",
                      color: "#e0e7ff",
                    }}
                  >
                    <span>
                      <strong>🎲 {selectedRevealModes.length} von {REVEAL_MODES.length} Aufdeckarten im Zufalls-Mix</strong>
                      {selectedRevealModes.length >= 2
                        ? " – wechselt automatisch bei jedem Bild."
                        : " – wähle mindestens 2 für zufälligen Wechsel."}
                    </span>
                    {selectedRevealModes.length < REVEAL_MODES.length && (
                      <button
                        type="button"
                        onClick={selectAllRevealModes}
                        style={{
                          fontSize: "0.8rem",
                          padding: "4px 10px",
                          background: "#312e81",
                          borderColor: "#6366f1",
                          color: "#fff",
                        }}
                      >
                        Alle auswählen
                      </button>
                    )}
                  </div>
                )}

                {/* Mode Selection Cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: 12,
                  }}
                >
                  {REVEAL_MODES.map((m) => {
                    const active = randomModeEnabled
                      ? selectedRevealModes.includes(m.id)
                      : revealMode === m.id;
                    const isLastRemaining =
                      randomModeEnabled && active && selectedRevealModes.length <= 1;
                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={active}
                        title={
                          isLastRemaining
                            ? "Mindestens eine Aufdeckart muss ausgewählt bleiben"
                            : undefined
                        }
                        onClick={() =>
                          randomModeEnabled
                            ? toggleRevealModeInMix(m.id)
                            : setSetting("revealMode", setRevealMode, m.id)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            if (randomModeEnabled) {
                              toggleRevealModeInMix(m.id);
                            } else {
                              setSetting("revealMode", setRevealMode, m.id);
                            }
                          }
                        }}
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          background: active ? "rgba(99, 102, 241, 0.15)" : "#181f30",
                          border: active ? "2px solid #6366f1" : "1px solid rgba(255, 255, 255, 0.08)",
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
                          <strong style={{ fontSize: "1rem", color: active ? "#fff" : "#cbd5e1" }}>{m.label}</strong>
                          {randomModeEnabled ? (
                            active ? (
                              <span style={{ fontSize: "0.75rem", background: "#4f46e5", padding: "2px 8px", borderRadius: 10, color: "#fff", whiteSpace: "nowrap" }}>
                                ✓ Im Mix
                              </span>
                            ) : (
                              <span style={{ fontSize: "0.75rem", border: "1px solid rgba(255,255,255,0.2)", padding: "1px 8px", borderRadius: 10, color: "#94a3b8", whiteSpace: "nowrap" }}>
                                Aus
                              </span>
                            )
                          ) : (
                            active && (
                              <span style={{ fontSize: "0.75rem", background: "#4f46e5", padding: "2px 8px", borderRadius: 10, color: "#fff", whiteSpace: "nowrap" }}>
                                Aktiv
                              </span>
                            )
                          )}
                        </div>
                        <p style={{ margin: 0, fontSize: "0.84rem", color: "#94a3b8", lineHeight: 1.4 }}>{m.description}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Spiral Direction Sub-option */}
                {hasSpiralMode && (
                  <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#181f30", padding: "10px 16px", borderRadius: 8 }}>
                    <span style={{ fontSize: "0.9rem", color: "#cbd5e1" }}>Spiralrichtung:</span>
                    <select
                      value={spiralDirection}
                      onChange={(e) => setSetting("spiralDirection", setSpiralDirection, e.target.value)}
                    >
                      <option value="outside-in">Von Außen nach Innen</option>
                      <option value="inside-out">Von Innen nach Außen</option>
                    </select>
                  </div>
                )}

                {/* Slider Controls */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: 18,
                    background: "rgba(15, 23, 42, 0.5)",
                    padding: 16,
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  {/* Disturb Slider */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <label htmlFor="disturb-slider" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                        Störgrad & Verpixelung: <span style={{ color: "#818cf8" }}>{disturb} / 10</span>
                      </label>
                    </div>
                    <input
                      id="disturb-slider"
                      type="range"
                      min="0"
                      max="10"
                      value={disturb}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setDisturb(val);
                        stateRef.current.disturb = val;
                        publishSync("ACTION_EXECUTE");
                      }}
                      style={{ width: "100%" }}
                    />
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                      {disturb === 0
                        ? "0 = Kristallklar (nur abgedeckt)"
                        : disturb < 6
                        ? "Leichte bis mittlere Verpixelung"
                        : "Starke Verpixelung & Konfetti-Filter (Klassisch & spannend)"}
                    </div>
                  </div>

                  {/* Steps Slider */}
                  <div>
                    <label htmlFor="steps-input" style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, marginBottom: 6 }}>
                      Aufdeck-Schritte pro Bild: <span style={{ color: "#818cf8" }}>{stepsTotal}</span>
                    </label>
                    <input
                      id="steps-input"
                      type="range"
                      min="5"
                      max="60"
                      value={stepsTotal}
                      onChange={(e) => setSetting("stepsTotal", setStepsTotal, parseInt(e.target.value, 10))}
                      style={{ width: "100%" }}
                    />
                    <div style={{ display: "flex", gap: 4, marginTop: 6, alignItems: "center", flexWrap: "wrap" }}>
                      {[10, 15, 20, 30].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSetting("stepsTotal", setStepsTotal, val)}
                          style={{ padding: "3px 8px", fontSize: "0.8rem", background: stepsTotal === val ? "#4f46e5" : "#1e293b" }}
                        >
                          {val}
                        </button>
                      ))}
                      <span style={{ fontSize: "0.78rem", color: "#94a3b8", marginLeft: 4 }}>Tastendrücke bis zur Auflösung</span>
                    </div>
                  </div>

                  {/* Grid resolution / Wedges */}
                  {hasGridMode && (
                    <div>
                      <label htmlFor="tile-input" style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, marginBottom: 6 }}>
                        Rastergröße: <span style={{ color: "#818cf8" }}>{tileN} × {tileN} ({tileN * tileN} Kacheln)</span>
                      </label>
                      <input
                        id="tile-input"
                        type="range"
                        min="6"
                        max="40"
                        value={tileN}
                        onChange={(e) => setSetting("tileN", setTileN, parseInt(e.target.value, 10))}
                        style={{ width: "100%" }}
                      />
                      <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                        Weniger Kacheln = größere Stücke (Standard: 18).
                      </div>
                    </div>
                  )}
                  {hasWedgeMode && (
                    <div>
                      <label htmlFor="wedge-input" style={{ display: "block", fontSize: "0.9rem", fontWeight: 600, marginBottom: 6 }}>
                        Torten-Segmente: <span style={{ color: "#818cf8" }}>{wedgeSegments}</span>
                      </label>
                      <input
                        id="wedge-input"
                        type="range"
                        min="6"
                        max="36"
                        value={wedgeSegments}
                        onChange={(e) => setSetting("wedgeSegments", setWedgeSegments, parseInt(e.target.value, 10))}
                        style={{ width: "100%" }}
                      />
                      <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                        Anzahl der radialen Kuchenstücke (Standard: 18).
                      </div>
                    </div>
                  )}

                  {/* Auto reveal */}
                  <div>
                    <div style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: 6 }}>
                      Automatisch aufdecken:{" "}
                      <span style={{ color: "#818cf8" }}>{autoInterval > 0 ? `alle ${autoInterval} s` : "aus"}</span>
                    </div>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {[0, 2, 3, 5, 8].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSetting("autoInterval", setAutoInterval, val)}
                          style={{ padding: "3px 10px", fontSize: "0.8rem", background: autoInterval === val ? "#4f46e5" : "#1e293b" }}
                        >
                          {val === 0 ? "Aus" : `${val} s`}
                        </button>
                      ))}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                      Deckt von selbst auf und stoppt bei der Punktevergabe. Pause mit <kbd>P</kbd>.
                    </div>
                  </div>

                  {/* Sound */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 10 }}>
                    <input
                      id="sound-checkbox"
                      type="checkbox"
                      checked={soundOn}
                      onChange={(e) => setSetting("soundOn", setSoundOn, e.target.checked)}
                      style={{ width: 18, height: 18, accentColor: "#6366f1", cursor: "pointer" }}
                    />
                    <label htmlFor="sound-checkbox" style={{ fontSize: "0.9rem", cursor: "pointer" }}>
                      Soundeffekte (Aufdecken, Punkte, Finale) · Taste <kbd>M</kbd>
                    </label>
                  </div>

                  {/* HUD Checkbox */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 10 }}>
                    <input
                      id="hud-checkbox"
                      type="checkbox"
                      checked={showHud}
                      onChange={(e) => {
                        setShowHud(e.target.checked);
                        stateRef.current.showHud = e.target.checked;
                        publishSync("ACTION_EXECUTE");
                      }}
                      style={{ width: 18, height: 18, accentColor: "#6366f1", cursor: "pointer" }}
                    />
                    <label htmlFor="hud-checkbox" style={{ fontSize: "0.9rem", cursor: "pointer" }}>
                      Schritt- & Punkteanzeige neben dem Bild einblenden
                    </label>
                  </div>
                </div>
              </div>

              {/* Step 3: Teams */}
              <div
                style={{
                  background: "#131826",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 16,
                  padding: "24px",
                  display: "grid",
                  gap: 16,
                  boxShadow: "0 4px 24px rgba(0, 0, 0, 0.25)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          background: "#4f46e5",
                          color: "#fff",
                          width: 26,
                          height: 26,
                          borderRadius: "50%",
                          display: "inline-grid",
                          placeItems: "center",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                        }}
                      >
                        3
                      </span>
                      <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Teams & Punktestand</h2>
                    </div>
                    <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: "0.92rem" }}>
                      Namen anklicken zum Umbenennen. Im Spiel Punkte mit der Team-Taste oder per Mausklick vergeben.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={addTeam} disabled={!nextFreeTeamKey(teams)} style={{ background: "#252e42" }}>
                      ➕ Weiteres Team
                    </button>
                    <button onClick={resetScores} style={{ background: "#252e42", color: "#fca5a5" }}>
                      Punkte auf 0
                    </button>
                  </div>
                </div>

                {/* Team Cards Grid */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                    gap: 12,
                  }}
                >
                  {teams.map((t, i) => (
                    <div
                      key={t.key}
                      style={{
                        background: "rgba(15, 23, 42, 0.7)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        borderLeft: `5px solid ${t.color}`,
                        borderRadius: 12,
                        padding: "12px 12px 12px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 6,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: "0.82rem", color: "#94a3b8" }}>Taste <kbd>{t.key}</kbd></div>
                        <input
                          type="text"
                          value={t.name}
                          maxLength={24}
                          onChange={(e) => renameTeam(i, e.target.value)}
                          onBlur={(e) => {
                            if (!e.target.value.trim()) renameTeam(i, `Team ${t.key}`);
                          }}
                          aria-label={`Name von Team ${t.key}`}
                          title="Zum Umbenennen klicken"
                          style={{
                            width: "100%",
                            marginTop: 2,
                            fontSize: "1.05rem",
                            fontWeight: 700,
                            color: t.color,
                            background: "transparent",
                            border: "1px solid transparent",
                            borderBottom: "1px dashed rgba(255,255,255,0.2)",
                            borderRadius: 4,
                            padding: "2px 4px",
                            fontFamily: "inherit",
                          }}
                        />
                        <div style={{ fontSize: "1.4rem", fontWeight: 900, color: "#f1f5f9" }}>
                          {t.score} <span style={{ fontSize: "0.8rem", color: "#94a3b8" }}>Pkt</span>
                        </div>
                      </div>
                      {teams.length > 1 && (
                        <button
                          onClick={() => removeTeam(i)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#64748b",
                            padding: 4,
                            cursor: "pointer",
                            fontSize: "14px",
                          }}
                          title="Team entfernen"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 4: Start or Resume CTA Button */}
              <div
                style={{
                  background: "linear-gradient(180deg, #1e1b4b 0%, #131826 100%)",
                  border: "1px solid rgba(99, 102, 241, 0.4)",
                  borderRadius: 20,
                  order: compact ? -2 : 0,
                  padding: compact ? "18px 14px" : "28px 24px",
                  display: "grid",
                  placeItems: "center",
                  textAlign: "center",
                  gap: 16,
                  boxShadow: "0 10px 40px rgba(79, 70, 229, 0.2)",
                }}
              >
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
                  {/* Main Action: Resume or Start */}
                  {hasStartedBefore ? (
                    <>
                      <button
                        onClick={resumeGame}
                        disabled={!canStart}
                        className="pulse-button"
                        style={{
                          background: "linear-gradient(135deg, #16a34a 0%, #059669 100%)",
                          border: "none",
                          borderRadius: 14,
                          padding: "16px 40px",
                          fontSize: "1.3rem",
                          fontWeight: 800,
                          color: "#fff",
                          cursor: canStart ? "pointer" : "not-allowed",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 12,
                          boxShadow: "0 6px 20px rgba(34, 197, 94, 0.45)",
                        }}
                      >
                        <span>▶️</span>
                        <span>Spiel Fortsetzen (Bild {current + 1} von {files.length})</span>
                      </button>

                      <button
                        onClick={startNewGameFromBeginning}
                        disabled={!canStart}
                        style={{
                          background: "#1e293b",
                          borderColor: "rgba(255,255,255,0.2)",
                          borderRadius: 14,
                          padding: "16px 24px",
                          fontSize: "1.05rem",
                          fontWeight: 600,
                          color: "#cbd5e1",
                          cursor: canStart ? "pointer" : "not-allowed",
                        }}
                        title="Beginnt wieder bei Bild 1 und setzt alle Punkte auf 0"
                      >
                        🔄 Neues Spiel (Punkte auf 0)
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={startNewGameFromBeginning}
                      disabled={!canStart}
                      className="pulse-button"
                      style={{
                        background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                        border: "none",
                        borderRadius: 14,
                        padding: "16px 48px",
                        fontSize: "1.35rem",
                        fontWeight: 800,
                        color: "#fff",
                        cursor: canStart ? "pointer" : "not-allowed",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 12,
                        boxShadow: "0 6px 20px rgba(99, 102, 241, 0.5)",
                      }}
                    >
                      <span>🚀</span>
                      <span>Spiel Jetzt Starten</span>
                    </button>
                  )}
                </div>

                <div style={{ color: "#94a3b8", fontSize: "0.95rem" }}>
                  🎮 <strong>{files.length} Bilder</strong> • Aktuell bei: <strong>Bild {current + 1}</strong> • Modus: <strong>{revealModeLabel}</strong> • <strong>{teams.length} Teams</strong>
                </div>

                {/* Controls Cheatsheet Bar */}
                {compact ? (
                  <div style={{ fontSize: "0.85rem", color: "#cbd5e1" }}>
                    {tvConnected
                      ? "📱 Aufdecken und Punkte vergeben geht nach dem Start hier auf dem Handy."
                      : "👆 Aufs Bild tippen deckt auf, auf ein Team tippen vergibt die Punkte."}
                  </div>
                ) : (
                <div
                  style={{
                    background: "rgba(15, 23, 42, 0.75)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: 12,
                    padding: "10px 18px",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: "12px 20px",
                    fontSize: "0.82rem",
                    color: "#cbd5e1",
                  }}
                >
                  <span><kbd>Space</kbd> Aufdecken / weiter</span>
                  <span>{teams.map((t) => <kbd key={t.key} style={{ marginRight: 2 }}>{t.key}</kbd>)} Punkte vergeben</span>
                  <span><kbd>L</kbd> Sofort auflösen</span>
                  <span><kbd>N</kbd> Nächstes Bild</span>
                  <span><kbd>R</kbd> Bild neu verdecken</span>
                  <span><kbd>P</kbd> Automatik-Pause</span>
                  <span><kbd>M</kbd> Ton an/aus</span>
                  <span><kbd>F</kbd> Vollbild</span>
                  <span><kbd>Strg</kbd>+<kbd>Z</kbd> Punkte rückgängig</span>
                </div>
                )}
              </div>
            </div>

            {/* Modal 1: Image Preview & Drag/Drop Order */}
            {showPreviewModal && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0, 0, 0, 0.85)",
                  backdropFilter: "blur(6px)",
                  zIndex: 100,
                  display: "grid",
                  placeItems: "center",
                  padding: 24,
                }}
              >
                <div
                  style={{
                    background: "#131826",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: 16,
                    width: "min(100%, 880px)",
                    maxHeight: "90vh",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
                  }}
                >
                  <div
                    style={{
                      padding: "20px 24px",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.3rem" }}>
                        Bilder-Vorschau & Reihenfolge ({files.length} Bilder)
                      </h2>
                      <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#94a3b8" }}>
                        Klicke auf ein Bild, um direkt dorthin zu springen, oder verschiebe es per Drag & Drop.
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={shuffleFiles} style={{ background: "#1e293b" }}>
                        🔀 Zufällig mischen
                      </button>
                      <button
                        onClick={() => setShowPreviewModal(false)}
                        style={{ background: "#4f46e5", color: "#fff", border: "none" }}
                      >
                        Fertig
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: 24,
                      overflowY: "auto",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 16,
                      alignContent: "flex-start",
                    }}
                  >
                    {files.length === 0 && (
                      <div style={{ textAlign: "center", width: "100%", padding: "40px 0", color: "#94a3b8" }}>
                        <p>Keine Bilder mehr vorhanden.</p>
                        <button onClick={resetToDefaultImages} style={{ background: "#4f46e5", color: "#fff", border: "none", marginTop: 12 }}>
                          Standardbilder laden
                        </button>
                      </div>
                    )}
                    {files.map((f, i) => {
                      const isSelected = i === current;
                      return (
                        <div
                          key={f.url + i}
                          draggable
                          onClick={() => selectImage(i)}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            setDraggedIdx(i);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedIdx === null || draggedIdx === i) return;
                            setFiles((fs) => {
                              const arr = [...fs];
                              const item = arr.splice(draggedIdx, 1)[0];
                              arr.splice(i, 0, item);
                              stateRef.current.files = arr;
                              publishSync("ACTION_EXECUTE");
                              return arr;
                            });
                            setDraggedIdx(i);
                          }}
                          onDragEnd={() => setDraggedIdx(null)}
                          style={{
                            position: "relative",
                            width: 140,
                            height: 140,
                            borderRadius: 10,
                            overflow: "hidden",
                            border: isSelected
                              ? "2px solid #4ade80"
                              : draggedIdx === i
                              ? "2px dashed #6366f1"
                              : "2px solid rgba(255,255,255,0.1)",
                            opacity: draggedIdx === i ? 0.4 : 1,
                            cursor: "grab",
                            background: "#090d16",
                            transition: "border-color 0.2s",
                          }}
                          title={`Bild ${i + 1}: ${formatImageName(f.name)}`}
                        >
                          <img
                            src={f.url}
                            alt={f.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
                          />
                          {isSelected && (
                            <span
                              style={{
                                position: "absolute",
                                top: 6,
                                left: 6,
                                background: "#4ade80",
                                color: "#000",
                                fontSize: "10px",
                                fontWeight: "bold",
                                padding: "2px 6px",
                                borderRadius: 4,
                              }}
                            >
                              AKTUELL
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const updated = files.filter((_, idx) => idx !== i);
                              setFiles(updated);
                              stateRef.current.files = updated;
                              publishSync("ACTION_EXECUTE");
                            }}
                            style={{
                              position: "absolute",
                              top: 6,
                              right: 6,
                              background: "rgba(0,0,0,0.75)",
                              color: "#f87171",
                              border: "1px solid rgba(255,255,255,0.1)",
                              borderRadius: "50%",
                              width: 26,
                              height: 26,
                              padding: 0,
                              display: "grid",
                              placeItems: "center",
                              cursor: "pointer",
                              fontSize: "12px",
                              lineHeight: 1,
                            }}
                            title="Bild entfernen"
                          >
                            ✕
                          </button>
                          <div
                            style={{
                              position: "absolute",
                              bottom: 0,
                              left: 0,
                              right: 0,
                              background: "rgba(0,0,0,0.75)",
                              color: "#fff",
                              fontSize: "11px",
                              padding: "4px 8px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {i + 1}. {formatImageName(f.name)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      padding: "12px 24px",
                      borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                      color: "#94a3b8",
                      fontSize: "0.88rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <span>💡 Klicke auf ein Bild, um es als nächstes Bild festzulegen, oder ziehe es per Drag & Drop.</span>
                    {!isUsingDefaultOnly && (
                      <button
                        onClick={resetToDefaultImages}
                        style={{ fontSize: "0.8rem", background: "transparent", color: "#fca5a5", border: "1px solid rgba(239, 68, 68, 0.3)" }}
                      >
                        ↩ Auf Standard-Bilder ({defaultImagesCount}) zurücksetzen
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Modal 2: Solution List / Cheat Sheet for Presenter */}
            {showSolutionModal && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0, 0, 0, 0.88)",
                  backdropFilter: "blur(6px)",
                  zIndex: 110,
                  display: "grid",
                  placeItems: "center",
                  padding: 24,
                }}
              >
                <div
                  style={{
                    background: "#131826",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: 16,
                    width: "min(100%, 940px)",
                    maxHeight: "90vh",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
                  }}
                >
                  <div
                    style={{
                      padding: "20px 24px",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.3rem", display: "flex", alignItems: "center", gap: 8 }}>
                        <span>📋</span>
                        <span>Spielleiter-Lösungsliste ({files.length} Bilder)</span>
                      </h2>
                      <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#94a3b8" }}>
                        Reihenfolge & deutsche Lösungsbegriffe für den Moderator
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button
                        onClick={copySolutionList}
                        style={{ background: copiedNotification ? "#059669" : "#1e293b", fontSize: "0.85rem" }}
                      >
                        {copiedNotification ? "✅ Kopiert!" : "📋 Liste kopieren"}
                      </button>
                      <button
                        onClick={() => window.print()}
                        style={{ background: "#4f46e5", color: "#fff", border: "none", fontSize: "0.85rem" }}
                      >
                        🖨️ Drucken / PDF
                      </button>
                      <button
                        onClick={() => setShowSolutionModal(false)}
                        style={{ background: "#252e42", fontSize: "0.85rem" }}
                      >
                        Schließen
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: 24,
                      overflowY: "auto",
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                      gap: 12,
                    }}
                  >
                    {files.map((f, i) => (
                      <div
                        key={f.url + i}
                        style={{
                          background: "#181f30",
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                          borderRadius: 10,
                          padding: 10,
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 8,
                            overflow: "hidden",
                            background: "#000",
                            flexShrink: 0,
                            border: "1px solid rgba(255,255,255,0.1)",
                          }}
                        >
                          <img
                            src={f.url}
                            alt={f.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: "0.75rem", color: "#818cf8", fontWeight: 700 }}>
                            #{i + 1}
                          </div>
                          <div
                            style={{
                              fontSize: "0.95rem",
                              fontWeight: 700,
                              color: "#f8fafc",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={formatImageName(f.name)}
                          >
                            {formatImageName(f.name)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      padding: "12px 24px",
                      borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                      color: "#94a3b8",
                      fontSize: "0.85rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>💡 Tipp: Du kannst diese Liste vorab ausdrucken oder auf deinem Smartphone öffnen.</span>
                    <button
                      onClick={() => setShowSolutionModal(false)}
                      style={{ fontSize: "0.8rem", background: "transparent", color: "#cbd5e1" }}
                    >
                      Schließen
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      ) : tvConnected ? (
        /* VIEW 4: HANDY ALS STEUERUNG, DER FERNSEHER ZEIGT DAS BILD */
        <PhoneRemote
          lost={tv.status === "lost"}
          file={currentFile}
          solution={currentSolutionName}
          imageLabel={`Bild ${current + 1} von ${files.length}`}
          modeLabel={randomModeEnabled ? currentRevealModeLabel : ""}
          stepIndex={stepIndex}
          stepsTotal={stepsTotal}
          points={pointsForStep(stepIndex, stepsTotal, 20)}
          teams={teams}
          lastAward={lastAward}
          isLastImage={isLastImage}
          autoInterval={autoInterval}
          autoPaused={autoPaused}
          soundOn={soundOn}
          showFinale={showFinale}
          onAdvance={advance}
          onPrevStep={prevStep}
          onSolve={solveRound}
          onNextImage={nextImage}
          onReset={resetRound}
          onAward={awardTeam}
          onUndo={undoLastAward}
          onToggleAuto={toggleAutoPause}
          onToggleSound={toggleSound}
          onOpenFinale={openFinale}
          onCloseFinale={closeFinale}
          onNewGame={startNewGameFromBeginning}
          onHome={backToMenu}
          onDisconnect={disconnectTv}
        />
      ) : (
        /* VIEW 3: ACTIVE IN-GAME SCREEN (BEAMER / MAIN / FERNSEHER) */
        <div
          className="game-root"
          inert={isTv}
          style={{ display: "grid", gridTemplateRows: compact || isTv ? "minmax(0, 1fr)" : "auto minmax(0, 1fr)", background: "#0c0e14" }}
        >
          {!compact && !isTv && <header
            style={{
              display: "flex",
              gap: 6,
              alignItems: "center",
              padding: "8px 12px",
              background: "#0f172a",
              color: "#fff",
              borderBottom: "1px solid rgba(255,255,255,0.1)",
              flexWrap: "wrap",
              position: "relative",
              zIndex: 30,
            }}
          >
            <button
              onClick={backToMenu}
              style={{ ...headerBtn, color: "#cbd5e1" }}
              title="Zurück zum Startbildschirm & Einstellungen"
            >
              🏠 Menü
            </button>
            <strong style={{ fontSize: "0.95rem", margin: "0 6px", whiteSpace: "nowrap" }}>
              Bild {current + 1} / {files.length}
            </strong>

            <button style={headerBtn} onClick={prevStep} title="Einen Schritt zurück">◀</button>
            <button
              style={{ ...headerBtn, background: "#312e81", borderColor: "#6366f1", color: "#e0e7ff", minWidth: 150 }}
              onClick={advance}
              title="Leertaste: nächster Schritt; ist das Bild aufgedeckt, geht es zum nächsten Bild"
            >
              {stepIndex >= stepsTotal ? (isLastImage ? "🏆 Finale (Space)" : "Nächstes Bild ▶ (Space)") : "Schritt ▶ (Space)"}
            </button>
            <button style={headerBtn} onClick={solveRound}>Lösen (L)</button>
            <button style={headerBtn} onClick={nextImage}>{isLastImage ? "🏆 Finale (N)" : "Bild ⏭ (N)"}</button>
            <button style={headerBtn} onClick={resetRound} title="Aktuelles Bild neu verdecken">↺ (R)</button>
            {autoInterval > 0 && (
              <button
                style={{
                  ...headerBtn,
                  background: autoPaused ? "#422006" : "#052e16",
                  borderColor: autoPaused ? "#a16207" : "#16a34a",
                  color: autoPaused ? "#fde68a" : "#bbf7d0",
                }}
                onClick={toggleAutoPause}
                title={`Automatisches Aufdecken alle ${autoInterval} s (Taste P)`}
              >
                {autoPaused ? "▶ Auto (P)" : "⏸ Auto (P)"}
              </button>
            )}

            <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
              <button style={headerBtn} onClick={toggleSound} title="Soundeffekte an/aus (Taste M)">
                {soundOn ? "🔊" : "🔇"}
              </button>
              <button style={headerBtn} onClick={() => fileInputRef.current?.click()} title="Eigene Bilder hinzufügen">➕ Bilder</button>
              <input ref={fileInputRef} type="file" multiple accept="image/*" style={{ display: "none" }} onChange={onAddFiles} />
              {/* Lösung nur in der Spielleiter-Konsole, nie auf dem Beamer */}
              <button
                onClick={openControllerWindow}
                style={{ ...headerBtn, color: "#e0e7ff" }}
                title="Öffnet die Spielleiter-Konsole mit der Lösung in einem eigenen Fenster (nicht auf dem Beamer zeigen)"
              >
                🖥️ Konsole
              </button>
              <button
                onClick={openFinale}
                style={{ ...headerBtn, background: "#422006", borderColor: "#a16207", color: "#fde68a" }}
                title="Spiel beenden und Siegerehrung zeigen"
              >
                🏆 Finale
              </button>
            </div>
          </header>}

          <div
            style={{
              position: "relative",
              display: "grid",
              minHeight: 0,
              gridTemplateColumns: !compact
                ? "minmax(0, 1fr) clamp(210px, 19vw, 330px)"
                : portrait
                ? "minmax(0, 1fr)"
                : "56px minmax(0, 1fr) clamp(170px, 25vw, 230px)",
              gridTemplateRows: compact && portrait ? "minmax(0, 1fr) auto auto" : "minmax(0, 1fr)",
            }}
          >
            {/* Handy: schmale Leiste mit den wichtigsten Knöpfen */}
            {compact && (
              <nav
                style={{
                  order: portrait ? 3 : 0,
                  display: "flex",
                  flexDirection: portrait ? "row" : "column",
                  justifyContent: "space-between",
                  gap: 6,
                  padding: 6,
                  background: "#0f172a",
                }}
              >
                <button className="touch-btn" onClick={() => setShowGameMenu(true)} aria-label="Spielmenü">☰</button>
                {autoInterval > 0 && (
                  <button className="touch-btn" onClick={toggleAutoPause} aria-label={autoPaused ? "Automatik fortsetzen" : "Automatik pausieren"}>
                    {autoPaused ? "▶" : "⏸"}
                  </button>
                )}
                <button className="touch-btn" onClick={solveRound} disabled={stepIndex >= stepsTotal} aria-label="Bild auflösen">💡</button>
                <button className="touch-btn" onClick={nextImage} aria-label={isLastImage ? "Zum Finale" : "Nächstes Bild"}>
                  {isLastImage ? "🏆" : "⏭"}
                </button>
              </nav>
            )}

            {/* Interactive Game Canvas: Antippen deckt den nächsten Schritt auf */}
            <div
              onClick={(e) => {
                if (compact || e.nativeEvent.pointerType === "touch") advance();
              }}
              style={{ order: compact ? 1 : 0, position: "relative", background: "#0b0e14", minWidth: 0, minHeight: 0, overflow: "hidden" }}
            >
              <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
            </div>

            {/* Punkteleiste für den Beamer */}
            <aside
              style={{
                background: "#0f1422",
                borderLeft: "1px solid rgba(255,255,255,0.08)",
                order: compact ? 2 : 0,
                padding: compact ? 8 : 12,
                display: (compact && (portrait || teams.length > 3)) || (isTv && teams.length > 4) ? "grid" : "flex",
                alignContent: "start",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                flexDirection: "column",
                gap: compact ? 6 : 10,
                overflowY: "auto",
                maxHeight: compact && portrait ? "45vh" : undefined,
              }}
            >
              {showHud && (
                <div style={{ gridColumn: "1 / -1", flexShrink: 0, background: "#151b2c", borderRadius: 12, padding: compact ? "6px 10px" : "10px 12px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: compact ? "0.75rem" : "0.85rem", color: "#94a3b8" }}>
                    <span>{compact || isTv ? `Bild ${current + 1}/${files.length} · ${stepIndex}/${stepsTotal}` : `Schritt ${stepIndex} / ${stepsTotal}`}</span>
                    {autoInterval > 0 && stepIndex < stepsTotal && !lastAward && (
                      <span style={{ color: autoPaused ? "#fbbf24" : "#4ade80" }}>{autoPaused ? "⏸ Pause" : "⏱ Auto"}</span>
                    )}
                  </div>
                  <div style={{ height: 6, background: "#1e293b", borderRadius: 3, overflow: "hidden", margin: "6px 0 8px" }}>
                    <div
                      style={{
                        width: `${(stepIndex / stepsTotal) * 100}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #6366f1, #4ade80)",
                        transition: "width 0.3s",
                      }}
                    />
                  </div>
                  <div style={{ fontSize: "clamp(1.4rem, 2.4vw, 2.2rem)", fontWeight: 900, color: lastAward ? "#64748b" : "#4ade80", lineHeight: 1.1 }}>
                    {lastAward ? "Vergeben ✓" : `${pointsForStep(stepIndex, stepsTotal, 20)} Punkte`}
                  </div>
                </div>
              )}

              {/* Am Handy gibt es keine Konsole: Lösung zeigen, sobald das Bild ganz aufgedeckt ist. Ebenso auf dem Fernseher */}
              {(compact || isTv) && stepIndex >= stepsTotal && (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    flexShrink: 0,
                    padding: "6px 10px",
                    borderRadius: 12,
                    background: "#312e81",
                    border: "1px solid #818cf8",
                    fontSize: isTv ? "clamp(1.2rem, 1.9vw, 2.2rem)" : "1.05rem",
                    fontWeight: 800,
                    lineHeight: 1.2,
                    overflowWrap: "break-word",
                  }}
                >
                  {currentSolutionName}
                </div>
              )}

              {teams.map((t, i) => {
                const isWinner = lastAward && lastAward.teamIdx === i;
                return (
                  <button
                    key={t.key}
                    onClick={() => awardTeam(i)}
                    disabled={!!lastAward && !isWinner}
                    title={`Punkte geben (Taste ${t.key})`}
                    style={{
                      display: "block",
                      textAlign: "left",
                      width: "100%",
                      flexShrink: 0,
                      padding: compact ? "6px 10px" : "10px 12px",
                      borderRadius: 12,
                      background: isWinner ? `${t.color}33` : "#151b2c",
                      border: `2px solid ${isWinner ? t.color : "rgba(255,255,255,0.06)"}`,
                      borderLeft: `8px solid ${t.color}`,
                      opacity: lastAward && !isWinner ? 0.55 : 1,
                      cursor: lastAward ? "default" : "pointer",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: "clamp(0.95rem, 1.4vw, 1.25rem)",
                          fontWeight: 800,
                          color: t.color,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {t.name}
                      </span>
                      {!compact && !isTv && <kbd style={{ flexShrink: 0 }}>{t.key}</kbd>}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                      <span
                        key={t._lastAward}
                        style={{
                          fontSize: compact ? "1.7rem" : "clamp(2rem, 3.6vw, 3.4rem)",
                          fontWeight: 900,
                          color: "#f8fafc",
                          display: "inline-block",
                          lineHeight: 1.1,
                          animation: t._lastAward ? "scorePop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)" : "none",
                        }}
                      >
                        {t.score}
                      </span>
                      {isWinner && <span style={{ color: t.color, fontWeight: 800 }}>+{lastAward.pts}</span>}
                    </div>
                  </button>
                );
              })}

              {isTv && tv.status === "lost" && (
                <div style={{ gridColumn: "1 / -1", flexShrink: 0, marginTop: "auto", display: "flex", alignItems: "center", gap: 10, fontSize: "clamp(0.8rem, 1vw, 1.1rem)", color: "#fbbf24" }}>
                  <TvQr url={tv.url} size="clamp(90px, 9vw, 170px)" />
                  Handy nicht erreichbar. Zum Verbinden neu scannen.
                </div>
              )}

              {lastAward && !isTv && (
                <button
                  onClick={undoLastAward}
                  style={{
                    ...headerBtn,
                    background: "#450a0a",
                    borderColor: "#991b1b",
                    color: "#fecaca",
                    gridColumn: "1 / -1",
                    flexShrink: 0,
                    ...(compact ? { padding: "9px" } : {}),
                  }}
                  title="Punktevergabe rückgängig machen (Strg+Z)"
                >
                  ↩ Rückgängig
                </button>
              )}
            </aside>

            {compact && showGameMenu && (
              <div
                onClick={() => setShowGameMenu(false)}
                style={{ position: "absolute", inset: 0, zIndex: 35, background: "rgba(0,0,0,0.75)", display: "grid", placeItems: "center", padding: 12 }}
              >
                <div
                  role="dialog"
                  aria-label="Spielmenü"
                  onClick={() => setShowGameMenu(false)}
                  style={{
                    width: "min(520px, 100%)",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 8,
                    padding: 12,
                    background: "#131826",
                    border: "1px solid rgba(255,255,255,0.15)",
                    borderRadius: 16,
                  }}
                >
                  <button className="menu-btn" onClick={prevStep}>◀ Schritt zurück</button>
                  <button className="menu-btn" onClick={resetRound}>↺ Neu verdecken</button>
                  <button className="menu-btn" onClick={toggleSound}>{soundOn ? "🔊 Ton ist an" : "🔇 Ton ist aus"}</button>
                  <button className="menu-btn" onClick={toggleFullscreen}>⛶ Vollbild</button>
                  <button className="menu-btn" onClick={openFinale}>🏆 Finale</button>
                  <button className="menu-btn" onClick={backToMenu}>🏠 Startseite</button>
                  <button className="menu-btn" style={{ gridColumn: "1 / -1", background: "#312e81" }}>Weiterspielen</button>
                </div>
              </div>
            )}

            {showFinale && (
              <Finale
                compact={compact}
                showButtons={!isTv}
                teams={teams}
                imagesPlayed={current + 1}
                onClose={closeFinale}
                onNewGame={startNewGameFromBeginning}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
