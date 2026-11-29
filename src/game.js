/**
 * Eclipseline (by Vega Forge) — Solo-Dev V1.0 Complete Engine
 * Preserves all 5 Locked Rules & all 6 Bio-Celestial biomes with full procedural fallbacks.
 */

import {
  ASPECT,
  SPRITE_PX,
  MAPS,
  dist,
  distToSegment,
  hashStr,
  getDailyAtlasInfo,
  pickRobberVariant,
} from './maps.js';

const FIXED_DT = 1 / 60;
const BRIDGE_COYOTE_SEC = 0.22;
const PORTAL_MAGNET = 0.095;
const HAZARD_HURTBOX = 0.92;
const SAFE_ZONE_BONUS = 1.06;
const MAX_USER_POINTS = 240;
const MAX_TRAIL_POINTS = 120;
const MAX_ANOMALY_LOG = 15;
const SAVE_KEY = 'eclipseline_v1_save';
const CLOWN_KEY = 'eclipseline_clown_lock_v1';

// Structured Error Code Registry (GW-E101 to GW-E108)
export const ERRORS = Object.freeze({
  'GW-E101': 'Canvas 2D context initialization failed',
  'GW-E102': 'Deep-frozen MAPS integrity check failed',
  'GW-E103': 'Web Audio context unavailable or blocked',
  'GW-E104': 'Speech Synthesis unavailable for Blind Briefing',
  'GW-E105': 'Speech Recognition unavailable for Voice Plotting',
  'GW-E106': 'Invalid #duel Ghost link payload',
  'GW-E107': 'Tamper detected — permanent Shadow-Clown 🤡 lock active',
  'GW-E108': 'Optional image/sprite asset missing — procedural fallback active',
});

const GLYPHS_5X5 = Object.freeze({
  origin: ['00100', '01110', '11011', '01110', '00100'],
  portal: ['01110', '11000', '10000', '11000', '01110'],
  sigil1: ['01110', '00100', '00100', '00100', '01110'],
  sigil2: ['11011', '01010', '01010', '01010', '11011'],
  fire:   ['00100', '01110', '11011', '11111', '01110'],
  water:  ['00000', '10101', '01010', '10101', '00000'],
  wagon:  ['11111', '10101', '11111', '01010', '01010'],
});

const SPRITE_SRCS = {
  robber: './assets/sprites/robber_anim.png',
  fox: './assets/sprites/fox_anim.png',
  stag: './assets/sprites/stag_anim.png',
  raven: './assets/sprites/raven_anim.png',
  owl: './assets/sprites/owl_anim.png',
  hare: './assets/sprites/hare_anim.png',
  wagon: './assets/sprites/wagon.png',
  fire: './assets/sprites/fire_anim.png',
};

const SPRITES = {};
Object.keys(SPRITE_SRCS).forEach((k) => {
  const img = new Image();
  img._missing = false;
  img.onerror = () => { img._missing = true; };
  img.src = SPRITE_SRCS[k];
  SPRITES[k] = img;
});

const RUSH_MODES = [
  { id: 'speed', label: 'Speed (3.5s)', sec: 3.5, casual: false },
  { id: 'casual', label: 'Casual (∞)', sec: 0, casual: true },
  { id: 'brutal', label: 'Brutal (2.5s)', sec: 2.5, casual: false },
];

// DOM
const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const stageShell = document.getElementById('stageShell');
const mapBgImg = document.getElementById('mapBgImg');
const biomeNav = document.getElementById('biomeNav');
const statusPill = document.getElementById('statusPill');
const sigilBadge = document.getElementById('sigilBadge');
const timerBar = document.getElementById('timerBar');
const timerReadout = document.getElementById('timerReadout');
const duelBanner = document.getElementById('duelBanner');
const atlasBadge = document.getElementById('atlasBadge');
const clownBadge = document.getElementById('clownBadge');
const dailyEventLine = document.getElementById('dailyEventLine');
const readyOverlay = document.getElementById('readyOverlay');
const readyBiomeName = document.getElementById('readyBiomeName');
const startRunBtn = document.getElementById('startRunBtn');
const startCasualBtn = document.getElementById('startCasualBtn');
const drawDock = document.getElementById('drawDock');
const watchDock = document.getElementById('watchDock');
const watchText = document.getElementById('watchText');
const skipWatchBtn = document.getElementById('skipWatchBtn');
const revealPanel = document.getElementById('revealPanel');
const storyEpitaph = document.getElementById('storyEpitaph');
const replayScrubber = document.getElementById('replayScrubber');
const scrubberTime = document.getElementById('scrubberTime');
const lockBtn = document.getElementById('lockBtn');
const clearBtn = document.getElementById('clearBtn');
const rushModeBtn = document.getElementById('rushModeBtn');
const scoutBtn = document.getElementById('scoutBtn');
const muteBtn = document.getElementById('muteBtn');
const assistBtn = document.getElementById('assistBtn');
const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const closeHelpBtn = document.getElementById('closeHelpBtn');
const startPlayingBtn = document.getElementById('startPlayingBtn');
const assistModal = document.getElementById('assistModal');
const closeAssistBtn = document.getElementById('closeAssistBtn');
const briefingBtn = document.getElementById('briefingBtn');
const voicePlotBtn = document.getElementById('voicePlotBtn');
const cycleFocusBtn = document.getElementById('cycleFocusBtn');
const toggleSonar = document.getElementById('toggleSonar');
const toggleGlyphs = document.getElementById('toggleGlyphs');
const toggleCalmSky = document.getElementById('toggleCalmSky');
const rewatchBtn = document.getElementById('rewatchBtn');
const replayBtn = document.getElementById('replayBtn');
const shareBtn = document.getElementById('shareBtn');
const duelBtn = document.getElementById('duelBtn');
const nextMapBtn = document.getElementById('nextMapBtn');
const copyLogBtn = document.getElementById('copyLogBtn');
const resetAllBtn = document.getElementById('resetAllBtn');
const toastEl = document.getElementById('toast');
const ariaLive = document.getElementById('ariaLive');

// ---------------------------------------------------------------------------
// Core Runtime State
// ---------------------------------------------------------------------------
const dailyAtlas = getDailyAtlasInfo();
let currentIdx = 0;
let rushModeIdx = 0;
let phase = 'ready'; // 'ready' | 'rush' | 'watching' | 'revealed'
let stageWidth = 360;
let stageHeight = 640;

let simTime = 0.0;
let simAccumulator = 0.0;
let rushElapsed = 0.0;
let lastFrameTime = 0;
let lastBeatIdx = -1;
let watchFinishDelay = 0;
let mainRaf = null;

// Input & Accidental-Input Guards
let userPoints = [];
let cpCleared = [false, false];
let activePointerId = null;
let dragDownTime = 0;
let isDrawing = false;
let timedOutFlag = false;
let uiLockUntil = 0;
let resetArmUntil = 0;
let lastSwitchAt = 0;

// Flags & Assist
let showScout = false;
let muted = false;
let sonarEnabled = false;
let glyphsEnabled = false;
let calmSky = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let focusNodes = [];
let focusIdx = -1;
let lastSonarAt = 0;

// Visual & Simulation Entities
let activeRobberVariant = null;
let simRobber = null;
let simPlayer = null;
let simDuelGhost = null;
let simPbGhost = null;
let replayHistory = []; // snapshots for #replayScrubber
let scrubRatio = 1.0;

let wildlifeSmoothCache = new Map();
let wildlifeTrails = [];
let wildlifeScaleX = [];
let currentWildlifePos = [];
let particles = [];
let robberCoins = [];
let ripples = [];
let sparks = [];
let dustPuffs = [];
let floatingTexts = [];
let triggeredLandmarks = new Set();
let fledBirds = [];
let cameraTrauma = 0;
let hitStopTimer = 0;
let drawImpactUntil = 0;

// Session, Telemetry & Ghosts
let lastScore = null;
let sessionResults = {};
let pbRoutes = {}; // mapId -> { sec, pts }
let duelGhost = null;
let anomalyLog = [];
let playtestLog = [];

// Audio State
let audioCtx = null;
let audioFailed = false;
let droneNodes = null;
let musicTimer = null;
let musicStep = 0;
let musicStage = 0;

// ---------------------------------------------------------------------------
// Toasts, Announcements & Error Codes (GW-E101 – GW-E108)
// ---------------------------------------------------------------------------
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

function reportError(code, detail = '') {
  const desc = ERRORS[code] || 'Runtime notice';
  const msg = detail ? `[${code}] ${desc}: ${detail}` : `[${code}] ${desc}`;
  console.warn(msg);
  anomalyLog.push({ code, detail, at: new Date().toISOString() });
  if (anomalyLog.length > MAX_ANOMALY_LOG) anomalyLog.shift();
  showToast(msg);
  return code;
}

function announce(text) {
  if (!ariaLive) return;
  ariaLive.textContent = '';
  requestAnimationFrame(() => { ariaLive.textContent = text; });
}

// ---------------------------------------------------------------------------
// Security: Permanent Shadow-Clown (🤡) Anti-Tamper + sendSecurityAlert Hook
// ---------------------------------------------------------------------------
let tampered = false;
try {
  if (
    localStorage.getItem(CLOWN_KEY) === '1' ||
    sessionStorage.getItem(CLOWN_KEY) === '1' ||
    (typeof window.name === 'string' && window.name.includes('ECLIPSELINE_CLOWN'))
  ) {
    tampered = true;
  }
} catch {
  // ignore storage blocks
}

if (typeof window.sendSecurityAlert !== 'function') {
  window.sendSecurityAlert = function sendSecurityAlert(payload) {
    window.dispatchEvent(new CustomEvent('eclipseline:security-alert', { detail: payload }));
    console.warn('[ECLIPSELINE SECURITY]', payload);
  };
}

function syncClownUI() {
  if (clownBadge) {
    clownBadge.hidden = !tampered;
    clownBadge.textContent = '🤡 TAMPERED';
  }
  document.body.dataset.tampered = tampered ? 'true' : 'false';
}

function engageClownLock(reason, attempted = null) {
  tampered = true;
  try { localStorage.setItem(CLOWN_KEY, '1'); } catch {}
  try { sessionStorage.setItem(CLOWN_KEY, '1'); } catch {}
  try {
    if (!String(window.name || '').includes('ECLIPSELINE_CLOWN')) {
      window.name = (window.name ? window.name + '|' : '') + 'ECLIPSELINE_CLOWN';
    }
  } catch {}
  syncClownUI();
  const payload = {
    code: 'GW-E107',
    mark: '🤡',
    reason,
    attempted,
    atlas: dailyAtlas.dayNum,
    timestamp: new Date().toISOString(),
  };
  reportError('GW-E107', reason);
  try {
    if (typeof window.sendSecurityAlert === 'function') window.sendSecurityAlert(payload);
  } catch {}
  renderScorecard();
  if (lastScore && phase === 'revealed') {
    document.getElementById('verdictBadge').textContent = '🤡 ' + lastScore.verdict;
  }
}

function signSaveData(obj) {
  return hashStr('VF-SIG-2026|' + JSON.stringify(obj)).toString(16);
}

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && parsed.sig) {
      if (signSaveData(parsed.data) !== parsed.sig) {
        engageClownLock('save-signature-mismatch');
        return;
      }
      sessionResults = parsed.data.results || {};
      pbRoutes = parsed.data.pbRoutes || {};
    }
  } catch {
    sessionResults = {};
  }
}

function persistSession() {
  try {
    const data = { results: sessionResults, pbRoutes };
    localStorage.setItem(SAVE_KEY, JSON.stringify({ data, sig: signSaveData(data) }));
  } catch {}
}

// Trap window.setScore() and window.score permanently
Object.defineProperty(window, 'setScore', {
  configurable: false,
  writable: false,
  value: function setScore(val) {
    engageClownLock('window.setScore', val);
    return '🤡';
  },
});

Object.defineProperty(window, 'score', {
  configurable: false,
  get() { return tampered ? '🤡' : (lastScore ? lastScore.matchPct : 0); },
  set(val) { engageClownLock('window.score', val); },
});

// ---------------------------------------------------------------------------
// Leak-Free Procedural Web Audio Synth, 116 BPM D-Major Music & 3D Stereo Sonar
// ---------------------------------------------------------------------------
function ensureAudio() {
  if (muted || audioFailed) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      audioFailed = true;
      reportError('GW-E103');
      return null;
    }
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch {}
    try {
      audioCtx = new AC();
    } catch (e) {
      audioFailed = true;
      reportError('GW-E103', String(e));
      return null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, dur = 0.08, type = 'sine', gainVal = 0.055, pan = 0, jitter = true) {
  const ac = ensureAudio();
  if (!ac) return;
  const pitch = jitter ? freq * (0.96 + Math.random() * 0.08) : freq;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(pitch, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  if (pan !== 0 && typeof ac.createStereoPanner === 'function') {
    const panner = ac.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
    osc.connect(g).connect(panner).connect(ac.destination);
    osc.onended = () => { try { osc.disconnect(); g.disconnect(); panner.disconnect(); } catch {} };
  } else {
    osc.connect(g).connect(ac.destination);
    osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch {} };
  }
  osc.start(now);
  osc.stop(now + dur + 0.015);
}

function playSfx(kind, pan = 0) {
  if (kind === 'fire') {
    playTone(170, 0.14, 'sawtooth', 0.06, pan);
    setTimeout(() => playTone(115, 0.16, 'sawtooth', 0.045, pan), 45);
  } else if (kind === 'wagon') {
    playTone(135, 0.14, 'square', 0.06, pan);
    setTimeout(() => playTone(88, 0.16, 'square', 0.05, pan), 55);
  } else if (kind === 'shove') {
    playTone(210, 0.12, 'sawtooth', 0.06, pan);
    setTimeout(() => playTone(150, 0.14, 'triangle', 0.05, pan), 50);
  } else if (kind === 'splash') {
    playTone(280, 0.12, 'sine', 0.05, pan);
    setTimeout(() => playTone(195, 0.14, 'sine', 0.04, pan), 45);
  } else if (kind === 'bell') {
    playTone(311.13, 0.40, 'triangle', 0.05, pan, false);
    setTimeout(() => playTone(622.25, 0.30, 'sine', 0.03, pan, false), 25);
  } else if (kind === 'stall') {
    playTone(240, 0.10, 'square', 0.04, pan);
  } else if (kind === 'birds') {
    playTone(980, 0.08, 'sine', 0.03, pan);
    setTimeout(() => playTone(1240, 0.09, 'sine', 0.028, pan), 55);
  } else if (kind === 'shrine') {
    playTone(466.16, 0.32, 'sine', 0.04, pan, false);
  } else if (kind === 'portal') {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => setTimeout(() => playTone(f, 0.28, 'triangle', 0.045, 0, false), i * 45));
  }
}

function startEclipseDrone() {
  stopEclipseDrone();
  const ac = ensureAudio();
  if (!ac || muted) return;
  try {
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    const g = ac.createGain();
    o1.type = 'sine';
    o2.type = 'sine';
    o1.frequency.value = 55;
    o2.frequency.value = 82.41;
    g.gain.value = 0.012;
    o1.connect(g);
    o2.connect(g);
    g.connect(ac.destination);
    o1.start();
    o2.start();
    droneNodes = { o1, o2, g };
  } catch {}
}

