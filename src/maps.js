/**
 * Eclipseline (by Vega Forge) — Authentic 6 Bio-Celestial Biomes,
 * 24 Bespoke Society Landmarks, Macro-World Scaler, Hazard-Nudged Sigils I & II,
 * Deep-Frozen MAPS, and 85%-Human-Detour pickRobberVariant().
 */

export const ASPECT = 16 / 9;
export const SPRITE_PX = 44;

export function dist(a, b) {
  return Math.hypot(a.x - b.x, (a.y - b.y) * ASPECT);
}

export function distToSegment(p, a, b) {
  const px = p.x;
  const py = p.y * ASPECT;
  const ax = a.x;
  const ay = a.y * ASPECT;
  const bx = b.x;
  const by = b.y * ASPECT;
  const vx = bx - ax;
  const vy = by - ay;
  const l2 = vx * vx + vy * vy || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

export function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyAtlasInfo(date = new Date()) {
  const localMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const epoch = new Date(2026, 10, 1); // 2026-11-01 local midnight
  const dayNum = Math.max(1, Math.floor((localMidnight - epoch) / 86400000) + 1);
  const dow = localMidnight.getDay();
  const isWeekend = dow === 0 || dow === 6;
  const lunarPhase = ['New Eclipse', 'Waxing Brass', 'Full Corona', 'Waning Ink'][Math.floor((dayNum % 28) / 7)];
  const eventKeys = ['lamplighter', 'signal_relay', 'festival_lanterns'];
  const eventLabels = {
    lamplighter: 'Guild Lamplighter Walk — brass streetlamps ignite down the west flank',
    signal_relay: 'Night-Watch Signal Relay — amber beacons ignite as the Robber crosses mid-map',
    festival_lanterns: 'Festival Lantern Drift — ochre paper lanterns rise across the eclipse sky',
  };
  const eventKey = eventKeys[dayNum % 3];
  const seed = hashStr(`ECLIPSELINE-ATLAS-${dayNum}`);
  return Object.freeze({
    dayNum,
    seed,
    isWeekend,
    lunarPhase,
    eventKey,
    eventLabel: eventLabels[eventKey],
  });
}

// 24 Bespoke Living-Society Civic Landmarks (4 per Biome)
export const BIOME_LANDMARKS = Object.freeze({
  starbrook: [
    { x: 0.14, y: 0.72, kind: 'lantern', label: 'Lamplighter Post' },
    { x: 0.86, y: 0.58, kind: 'bell', label: 'Old Tollhouse' },
    { x: 0.16, y: 0.30, kind: 'stall', label: 'River Herbalist' },
    { x: 0.86, y: 0.22, kind: 'shrine', label: 'Moonwell Shrine' },
  ],
  chasm: [
    { x: 0.13, y: 0.74, kind: 'lantern', label: 'Cliff Beacon' },
    { x: 0.87, y: 0.62, kind: 'bell', label: 'Rune Toll-Gate' },
    { x: 0.14, y: 0.26, kind: 'stall', label: 'Suspension Winch' },
    { x: 0.86, y: 0.20, kind: 'shrine', label: 'Astrolabe Spire' },
  ],
  docks: [
    { x: 0.14, y: 0.72, kind: 'lantern', label: 'Foghorn Post' },
    { x: 0.86, y: 0.68, kind: 'bell', label: 'Harbor Customs' },
    { x: 0.15, y: 0.28, kind: 'stall', label: 'Spice Wharf Crate' },
    { x: 0.86, y: 0.22, kind: 'shrine', label: 'Tide-Watcher Pier' },
  ],
  sundial: [
    { x: 0.14, y: 0.70, kind: 'lantern', label: 'Brass Pigeon Coop' },
    { x: 0.87, y: 0.54, kind: 'bell', label: 'Choir Bell-Arch' },
    { x: 0.15, y: 0.26, kind: 'stall', label: 'Relic Peddler' },
    { x: 0.85, y: 0.18, kind: 'shrine', label: 'Great Sundial Lens' },
  ],
  market: [
    { x: 0.13, y: 0.72, kind: 'lantern', label: 'Bone-Lantern Arch' },
    { x: 0.87, y: 0.58, kind: 'bell', label: 'Night-Watch Bell' },
    { x: 0.16, y: 0.28, kind: 'stall', label: 'Saffron Guild Stall' },
    { x: 0.86, y: 0.20, kind: 'shrine', label: 'Ossuary Archivist' },
  ],
  observatory: [
    { x: 0.14, y: 0.72, kind: 'lantern', label: 'Ice-Lantern Post' },
    { x: 0.87, y: 0.62, kind: 'bell', label: 'Frost Signal-Bell' },
    { x: 0.16, y: 0.26, kind: 'stall', label: 'Supply Sled Depot' },
    { x: 0.86, y: 0.18, kind: 'shrine', label: 'Great Brass Telescope' },
  ],
});

const RAW_MAPS = [
  {
    id: 'starbrook',
    name: 'Starbrook Crossing',
    img: './assets/maps/starbrook.jpg',
    chaosType: 'spores',
    chaosColor: '#2AF5FF',
    desc: 'A sprawling moonlit glade split by a deep starry brook. Stay on dry banks, stepping stones, or the stone bridge—wading through deep water or colliding with darting beasts kills your momentum.',
    optimalClue: 'Use the lower rune stepping stones, center stone bridge, or upper ford to cross dry.',
    robberClue: 'The Robber avoids deep water by aiming for dry banks and bridges, dynamically swerving around charging stags and foxes.',
    decoyClue: 'Deep starry brook slows wading by 58%; colliding with live foxes/stags startles and stalls runners.',
    lore: 'Old Tollhouse wardens tax pilgrims crossing the luminous brook. Starbrook Stags are antlered shadow-elk drawn to comet-spores.',
    origin: { x: 0.30, y: 0.79 },
    exit: { x: 0.84, y: 0.11 },
    robberPath: [
      { x: 0.30, y: 0.79 }, { x: 0.48, y: 0.65 }, { x: 0.56, y: 0.56 }, { x: 0.44, y: 0.48 },
      { x: 0.62, y: 0.42 }, { x: 0.74, y: 0.38 }, { x: 0.68, y: 0.31 }, { x: 0.78, y: 0.22 }, { x: 0.84, y: 0.11 },
    ],
    wildlife: [
      { label: 'Fox', color: '#9B5CFF', speed: 0.68, phase: 0.0, erratic: 0.025, path: [{ x: 0.12, y: 0.64 }, { x: 0.36, y: 0.52 }, { x: 0.58, y: 0.48 }, { x: 0.38, y: 0.34 }, { x: 0.16, y: 0.46 }] },
      { label: 'Stag', color: '#D06CFF', speed: 0.58, phase: 0.45, erratic: 0.02, path: [{ x: 0.90, y: 0.72 }, { x: 0.74, y: 0.58 }, { x: 0.86, y: 0.42 }, { x: 0.58, y: 0.54 }, { x: 0.78, y: 0.68 }] },
      { label: 'Wisp', color: '#53F6FF', speed: 0.82, phase: 0.2, erratic: 0.03, path: [{ x: 0.20, y: 0.34 }, { x: 0.52, y: 0.62 }, { x: 0.78, y: 0.34 }, { x: 0.44, y: 0.40 }] },
      { label: 'Stalker', color: '#B14BFF', speed: 0.72, phase: 0.75, erratic: 0.025, path: [{ x: 0.84, y: 0.54 }, { x: 0.46, y: 0.68 }, { x: 0.26, y: 0.58 }, { x: 0.62, y: 0.42 }] },
    ],
    fastZones: [
      { x: 0.77, y: 0.40, r: 0.09, label: 'Stone Bridge' },
    ],
    fordZones: [
      { x: 0.52, y: 0.63, r: 0.10, label: 'Stepping Stones' },
      { x: 0.72, y: 0.31, r: 0.08, label: 'Upper Stones' },
    ],
    fires: [
      { x: 0.41, y: 0.52, r: 0.055, label: 'Wildfire' },
    ],
    wagons: [
      { x: 0.61, y: 0.37, r: 0.06, angle: -0.45, label: 'Tipped Wagon' },
    ],
    waterZones: [
      { x: 0.34, y: 0.67, r: 0.08, label: 'Deep Brook' },
      { x: 0.64, y: 0.51, r: 0.09, label: 'Deep Brook' },
      { x: 0.83, y: 0.24, r: 0.07, label: 'Stream Bend' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.51, y: 0.63 }, { x: 0.76, y: 0.41 }, { x: 0.84, y: 0.11 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.38, y: 0.56 }, { x: 0.58, y: 0.36 }, { x: 0.84, y: 0.11 }],
    ],
  },
  {
    id: 'chasm',
    name: 'Amethyst Rune Chasm',
    img: './assets/maps/chasm.jpg',
    chaosType: 'lightning',
    chaosColor: '#B86BFF',
    desc: 'Basalt cliffs suspended over a starry abyss. Stick to dry ledges and golden rune bridges—slipping into the chasm drops footing to a crawl while raven flocks harass every crossing.',
    optimalClue: 'Twin golden rune bridges and dry eastern cliff paths maintain full sprint speed.',
    robberClue: 'The Robber hugs solid basalt ledges and rune bridges while swerving away from swooping ravens.',
    decoyClue: 'Starry chasm void slows footing heavily; skeletal ravens force sudden evasive dodges.',
    lore: 'Suspension Guild keepers maintain twin brass rune-spans over the singing void. Chasm Ravens dive at glinting coins.',
    origin: { x: 0.30, y: 0.78 },
    exit: { x: 0.72, y: 0.24 },
    robberPath: [
      { x: 0.30, y: 0.78 }, { x: 0.48, y: 0.66 }, { x: 0.34, y: 0.54 }, { x: 0.24, y: 0.45 },
      { x: 0.36, y: 0.38 }, { x: 0.50, y: 0.32 }, { x: 0.66, y: 0.30 }, { x: 0.72, y: 0.24 },
    ],
    wildlife: [
      { label: 'Raven I', color: '#B266FF', speed: 0.82, phase: 0.1, erratic: 0.03, path: [{ x: 0.90, y: 0.68 }, { x: 0.70, y: 0.54 }, { x: 0.86, y: 0.38 }, { x: 0.54, y: 0.48 }, { x: 0.80, y: 0.64 }] },
      { label: 'Raven II', color: '#9B5CFF', speed: 0.76, phase: 0.6, erratic: 0.03, path: [{ x: 0.14, y: 0.62 }, { x: 0.34, y: 0.48 }, { x: 0.14, y: 0.32 }, { x: 0.44, y: 0.38 }, { x: 0.20, y: 0.54 }] },
      { label: 'Shard', color: '#E19BFF', speed: 0.90, phase: 0.35, erratic: 0.035, path: [{ x: 0.24, y: 0.38 }, { x: 0.76, y: 0.62 }, { x: 0.62, y: 0.34 }, { x: 0.32, y: 0.58 }] },
      { label: 'Crow', color: '#7D3CFF', speed: 0.72, phase: 0.85, erratic: 0.025, path: [{ x: 0.84, y: 0.48 }, { x: 0.46, y: 0.66 }, { x: 0.22, y: 0.46 }, { x: 0.68, y: 0.42 }] },
    ],
    fastZones: [
      { x: 0.30, y: 0.53, r: 0.09, label: 'Lower Rune Bridge' },
      { x: 0.48, y: 0.33, r: 0.09, label: 'Upper Rune Bridge' },
    ],
    fordZones: [
      { x: 0.46, y: 0.65, r: 0.09, label: 'Stone Ledge' },
    ],
    fires: [
      { x: 0.68, y: 0.54, r: 0.055, label: 'Brazier Fire' },
    ],
    wagons: [
      { x: 0.74, y: 0.40, r: 0.06, angle: 0.35, label: 'Smashed Cart' },
    ],
    waterZones: [
      { x: 0.49, y: 0.46, r: 0.10, label: 'Chasm Void' },
      { x: 0.56, y: 0.38, r: 0.08, label: 'Abyss Drop' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.56, y: 0.61 }, { x: 0.75, y: 0.44 }, { x: 0.72, y: 0.14 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.34, y: 0.53 }, { x: 0.26, y: 0.43 }, { x: 0.49, y: 0.33 }, { x: 0.72, y: 0.14 }],
    ],
  },
  {
    id: 'docks',
    name: 'Lantern Tide Docks',
    img: './assets/maps/docks.jpg',
    chaosType: 'fog',
    chaosColor: '#5AF2FF',
    desc: 'Interlocking timber piers over a dark midnight sea. Keep your footing on planks and dry mud—falling off piers into harbor water drains speed while foxes sprint the catwalks.',
    optimalClue: 'Stay strictly on the timber boardwalks or the worn boathouse dirt lane.',
    robberClue: 'The Robber strictly avoids open harbor water, cutting along timber piers and dodging wharf foxes.',
    decoyClue: 'Open harbor water between piers imposes heavy swimming drag; foxes patrol the intersections.',
    lore: 'Harbor Customs officers light amber fog-beacons for midnight spice barges. Wharf Foxes patrol wet timber planks.',
    origin: { x: 0.30, y: 0.79 },
    exit: { x: 0.72, y: 0.24 },
    robberPath: [
      { x: 0.30, y: 0.79 }, { x: 0.44, y: 0.64 }, { x: 0.26, y: 0.55 }, { x: 0.34, y: 0.44 },
      { x: 0.26, y: 0.36 }, { x: 0.44, y: 0.30 }, { x: 0.62, y: 0.27 }, { x: 0.72, y: 0.24 },
    ],
    wildlife: [
      { label: 'Fox I', color: '#9B5CFF', speed: 0.78, phase: 0.0, erratic: 0.025, path: [{ x: 0.18, y: 0.54 }, { x: 0.50, y: 0.56 }, { x: 0.84, y: 0.66 }, { x: 0.56, y: 0.50 }, { x: 0.24, y: 0.54 }] },
      { label: 'Fox II', color: '#C06CFF', speed: 0.70, phase: 0.5, erratic: 0.025, path: [{ x: 0.86, y: 0.62 }, { x: 0.60, y: 0.48 }, { x: 0.40, y: 0.40 }, { x: 0.68, y: 0.44 }, { x: 0.80, y: 0.60 }] },
      { label: 'Gull', color: '#53F6FF', speed: 0.88, phase: 0.25, erratic: 0.035, path: [{ x: 0.16, y: 0.36 }, { x: 0.82, y: 0.46 }, { x: 0.42, y: 0.66 }, { x: 0.74, y: 0.30 }] },
      { label: 'Tide', color: '#8F5BFF', speed: 0.66, phase: 0.7, erratic: 0.02, path: [{ x: 0.72, y: 0.68 }, { x: 0.34, y: 0.46 }, { x: 0.58, y: 0.34 }, { x: 0.44, y: 0.58 }] },
    ],
    fastZones: [
      { x: 0.48, y: 0.54, r: 0.10, label: 'Center Pier' },
      { x: 0.54, y: 0.30, r: 0.09, label: 'Upper Pier' },
    ],
    fordZones: [
      { x: 0.30, y: 0.44, r: 0.09, label: 'Wet Stone Quay' },
    ],
    fires: [
      { x: 0.40, y: 0.58, r: 0.055, label: 'Tar Fire' },
    ],
    wagons: [
      { x: 0.36, y: 0.36, r: 0.06, angle: -0.6, label: 'Tipped Cargo Cart' },
    ],
    waterZones: [
      { x: 0.70, y: 0.56, r: 0.10, label: 'Deep Harbor' },
      { x: 0.56, y: 0.68, r: 0.09, label: 'Boat Basin' },
      { x: 0.82, y: 0.38, r: 0.09, label: 'Open Sea' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.48, y: 0.61 }, { x: 0.62, y: 0.44 }, { x: 0.72, y: 0.14 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.26, y: 0.54 }, { x: 0.31, y: 0.37 }, { x: 0.58, y: 0.27 }, { x: 0.72, y: 0.14 }],
    ],
  },
  {
    id: 'sundial',
    name: 'Sundial Spire Courtyard',
    img: './assets/maps/sundial.jpg',
    chaosType: 'eclipse',
    chaosColor: '#FFB800',
    desc: 'A sunken star-chart marble plaza ringed by overgrown ruins. Marble paving is lightning-fast, while thorny bramble pits and orbiting astral beasts slow careless shortcuts.',
    optimalClue: 'Keep to the smooth cracked marble sundial slabs and upper flagstone ramp.',
    robberClue: 'The Robber sprints the marble sundial and weaves dynamically around the orbiting hare and stag.',
    decoyClue: 'Overgrown indigo brambles snare boots; orbiting astral beasts force sudden evasive turns.',
    lore: 'Solar Choir archivists measure eclipse hours beneath the marble astrolabe. Astral Hares and Orbit Wisps spin in locked ellipses.',
    origin: { x: 0.30, y: 0.79 },
    exit: { x: 0.72, y: 0.24 },
    robberPath: [
      { x: 0.30, y: 0.79 }, { x: 0.48, y: 0.65 }, { x: 0.42, y: 0.52 }, { x: 0.56, y: 0.46 },
      { x: 0.70, y: 0.43 }, { x: 0.74, y: 0.32 }, { x: 0.72, y: 0.24 },
    ],
    wildlife: [
      { label: 'Hare', color: '#D06CFF', speed: 0.90, phase: 0.2, erratic: 0.035, path: [{ x: 0.88, y: 0.52 }, { x: 0.68, y: 0.42 }, { x: 0.84, y: 0.34 }, { x: 0.72, y: 0.60 }, { x: 0.88, y: 0.52 }] },
      { label: 'Stag', color: '#9B5CFF', speed: 0.68, phase: 0.7, erratic: 0.025, path: [{ x: 0.84, y: 0.68 }, { x: 0.64, y: 0.60 }, { x: 0.42, y: 0.54 }, { x: 0.68, y: 0.66 }, { x: 0.84, y: 0.68 }] },
      { label: 'Orbit I', color: '#FFD66E', speed: 0.80, phase: 0.0, erratic: 0.025, path: [{ x: 0.26, y: 0.48 }, { x: 0.56, y: 0.36 }, { x: 0.80, y: 0.50 }, { x: 0.52, y: 0.64 }, { x: 0.26, y: 0.48 }] },
      { label: 'Orbit II', color: '#B46BFF', speed: 0.76, phase: 0.5, erratic: 0.03, path: [{ x: 0.76, y: 0.42 }, { x: 0.44, y: 0.60 }, { x: 0.22, y: 0.52 }, { x: 0.58, y: 0.38 }] },
    ],
    fastZones: [
      { x: 0.55, y: 0.48, r: 0.13, label: 'Marble Sundial' },
    ],
    fordZones: [
      { x: 0.48, y: 0.64, r: 0.09, label: 'Rune Stones' },
    ],
    fires: [
      { x: 0.64, y: 0.54, r: 0.055, label: 'Astral Fire' },
    ],
    wagons: [
      { x: 0.40, y: 0.44, r: 0.06, angle: 0.5, label: 'Fallen Relic Cart' },
    ],
    waterZones: [
      { x: 0.84, y: 0.65, r: 0.11, label: 'Willow Brambles' },
      { x: 0.18, y: 0.54, r: 0.10, label: 'Ruin Pit' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.50, y: 0.60 }, { x: 0.64, y: 0.43 }, { x: 0.72, y: 0.14 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.43, y: 0.65 }, { x: 0.65, y: 0.49 }, { x: 0.76, y: 0.35 }, { x: 0.72, y: 0.14 }],
    ],
  },
  {
    id: 'market',
    name: 'Ossuary Night Market',
    img: './assets/maps/market.jpg',
    chaosType: 'embers',
    chaosColor: '#FFB800',
    desc: 'A labyrinth of ossified colonnades, spice stalls, and crooked lantern alleys. Stay in the open cobble lanes—crashing into overturned stalls or moth clouds kills speed.',
    optimalClue: 'Thread the rune cobbles straight up the central lantern arcade.',
    robberClue: 'The Robber weaves cleanly through open alleyways, sidestepping stall clutter and moth swarms.',
    decoyClue: 'Cluttered spice stalls and bone piles slow movement; moths and cats dart through side alleys.',
    lore: 'Saffron merchants and Night-Watch bell-ringers trade relics under bone-lantern arches while Ossuary Moths swarm embers.',
    origin: { x: 0.30, y: 0.79 },
    exit: { x: 0.70, y: 0.23 },
    robberPath: [
      { x: 0.30, y: 0.79 }, { x: 0.48, y: 0.66 }, { x: 0.62, y: 0.56 }, { x: 0.50, y: 0.47 },
      { x: 0.56, y: 0.37 }, { x: 0.72, y: 0.39 }, { x: 0.78, y: 0.31 }, { x: 0.70, y: 0.23 },
    ],
    wildlife: [
      { label: 'Cat', color: '#9B5CFF', speed: 0.80, phase: 0.0, erratic: 0.03, path: [{ x: 0.86, y: 0.66 }, { x: 0.64, y: 0.60 }, { x: 0.86, y: 0.50 }, { x: 0.72, y: 0.70 }, { x: 0.86, y: 0.66 }] },
      { label: 'Moths I', color: '#E096FF', speed: 0.92, phase: 0.35, erratic: 0.035, path: [{ x: 0.82, y: 0.52 }, { x: 0.52, y: 0.42 }, { x: 0.72, y: 0.34 }, { x: 0.88, y: 0.44 }, { x: 0.82, y: 0.52 }] },
      { label: 'Moths II', color: '#53F6FF', speed: 0.84, phase: 0.65, erratic: 0.035, path: [{ x: 0.22, y: 0.42 }, { x: 0.58, y: 0.56 }, { x: 0.38, y: 0.32 }, { x: 0.26, y: 0.58 }] },
      { label: 'Spark', color: '#FFB800', speed: 0.76, phase: 0.15, erratic: 0.03, path: [{ x: 0.68, y: 0.64 }, { x: 0.40, y: 0.48 }, { x: 0.66, y: 0.38 }, { x: 0.52, y: 0.62 }] },
    ],
    fastZones: [
      { x: 0.68, y: 0.46, r: 0.09, label: 'Bazaar Lane' },
    ],
    fordZones: [
      { x: 0.52, y: 0.62, r: 0.09, label: 'Wet Rune Stones' },
    ],
    fires: [
      { x: 0.58, y: 0.51, r: 0.055, label: 'Spice Fire' },
    ],
    wagons: [
      { x: 0.44, y: 0.50, r: 0.06, angle: -0.35, label: 'Tipped Market Wagon' },
    ],
    waterZones: [
      { x: 0.20, y: 0.55, r: 0.11, label: 'Spice Clutter' },
      { x: 0.38, y: 0.36, r: 0.10, label: 'Ossuary Pit' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.50, y: 0.62 }, { x: 0.68, y: 0.44 }, { x: 0.70, y: 0.14 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.46, y: 0.60 }, { x: 0.54, y: 0.40 }, { x: 0.70, y: 0.14 }],
    ],
  },
  {
    id: 'observatory',
    name: 'Frost-Crowned Observatory',
    img: './assets/maps/observatory.jpg',
    chaosType: 'blizzard',
    chaosColor: '#A8F6FF',
    desc: 'Snowbound cliff stairs and a treacherous cracked ice pond under an eclipse. The Robber avoids the thin ice by climbing the stone stairs while dodging diving snow-owls.',
    optimalClue: 'Packed stone cliff stairs give sure footing; thin ice cracks and slows wading.',
    robberClue: 'The Robber steers wide of the cracked star-pond, taking the gold-veined stairs while dodging owls.',
    decoyClue: 'Cracked star-mirror pond drags runners like icy water; diving snow-owls trigger startle stalls.',
    lore: 'High Astronomers track lunar alignments with brass telescopes above a frozen star-pond while Snow-Owls patrol the stairs.',
    origin: { x: 0.30, y: 0.79 },
    exit: { x: 0.71, y: 0.23 },
    robberPath: [
      { x: 0.30, y: 0.79 }, { x: 0.52, y: 0.70 }, { x: 0.69, y: 0.56 }, { x: 0.72, y: 0.45 },
      { x: 0.76, y: 0.34 }, { x: 0.71, y: 0.23 },
    ],
    wildlife: [
      { label: 'Snow-Owl', color: '#C688FF', speed: 0.82, phase: 0.1, erratic: 0.035, path: [{ x: 0.86, y: 0.60 }, { x: 0.54, y: 0.52 }, { x: 0.32, y: 0.62 }, { x: 0.64, y: 0.68 }, { x: 0.86, y: 0.60 }] },
      { label: 'Wisp', color: '#7FF9FF', speed: 0.76, phase: 0.55, erratic: 0.03, path: [{ x: 0.20, y: 0.48 }, { x: 0.50, y: 0.42 }, { x: 0.28, y: 0.32 }, { x: 0.16, y: 0.44 }, { x: 0.20, y: 0.48 }] },
      { label: 'Gale Owl', color: '#9B5CFF', speed: 0.88, phase: 0.3, erratic: 0.035, path: [{ x: 0.14, y: 0.62 }, { x: 0.78, y: 0.44 }, { x: 0.46, y: 0.34 }, { x: 0.66, y: 0.58 }] },
      { label: 'Drift', color: '#B8E8FF', speed: 0.72, phase: 0.8, erratic: 0.025, path: [{ x: 0.84, y: 0.36 }, { x: 0.38, y: 0.54 }, { x: 0.60, y: 0.64 }, { x: 0.76, y: 0.48 }] },
    ],
    fastZones: [
      { x: 0.70, y: 0.50, r: 0.10, label: 'Stone Stairs' },
    ],
    fordZones: [
      { x: 0.53, y: 0.46, r: 0.08, label: 'Ice Stepping Stones' },
    ],
    fires: [
      { x: 0.64, y: 0.60, r: 0.055, label: 'Signal Brazier' },
    ],
    wagons: [
      { x: 0.58, y: 0.37, r: 0.06, angle: 0.4, label: 'Wrecked Sled' },
    ],
    waterZones: [
      { x: 0.41, y: 0.44, r: 0.13, label: 'Cracked Ice Pond' },
      { x: 0.36, y: 0.60, r: 0.08, label: 'Deep Snowdrift' },
    ],
    heatmap: [
      [{ x: 0.30, y: 0.85 }, { x: 0.56, y: 0.66 }, { x: 0.72, y: 0.48 }, { x: 0.71, y: 0.14 }],
      [{ x: 0.30, y: 0.85 }, { x: 0.46, y: 0.58 }, { x: 0.56, y: 0.36 }, { x: 0.71, y: 0.14 }],
    ],
  },
];

function samplePathFrac(pts, frac) {
  const scaled = Math.max(0, Math.min(1, frac)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(scaled));
  const f = scaled - i;
  return {
    x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
    y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
  };
}

function nudgeCheckpointClearOfHazards(pt, map) {
  let cx = pt.x;
  let cy = pt.y;
  const inSafe = (p) =>
    (map.fastZones || []).some((z) => dist(p, z) < z.r) ||
    (map.fordZones || []).some((z) => dist(p, z) < z.r);
  const hazards = [...(map.fires || []), ...(map.wagons || []), ...(map.waterZones || [])];
  for (let pass = 0; pass < 3; pass++) {
    for (const hz of hazards) {
      if (inSafe({ x: cx, y: cy })) continue;
      const d = dist({ x: cx, y: cy }, hz);
      const safeD = hz.r + 0.045;
      if (d < safeD) {
        const ang = Math.atan2((cy - hz.y) * ASPECT, cx - hz.x);
        cx = Math.max(0.10, Math.min(0.90, hz.x + Math.cos(ang) * safeD));
        cy = Math.max(0.14, Math.min(0.84, hz.y + (Math.sin(ang) * safeD) / ASPECT));
      }
    }
  }
  return { x: Number(cx.toFixed(4)), y: Number(cy.toFixed(4)), label: pt.label, id: pt.id };
}