function stopEclipseDrone() {
  if (!droneNodes) return;
  try {
    droneNodes.o1.stop();
    droneNodes.o2.stop();
    droneNodes.o1.disconnect();
    droneNodes.o2.disconnect();
    droneNodes.g.disconnect();
  } catch {}
  droneNodes = null;
}

function playMusicNote(freq, dur, type, vol) {
  playTone(freq, dur, type, vol, 0, false);
}

function setMusicStage(stage) {
  if (stage === musicStage) return;
  const rising = stage > musicStage;
  musicStage = stage;
  if (rising && stage === 1) {
    [293.66, 369.99, 440].forEach((f, i) => setTimeout(() => playMusicNote(f, 0.22, 'triangle', 0.042), i * 55));
  } else if (rising && stage === 2) {
    [440, 554.37, 587.33, 739.99].forEach((f, i) => setTimeout(() => playMusicNote(f, 0.26, 'sine', 0.044), i * 50));
  } else if (stage === 3) {
    [293.66, 369.99, 440, 554.37, 659.25].forEach((f, i) => setTimeout(() => playMusicNote(f, 0.48, 'triangle', 0.048), i * 45));
  }
}

function startAdaptiveMusic() {
  stopAdaptiveMusic();
  startEclipseDrone();
  musicStep = 0;
  musicStage = 0;
  const bass = [146.83, 146.83, 110.0, 110.0, 123.47, 123.47, 98.0, 98.0];
  const arp  = [293.66, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63, 440.0];
  const lead = [587.33, 0, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33];
  musicTimer = setInterval(() => {
    if (muted || document.hidden || (phase !== 'rush' && phase !== 'watching')) return;
    const idx = musicStep % 8;
    if (idx % 2 === 0) playMusicNote(bass[idx], 0.34, 'sine', 0.030);
    if (musicStage >= 1) playMusicNote(arp[idx], 0.20, 'triangle', 0.026);
    if (musicStage >= 2 && lead[idx] > 0) playMusicNote(lead[idx], 0.24, 'sine', 0.024);
    musicStep++;
  }, 258); // 116 BPM eighth-note grid
}

function stopAdaptiveMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  stopEclipseDrone();
}

function playRevealChord(beat) {
  const notes = beat ? [293.66, 369.99, 440, 587.33] : [293.66, 329.63, 440];
  notes.forEach((n, i) => setTimeout(() => playTone(n, 0.36, 'triangle', 0.05, 0, false), i * 65));
}

function triggerObstacleFeedback(kind, isLive = false, pan = 0) {
  const now = performance.now();
  if (!isLive && now < drawImpactUntil) return;
  if (!isLive) drawImpactUntil = now + 240;
  const cfg = {
    fire:  { t: 0.55, v: [25, 20, 35], sfx: 'fire' },
    wagon: { t: 0.65, v: [40, 25, 40], sfx: 'wagon' },
    beast: { t: 0.58, v: [30, 25, 50], sfx: 'shove' },
    water: { t: 0.30, v: [45],         sfx: 'splash' },
  }[kind] || { t: 0.4, v: [25], sfx: 'wagon' };
  if (!calmSky) {
    cameraTrauma = Math.min(1.0, cameraTrauma + (isLive ? cfg.t : cfg.t * 0.72));
    if (isLive && (kind === 'wagon' || kind === 'beast')) hitStopTimer = 0.035;
  }
  playSfx(cfg.sfx, pan);
  if (!muted && !calmSky && typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(cfg.v); } catch {}
  }
}

function playSonarPing(pan, distNorm, isHazard = false) {
  const c = Math.max(0.05, Math.min(1, distNorm));
  const freq = isHazard ? 210 + (1 - c) * 230 : 420 + (1 - c) * 440;
  playTone(freq, 0.11, isHazard ? 'sawtooth' : 'sine', 0.045, pan, false);
}

// ---------------------------------------------------------------------------
// Visual FX Spawners
// ---------------------------------------------------------------------------
function seedParticles() {
  particles = [];
  for (let i = 0; i < 36; i++) {
    const s = ((i * 2654435761) >>> 0) / 4294967296;
    const s2 = (((i + 17) * 2246822519) >>> 0) / 4294967296;
    particles.push({
      x: s,
      y: 0.06 + s2 * 0.86,
      vx: (s - 0.35) * 0.14,
      vy: (s2 - 0.5) * 0.10,
      size: 1.4 + (i % 3) * 0.7,
      alpha: 0.24 + (i % 5) * 0.12,
    });
  }
}
seedParticles();

function spawnCallout(pt, text, color) {
  // Prevent overlapping callouts at identical Y
  let y = pt.y;
  for (const ft of floatingTexts) {
    if (Math.abs(ft.y - y) < 0.035 && Math.abs(ft.x - pt.x) < 0.18) y -= 0.038;
  }
  floatingTexts.push({ x: pt.x, y, text, color, life: 1.0 });
  if (floatingTexts.length > 10) floatingTexts.shift();
}

function spawnRipple(pt, color) {
  ripples.push({ x: pt.x, y: pt.y, r: 4, maxR: 28, color, alpha: 0.78 });
  if (ripples.length > 24) ripples.shift();
}

function emitSparks(pt, color, count = 8, speed = 0.22) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (simTime * 3);
    sparks.push({
      x: pt.x,
      y: pt.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      color,
      life: 0.55,
    });
  }
  if (sparks.length > 60) sparks.splice(0, sparks.length - 60);
}

function emitDust(pt, color) {
  dustPuffs.push({ x: pt.x, y: pt.y + 0.009, color, life: 0.45 });
  if (dustPuffs.length > 40) dustPuffs.shift();
}

// ---------------------------------------------------------------------------
// Path, Terrain & Forgiving Hurtbox Helpers (ASPECT = 16/9)
// ---------------------------------------------------------------------------
function pathLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
  return total;
}

function resamplePath(pts, n = 48) {
  if (!pts || pts.length < 2) return pts ? pts.slice() : [];
  const total = pathLength(pts);
  if (total === 0) return Array(n).fill(pts[0]);
  const out = [pts[0]];
  const step = total / (n - 1);
  let acc = 0;
  let prev = pts[0];
  let idx = 1;
  while (out.length < n && idx < pts.length) {
    const cur = pts[idx];
    const d = dist(prev, cur);
    if (acc + d >= step) {
      const t = (step - acc) / (d || 1);
      const np = { x: prev.x + (cur.x - prev.x) * t, y: prev.y + (cur.y - prev.y) * t };
      out.push(np);
      prev = np;
      acc = 0;
    } else {
      acc += d;
      prev = cur;
      idx++;
    }
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out;
}

function sampleAtT(pts, t) {
  if (!pts || !pts.length) return { x: 0.5, y: 0.5 };
  if (pts.length === 1) return pts[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(scaled));
  const f = scaled - i;
  return {
    x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
    y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
  };
}

function isInFastZone(pt, map) {
  return (map.fastZones || []).some((z) => dist(pt, z) < z.r * SAFE_ZONE_BONUS);
}

function isInFordZone(pt, map) {
  return (map.fordZones || []).some((z) => dist(pt, z) < z.r * SAFE_ZONE_BONUS);
}

function isInWaterHazard(pt, map) {
  if (isInFastZone(pt, map) || isInFordZone(pt, map)) return false;
  return (map.waterZones || []).some((z) => dist(pt, z) < z.r * HAZARD_HURTBOX);
}

function isInFire(pt, map) {
  return (map.fires || []).some((z) => dist(pt, z) < z.r * HAZARD_HURTBOX);
}

function isInWagon(pt, map) {
  return (map.wagons || []).some((z) => dist(pt, z) < z.r * HAZARD_HURTBOX);
}

function getSmoothWildlife(map) {
  let cached = wildlifeSmoothCache.get(map.id);
  if (!cached) {
    cached = map.wildlife.map((wl) => resamplePath(wl.path, 48));
    wildlifeSmoothCache.set(map.id, cached);
  }
  return cached;
}

function computeWildlifePositions(map, tClock) {
  const smoothList = getSmoothWildlife(map);
  return map.wildlife.map((wl, idx) => {
    const rawCycle = (tClock * wl.speed * 0.50 + wl.phase) % 2; // LOCKED RULE #3: 0.50x deterministic
    const pingPong = rawCycle <= 1 ? rawCycle : 2 - rawCycle;
    return sampleAtT(smoothList[idx], pingPong);
  });
}

// ---------------------------------------------------------------------------
// 16-Ray Context Steering (0.35s Predictive Lead, Bridge/Stone Weights, Inertia)
// ---------------------------------------------------------------------------
function computeContextSteering(actor, target, map, dt) {
  const toTx = target.x - actor.x;
  const toTy = (target.y - actor.y) * ASPECT;
  const dT = Math.hypot(toTx, toTy) || 1e-4;
  const goalX = toTx / dT;
  const goalY = toTy / dT;

  const rays = 16;
  const futureBeasts = computeWildlifePositions(map, simTime + 0.35);
  let bestX = 0;
  let bestY = 0;

  for (let i = 0; i < rays; i++) {
    const ang = (i / rays) * Math.PI * 2;
    const rx = Math.cos(ang);
    const ry = Math.sin(ang);
    let interest = Math.max(0, rx * goalX + ry * goalY);

    const probe = {
      x: actor.x + rx * 0.075,
      y: actor.y + (ry * 0.075) / ASPECT,
    };

    if (isInFastZone(probe, map)) interest += 0.55;
    else if (isInFordZone(probe, map)) interest += 0.32;

    let danger = 0;
    if (probe.x < 0.05 || probe.x > 0.95 || probe.y < 0.06 || probe.y > 0.92) danger = Math.max(danger, 0.95);
    if (isInWaterHazard(probe, map)) danger = Math.max(danger, 0.72);
    for (const fz of map.fires || []) {
      const fd = dist(probe, fz);
      if (fd < fz.r + 0.06) danger = Math.max(danger, 1.0);
    }
    for (const wg of map.wagons || []) {
      const wd = dist(probe, wg);
      if (wd < wg.r + 0.055) danger = Math.max(danger, 0.95);
    }
    for (let b = 0; b < futureBeasts.length; b++) {
      const bd = Math.min(dist(probe, futureBeasts[b]), dist(probe, currentWildlifePos[b] || futureBeasts[b]));
      if (bd < 0.11) danger = Math.max(danger, (1 - bd / 0.11) * 1.15);
    }

    const weight = Math.max(0, interest - danger * 0.82);
    bestX += rx * weight;
    bestY += ry * weight;
  }

  let mag = Math.hypot(bestX, bestY);
  let vx = mag > 1e-4 ? bestX / mag : goalX;
  let vy = mag > 1e-4 ? bestY / mag : goalY;

  // Angular inertia (0.24 smoothing)
  if (typeof actor.vx === 'number' && typeof actor.vy === 'number') {
    vx = actor.vx * 0.24 + vx * 0.76;
    vy = actor.vy * 0.24 + vy * 0.76;
    mag = Math.hypot(vx, vy) || 1;
    vx /= mag;
    vy /= mag;
  }
  actor.vx = vx;
  actor.vy = vy;
  return { vx, vy };
}

// ---------------------------------------------------------------------------
// Segment-Aware Relay Checkpoints (Sigil I & II)
// ---------------------------------------------------------------------------
function refreshCheckpointState(silent = false) {
  const map = MAPS[currentIdx];
  const prev = [cpCleared[0], cpCleared[1]];
  const next = [false, false];
  for (let i = 1; i < userPoints.length; i++) {
    for (let s = 0; s < 2; s++) {
      if (!next[s] && distToSegment(map.checkpoints[s], userPoints[i - 1], userPoints[i]) <= 0.068) {
        next[s] = true;
      }
    }
  }
  cpCleared = next;
  const count = (next[0] ? 1 : 0) + (next[1] ? 1 : 0);
  if (sigilBadge) {
    sigilBadge.textContent = `SIGILS ${count}/2`;
    sigilBadge.classList.toggle('done', count === 2);
  }
  if (!silent && phase === 'rush') {
    if (!prev[0] && next[0]) {
      spawnRipple(map.checkpoints[0], '#00E5FF');
      spawnCallout(map.checkpoints[0], 'SIGIL I!', '#7FF9FF');
    }
    if (!prev[1] && next[1]) {
      spawnRipple(map.checkpoints[1], '#00E5FF');
      spawnCallout(map.checkpoints[1], 'SIGIL II!', '#7FF9FF');
    }
    setMusicStage(next[1] ? 2 : (next[0] ? 1 : 0));
  }
}

// ---------------------------------------------------------------------------
// Robber-Triggered Society Landmarks & Daily World Events
// ---------------------------------------------------------------------------
function stepWorldMicroEvents(dt, map, silent = false) {
  const lms = map.landmarks || [];
  if (simRobber && !simRobber.finished) {
    lms.forEach((lm, idx) => {
      if (triggeredLandmarks.has(idx)) return;
      if (dist(simRobber, lm) <= 0.145) {
        triggeredLandmarks.add(idx);
        const pan = (lm.x - 0.5) * 1.6;
        if (lm.kind === 'bell') {
          spawnRipple(lm, '#DFB960');
          if (!silent) playSfx('bell', pan);
          spawnCallout(lm, 'WATCH BELL!', '#F7D88B');
        } else if (lm.kind === 'stall') {
          emitSparks(lm, '#FFB800', 10, 0.22);
          if (!silent) playSfx('stall', pan);
          spawnCallout(lm, 'STALL SCATTERED!', '#FFD66E');
        } else if (lm.kind === 'lantern') {
          if (!silent) playSfx('birds', pan);
          spawnCallout(lm, 'BIRDS FLUSHED!', '#C8B2FF');
          for (let b = 0; b < 4; b++) {
            fledBirds.push({
              x: lm.x,
              y: lm.y,
              vx: (b % 2 === 0 ? 0.18 : -0.14) + b * 0.03,
              vy: -0.22 - b * 0.04,
              life: 2.2,
            });
          }
        } else if (lm.kind === 'shrine') {
          spawnRipple(lm, '#9B5CFF');
          if (!silent) playSfx('shrine', pan);
          spawnCallout(lm, 'SPOTTED!', '#D5BAFF');
        }
      }
    });
  }
  for (let i = fledBirds.length - 1; i >= 0; i--) {
    const b = fledBirds[i];
    b.x += b.vx * dt;
    b.y += (b.vy * dt) / ASPECT;
    b.life -= dt;
    if (b.life <= 0) fledBirds.splice(i, 1);
  }
}

// ---------------------------------------------------------------------------
// Live Simulation Init & Fixed 1/60s Step (Watching + Synchronous Fast-Forward)
// ---------------------------------------------------------------------------
function initSimulation() {
  const map = MAPS[currentIdx];
  robberCoins = [];
  ripples = [];
  sparks = [];
  dustPuffs = [];
  floatingTexts = [];
  triggeredLandmarks.clear();
  fledBirds = [];
  replayHistory = [];
  scrubRatio = 1.0;
  watchFinishDelay = 0;
  simTime = 0.0; // LOCKED RULE #3: Reset to 0.0 for exact parity with rush
  simAccumulator = 0.0;
  wildlifeTrails = [];
  wildlifeScaleX = map.wildlife.map(() => 1);
  currentWildlifePos = computeWildlifePositions(map, 0.0);

  const playerSmooth = userPoints.length >= 2 ? resamplePath(userPoints, 64) : [map.origin, map.origin];

  simRobber = {
    x: map.origin.x,
    y: map.origin.y,
    vx: 0,
    vy: -1,
    scaleXDir: 1,
    wpIdx: 1,
    waypoints: (activeRobberVariant ? activeRobberVariant.path : map.robberPath).slice(),
    trail: [{ x: map.origin.x, y: map.origin.y }],
    elapsed: 0,
    finished: false,
    startleTimer: 0,
    coyoteTimer: 0,
    dodges: 0,
    waterTime: 0,
    fireTime: 0,
    wagonTime: 0,
    calloutCooldown: 0,
    rippleCooldown: 0,
    lastFrameIdx: -1,
  };

  simPlayer = {
    x: map.origin.x,
    y: map.origin.y,
    vx: 0,
    vy: -1,
    kbX: 0,
    kbY: 0,
    path: playerSmooth,
    idx: 0,
    trail: [{ x: map.origin.x, y: map.origin.y }],
    afterimages: [],
    elapsed: 0,
    finished: timedOutFlag && userPoints.length < 4,
    startleTimer: 0,
    coyoteTimer: 0,
    startles: 0,
    waterTime: 0,
    fireTime: 0,
    wagonTime: 0,
    sigilsHit: [false, false],
    boosted: false,
    calloutCooldown: 0,
    rippleCooldown: 0,
  };

  const ghostPts = duelGhost && duelGhost.mapId === map.id ? duelGhost.pts : null;
  simDuelGhost = ghostPts ? { pts: resamplePath(ghostPts, 64), idx: 0, x: map.origin.x, y: map.origin.y, elapsed: 0, finished: false } : null;

  const pb = pbRoutes[map.id];
  simPbGhost = pb && pb.pts && pb.pts.length > 2 ? { pts: resamplePath(pb.pts, 64), idx: 0, x: map.origin.x, y: map.origin.y, elapsed: 0, finished: false } : null;
}

function stepGhost(ghost, dt, speed) {
  if (!ghost || ghost.finished) return;
  ghost.elapsed += dt;
  const tgt = ghost.pts[Math.min(ghost.idx + 1, ghost.pts.length - 1)];
  const dx = tgt.x - ghost.x;
  const dy = (tgt.y - ghost.y) * ASPECT;
  const d = Math.hypot(dx, dy) || 1e-4;
  ghost.x += (dx / d) * speed * dt;
  ghost.y += ((dy / d) * speed * dt) / ASPECT;
  if (dist(ghost, tgt) < 0.045) ghost.idx++;
  if (ghost.idx >= ghost.pts.length - 1) ghost.finished = true;
}

function stepSimulation(dt, map, silent = false) {
  if (!simRobber || !simPlayer) return;

  simTime += dt;
  currentWildlifePos = computeWildlifePositions(map, simTime);
  currentWildlifePos.forEach((pt, idx) => {
    if (!wildlifeTrails[idx]) wildlifeTrails[idx] = [];
    const prev = wildlifeTrails[idx][wildlifeTrails[idx].length - 1];
    if (prev && Math.abs(pt.x - prev.x) > 0.0003) {
      const targetDir = pt.x >= prev.x ? 1 : -1;
      wildlifeScaleX[idx] = (wildlifeScaleX[idx] || 1) + (targetDir - (wildlifeScaleX[idx] || 1)) * Math.min(1, dt * 16);
    }
    wildlifeTrails[idx].push(pt);
    if (wildlifeTrails[idx].length > 14) wildlifeTrails[idx].shift();
  });

  // 1. Step Robber with 16-ray context steering & 0.22s Bridge Coyote-Time
  if (!simRobber.finished) {
    simRobber.elapsed += dt;
    simRobber.calloutCooldown = Math.max(0, simRobber.calloutCooldown - dt);
    simRobber.rippleCooldown = Math.max(0, simRobber.rippleCooldown - dt);
    simRobber.startleTimer = Math.max(0, simRobber.startleTimer - dt);

    const target = simRobber.waypoints[Math.min(simRobber.wpIdx, simRobber.waypoints.length - 1)];
    const { vx, vy } = computeContextSteering(simRobber, target, map, dt);

    currentWildlifePos.forEach((wp, idx) => {
      const ad = dist(simRobber, wp);
      if (ad < 0.068 && simRobber.startleTimer <= 0) {
        simRobber.startleTimer = 0.50;
        simRobber.dodges++;
        if (simRobber.calloutCooldown <= 0) {
          spawnCallout(simRobber, 'DODGED ' + map.wildlife[idx].label.toUpperCase(), '#FFD66E');
          if (!silent) playTone(680, 0.05, 'triangle', 0.03);
          simRobber.calloutCooldown = 0.7;
        }
      }
    });

    if (isInFastZone(simRobber, map) || isInFordZone(simRobber, map)) {
      simRobber.coyoteTimer = BRIDGE_COYOTE_SEC;
    } else {
      simRobber.coyoteTimer = Math.max(0, simRobber.coyoteTimer - dt);
    }

    let speed = 0.39;
    if (isInFastZone(simRobber, map)) speed *= 1.25;
    else if (isInFordZone(simRobber, map)) speed *= 0.96;
    if (simRobber.coyoteTimer <= 0 && isInWaterHazard(simRobber, map)) {
      speed *= 0.42;
      simRobber.waterTime += dt;
      if (simRobber.rippleCooldown <= 0) { spawnRipple(simRobber, '#53F6FF'); simRobber.rippleCooldown = 0.28; }
    }
    if (isInFire(simRobber, map)) { speed *= 0.35; simRobber.fireTime += dt; }
    if (isInWagon(simRobber, map)) { speed *= 0.42; simRobber.wagonTime += dt; }
    if (simRobber.startleTimer > 0) speed *= 0.68;

    const prevX = simRobber.x;
    simRobber.x = Math.max(0.05, Math.min(0.95, simRobber.x + vx * speed * dt));
    simRobber.y = Math.max(0.06, Math.min(0.92, simRobber.y + (vy * speed * dt) / ASPECT));

    const targetDir = simRobber.x - prevX < -0.0003 ? -1 : (simRobber.x - prevX > 0.0003 ? 1 : simRobber.scaleXDir);
    simRobber.scaleXDir += (targetDir - simRobber.scaleXDir) * Math.min(1, dt * 16);

    const frameIdx = Math.floor(simTime * 9) % 4;
    if (!silent && frameIdx !== simRobber.lastFrameIdx && (frameIdx === 1 || frameIdx === 3)) {
      emitDust(simRobber, isInWaterHazard(simRobber, map) ? '#53F6FF' : 'rgba(223, 185, 96, 0.55)');
    }
    simRobber.lastFrameIdx = frameIdx;

    const lastT = simRobber.trail[simRobber.trail.length - 1];
    if (dist(simRobber, lastT) > 0.012) {
      simRobber.trail.push({ x: simRobber.x, y: simRobber.y });
      if (simRobber.trail.length > MAX_TRAIL_POINTS) simRobber.trail.shift();
      if (simRobber.trail.length % 4 === 0) {
        robberCoins.push({ x: simRobber.x, y: simRobber.y });
        if (robberCoins.length > 16) robberCoins.shift();
      }
    }

    if (dist(simRobber, target) < 0.052) {
      simRobber.wpIdx++;
      if (simRobber.wpIdx >= simRobber.waypoints.length) {
        simRobber.finished = true;
        simRobber.trail.push({ x: map.exit.x, y: map.exit.y });
        spawnCallout(map.exit, 'ROBBER ESCAPED', '#FF7A99');
        if (!silent) playTone(310, 0.14, 'sawtooth', 0.04);
      }
    }
  }

  // 2. Step Player's Spinning Cyan Compass Star (Zero PC Locked Rule #1)
  if (!simPlayer.finished) {
    simPlayer.elapsed += dt;
    simPlayer.calloutCooldown = Math.max(0, simPlayer.calloutCooldown - dt);
    simPlayer.rippleCooldown = Math.max(0, simPlayer.rippleCooldown - dt);
    simPlayer.startleTimer = Math.max(0, simPlayer.startleTimer - dt);

    const target = simPlayer.path[Math.min(simPlayer.idx + 1, simPlayer.path.length - 1)];
    const dx = target.x - simPlayer.x;
    const dy = (target.y - simPlayer.y) * ASPECT;
    const dTarget = Math.hypot(dx, dy) || 1e-4;
    let vx = dx / dTarget;
    let vy = dy / dTarget;

    // 0.095 Portal magnetic finish funnel once near final stretch
    if (simPlayer.idx >= simPlayer.path.length - 6 && dist(simPlayer, map.exit) <= PORTAL_MAGNET) {
      const ex = map.exit.x - simPlayer.x;
      const ey = (map.exit.y - simPlayer.y) * ASPECT;
      const ed = Math.hypot(ex, ey) || 1e-4;
      vx = vx * 0.4 + (ex / ed) * 0.6;
      vy = vy * 0.4 + (ey / ed) * 0.6;
    }

    // Physical wildlife collision + decaying knockback impulses
    currentWildlifePos.forEach((wp, idx) => {
      const ad = dist(simPlayer, wp);
      if (ad < 0.082) {
        const shove = (1 - ad / 0.082) * 1.6;
        simPlayer.kbX += ((simPlayer.x - wp.x) / (ad || 0.01)) * shove * dt * 8;
        simPlayer.kbY += (((simPlayer.y - wp.y) * ASPECT) / (ad || 0.01)) * shove * dt * 8;
        if (ad < 0.064 && simPlayer.startleTimer <= 0) {
          simPlayer.startleTimer = 0.72;
          simPlayer.startles++;
          spawnRipple(simPlayer, '#C06CFF');
          emitSparks(simPlayer, '#C06CFF', 8, 0.24);
          if (!silent) triggerObstacleFeedback('beast', true, (simPlayer.x - 0.5) * 1.6);
          if (simPlayer.calloutCooldown <= 0) {
            spawnCallout(simPlayer, 'SHOVED BY ' + map.wildlife[idx].label.toUpperCase() + '!', '#E3CEFF');
            simPlayer.calloutCooldown = 0.7;
          }
        }
      }
    });

    // Apply & decay knockback impulse
    vx += simPlayer.kbX;
    vy += simPlayer.kbY;
    simPlayer.kbX *= Math.pow(0.08, dt);
    simPlayer.kbY *= Math.pow(0.08, dt);
    const vMag = Math.hypot(vx, vy) || 1;
    vx /= vMag;
    vy /= vMag;

    // 0.22s Bridge Coyote-Time
    const onFast = isInFastZone(simPlayer, map);
    const onFord = isInFordZone(simPlayer, map);
    simPlayer.boosted = onFast;
    if (onFast || onFord) {
      simPlayer.coyoteTimer = BRIDGE_COYOTE_SEC;
    } else {
      simPlayer.coyoteTimer = Math.max(0, simPlayer.coyoteTimer - dt);
    }

    let speed = 0.40;
    if (onFast) speed *= 1.25;
    else if (onFord) speed *= 0.95;

    if (simPlayer.coyoteTimer <= 0 && isInWaterHazard(simPlayer, map)) {
      speed *= 0.42;
      simPlayer.waterTime += dt;
      if (simPlayer.rippleCooldown <= 0) {
        spawnRipple(simPlayer, '#00E5FF');
        if (!silent) triggerObstacleFeedback('water', true, (simPlayer.x - 0.5) * 1.6);
        simPlayer.rippleCooldown = 0.34;
      }
      if (simPlayer.calloutCooldown <= 0) { spawnCallout(simPlayer, 'WADING -58%', '#7FF9FF'); simPlayer.calloutCooldown = 0.85; }
    }
    if (isInFire(simPlayer, map)) {
      speed *= 0.32;
      simPlayer.fireTime += dt;
      if (simPlayer.rippleCooldown <= 0) {
        spawnRipple(simPlayer, '#FF7A2F');
        emitSparks(simPlayer, '#FFB800', 8, 0.24);
        if (!silent) triggerObstacleFeedback('fire', true, (simPlayer.x - 0.5) * 1.6);
        simPlayer.rippleCooldown = 0.28;
      }
      if (simPlayer.calloutCooldown <= 0) { spawnCallout(simPlayer, 'SCORCHED -68%', '#FFB800'); simPlayer.calloutCooldown = 0.8; }
    }
    if (isInWagon(simPlayer, map)) {
      speed *= 0.38;
      simPlayer.wagonTime += dt;
      if (simPlayer.rippleCooldown <= 0) {
        emitSparks(simPlayer, '#E5C485', 8, 0.2);
        if (!silent) triggerObstacleFeedback('wagon', true, (simPlayer.x - 0.5) * 1.6);
        simPlayer.rippleCooldown = 0.28;
      }
      if (simPlayer.calloutCooldown <= 0) { spawnCallout(simPlayer, 'WAGON BLOCK -62%', '#E5C485'); simPlayer.calloutCooldown = 0.8; }
    }
    if (simPlayer.startleTimer > 0) speed *= 0.52;

    simPlayer.x = Math.max(0.05, Math.min(0.95, simPlayer.x + vx * speed * dt));
    simPlayer.y = Math.max(0.06, Math.min(0.92, simPlayer.y + (vy * speed * dt) / ASPECT));
    simPlayer.vx = vx;
    simPlayer.vy = vy;

    // Live Sigil tracking
    for (let s = 0; s < 2; s++) {
      if (!simPlayer.sigilsHit[s] && dist(simPlayer, map.checkpoints[s]) <= 0.085) {
        simPlayer.sigilsHit[s] = true;
      }
    }

    if (onFast) {
      simPlayer.afterimages.push({ x: simPlayer.x, y: simPlayer.y });
      if (simPlayer.afterimages.length > 3) simPlayer.afterimages.shift();
    } else if (simPlayer.afterimages.length) {
      simPlayer.afterimages.shift();
    }

    const lastP = simPlayer.trail[simPlayer.trail.length - 1];
    if (dist(simPlayer, lastP) > 0.012) {
      simPlayer.trail.push({ x: simPlayer.x, y: simPlayer.y });
      if (simPlayer.trail.length > MAX_TRAIL_POINTS) simPlayer.trail.shift();
    }

    if (dist(simPlayer, target) < 0.058) simPlayer.idx++;
    if (simPlayer.idx >= simPlayer.path.length - 1 || dist(simPlayer, map.exit) < 0.055) {
      simPlayer.finished = true;
      simPlayer.trail.push({ x: map.exit.x, y: map.exit.y });
      spawnCallout(simPlayer, 'YOUR FINISH', '#7FF9FF');
      if (!silent) playSfx('portal');
    }
  }

  // 3. Ghosts & Society Micro-Events
  stepGhost(simDuelGhost, dt, 0.40);
  stepGhost(simPbGhost, dt, 0.40);
  stepWorldMicroEvents(dt, map, silent);

  // Snapshot every 3 ticks for #replayScrubber
  if (Math.round(simTime * 60) % 3 === 0 && replayHistory.length < 300) {
    replayHistory.push({
      t: simTime,
      px: simPlayer.x,
      py: simPlayer.y,
      rx: simRobber.x,
      ry: simRobber.y,
      wl: currentWildlifePos.map((p) => ({ x: p.x, y: p.y })),
    });
  }

  if (simRobber.finished && !simPlayer.finished) {
    watchText.textContent = `Robber escaped (${simRobber.elapsed.toFixed(1)}s) · tracking yours…`;
  } else if (!simRobber.finished && simPlayer.finished) {
    watchText.textContent = `You finished (${simPlayer.elapsed.toFixed(1)}s) · watching Robber…`;
  } else {
    watchText.textContent = `Live Race · ${simRobber.elapsed.toFixed(1)}s`;
  }

  if ((simRobber.finished && simPlayer.finished) || simRobber.elapsed > 14.0) {
    watchFinishDelay += dt;
    if (watchFinishDelay >= 0.45) {
      finalizeRevealUI(silent);
    }
  }
}

/**
 * Synchronous Fast-Forward on skipWatchBtn: advances FIXED_DT synchronously so results
 * match live playback identically.
 */
function skipWatchingSync() {
  if (phase !== 'watching') return;
  const map = MAPS[currentIdx];
  let guard = 0;
  while (phase === 'watching' && guard < 2400) {
    stepSimulation(FIXED_DT, map, true);
    guard++;
  }
}

// ---------------------------------------------------------------------------
// Finalize Reveal, Story Epitaphs, 5x5 Diagonal Cascade & XSS-Safe Scorecard
// ---------------------------------------------------------------------------
function buildStoryEpitaph(verdict, map, deltaSec, robberStyle) {
  const n = dailyAtlas.dayNum;
  if (verdict === 'SCORCHED') return `Atlas #${n} · ${map.name}: Your cyan line hissed through open flame (${simPlayer.fireTime.toFixed(2)}s fire drag).`;
  if (verdict === 'WAGON BLOCKED') return `Atlas #${n} · ${map.name}: Splintered timber stalled your sprint (${simPlayer.wagonTime.toFixed(2)}s wagon impact).`;
  if (verdict === 'WATER DRAG') return `Atlas #${n} · ${map.name}: Deep water weighed boots down past Bridge Coyote-Time (${simPlayer.waterTime.toFixed(2)}s).`;
  if (verdict === 'BEAT THE ROBBER') return `Atlas #${n} · ${map.name}: Clean eclipse cut — beat the ${robberStyle} by ${Math.abs(deltaSec).toFixed(1)}s.`;
  if (verdict === 'OUT OF TIME') return `Atlas #${n} · ${map.name}: The 3.5s eclipse closed before you reached the Crescent Portal.`;
  return `Atlas #${n} · ${map.name}: Traced through ${triggeredLandmarks.size} reactive society landmarks against the ${robberStyle}.`;
}

function finalizeRevealUI(silent = false) {
  if (phase === 'revealed') return;
  const map = MAPS[currentIdx];
  phase = 'revealed';
  document.body.dataset.phase = 'revealed';
  uiLockUntil = performance.now() + 420;
  stopAdaptiveMusic();

  watchDock.classList.add('hidden');
  revealPanel.classList.remove('hidden');

  const userSampled = resamplePath(simPlayer.trail.length >= 2 ? simPlayer.trail : [map.origin, map.origin], 48);
  const robberSampled = resamplePath(simRobber.trail.length >= 2 ? simRobber.trail : map.robberPath, 48);

  let closeCount = 0;
  for (const up of userSampled) {
    let minD = Infinity;
    for (const rp of robberSampled) {
      const d = dist(up, rp);
      if (d < minD) minD = d;
    }
    if (minD < 0.11) closeCount++;
  }

  const incomplete = timedOutFlag && userPoints.length < 4;
  const matchPct = incomplete ? 0 : Math.round((closeCount / userSampled.length) * 100);
  const userSec = incomplete ? Number((simRobber.elapsed + 3.5).toFixed(1)) : Number(simPlayer.elapsed.toFixed(1));
  const robberSec = Number(simRobber.elapsed.toFixed(1));
  const deltaSec = Number((userSec - robberSec).toFixed(1));

  // Separate waterTime / fireTime / wagonTime verdicts
  const scorched = simPlayer.fireTime >= 0.08;
  const wagonBlocked = simPlayer.wagonTime >= 0.08;
  const wet = simPlayer.waterTime >= 0.18;
  const baited = simPlayer.startles > 0;

  let verdict = 'SOLID READ';
  let isFail = false;
  if (incomplete) { verdict = 'OUT OF TIME'; isFail = true; }
  else if (scorched) { verdict = 'SCORCHED'; isFail = true; }
  else if (wagonBlocked) { verdict = 'WAGON BLOCKED'; isFail = true; }
  else if (wet) { verdict = 'WATER DRAG'; isFail = true; }
  else if (deltaSec <= -0.15) verdict = 'BEAT THE ROBBER';
  else if (baited) { verdict = 'WILDLIFE STARTLED'; isFail = true; }
  else if (matchPct >= 75) verdict = 'EXACT TRACK';
  else if (deltaSec <= 0.35) verdict = 'NECK & NECK';

  const rankNum = Math.max(1, Math.min(99, Math.round(46 + deltaSec * 14 - (matchPct - 50) * 0.4 + (scorched ? 16 : 0) + (wagonBlocked ? 14 : 0) + (wet ? 10 : 0))));

  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const pt = { x: 0.14 + (c / 4) * 0.72, y: 0.18 + (r / 4) * 0.64 };
      const nearUser = !incomplete && userSampled.some((p) => dist(p, pt) < 0.11);
      const nearRobber = robberSampled.some((p) => dist(p, pt) < 0.11);
      const nearHazard = map.waterZones.some((wz) => dist(wz, pt) < wz.r);
      if (nearUser && nearRobber) cells.push('gold');
      else if (nearUser && nearHazard) cells.push('violet');
      else if (nearUser) cells.push('cyan');
      else if (nearRobber) cells.push('crimson');
      else cells.push('empty');
    }
  }

  const epitaph = buildStoryEpitaph(verdict, map, deltaSec, activeRobberVariant ? activeRobberVariant.style : 'Robber');
  lastScore = {
    matchPct,
    userSec,
    robberSec,
    deltaSec,
    scorched,
    wagonBlocked,
    wet,
    baited,
    fireTime: simPlayer.fireTime,
    wagonTime: simPlayer.wagonTime,
    waterTime: simPlayer.waterTime,
    landmarksTriggered: triggeredLandmarks.size,
    verdict,
    rankNum,
    cells,
    epitaph,
  };

  playtestLog.push({
    atlas: dailyAtlas.dayNum,
    map: map.id,
    mode: RUSH_MODES[rushModeIdx].id,
    verdict,
    userSec,
    robberSec,
    fireTime: Number(simPlayer.fireTime.toFixed(2)),
    wagonTime: Number(simPlayer.wagonTime.toFixed(2)),
    waterTime: Number(simPlayer.waterTime.toFixed(2)),
    landmarks: triggeredLandmarks.size,
  });
  if (playtestLog.length > 30) playtestLog.shift();

  const modeTag = RUSH_MODES[rushModeIdx].casual ? 'Casual' : 'Speed';
  if (!tampered) {
    sessionResults[map.id + '_' + modeTag] = {
      name: `${map.name} (${modeTag})`,
      matchPct,
      deltaSec,
      verdict,
    };
    if (!incomplete && !isFail && (!pbRoutes[map.id] || userSec < pbRoutes[map.id].sec)) {
      pbRoutes[map.id] = { sec: userSec, pts: userPoints.slice(0, 64) };
    }
    persistSession();
  }

  document.getElementById('liveTime').textContent = userSec.toFixed(1) + 's';
  const vInfo = activeRobberVariant ? `${activeRobberVariant.style} — ${activeRobberVariant.note}` : map.robberClue;
  document.getElementById('clueRobber').textContent = `${vInfo}. (Dodged ${simRobber.dodges} beast${simRobber.dodges === 1 ? '' : 's'}, ${triggeredLandmarks.size} landmarks tripped, ${robberSec.toFixed(1)}s.)`;
  const vBadge = document.getElementById('verdictBadge');
  vBadge.textContent = tampered ? `🤡 ${verdict}` : verdict;
  vBadge.classList.toggle('fail', isFail || tampered);
  storyEpitaph.textContent = epitaph;
  document.getElementById('metricMatch').textContent = tampered ? '🤡 0%' : `${matchPct}%`;
  const deltaEl = document.getElementById('metricDelta');
  deltaEl.textContent = `${deltaSec <= 0 ? '' : '+'}${deltaSec.toFixed(1)}s`;
  deltaEl.className = 'metric-val font-mono-num ' + (deltaSec <= 0 ? 'txt-cyan' : 'txt-crimson');
  document.getElementById('metricRank').textContent = tampered ? '🤡' : `TOP ${rankNum}%`;
  document.getElementById('decoyStatus').textContent = scorched
    ? `Fire ${simPlayer.fireTime.toFixed(2)}s`
    : wagonBlocked
      ? `Wagon ${simPlayer.wagonTime.toFixed(2)}s`
      : wet
        ? `Water ${simPlayer.waterTime.toFixed(2)}s`
        : `${triggeredLandmarks.size} society events`;

  // 5x5 Share Grid with High-Contrast Glyphs & Diagonal Reveal Cascade
  const gridEl = document.getElementById('shareGrid');
  gridEl.textContent = '';
  const colorMap = { gold: '#FFB800', cyan: '#00E5FF', crimson: '#FF2A5F', violet: '#9B5CFF', empty: '#171E33' };
  const glyphMap = { gold: '★', cyan: '•', crimson: '▲', violet: '✕', empty: '' };
  cells.forEach((c, idx) => {
    const d = document.createElement('div');
    d.className = 'share-cell';
    d.style.background = colorMap[c];
    d.textContent = glyphsEnabled ? glyphMap[c] : '';
    const diag = Math.floor(idx / 5) + (idx % 5);
    d.style.opacity = calmSky ? '1' : '0';
    d.style.transition = `opacity 180ms ease ${diag * 35}ms`;
    gridEl.appendChild(d);
    if (!calmSky) requestAnimationFrame(() => { d.style.opacity = '1'; });
  });

  replayScrubber.value = '100';
  scrubberTime.textContent = `${simTime.toFixed(1)}s`;
  statusPill.textContent = `You ${userSec.toFixed(1)}s vs Robber ${robberSec.toFixed(1)}s`;
  if (!silent) playRevealChord(!incomplete && !isFail && deltaSec <= 0);
  renderNav();
  renderScorecard();
  announce(`${verdict}. ${epitaph}`);
}