/**
 * Macro-World Scaler: origin y >= 0.85, exit y <= 0.14, 44px sprites, 0.86x hazard radii,
 * 24 bespoke society landmarks, and hazard-nudged Sigil I (35%) & Sigil II (68%).
 */
export function applyMacroWorldScale(mapsArr) {
  return mapsArr.map((raw) => {
    const m = structuredClone(raw);
    m.spritePx = SPRITE_PX;
    m.origin = { x: m.origin.x, y: Math.max(m.origin.y, 0.85) };
    m.exit = { x: m.exit.x, y: Math.min(m.exit.y, 0.14) };
    if (m.robberPath && m.robberPath.length) {
      m.robberPath[0] = { x: m.origin.x, y: m.origin.y };
      m.robberPath[m.robberPath.length - 1] = { x: m.exit.x, y: m.exit.y };
    }
    [m.waterZones, m.fires, m.wagons].forEach((arr) => {
      (arr || []).forEach((hz) => {
        hz.r = Number((hz.r * 0.86).toFixed(3));
      });
    });
    m.landmarks = (BIOME_LANDMARKS[m.id] || BIOME_LANDMARKS.starbrook).map((lm) => ({ ...lm }));
    const rawS1 = { ...samplePathFrac(m.robberPath, 0.35), id: 'I', label: 'Sigil I' };
    const rawS2 = { ...samplePathFrac(m.robberPath, 0.68), id: 'II', label: 'Sigil II' };
    m.checkpoints = [
      nudgeCheckpointClearOfHazards(rawS1, m),
      nudgeCheckpointClearOfHazards(rawS2, m),
    ];
    return m;
  });
}

export function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const k of Object.keys(obj)) deepFreeze(obj[k]);
  }
  return obj;
}

export const MAPS = deepFreeze(applyMacroWorldScale(RAW_MAPS));

/**
 * LOCKED RULE #4: pickRobberVariant() weighted 85% toward suboptimal human detours
 * while pinning Sigil I and Sigil II cleanly into every Robber route.
 */
export function pickRobberVariant(map, seed = null) {
  const rng = seed !== null ? mulberry32((seed ^ hashStr(map.id)) >>> 0) : Math.random;
  const base = map.robberPath;
  const cp1 = map.checkpoints[0];
  const cp2 = map.checkpoints[1];
  const lms = map.landmarks || [];
  const bell = lms.find((l) => l.kind === 'bell') || lms[1];
  const lantern = lms.find((l) => l.kind === 'lantern') || lms[0];
  const stall = lms.find((l) => l.kind === 'stall') || lms[2];
  const shrine = lms.find((l) => l.kind === 'shrine') || lms[3];

  const pinSigils = (pts) => {
    const out = pts.map((p) => ({ x: p.x, y: p.y }));
    out[0] = { x: map.origin.x, y: map.origin.y };
    out[out.length - 1] = { x: map.exit.x, y: map.exit.y };
    const idx1 = Math.max(1, Math.min(out.length - 3, Math.round(out.length * 0.35)));
    const idx2 = Math.max(idx1 + 1, Math.min(out.length - 2, Math.round(out.length * 0.68)));
    out[idx1] = { x: cp1.x, y: cp1.y };
    out[idx2] = { x: cp2.x, y: cp2.y };
    return out;
  };

  const westDetour = pinSigils([
    map.origin,
    { x: Math.max(0.10, lantern.x + 0.04), y: lantern.y },
    cp1,
    { x: Math.max(0.10, stall.x + 0.05), y: stall.y },
    cp2,
    { x: Math.min(0.90, shrine.x - 0.04), y: shrine.y },
    map.exit,
  ]);

  const eastDetour = pinSigils([
    map.origin,
    cp1,
    { x: Math.min(0.90, bell.x - 0.04), y: bell.y },
    cp2,
    { x: Math.min(0.90, shrine.x - 0.03), y: shrine.y },
    map.exit,
  ]);

  const zigzag = pinSigils([
    map.origin,
    { x: Math.max(0.12, lantern.x + 0.05), y: lantern.y },
    cp1,
    { x: Math.min(0.88, bell.x - 0.05), y: bell.y },
    { x: Math.max(0.12, stall.x + 0.06), y: stall.y },
    cp2,
    map.exit,
  ]);

  const direct = pinSigils(base);

  const roll = rng();
  if (roll < 0.30) {
    return Object.freeze({ style: 'Panicked West Detour', note: 'spooked early, flushing birds and clipping the west stall', isHumanDetour: true, pinnedSigils: ['I', 'II'], path: westDetour });
  }
  if (roll < 0.60) {
    return Object.freeze({ style: 'Cautious East Flank', note: 'swung east past the Watch Bell and Shrine lens', isHumanDetour: true, pinnedSigils: ['I', 'II'], path: eastDetour });
  }
  if (roll < 0.85) {
    return Object.freeze({ style: 'Jittery Switchback', note: 'tripped bells and stalls zig-zagging around chaos', isHumanDetour: true, pinnedSigils: ['I', 'II'], path: zigzag });
  }
  return Object.freeze({ style: 'Bold Direct Cut', note: 'gambled on a tight central line through Sigil I & II', isHumanDetour: false, pinnedSigils: ['I', 'II'], path: direct });
}