// XSS-Safe renderScorecard() — Strictly createElement + textContent (zero innerHTML)
export function renderScorecard() {
  const keys = Object.keys(sessionResults);
  document.getElementById('solvedCount').textContent = `${keys.length} / ${MAPS.length * 2}`;
  const listEl = document.getElementById('scoreList');
  listEl.textContent = '';

  if (tampered) {
    const warn = document.createElement('div');
    warn.className = 'score-row';
    warn.style.borderColor = '#FF2A5F';
    warn.style.color = '#FFE2E9';
    warn.textContent = '🤡 SHADOW-CLOWN LOCK (GW-E107): Tamper detected — scores permanently marked.';
    listEl.appendChild(warn);
  }

  if (keys.length === 0) {
    const empty = document.createElement('p');
    empty.style.margin = '0';
    empty.style.fontStyle = 'italic';
    empty.style.color = '#7F88A3';
    empty.textContent = 'Survive your first chaos run to log results here.';
    listEl.appendChild(empty);
    return;
  }

  keys.forEach((k) => {
    const r = sessionResults[k];
    const row = document.createElement('div');
    row.className = 'score-row';
    const left = document.createElement('span');
    left.style.color = '#F5EFE0';
    left.style.fontWeight = '600';
    left.textContent = tampered ? `🤡 ${r.name}` : r.name;
    const right = document.createElement('span');
    right.className = 'font-mono-num txt-cyan';
    const sign = r.deltaSec <= 0 ? '' : '+';
    right.textContent = `${r.matchPct}% · ${sign}${r.deltaSec.toFixed(1)}s`;
    row.appendChild(left);
    row.appendChild(right);
    listEl.appendChild(row);
  });
}

// ---------------------------------------------------------------------------
// Procedural Bio-Celestial x Scorn Canvas Rendering (9:16 Fallback + Sprites)
// ---------------------------------------------------------------------------
function resizeCanvas() {
  const rect = stageShell.getBoundingClientRect();
  stageWidth = Math.max(1, rect.width);
  stageHeight = Math.max(1, rect.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(stageWidth * dpr);
  canvas.height = Math.round(stageHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function toPx(pt) {
  return { x: pt.x * stageWidth, y: pt.y * stageHeight };
}

function drawClampedLabel(text, x, y, color, fontStr = '700 10px JetBrains Mono, monospace') {
  const lx = Math.round(Math.max(54, Math.min(stageWidth - 54, x)));
  const ly = Math.round(Math.max(58, Math.min(stageHeight - 24, y)));
  ctx.save();
  ctx.font = fontStr;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#05070C';
  ctx.fillText(text, lx + 1, ly + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, lx, ly);
  ctx.restore();
}

function drawContrastMoat(x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#05070C';
  ctx.fill();
  ctx.restore();
}

function drawGlyph5x5(key, x, y, color) {
  if (!glyphsEnabled) return;
  const rows = GLYPHS_5X5[key];
  if (!rows) return;
  const cell = 3;
  const half = 7.5;
  ctx.save();
  ctx.fillStyle = '#05070C';
  ctx.fillRect(x - half - 2, y - half - 2, 19, 19);
  ctx.fillStyle = color;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (rows[r][c] === '1') ctx.fillRect(x - half + c * cell, y - half + r * cell, 2.5, 2.5);
    }
  }
  ctx.restore();
}

function drawProceduralBiomeBackdrop(map, w, h, tSec) {
  const bgTints = {
    starbrook:   ['#0B1220', '#090A10', '#131A2D'],
    chasm:       ['#130B22', '#090A10', '#1E1032'],
    docks:       ['#08141F', '#090A10', '#112233'],
    sundial:     ['#1A1510', '#090A10', '#241B14'],
    market:      ['#191117', '#090A10', '#26171C'],
    observatory: ['#0C1624', '#090A10', '#142336'],
  }[map.id] || ['#0B101C', '#090A10', '#141A29'];

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bgTints[0]);
  grad.addColorStop(0.55, bgTints[1]);
  grad.addColorStop(1, bgTints[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle celestial latitude/longitude contours
  ctx.save();
  ctx.strokeStyle = 'rgba(223, 185, 96, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i / 6) * h);
    ctx.lineTo(w, (i / 6) * h);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i / 4) * w, 0);
    ctx.lineTo((i / 4) * w, h);
    ctx.stroke();
  }

  // Deep Water / Abyss / Brambles with writhing abyssal vortex rings
  (map.waterZones || []).forEach((wz, idx) => {
    const p = toPx(wz);
    const rad = wz.r * w;
    const wg = ctx.createRadialGradient(p.x, p.y, rad * 0.15, p.x, p.y, rad);
    wg.addColorStop(0, map.id === 'chasm' ? 'rgba(65, 22, 108, 0.85)' : 'rgba(14, 58, 92, 0.88)');
    wg.addColorStop(0.82, 'rgba(6, 18, 34, 0.92)');
    wg.addColorStop(1, 'rgba(5, 7, 12, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = map.id === 'chasm' ? 'rgba(155, 92, 255, 0.42)' : 'rgba(0, 229, 255, 0.30)';
    ctx.lineWidth = 1.2;
    const swirl = tSec * 0.9 + idx * 1.7;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.65, swirl, swirl + Math.PI * 1.35);
    ctx.stroke();
    drawGlyph5x5('water', p.x, p.y, '#00E5FF');
  });

  // Bridges / Fast Footing (1.25x)
  (map.fastZones || []).forEach((fz) => {
    const p = toPx(fz);
    const rad = fz.r * w;
    ctx.fillStyle = 'rgba(28, 38, 52, 0.92)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Stepping Stones / Ford Zones (0.95x)
  (map.fordZones || []).forEach((fz) => {
    const p = toPx(fz);
    const rad = fz.r * w;
    ctx.fillStyle = 'rgba(223, 185, 96, 0.16)';
    ctx.strokeStyle = 'rgba(223, 185, 96, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // Warm ochre rim vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.35, w * 0.5, h * 0.5, h * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,7,12,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawMapHazards(map, w, h, tSec) {
  // Wagons (sprite or spiked obsidian-and-brass fallback)
  (map.wagons || []).forEach((wg) => {
    const p = toPx(wg);
    const sp = SPRITES.wagon;
    const rad = wg.r * w;
    drawContrastMoat(p.x, p.y, rad + 4);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(wg.angle || 0);
    if (sp && !sp._missing && sp.complete && sp.naturalWidth > 0) {
      const sz = 46;
      const ratio = sp.naturalHeight / sp.naturalWidth;
      ctx.drawImage(sp, -sz / 2, -(sz * ratio) / 2, sz, sz * ratio);
    } else {
      ctx.fillStyle = '#24181F';
      ctx.strokeStyle = '#DFB960';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-rad * 0.9, -rad * 0.55, rad * 1.8, rad * 1.1);
      ctx.strokeRect(-rad * 0.9, -rad * 0.55, rad * 1.8, rad * 1.1);
      ctx.strokeStyle = '#FF2A5F';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.7, -rad * 0.45);
      ctx.lineTo(rad * 0.7, rad * 0.45);
      ctx.stroke();
    }
    ctx.restore();
    drawGlyph5x5('wagon', p.x, p.y, '#DFB960');
  });

  // Fires (dual-frequency organic flame flicker)
  (map.fires || []).forEach((fz, idx) => {
    const p = toPx(fz);
    const sp = SPRITES.fire;
    const rad = fz.r * w;
    const flicker = 1 + (calmSky ? 0 : (Math.sin(tSec * 14 + idx * 3) + 0.5 * Math.sin(tSec * 23 + idx)) * 0.06);
    drawContrastMoat(p.x, p.y, rad + 3);
    ctx.save();
    ctx.translate(p.x, p.y);
    const glow = ctx.createRadialGradient(0, -2, 2, 0, -2, rad * 1.45 * flicker);
    glow.addColorStop(0, 'rgba(255, 214, 110, 0.92)');
    glow.addColorStop(0.45, 'rgba(255, 74, 42, 0.72)');
    glow.addColorStop(1, 'rgba(255, 42, 95, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, rad * 1.45 * flicker, 0, Math.PI * 2);
    ctx.fill();
    if (sp && !sp._missing && sp.complete && sp.naturalWidth > 0) {
      const fw = sp.naturalWidth / 4;
      const fh = sp.naturalHeight;
      const frameIdx = Math.floor(tSec * 8 + idx) % 4;
      ctx.drawImage(sp, frameIdx * fw, 0, fw, fh, -22, -28, 44, 44);
    }
    ctx.restore();
    drawGlyph5x5('fire', p.x, p.y, '#FF2A5F');
  });
}

function drawBiomeSignatureFX(map, w, h, t) {
  ctx.save();
  const duck = (phase === 'watching' || phase === 'rush') ? 0.52 : 0.85;
  ctx.globalAlpha = calmSky ? duck * 0.45 : duck;

  if (map.id === 'starbrook') {
    map.waterZones.forEach((z, i) => {
      const p = toPx(z);
      const gx = p.x + Math.sin(t * 2.1 + i * 3) * z.r * w * 0.35;
      const gy = p.y + Math.cos(t * 1.7 + i * 2) * z.r * w * 0.25;
      ctx.fillStyle = '#7FF9FF';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (map.id === 'docks') {
    map.waterZones.forEach((z, i) => {
      const p = toPx(z);
      const sway = Math.sin(t * 2.4 + i) * 7;
      const g = ctx.createRadialGradient(p.x + sway, p.y, 2, p.x + sway, p.y, z.r * w * 0.7);
      g.addColorStop(0, 'rgba(247, 216, 139, 0.32)');
      g.addColorStop(1, 'rgba(247, 216, 139, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x + sway, p.y, z.r * w * 0.7, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (map.id === 'sundial') {
    const c = toPx({ x: 0.55, y: 0.48 });
    ctx.translate(c.x, c.y);
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = 'rgba(223, 185, 96, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();
  } else if (map.id === 'observatory') {
    const ice = toPx({ x: 0.41, y: 0.44 });
    const glint = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.8));
    ctx.strokeStyle = `rgba(184, 246, 255, ${glint})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ice.x - 16, ice.y - 8);
    ctx.lineTo(ice.x + 2, ice.y + 4);
    ctx.lineTo(ice.x + 18, ice.y - 6);
    ctx.stroke();
  } else if (map.id === 'market') {
    const lane = toPx({ x: 0.68, y: 0.46 });
    const fl = 0.22 + 0.14 * Math.sin(t * 9);
    const g = ctx.createRadialGradient(lane.x, lane.y, 4, lane.x, lane.y, 58);
    g.addColorStop(0, `rgba(255, 184, 0, ${fl})`);
    g.addColorStop(1, 'rgba(255, 184, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, 58, 0, Math.PI * 2);
    ctx.fill();
  } else if (map.id === 'chasm') {
    map.fastZones.forEach((z, i) => {
      const p = toPx(z);
      const pulse = 0.3 + 0.4 * Math.abs(Math.sin(t * 3.5 + i));
      ctx.strokeStyle = `rgba(223, 185, 96, ${pulse})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, z.r * w * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  ctx.restore();
}

function drawWorldLandmarks(map, tSec) {
  const lms = map.landmarks || [];
  ctx.save();
  ctx.globalAlpha = 0.78;
  lms.forEach((lm, idx) => {
    const p = toPx(lm);
    const lit = triggeredLandmarks.has(idx);
    ctx.fillStyle = '#090A10';
    ctx.strokeStyle = lit ? '#F7D88B' : 'rgba(223, 185, 96, 0.46)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.rect(p.x - 10, p.y - 8, 20, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lit ? '#FFB800' : 'rgba(223, 185, 96, 0.36)';
    ctx.fillRect(p.x - 4, p.y - 3, 3, 5);
    ctx.fillRect(p.x + 2, p.y - 3, 3, 5);
    if (lit && lm.kind === 'shrine' && simRobber && phase === 'watching') {
      const rp = toPx(simRobber);
      ctx.strokeStyle = 'rgba(247, 216, 139, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(rp.x, rp.y);
      ctx.stroke();
    }
  });
  fledBirds.forEach((b) => {
    const p = toPx(b);
    const wing = Math.sin(tSec * 22 + b.vx * 40) * 4;
    ctx.strokeStyle = '#E9E6DC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y + wing);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + 5, p.y + wing);
    ctx.stroke();
  });
  ctx.restore();
}

function drawDailyWorldEvent(tSec) {
  const ev = dailyAtlas.eventKey;
  const w = stageWidth;
  const h = stageHeight;
  ctx.save();
  ctx.globalAlpha = (phase === 'watching' || phase === 'rush') ? 0.45 : 0.74;
  if (ev === 'lamplighter') {
    const progress = (simTime * 0.11) % 1;
    const ly = (0.84 - progress * 0.66) * h;
    const lx = 0.065 * w;
    [0.76, 0.58, 0.40, 0.22].forEach((py) => {
      const lit = (ly - py * h) <= 4;
      ctx.fillStyle = lit ? '#FFB800' : 'rgba(223, 185, 96, 0.25)';
      ctx.beginPath();
      ctx.arc(lx, py * h, lit ? 4.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#090A10';
    ctx.strokeStyle = '#DFB960';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (ev === 'signal_relay') {
    const alertOn = phase === 'watching' && simRobber && (simRobber.y - 0.52) <= 0;
    [0.68, 0.46, 0.24].forEach((py, idx) => {
      const lit = alertOn && (simTime - idx * 0.35) >= 0;
      ctx.fillStyle = lit ? '#FF7A2F' : 'rgba(223, 185, 96, 0.2)';
      ctx.beginPath();
      ctx.arc(0.935 * w, py * h, lit ? 5 + Math.sin(tSec * 12 + idx) * 1.4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    [0.12, 0.28, 0.45, 0.62, 0.78, 0.89].forEach((bx, idx) => {
      const y = ((0.95 - ((tSec * 0.035 + idx * 0.17) % 0.92)) * h);
      const x = (bx + Math.sin(tSec * 0.8 + idx * 2) * 0.025) * w;
      ctx.fillStyle = '#F7D88B';
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function drawEnvironmentalChaos(map, w, h, tSec, intensity) {
  if (calmSky) intensity *= 0.35;
  ctx.save();
  particles.forEach((pt, idx) => {
    const drift = phase === 'rush' ? 1.8 : 0.85;
    const px = (((pt.x + tSec * pt.vx * drift + 10) % 1) * w);
    const py = (((pt.y + tSec * pt.vy * drift + 10) % 0.86) + 0.06) * h;
    ctx.globalAlpha = pt.alpha * intensity * 0.6;
    ctx.fillStyle = map.chaosColor;
    ctx.beginPath();
    ctx.arc(px, py, pt.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawVelocityRibbon(pts, color, width) {
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Dark-ink casing (#05070C) for crisp motion clarity
  ctx.strokeStyle = '#05070C';
  ctx.lineWidth = width + 3.2;
  ctx.beginPath();
  pts.forEach((pt, i) => {
    const p = toPx(pt);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function getSpriteKey(label) {
  const l = (label || '').toLowerCase();
  if (l.includes('wisp') || l.includes('shard') || l.includes('orbit') || l.includes('spark') || l.includes('drift') || l.includes('tide')) return 'astral';
  if (l.includes('fox') || l.includes('cat')) return 'fox';
  if (l.includes('stag')) return 'stag';
  if (l.includes('owl')) return 'owl';
  if (l.includes('raven') || l.includes('crow') || l.includes('gull') || l.includes('moth')) return 'raven';
  if (l.includes('hare')) return 'hare';
  return 'fox';
}

function drawAnimalSprite(pt, trail, wl, idx, tSec, showLabel) {
  // 9-point comet wake
  const wake = trail.slice(-9);
  for (let i = 1; i < wake.length; i++) {
    const p1 = toPx(wake[i - 1]);
    const p2 = toPx(wake[i]);
    ctx.save();
    ctx.globalAlpha = (i / wake.length) * 0.42;
    ctx.strokeStyle = wl.color;
    ctx.lineWidth = 1.5 + (i / wake.length) * 3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  const p = toPx(pt);
  const key = getSpriteKey(wl.label);
  const isFlyer = key === 'owl' || key === 'raven';
  const dir = wildlifeScaleX[idx] || 1;
  const bob = isFlyer ? Math.sin(tSec * 9 + wl.phase * 5) * 4.5 : Math.abs(Math.sin(tSec * 12 + wl.phase * 4)) * -2.8;
  const tilt = Math.sin(tSec * 10 + wl.phase * 4) * 0.08 * dir;

  drawContrastMoat(p.x, p.y, 15);
  ctx.save();
  ctx.translate(p.x, p.y + bob);

  // Flyer altitude shadow parallax
  ctx.fillStyle = 'rgba(5, 7, 12, 0.55)';
  const shadowY = isFlyer ? 21 - bob * 0.85 : 15 - bob * 0.4;
  const shadowSc = isFlyer ? Math.max(0.65, 1 - bob * 0.04) : 1;
  ctx.beginPath();
  ctx.ellipse(0, shadowY, 13 * shadowSc, 4.8 * shadowSc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(dir, 1);
  ctx.rotate(tilt);

  if (key === 'astral') {
    // Dual-Orbit Astral Wisp
    ctx.fillStyle = '#090A10';
    ctx.strokeStyle = '#DFB960';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let m = 0; m < 2; m++) {
      const a = tSec * (m === 0 ? 4.2 : -3.5) + m * Math.PI;
      ctx.fillStyle = wl.color;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const sp = SPRITES[key];
    if (sp && !sp._missing && sp.complete && sp.naturalWidth > 0) {
      const fw = sp.naturalWidth / 4;
      const fh = sp.naturalHeight;
      const frameIdx = Math.floor(tSec * (isFlyer ? 7.5 : 8.5) + wl.phase * 4) % 4;
      const sz = key === 'stag' ? 48 : SPRITE_PX;
      ctx.drawImage(sp, frameIdx * fw, 0, fw, fh, -sz / 2, -sz / 2, sz, sz);
    } else {
      // Dark-ink Bio-Celestial beast silhouette fallback
      ctx.fillStyle = '#090A10';
      ctx.strokeStyle = wl.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (isFlyer) {
        const wing = Math.sin(tSec * 16 + wl.phase * 6) * 6;
        ctx.moveTo(-13, wing);
        ctx.lineTo(0, -4);
        ctx.lineTo(13, wing);
        ctx.lineTo(0, 6);
      } else {
        ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7D88B';
      ctx.beginPath();
      ctx.arc(5, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (showLabel) {
    drawClampedLabel(wl.label, p.x, p.y - 21, '#F5EFE0', '600 9.5px Plus Jakarta Sans, sans-serif');
  }
}

function drawPlayerStar(pt, tSec, boosted = false, vx = 0, vy = -1, afterimages = []) {
  // 3 fading cyan boost afterimages
  afterimages.forEach((ai, i) => {
    const ap = toPx(ai);
    ctx.save();
    ctx.globalAlpha = 0.16 * (i + 1);
    ctx.fillStyle = '#00E5FF';
    ctx.beginPath();
    ctx.arc(ap.x, ap.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const p = toPx(pt);
  drawContrastMoat(p.x, p.y, 15);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (boosted) {
    ctx.rotate(Math.atan2(vy, vx));
    ctx.scale(1.16, 0.9);
    ctx.rotate(-Math.atan2(vy, vx));
  }

  // Dual-ring Astrolabe Player Star (Zero PC Locked Rule #1)
  ctx.strokeStyle = 'rgba(223, 185, 96, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 13, tSec * 2, tSec * 2 + Math.PI * 1.45);
  ctx.stroke();

  ctx.rotate(tSec * (boosted ? 5.2 : 2.8));
  ctx.shadowColor = '#00E5FF';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#7FF9FF';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 11 : 3.8;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawClampedLabel('YOURS', p.x, p.y - 16, '#7FF9FF', '700 9.5px JetBrains Mono, monospace');
}

function drawRobberActor(actor, tSec) {
  // LOCKED RULE #2: Robber strictly hidden during phase === 'rush'
  if (phase === 'rush' || !actor) return;
  const p = toPx(actor);
  const sp = SPRITES.robber;
  const bob = Math.abs(Math.sin(tSec * 14)) * -3.0;
  const dir = actor.scaleXDir || 1;

  drawContrastMoat(p.x, p.y, 17);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.fillStyle = 'rgba(5, 7, 12, 0.62)';
  ctx.beginPath();
  ctx.ellipse(0, 18 - bob * 0.5, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(dir, 1);
  if (actor.startleTimer > 0) {
    ctx.shadowColor = '#FFB800';
    ctx.shadowBlur = 16;
  }
  if (sp && !sp._missing && sp.complete && sp.naturalWidth > 0) {
    const fw = sp.naturalWidth / 4;
    const fh = sp.naturalHeight;
    const frameIdx = Math.floor(tSec * (actor.startleTimer > 0 ? 12 : 9)) % 4;
    ctx.drawImage(sp, frameIdx * fw, 0, fw, fh, -SPRITE_PX / 2, -SPRITE_PX * 0.55, SPRITE_PX, SPRITE_PX);
  } else {
    ctx.fillStyle = '#090A10';
    ctx.strokeStyle = '#FF2A5F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 2);
    ctx.lineTo(0, 12);
    ctx.lineTo(-10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DFB960';
    ctx.beginPath();
    ctx.arc(3, -3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawClampedLabel('ROBBER', p.x, p.y - 24, '#FFE2E9', '700 9.5px JetBrains Mono, monospace');
}

function drawCheckpointsOriginExit(map, tSec) {
  // Subtle constellation guide thread toward next uncleared Sigil
  if (phase === 'rush') {
    const tip = userPoints.length ? userPoints[userPoints.length - 1] : map.origin;
    const nextTarget = !cpCleared[0] ? map.checkpoints[0] : (!cpCleared[1] ? map.checkpoints[1] : map.exit);
    const a = toPx(tip);
    const b = toPx(nextTarget);
    ctx.save();
    ctx.strokeStyle = 'rgba(223, 185, 96, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Relay Checkpoints: Sigil I & Sigil II
  map.checkpoints.forEach((cp, idx) => {
    const p = toPx(cp);
    const cleared = phase === 'watching' && simPlayer ? (simPlayer.sigilsHit[idx] || cpCleared[idx]) : cpCleared[idx];
    drawContrastMoat(p.x, p.y, 17);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = cleared ? '#00E5FF' : '#DFB960';
    ctx.lineWidth = cleared ? 2.4 : 1.8;
    ctx.fillStyle = cleared ? 'rgba(0, 229, 255, 0.22)' : 'rgba(223, 185, 96, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = cleared ? '#7FF9FF' : '#F7D88B';
    ctx.font = '700 11px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cp.id, 0, 1);
    ctx.restore();
    drawGlyph5x5(idx === 0 ? 'sigil1' : 'sigil2', p.x, p.y - 22, cleared ? '#00E5FF' : '#DFB960');
  });

  const pulse = 1 + (calmSky ? 0 : Math.sin(tSec * 5.5) * 0.12);
  const op = toPx(map.origin);
  const ep = toPx(map.exit);

  // Golden Compass-Rose Origin (y >= 0.85)
  drawContrastMoat(op.x, op.y, 19);
  ctx.save();
  ctx.translate(op.x, op.y);
  ctx.strokeStyle = '#DFB960';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 13 : 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
  drawGlyph5x5('origin', op.x, op.y, '#DFB960');

  // Crescent Portal Exit (y <= 0.14)
  drawContrastMoat(ep.x, ep.y, 20);
  ctx.save();
  ctx.translate(ep.x, ep.y);
  ctx.strokeStyle = '#9B5CFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 14 * pulse, 0.35 * Math.PI, 1.65 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#00E5FF';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawGlyph5x5('portal', ep.x, ep.y, '#9B5CFF');
}

// ---------------------------------------------------------------------------
// Main Render Loop (Fixed 1/60s simTime Accumulator in BOTH rush & watching)
// ---------------------------------------------------------------------------
function renderFrame(now) {
  const rawDt = Math.min(0.05, lastFrameTime ? (now - lastFrameTime) / 1000 : FIXED_DT);
  lastFrameTime = now;

  if (hitStopTimer > 0) {
    hitStopTimer = Math.max(0, hitStopTimer - rawDt);
  } else {
    simAccumulator += rawDt;
    const mapNow = MAPS[currentIdx];
    while (simAccumulator >= FIXED_DT) {
      simAccumulator -= FIXED_DT;
      if (phase === 'rush') {
        simTime += FIXED_DT;
        rushElapsed += FIXED_DT;
        currentWildlifePos = computeWildlifePositions(mapNow, simTime);
        currentWildlifePos.forEach((pt, idx) => {
          if (!wildlifeTrails[idx]) wildlifeTrails[idx] = [];
          const prev = wildlifeTrails[idx][wildlifeTrails[idx].length - 1];
          if (prev && Math.abs(pt.x - prev.x) > 0.0003) {
            const targetDir = pt.x >= prev.x ? 1 : -1;
            wildlifeScaleX[idx] = (wildlifeScaleX[idx] || 1) + (targetDir - (wildlifeScaleX[idx] || 1)) * Math.min(1, FIXED_DT * 16);
          }
          wildlifeTrails[idx].push(pt);
          if (wildlifeTrails[idx].length > 14) wildlifeTrails[idx].shift();
        });
      } else if (phase === 'watching') {
        stepSimulation(FIXED_DT, mapNow, false);
      }
    }
  }

  const w = stageWidth;
  const h = stageHeight;
  const map = MAPS[currentIdx];
  const rushDuration = RUSH_MODES[rushModeIdx].sec;
  const isCasual = RUSH_MODES[rushModeIdx].casual;
  const tSec = now / 1000;

  ctx.clearRect(0, 0, w, h);

  // Harmonic capped 4.5px camera trauma shake (muted in Calm Sky)
  cameraTrauma = Math.max(0, cameraTrauma - rawDt * 2.1);
  let shakeX = 0;
  let shakeY = 0;
  let panicAlpha = 0;
  if (!calmSky && cameraTrauma > 0) {
    const mag = Math.min(4.5, cameraTrauma * cameraTrauma * 5.2);
    shakeX = Math.sin(tSec * 62) * mag;
    shakeY = Math.cos(tSec * 53) * mag;
  }

  if (phase === 'rush' && !isCasual) {
    const remaining = Math.max(0, rushDuration - rushElapsed);
    if (remaining <= 1.6) {
      panicAlpha = (1 - remaining / 1.6) * 0.30;
    }
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Procedural 9:16 map backdrop when external map JPG isn't present
  if (mapBgImg.hidden || !mapBgImg.complete || mapBgImg.naturalWidth === 0) {
    drawProceduralBiomeBackdrop(map, w, h, tSec);
  }

  drawMapHazards(map, w, h, tSec);
  drawEnvironmentalChaos(map, w, h, tSec, phase === 'rush' ? 1.0 : 0.65);
  drawBiomeSignatureFX(map, w, h, phase === 'rush' || phase === 'watching' ? simTime : tSec);
  drawWorldLandmarks(map, tSec);
  drawDailyWorldEvent(tSec);

  const animClock = (phase === 'rush' || phase === 'watching') ? simTime : tSec;
  if (phase === 'ready') {
    currentWildlifePos = computeWildlifePositions(map, tSec);
  }

  // Draw wildlife (or scrubbed snapshot in revealed phase)
  const scrubSnap = phase === 'revealed' && replayHistory.length && scrubRatio < 0.99
    ? replayHistory[Math.min(replayHistory.length - 1, Math.floor(scrubRatio * (replayHistory.length - 1)))]
    : null;

  map.wildlife.forEach((wl, idx) => {
    const pt = scrubSnap && scrubSnap.wl[idx] ? scrubSnap.wl[idx] : (currentWildlifePos[idx] || wl.path[0]);
    drawAnimalSprite(pt, wildlifeTrails[idx] || [], wl, idx, animClock, phase === 'rush' || phase === 'watching');
  });

  // Active Rush Timer UI
  if (phase === 'rush') {
    if (isCasual) {
      timerBar.style.width = '100%';
      timerReadout.textContent = 'CASUAL ∞';
      timerReadout.classList.remove('panic');
      stageShell.classList.remove('panic');
    } else {
      const remaining = Math.max(0, rushDuration - rushElapsed);
      timerBar.style.width = `${Math.max(0, Math.min(1, remaining / rushDuration)) * 100}%`;
      timerReadout.textContent = `${remaining.toFixed(1)}s`;
      const panicNow = remaining <= 1.6;
      stageShell.classList.toggle('panic', panicNow);
      timerReadout.classList.toggle('panic', panicNow);
      const beatInterval = panicNow ? 0.25 : 0.5;
      const beatIdx = Math.floor(rushElapsed / beatInterval);
      if (remaining > 0 && beatIdx !== lastBeatIdx) {
        lastBeatIdx = beatIdx;
        playTone(panicNow ? 880 : 540, 0.04, panicNow ? 'sawtooth' : 'triangle', panicNow ? 0.04 : 0.024);
      }
      if (remaining <= 0) startWatchingSimulation(true);
    }
  }

  // Scout Clues Overlay
  if (showScout && phase !== 'revealed') {
    const drawZone = (z, stroke, fill, tag) => {
      const p = toPx(z);
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, z.r * w, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      drawClampedLabel(tag, p.x, p.y + 4, stroke);
    };
    (map.fastZones || []).forEach((z) => drawZone(z, '#7FF9FF', 'rgba(0,229,255,0.12)', z.label + ' (+)'));
    (map.fordZones || []).forEach((z) => drawZone(z, '#FFD66E', 'rgba(223,185,96,0.12)', z.label + ' (Dry)'));
    (map.fires || []).concat(map.wagons || []).forEach((z) => drawZone(z, '#FFB800', 'rgba(255,100,30,0.16)', z.label + ' (!)'));
    (map.waterZones || []).forEach((z) => drawZone(z, '#FF8CA8', 'rgba(255,42,95,0.14)', z.label + ' (-)'));
  }

  // Dust & Sparks
  for (let i = dustPuffs.length - 1; i >= 0; i--) {
    const d = dustPuffs[i];
    d.life -= rawDt;
    if (d.life <= 0) { dustPuffs.splice(i, 1); continue; }
    const p = toPx(d);
    ctx.save();
    ctx.globalAlpha = d.life;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2 * (1.2 - d.life), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * rawDt;
    s.y += (s.vy * rawDt) / ASPECT;
    s.life -= rawDt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    const p = toPx(s);
    ctx.save();
    ctx.globalAlpha = s.life * 1.6;
    ctx.fillStyle = s.color;
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    ctx.restore();
  }

  // WATCHING & REVEALED: Trails, Ghosts, Robber & Cyan Compass Star
  if (phase === 'watching' || phase === 'revealed') {
    if (phase === 'revealed') {
      map.heatmap.forEach((hp) => drawVelocityRibbon(resamplePath(hp, 32), 'rgba(255, 184, 0, 0.35)', 7));
    }
    if (simRobber && simRobber.trail.length > 1) {
      drawVelocityRibbon(simRobber.trail, '#FF2A5F', 4.2);
    }
    robberCoins.forEach((c) => {
      const cp = toPx(c);
      ctx.fillStyle = '#FFD66E';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (simPlayer && simPlayer.trail.length > 1) {
      drawVelocityRibbon(simPlayer.trail, '#00E5FF', 3.8);
    }
    if (simDuelGhost && phase === 'watching') {
      const gp = toPx(simDuelGhost);
      ctx.save();
      ctx.fillStyle = '#9B5CFF';
      ctx.beginPath();
      ctx.arc(gp.x, gp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawClampedLabel('#DUEL', gp.x, gp.y - 12, '#DEC6FF');
    }
    if (simPbGhost && phase === 'watching') {
      const pp = toPx(simPbGhost);
      ctx.save();
      ctx.strokeStyle = '#F7D88B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const robDraw = scrubSnap ? { ...simRobber, x: scrubSnap.rx, y: scrubSnap.ry } : simRobber;
    const plyDraw = scrubSnap ? { ...simPlayer, x: scrubSnap.px, y: scrubSnap.py } : simPlayer;
    if (robDraw) drawRobberActor(robDraw, tSec);
    if (plyDraw && !(timedOutFlag && userPoints.length < 4)) {
      drawPlayerStar(plyDraw, tSec, plyDraw.boosted, plyDraw.vx, plyDraw.vy, plyDraw.afterimages || []);
    }
  } else if (userPoints.length > 1) {
    drawVelocityRibbon(resamplePath(userPoints, 48), '#00E5FF', 3.6);
    drawPlayerStar(userPoints[userPoints.length - 1], tSec, false);
  } else {
    drawPlayerStar(map.origin, tSec, false);
  }

  // Ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rp = ripples[i];
    rp.r += 38 * rawDt;
    rp.alpha -= 1.2 * rawDt;
    if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }
    const p = toPx(rp);
    ctx.save();
    ctx.globalAlpha = Math.max(0, rp.alpha);
    ctx.strokeStyle = rp.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rp.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawCheckpointsOriginExit(map, tSec);

  // Keyboard Landmark Focus Ring
  if (focusIdx >= 0 && focusNodes[focusIdx]) {
    const fp = toPx(focusNodes[focusIdx]);
    ctx.save();
    ctx.strokeStyle = '#F7D88B';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(fp.x, fp.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Clamped Floating Callouts
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y -= 0.038 * rawDt;
    ft.life -= 0.85 * rawDt;
    if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
    const p = toPx(ft);
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    drawClampedLabel(ft.text, p.x, p.y, ft.color);
    ctx.restore();
  }

  ctx.restore();

  if (panicAlpha > 0) {
    const vGrad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.78);
    vGrad.addColorStop(0, 'rgba(255, 42, 95, 0)');
    vGrad.addColorStop(1, `rgba(255, 42, 95, ${panicAlpha})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, w, h);
  }

  mainRaf = requestAnimationFrame(renderFrame);
}

// ---------------------------------------------------------------------------
// Single-Finger Pointer Input, Palm Rejection, Backtrack Erase & Auto-Submit
// ---------------------------------------------------------------------------
function getNormPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.max(0.04, Math.min(0.96, (evt.clientX - rect.left) / rect.width)),
    y: Math.max(0.05, Math.min(0.92, (evt.clientY - rect.top) / rect.height)),
  };
}

function updateLiveMetrics() {
  const map = MAPS[currentIdx];
  const distMeters = Math.round(pathLength(userPoints) * 180);
  document.getElementById('liveDist').textContent = distMeters + ' m';
  if (userPoints.length >= 4) {
    const estSec = Number((pathLength(userPoints) * 2.5).toFixed(1));
    document.getElementById('liveTime').textContent = '~' + estSec.toFixed(1) + 's';
    const reachedExit = dist(userPoints[userPoints.length - 1], map.exit) < 0.14;
    lockBtn.disabled = !reachedExit;
    statusPill.textContent = reachedExit
      ? 'Portal linked — ready to watch!'
      : (!cpCleared[0] ? 'Curve through Sigil I!' : (!cpCleared[1] ? 'Now link Sigil II!' : 'Head to the Crescent Portal!'));
  } else {
    document.getElementById('liveTime').textContent = '--';
    lockBtn.disabled = true;
    statusPill.textContent = phase === 'rush'
      ? (RUSH_MODES[rushModeIdx].casual ? 'Casual — link Sigil I → II → Portal' : 'DRAG Origin → Sigil I → II → Portal!')
      : 'Plot through Sigil I & II before time expires!';
  }
}

function appendUserPoint(pt) {
  if (phase !== 'rush') return;
  const map = MAPS[currentIdx];
  if (!userPoints.length) userPoints.push({ x: map.origin.x, y: map.origin.y });
  if (userPoints.length >= MAX_USER_POINTS) {
    showToast('Max route length reached — head to Portal or Redraw');
    return;
  }

  const last = userPoints[userPoints.length - 1];
  const jump = dist(pt, last);
  if (jump < 0.016) return;

  // Digitizer-spike clamp (>0.22 single-frame jump clamped smoothly)
  const clampedPt = jump > 0.22
    ? { x: last.x + ((pt.x - last.x) * 0.22) / jump, y: last.y + ((pt.y - last.y) * 0.22) / jump }
    : pt;

  // Self-erasing backtrack drag (trims tail if pulled back onto earlier vertex after >= 0.09 arc)
  if (userPoints.length >= 7) {
    let arcBack = 0;
    for (let i = userPoints.length - 2; i >= 0; i--) {
      arcBack += dist(userPoints[i], userPoints[i + 1]);
      if (arcBack >= 0.09 && dist(clampedPt, userPoints[i]) < 0.028) {
        userPoints.length = i + 1;
        refreshCheckpointState();
        updateLiveMetrics();
        return;
      }
    }
  }

  userPoints.push(clampedPt);
  refreshCheckpointState();

  // Drawing obstacle collision shake + vibration + SFX
  const pan = (clampedPt.x - 0.5) * 1.6;
  const hitAnimal = currentWildlifePos.some((wp) => dist(clampedPt, wp) < 0.072);
  if (hitAnimal) {
    spawnRipple(clampedPt, '#C06CFF');
    triggerObstacleFeedback('beast', false, pan);
  } else if (isInFire(clampedPt, map)) {
    spawnRipple(clampedPt, '#FF7A2F');
    triggerObstacleFeedback('fire', false, pan);
  } else if (isInWagon(clampedPt, map)) {
    spawnRipple(clampedPt, '#E5C485');
    triggerObstacleFeedback('wagon', false, pan);
  } else if (isInWaterHazard(clampedPt, map)) {
    spawnRipple(clampedPt, '#53F6FF');
    triggerObstacleFeedback('water', false, pan);
  }

  // 3D Stereo Sonar ping while dragging
  if (sonarEnabled && performance.now() - lastSonarAt > 240) {
    lastSonarAt = performance.now();
    const tgt = !cpCleared[0] ? map.checkpoints[0] : (!cpCleared[1] ? map.checkpoints[1] : map.exit);
    playSonarPing((tgt.x - clampedPt.x) * 2.2, dist(clampedPt, tgt), false);
  }

  // 0.095 Portal Magnet + Instant Auto-Submit once both Sigils are cleared!
  const snapR = (cpCleared[0] && cpCleared[1]) ? PORTAL_MAGNET : 0.045;
  if (dist(clampedPt, map.exit) <= snapR) {
    userPoints.push({ x: map.exit.x, y: map.exit.y });
    refreshCheckpointState();
    isDrawing = false;
    activePointerId = null;
    stageShell.classList.remove('drawing-clean');
    setMusicStage(3);
    playSfx('portal');
    updateLiveMetrics();
    startWatchingSimulation(false);
    return;
  }

  updateLiveMetrics();
}

canvas.addEventListener('pointerdown', (evt) => {
  if (phase !== 'rush' || performance.now() < uiLockUntil) return;
  if (activePointerId !== null) return;
  if ((evt.width && evt.width > 55) || (evt.height && evt.height > 55)) return; // Palm rejection
  if (evt.button && evt.button !== 0) return;

  evt.preventDefault();
  ensureAudio();
  const pt = getNormPoint(evt);
  const map = MAPS[currentIdx];
  const nearOrigin = dist(pt, map.origin) <= 0.24;
  const nearTip = userPoints.length > 0 && dist(pt, userPoints[userPoints.length - 1]) <= 0.16;
  if (!nearOrigin && !nearTip) {
    showToast('Drag from the Golden Compass-Rose Origin Sigil');
    return;
  }

  activePointerId = evt.pointerId;
  dragDownTime = performance.now();
  isDrawing = true;
  if (canvas.setPointerCapture) {
    try { canvas.setPointerCapture(evt.pointerId); } catch {}
  }
  if (nearOrigin && userPoints.length < 3) {
    userPoints = [{ x: map.origin.x, y: map.origin.y }, pt];
    refreshCheckpointState();
  }
  stageShell.classList.add('drawing-clean');
  playTone(520, 0.05, 'sine', 0.035);
  updateLiveMetrics();
});

canvas.addEventListener('pointermove', (evt) => {
  if (evt.pointerId !== activePointerId || !isDrawing || phase !== 'rush') return;
  evt.preventDefault();
  appendUserPoint(getNormPoint(evt));
});

function releasePointer(evt) {
  if (evt.pointerId !== activePointerId) return;
  activePointerId = null;
  stageShell.classList.remove('drawing-clean');
  const heldMs = performance.now() - dragDownTime;
  isDrawing = false;
  if (heldMs < 85 && pathLength(userPoints) < 0.03) return; // Micro-tap filter
  const map = MAPS[currentIdx];
  if (userPoints.length > 2 && dist(userPoints[userPoints.length - 1], map.exit) < PORTAL_MAGNET) {
    userPoints.push({ x: map.exit.x, y: map.exit.y });
    refreshCheckpointState();
    setMusicStage(3);
    playSfx('portal');
    startWatchingSimulation(false);
    return;
  }
  updateLiveMetrics();
}

canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);

// Bug 23 Fix: Blur mouse-clicked buttons so Space never double-toggles Sound/Scout
document.addEventListener('pointerup', (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('button') : null;
  if (btn) setTimeout(() => btn.blur(), 0);
});

// ---------------------------------------------------------------------------
// Phase Transitions
// ---------------------------------------------------------------------------
function startRushRun() {
  ensureAudio();
  phase = 'rush';
  document.body.dataset.phase = 'rush';
  uiLockUntil = performance.now() + 420;
  rushElapsed = 0.0;
  simTime = 0.0;
  simAccumulator = 0.0;
  lastBeatIdx = -1;
  wildlifeTrails = [];
  userPoints = [];
  cpCleared = [false, false];
  timedOutFlag = false;
  activeRobberVariant = pickRobberVariant(MAPS[currentIdx], dailyAtlas.seed + currentIdx * 31);
  simRobber = null;
  simPlayer = null;
  isDrawing = false;
  activePointerId = null;
  triggeredLandmarks.clear();
  fledBirds = [];
  stageShell.classList.remove('panic', 'drawing-clean');
  mapBgImg.classList.add('veiled');
  document.getElementById('clueRobber').textContent = 'Hidden until you lock in your route prediction.';
  readyOverlay.classList.add('hidden');
  revealPanel.classList.add('hidden');
  watchDock.classList.add('hidden');
  drawDock.classList.remove('hidden');
  timerBar.style.width = '100%';
  timerReadout.textContent = RUSH_MODES[rushModeIdx].casual ? 'CASUAL ∞' : RUSH_MODES[rushModeIdx].sec.toFixed(1) + 's';
  refreshCheckpointState(true);
  startAdaptiveMusic();
  updateLiveMetrics();
}

function startWatchingSimulation(fromTimeout = false) {
  if (phase === 'watching' || phase === 'revealed') return;
  const map = MAPS[currentIdx];
  isDrawing = false;
  activePointerId = null;
  timedOutFlag = fromTimeout;
  stageShell.classList.remove('panic', 'drawing-clean');
  mapBgImg.classList.remove('veiled');

  if (fromTimeout && userPoints.length >= 4 && dist(userPoints[userPoints.length - 1], map.exit) < 0.28) {
    userPoints.push({ x: map.exit.x, y: map.exit.y });
  }

  // LOCKED RULE #2: Collapse bottom controls to minimal watchDock during watching
  drawDock.classList.add('hidden');
  revealPanel.classList.add('hidden');
  watchDock.classList.remove('hidden');
  timerBar.style.width = '0%';
  timerReadout.textContent = 'LIVE SIM';
  statusPill.textContent = 'Watch the Robber race & trip society landmarks!';

  phase = 'watching';
  document.body.dataset.phase = 'watching';
  uiLockUntil = performance.now() + 420;
  initSimulation();
  playTone(440, 0.1, 'triangle', 0.045);
}

function prepareReadyState() {
  phase = 'ready';
  document.body.dataset.phase = 'ready';
  stopAdaptiveMusic();
  isDrawing = false;
  activePointerId = null;
  userPoints = [];
  cpCleared = [false, false];
  simRobber = null;
  simPlayer = null;
  robberCoins = [];
  wildlifeTrails = [];
  ripples = [];
  sparks = [];
  dustPuffs = [];
  floatingTexts = [];
  triggeredLandmarks.clear();
  fledBirds = [];
  stageShell.classList.remove('panic', 'drawing-clean');
  mapBgImg.classList.add('veiled');
  readyOverlay.classList.remove('hidden');
  drawDock.classList.add('hidden');
  watchDock.classList.add('hidden');
  revealPanel.classList.add('hidden');
  timerBar.style.width = '100%';
  timerReadout.textContent = RUSH_MODES[rushModeIdx].casual ? 'CASUAL ∞' : RUSH_MODES[rushModeIdx].sec.toFixed(1) + 's';
  refreshCheckpointState(true);
  updateLiveMetrics();
}

function buildFocusNodes(map) {
  focusNodes = [
    { label: 'Sigil I', x: map.checkpoints[0].x, y: map.checkpoints[0].y },
    { label: 'Sigil II', x: map.checkpoints[1].x, y: map.checkpoints[1].y },
    ...(map.fastZones || []).map((z) => ({ label: z.label, x: z.x, y: z.y })),
    ...(map.landmarks || []).map((l) => ({ label: l.label, x: l.x, y: l.y })),
    { label: 'Crescent Portal', x: map.exit.x, y: map.exit.y },
  ];
  focusIdx = -1;
}

function selectMap(idx) {
  const now = performance.now();
  if (idx === currentIdx && phase === 'ready' && now - lastSwitchAt < 140) return;
  lastSwitchAt = now;
  currentIdx = ((idx % MAPS.length) + MAPS.length) % MAPS.length;
  const map = MAPS[currentIdx];

  mapBgImg.hidden = true;
  mapBgImg.onload = () => { mapBgImg.hidden = false; };
  mapBgImg.onerror = () => { mapBgImg.hidden = true; };
  mapBgImg.src = map.img;

  readyBiomeName.textContent = map.name;
  document.getElementById('panelBiomeTitle').textContent = map.name;
  document.getElementById('panelChapter').textContent = `MAP ${currentIdx + 1} / ${MAPS.length}`;
  document.getElementById('panelBiomeDesc').textContent = map.desc;
  document.getElementById('clueOptimal').textContent = map.optimalClue;
  document.getElementById('clueRobber').textContent = 'Hidden until you lock in your route prediction.';
  document.getElementById('clueDecoy').textContent = map.decoyClue;
  document.getElementById('clueLore').textContent = map.lore;
  duelBanner.hidden = !(duelGhost && duelGhost.mapId === map.id);

  buildFocusNodes(map);
  renderNav();
  prepareReadyState();
}

function renderNav() {
  biomeNav.textContent = '';
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  MAPS.forEach((m, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'biome-pill' +
      (idx === currentIdx ? ' active' : '') +
      ((sessionResults[m.id + '_Speed'] || sessionResults[m.id + '_Casual']) ? ' solved' : '');
    btn.textContent = `${romans[idx]}. ${m.name}`;
    btn.addEventListener('click', () => {
      if (idx === currentIdx && phase === 'ready') return;
      playTone(440, 0.05, 'sine', 0.03);
      selectMap(idx);
    });
    biomeNav.appendChild(btn);
  });
}

// ---------------------------------------------------------------------------
// Assist: Blind Clock-Face Voice Briefing (B), Voice Plotting (V), Tab/Space
// ---------------------------------------------------------------------------
function clockFaceBearing(from, to) {
  const dx = to.x - from.x;
  const dy = (to.y - from.y) * ASPECT;
  const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  let hr = Math.round(deg / 30);
  if (hr === 0) hr = 12;
  const meters = Math.round(Math.hypot(dx, dy) * 180);
  return `${hr} o'clock, ${meters} meters`;
}

export function speakBlindBriefing() {
  const map = MAPS[currentIdx];
  const s1 = clockFaceBearing(map.origin, map.checkpoints[0]);
  const s2 = clockFaceBearing(map.origin, map.checkpoints[1]);
  const ex = clockFaceBearing(map.origin, map.exit);
  const br = map.fastZones[0] ? `${map.fastZones[0].label} at ${clockFaceBearing(map.origin, map.fastZones[0])}` : 'no bridge';
  const hz = map.fires[0] ? `${map.fires[0].label} at ${clockFaceBearing(map.origin, map.fires[0])}` : 'no fire';
  const text = `Eclipse Line Daily Atlas ${dailyAtlas.dayNum}, ${map.name}. `
    + `From Golden Origin: Sigil One is at ${s1}. Sigil Two is at ${s2}. Crescent Portal is at ${ex}. `
    + `Fast footing: ${br}. Hazard: ${hz}. Press Tab to cycle landmarks and Space to plot.`;

  announce(text);
  showToast(`Briefing: S1 ${s1} · S2 ${s2} · Portal ${ex}`);

  if (typeof window.speechSynthesis === 'undefined') {
    reportError('GW-E104');
    return text;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.03;
    window.speechSynthesis.speak(u);
  } catch (e) {
    reportError('GW-E104', String(e));
  }
  return text;
}

function plotLegSmooth(target) {
  if (phase === 'ready') startRushRun();
  if (phase !== 'rush') return;
  const map = MAPS[currentIdx];
  if (!userPoints.length) userPoints.push({ x: map.origin.x, y: map.origin.y });
  const tip = userPoints[userPoints.length - 1];
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    if (phase !== 'rush') break;
    const t = i / steps;
    appendUserPoint({ x: tip.x + (target.x - tip.x) * t, y: tip.y + (target.y - tip.y) * t });
  }
}

function startVoicePlotting() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    reportError('GW-E105', 'Use Tab + Space landmark plotting');
    return;
  }
  try {
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const txt = (ev.results?.[0]?.[0]?.transcript || '').toLowerCase();
      const map = MAPS[currentIdx];
      if (/sigil\s*(1|one)/.test(txt)) plotLegSmooth(map.checkpoints[0]);
      if (/bridge|stone/.test(txt) && map.fastZones[0]) plotLegSmooth(map.fastZones[0]);
      if (/sigil\s*(2|two)/.test(txt)) plotLegSmooth(map.checkpoints[1]);
      if (/portal|exit|finish/.test(txt)) plotLegSmooth(map.exit);
      showToast(`Voice plotted: "${txt}"`);
    };
    rec.onerror = (e) => reportError('GW-E105', e.error || 'mic');
    rec.start();
    showToast('Listening… say "sigil one, sigil two, portal"');
  } catch (e) {
    reportError('GW-E105', String(e));
  }
}

function cycleLandmarkFocus(dir = 1) {
  if (!focusNodes.length) return;
  focusIdx = (focusIdx + dir + focusNodes.length) % focusNodes.length;
  const node = focusNodes[focusIdx];
  const from = userPoints.length ? userPoints[userPoints.length - 1] : MAPS[currentIdx].origin;
  const brg = clockFaceBearing(from, node);
  announce(`Focused ${node.label}, ${brg}. Press Space to plot.`);
  showToast(`Focus: ${node.label} (${brg}) · Space to plot`);
  playSonarPing((node.x - 0.5) * 1.6, dist(from, node), false);
}

// ---------------------------------------------------------------------------
// Viral Share Card, #duel Ghost Links & Playtest Log
// ---------------------------------------------------------------------------
function encodeDuelHash(mapId, pts) {
  const sampled = resamplePath(pts, 28);
  const enc = sampled.map((p) => `${Math.round(p.x * 1000)}_${Math.round(p.y * 1000)}`).join('-');
  return `#duel=${dailyAtlas.dayNum}.${mapId}.${enc}`;
}

function parseDuelHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#duel=')) return null;
  try {
    const parts = hash.slice(6).split('.');
    if (parts.length !== 3) throw new Error('bad format');
    const mapId = parts[1];
    if (!MAPS.some((m) => m.id === mapId)) throw new Error('unknown biome');
    const pts = parts[2].split('-').map((pair) => {
      const [xs, ys] = pair.split('_');
      const x = Number(xs) / 1000;
      const y = Number(ys) / 1000;
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) throw new Error('bad coord');
      return { x, y };
    });
    if (pts.length < 2) throw new Error('short');
    return { atlasNum: Number(parts[0]), mapId, pts };
  } catch (e) {
    reportError('GW-E106', String(e.message || e));
    return null;
  }
}

function copyTextSafe(text, okMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
  } else {
    fallbackCopy(text, okMsg);
  }
}

function fallbackCopy(text, okMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast(okMsg); } catch { showToast('Copy unavailable'); }
  document.body.removeChild(ta);
}

function shareResultCard() {
  if (!lastScore) return;
  const map = MAPS[currentIdx];
  const emojiMap = { gold: '🟨', cyan: '🟦', crimson: '🟥', violet: '🟪', empty: '⬛' };
  let gridStr = '';
  for (let i = 0; i < 25; i++) {
    gridStr += emojiMap[lastScore.cells[i]];
    if ((i + 1) % 5 === 0 && i < 24) gridStr += '\n';
  }
  const sign = lastScore.deltaSec <= 0 ? '' : '+';
  const mark = tampered ? '🤡 ' : '';
  const text = `${mark}ECLIPSE LINE · Daily Atlas #${dailyAtlas.dayNum} · ${map.name}\n`
    + `${lastScore.verdict} | ${lastScore.matchPct}% Match | ${sign}${lastScore.deltaSec.toFixed(1)}s\n`
    + `${lastScore.epitaph}\n${gridStr}`;
  if (navigator.share) {
    navigator.share({ title: 'Eclipse Line — Daily Atlas', text }).catch(() => copyTextSafe(text, 'Daily share card copied!'));
  } else {
    copyTextSafe(text, 'Daily share card copied!');
  }
}

// ---------------------------------------------------------------------------
// Studio Intro: playVegaForgeIntro() (assets/vega_forge.jpg -> Eclipse Beam -> ECLIPSELINE)
// ---------------------------------------------------------------------------
export function playVegaForgeIntro() {
  if (calmSky) return;
  const ov = document.createElement('div');
  ov.id = 'vegaIntro';
  ov.className = 'vf-intro-overlay';
  const wrap = document.createElement('div');
  wrap.className = 'vf-banner-wrap';
  const img = document.createElement('img');
  img.id = 'vegaBannerImg';
  img.className = 'vf-banner-img';
  img.src = './assets/vega_forge.jpg';
  img.alt = 'Vega Forge Studio Banner';
  img.onerror = () => {
    img.style.display = 'none';
    reportError('GW-E108', 'vega_forge.jpg fallback');
    const fb = document.createElement('div');
    fb.className = 'vf-title-main';
    fb.textContent = 'VEGA FORGE';
    wrap.appendChild(fb);
  };
  wrap.appendChild(img);

  const beam = document.createElement('div');
  beam.className = 'vf-eclipse-beam';
  const tWrap = document.createElement('div');
  tWrap.className = 'vf-title-wrap';
  const h1 = document.createElement('div');
  h1.className = 'vf-title-main';
  h1.textContent = 'ECLIPSE LINE';
  const sub = document.createElement('div');
  sub.className = 'vf-title-sub';
  sub.textContent = 'A VEGA FORGE DAILY ATLAS';
  tWrap.appendChild(h1);
  tWrap.appendChild(sub);

  ov.appendChild(wrap);
  ov.appendChild(beam);
  ov.appendChild(tWrap);
  document.body.appendChild(ov);

  let done = false;
  const closeIntro = () => {
    if (done) return;
    done = true;
    ov.style.opacity = '0';
    setTimeout(() => { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 460);
  };
  ov.addEventListener('click', closeIntro);
  setTimeout(closeIntro, 3350);
}

// ---------------------------------------------------------------------------
// Event Wiring & Bootstrap
// ---------------------------------------------------------------------------
startCasualBtn.addEventListener('click', () => {
  rushModeIdx = 1;
  rushModeBtn.textContent = RUSH_MODES[rushModeIdx].label;
  startRushRun();
});

startRunBtn.addEventListener('click', () => {
  if (RUSH_MODES[rushModeIdx].casual) {
    rushModeIdx = 0;
    rushModeBtn.textContent = RUSH_MODES[rushModeIdx].label;
  }
  startRushRun();
});

clearBtn.addEventListener('click', () => {
  if (phase !== 'rush') return;
  playTone(300, 0.06, 'sine', 0.04);
  userPoints = [];
  cpCleared = [false, false];
  refreshCheckpointState(true);
  setMusicStage(0);
  updateLiveMetrics();
});

lockBtn.addEventListener('click', () => startWatchingSimulation(false));
skipWatchBtn.addEventListener('click', skipWatchingSync);

rewatchBtn.addEventListener('click', () => {
  if (phase !== 'revealed') return;
  revealPanel.classList.add('hidden');
  watchDock.classList.remove('hidden');
  phase = 'watching';
  document.body.dataset.phase = 'watching';
  initSimulation();
  startAdaptiveMusic();
  setMusicStage(3);
});

replayBtn.addEventListener('click', () => { playTone(320, 0.06, 'sine', 0.04); startRushRun(); });
shareBtn.addEventListener('click', shareResultCard);
duelBtn.addEventListener('click', () => {
  const hash = encodeDuelHash(MAPS[currentIdx].id, userPoints.length >= 2 ? userPoints : MAPS[currentIdx].robberPath);
  const url = `${window.location.origin}${window.location.pathname}${hash}`;
  window.history.replaceState(null, '', hash);
  copyTextSafe(url, 'Copied #duel Ghost URL!');
});
nextMapBtn.addEventListener('click', () => { playTone(480, 0.06, 'sine', 0.04); selectMap((currentIdx + 1) % MAPS.length); });

replayScrubber.addEventListener('input', () => {
  scrubRatio = Number(replayScrubber.value) / 100;
  if (replayHistory.length) {
    const snap = replayHistory[Math.min(replayHistory.length - 1, Math.floor(scrubRatio * (replayHistory.length - 1)))];
    scrubberTime.textContent = `${snap.t.toFixed(1)}s`;
  }
});

// Bug 20 Fix: switching modes mid-rush resets cleanly instead of phantom timeout
rushModeBtn.addEventListener('click', () => {
  rushModeIdx = (rushModeIdx + 1) % RUSH_MODES.length;
  rushModeBtn.textContent = RUSH_MODES[rushModeIdx].label;
  playTone(540, 0.05, 'sine', 0.03);
  if (phase === 'rush') {
    prepareReadyState();
    showToast('Mode switched — tap to begin!');
  } else if (phase === 'ready') {
    timerReadout.textContent = RUSH_MODES[rushModeIdx].casual ? 'CASUAL ∞' : RUSH_MODES[rushModeIdx].sec.toFixed(1) + 's';
  }
});

scoutBtn.addEventListener('click', () => {
  showScout = !showScout;
  scoutBtn.classList.toggle('active', showScout);
  scoutBtn.textContent = showScout ? 'Scout: On' : 'Scout';
  playTone(showScout ? 600 : 400, 0.06, 'sine', 0.04);
});

muteBtn.addEventListener('click', () => {
  muted = !muted;
  muteBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
  if (muted) stopEclipseDrone();
});

assistBtn.addEventListener('click', () => assistModal.classList.remove('hidden'));
closeAssistBtn.addEventListener('click', () => assistModal.classList.add('hidden'));
briefingBtn.addEventListener('click', speakBlindBriefing);
voicePlotBtn.addEventListener('click', startVoicePlotting);
cycleFocusBtn.addEventListener('click', () => { assistModal.classList.add('hidden'); cycleLandmarkFocus(1); });
toggleSonar.addEventListener('change', () => { sonarEnabled = toggleSonar.checked; if (sonarEnabled) ensureAudio(); });
toggleGlyphs.addEventListener('change', () => { glyphsEnabled = toggleGlyphs.checked; });
toggleCalmSky.checked = calmSky;
document.body.classList.toggle('calm-sky', calmSky);
toggleCalmSky.addEventListener('change', () => {
  calmSky = toggleCalmSky.checked;
  document.body.classList.toggle('calm-sky', calmSky);
});

helpBtn.addEventListener('click', () => helpModal.classList.remove('hidden'));
closeHelpBtn.addEventListener('click', () => helpModal.classList.add('hidden'));
startPlayingBtn.addEventListener('click', () => helpModal.classList.add('hidden'));

copyLogBtn.addEventListener('click', () => {
  const payload = JSON.stringify({ atlas: dailyAtlas.dayNum, runs: playtestLog, anomalies: anomalyLog }, null, 2);
  copyTextSafe(payload, 'Playtest log copied!');
});

// 2-Tap Reset Confirm
resetAllBtn.addEventListener('click', () => {
  const now = performance.now();
  if (now > resetArmUntil) {
    resetArmUntil = now + 3000;
    resetAllBtn.textContent = 'Tap Again to Confirm';
    resetAllBtn.style.color = '#FF7A99';
    setTimeout(() => {
      if (performance.now() >= resetArmUntil) {
        resetAllBtn.textContent = 'Reset Progress';
        resetAllBtn.style.color = '';
      }
    }, 3100);
    return;
  }
  resetArmUntil = 0;
  resetAllBtn.textContent = 'Reset Progress';
  resetAllBtn.style.color = '';
  sessionResults = {};
  pbRoutes = {};
  try { localStorage.removeItem(SAVE_KEY); } catch {}
  renderNav();
  renderScorecard();
  showToast('Session scorecard cleared');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    assistModal.classList.add('hidden');
    helpModal.classList.add('hidden');
    const ov = document.getElementById('vegaIntro');
    if (ov) ov.click();
    return;
  }
  if (e.key >= '1' && e.key <= '6') selectMap(Number(e.key) - 1);
  else if (e.key.toLowerCase() === 'b') { e.preventDefault(); speakBlindBriefing(); }
  else if (e.key.toLowerCase() === 'v') { e.preventDefault(); startVoicePlotting(); }
  else if (e.key === 'Tab' && assistModal.classList.contains('hidden') && helpModal.classList.contains('hidden')) {
    e.preventDefault();
    cycleLandmarkFocus(e.shiftKey ? -1 : 1);
  } else if (e.key === ' ') {
    if (focusIdx >= 0 && focusNodes[focusIdx]) {
      e.preventDefault();
      plotLegSmooth(focusNodes[focusIdx]);
    } else if (phase === 'ready') {
      e.preventDefault();
      startRushRun();
    }
  } else if (e.key.toLowerCase() === 'r' && phase === 'rush') {
    clearBtn.click();
  } else if (e.key === 'Enter' && !lockBtn.disabled && phase === 'rush') {
    startWatchingSimulation(false);
  } else if (e.key.toLowerCase() === 'm') {
    muteBtn.click();
  }
});

window.addEventListener('resize', resizeCanvas);

function initApp() {
  if (!ctx) { reportError('GW-E101'); return; }
  if (!Array.isArray(MAPS) || MAPS.length !== 6 || !Object.isFrozen(MAPS)) { reportError('GW-E102'); return; }

  loadSavedSession();
  syncClownUI();
  atlasBadge.textContent = `Daily Atlas #${dailyAtlas.dayNum}`;
  dailyEventLine.textContent = `${dailyAtlas.lunarPhase}${dailyAtlas.isWeekend ? ' · Weekend Eclipse' : ''} · ${dailyAtlas.eventLabel}`;

  duelGhost = parseDuelHash();
  const startIdx = duelGhost ? Math.max(0, MAPS.findIndex((m) => m.id === duelGhost.mapId)) : 0;

  selectMap(startIdx);
  renderScorecard();
  resizeCanvas();

  window.__ECLIPSELINE__ = Object.freeze({
    getPhase: () => phase,
    getSimTime: () => simTime,
    getMap: () => MAPS[currentIdx],
    getRobberVariant: () => activeRobberVariant,
    getLastScore: () => lastScore,
    getTriggeredLandmarks: () => triggeredLandmarks.size,
    getMusicStage: () => musicStage,
    isTampered: () => tampered,
    startCasual: () => startCasualBtn.click(),
    plotLegSmooth,
    skipWatchingSync,
    speakBlindBriefing,
  });

  if (mainRaf) cancelAnimationFrame(mainRaf);
  mainRaf = requestAnimationFrame(renderFrame);
  playVegaForgeIntro();
}

initApp();
