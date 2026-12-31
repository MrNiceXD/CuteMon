import { SPECIES_BY_SLUG, TYPE_COLORS } from './data';
import { drawSinnohFamily } from './sinnoh-sprites';
import {
  AbilityItemId,
  BallType,
  BattleItemId,
  EvolutionStoneId,
  PokemonSpecies,
  PokemonType,
} from './types';

export type GameItemIconId =
  | BattleItemId
  | EvolutionStoneId
  | AbilityItemId
  | 'badge_case';

// Upgraded 80x80 procedural game-art sprite generator (cached offscreen canvases & data URLs)
// Distinct, species-accurate silhouettes for ALL 89 Pokémon (all 27 starter families × 3 stages
// + Rattata/Raticate, Pidgey/Pidgeotto/Pidgeot, Pichu/Pikachu/Raichu), Trainer, Poké Balls & PokéGold.

const SPRITE_SIZE = 80;
const dataUrlCache = new Map<string, string>();
const canvasCache = new Map<string, HTMLCanvasElement>();

interface Palette {
  main: string;
  dark: string;
  light: string;
  sec: string;
  acc: string;
  outline: string;
}

function makeOffscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

function shiftHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

function getPalette(species: PokemonSpecies, isShiny: boolean): Palette {
  if (!isShiny) {
    return {
      main: species.primaryColor,
      dark: shiftHex(species.primaryColor, -42),
      light: shiftHex(species.primaryColor, 36),
      sec: species.secondaryColor,
      acc: species.accentColor,
      outline: '#1b1916',
    };
  }
  const shinyPresets: Record<string, { main: string; sec: string; acc: string }> = {
    bulbasaur: { main: '#8ae68c', sec: '#37a65b', acc: '#f2785c' },
    ivysaur: { main: '#7ce08b', sec: '#2e9e56', acc: '#f5b842' },
    venusaur: { main: '#72d682', sec: '#248c4a', acc: '#f7c948' },
    charmander: { main: '#f5cc53', sec: '#fff1b8', acc: '#f97316' },
    charmeleon: { main: '#f5be42', sec: '#fff2c2', acc: '#ef4444' },
    charizard: { main: '#383842', sec: '#f2cf7e', acc: '#b91c1c' },
    squirtle: { main: '#5bd4d4', sec: '#4f8245', acc: '#f5e6c4' },
    wartortle: { main: '#7b68ee', sec: '#467a3e', acc: '#eef2ff' },
    blastoise: { main: '#6b5ce7', sec: '#41733b', acc: '#e2e8f0' },
    chimchar: { main: '#eb5e88', sec: '#ffe4cf', acc: '#f97316' },
    monferno: { main: '#d94c7a', sec: '#fff1e6', acc: '#2563eb' },
    infernape: { main: '#c93e6d', sec: '#fff5eb', acc: '#facc15' },
    turtwig: { main: '#2dd4bf', sec: '#fef08a', acc: '#14b8a6' },
    grotle: { main: '#22c55e', sec: '#facc15', acc: '#0d9488' },
    torterra: { main: '#4d7c0f', sec: '#eab308', acc: '#65a30d' },
    piplup: { main: '#38bdf8', sec: '#e0f2fe', acc: '#22d3ee' },
    prinplup: { main: '#0ea5e9', sec: '#e0f2fe', acc: '#fde047' },
    empoleon: { main: '#0f766e', sec: '#f0fdfa', acc: '#facc15' },
    starly: { main: '#9a6b4c', sec: '#fef3c7', acc: '#f59e0b' },
    staravia: { main: '#a16207', sec: '#fef9c3', acc: '#fb923c' },
    staraptor: { main: '#78350f', sec: '#fef3c7', acc: '#38bdf8' },
    bidoof: { main: '#eab308', sec: '#fef9c3', acc: '#b45309' },
    bibarel: { main: '#d97706', sec: '#fef3c7', acc: '#92400e' },
    shinx: { main: '#facc15', sec: '#1e1b24', acc: '#fef08a' },
    luxio: { main: '#eab308', sec: '#18181b', acc: '#fde047' },
    luxray: { main: '#ca8a04', sec: '#111827', acc: '#facc15' },
    kricketot: { main: '#f59e0b', sec: '#fef3c7', acc: '#d97706' },
    kricketune: { main: '#eab308', sec: '#fef08a', acc: '#b45309' },
    abra: { main: '#fef08a', sec: '#a855f7', acc: '#c084fc' },
    kadabra: { main: '#fde047', sec: '#ec4899', acc: '#a855f7' },
    alakazam: { main: '#facc15', sec: '#e879f9', acc: '#c026d3' },
    zubat: { main: '#4ade80', sec: '#86efac', acc: '#f472b6' },
    golbat: { main: '#22c55e', sec: '#bbf7d0', acc: '#ec4899' },
    crobat: { main: '#ec4899', sec: '#86efac', acc: '#4ade80' },
    geodude: { main: '#eab308', sec: '#fef08a', acc: '#ca8a04' },
    graveler: { main: '#ea580c', sec: '#fed7aa', acc: '#c2410c' },
    golem: { main: '#d97706', sec: '#fde68a', acc: '#92400e' },
    psyduck: { main: '#38bdf8', sec: '#fef9c3', acc: '#0284c7' },
    golduck: { main: '#2563eb', sec: '#e0f2fe', acc: '#ec4899' },
    onix: { main: '#84a94c', sec: '#bef264', acc: '#4d7c0f' },
    steelix: { main: '#facc15', sec: '#fef08a', acc: '#ca8a04' },
    cranidos: { main: '#94a3b8', sec: '#ef4444', acc: '#dc2626' },
    rampardos: { main: '#64748b', sec: '#ef4444', acc: '#b91c1c' },
    budew: { main: '#86efac', sec: '#c084fc', acc: '#a855f7' },
    roselia: { main: '#86efac', sec: '#1e1b4b', acc: '#a855f7' },
    roserade: { main: '#4ade80', sec: '#1e1b4b', acc: '#9333ea' },
    cherubi: { main: '#f43f5e', sec: '#fecdd3', acc: '#84cc16' },
    cherrim: { main: '#c084fc', sec: '#fef08a', acc: '#a855f7' },
    combee: { main: '#ef4444', sec: '#fef08a', acc: '#dc2626' },
    vespiquen: { main: '#f97316', sec: '#fef08a', acc: '#ef4444' },
    buneary: { main: '#78350f', sec: '#f9a8d4', acc: '#f472b6' },
    lopunny: { main: '#92400e', sec: '#f472b6', acc: '#ec4899' },
    buizel: { main: '#facc15', sec: '#fef9c3', acc: '#e0f2fe' },
    floatzel: { main: '#eab308', sec: '#fefce8', acc: '#bae6fd' },
    shellos: { main: '#fb7185', sec: '#fef08a', acc: '#fda4af' },
    ponyta: { main: '#f8fafc', sec: '#38bdf8', acc: '#0284c7' },
    rapidash: { main: '#f1f5f9', sec: '#94a3b8', acc: '#64748b' },
    bronzor: { main: '#4ade80', sec: '#166534', acc: '#facc15' },
    bronzong: { main: '#22c55e', sec: '#14532d', acc: '#ef4444' },
    gible: { main: '#2563eb', sec: '#facc15', acc: '#1d4ed8' },
    gabite: { main: '#1d4ed8', sec: '#f97316', acc: '#fde047' },
    garchomp: { main: '#334155', sec: '#f43f5e', acc: '#facc15' },
    machop: { main: '#65a30d', sec: '#d9f99d', acc: '#facc15' },
    machoke: { main: '#4d7c0f', sec: '#1e293b', acc: '#ef4444' },
    machamp: { main: '#4d7c0f', sec: '#1e293b', acc: '#facc15' },
    meditite: { main: '#ef4444', sec: '#f8fafc', acc: '#334155' },
    medicham: { main: '#3b82f6', sec: '#cbd5e1', acc: '#facc15' },
    riolu: { main: '#facc15', sec: '#1e293b', acc: '#38bdf8' },
    lucario: { main: '#eab308', sec: '#1e293b', acc: '#22d3ee' },
    houndour: { main: '#1e3a8a', sec: '#ea580c', acc: '#f8fafc' },
    houndoom: { main: '#1d4ed8', sec: '#f97316', acc: '#f8fafc' },
    rhyhorn: { main: '#b45309', sec: '#d97706', acc: '#fef3c7' },
    rhydon: { main: '#d6d3d1', sec: '#f5f5f4', acc: '#f59e0b' },
    rhyperior: { main: '#78716c', sec: '#facc15', acc: '#fef08a' },
    croagunk: { main: '#2dd4bf', sec: '#1e293b', acc: '#ec4899' },
    toxicroak: { main: '#14b8a6', sec: '#0f172a', acc: '#f43f5e' },
    skorupi: { main: '#ef4444', sec: '#fca5a5', acc: '#f8fafc' },
    drapion: { main: '#dc2626', sec: '#f87171', acc: '#facc15' },
    wooper: { main: '#f472b6', sec: '#9d174d', acc: '#fbcfe8' },
    quagsire: { main: '#ec4899', sec: '#831843', acc: '#f9a8d4' },
    magikarp: { main: '#facc15', sec: '#fef08a', acc: '#ffffff' },
    gyarados: { main: '#dc2626', sec: '#fef08a', acc: '#f59e0b' },
    marill: { main: '#4ade80', sec: '#f8fafc', acc: '#f472b6' },
    azumarill: { main: '#facc15', sec: '#f8fafc', acc: '#f472b6' },
    misdreavus: { main: '#84cc16', sec: '#facc15', acc: '#ea580c' },
    mismagius: { main: '#a3e635', sec: '#eab308', acc: '#ef4444' },
    duskull: { main: '#dc2626', sec: '#f8fafc', acc: '#facc15' },
    dusclops: { main: '#b91c1c', sec: '#fca5a5', acc: '#facc15' },
    dusknoir: { main: '#1e3a8a', sec: '#facc15', acc: '#ef4444' },
    spiritomb: { main: '#38bdf8', sec: '#c084fc', acc: '#94a3b8' },
    rotom: { main: '#ef4444', sec: '#f472b6', acc: '#f8fafc' },
    shieldon: { main: '#475569', sec: '#1e3a8a', acc: '#f8fafc' },
    bastiodon: { main: '#334155', sec: '#3b82f6', acc: '#f8fafc' },
    magnemite: { main: '#facc15', sec: '#18181b', acc: '#52525b' },
    magneton: { main: '#eab308', sec: '#18181b', acc: '#52525b' },
    magnezone: { main: '#94a3b8', sec: '#38bdf8', acc: '#facc15' },
    scyther: { main: '#22c55e', sec: '#f43f5e', acc: '#15803d' },
    scizor: { main: '#84cc16', sec: '#1e293b', acc: '#facc15' },
    sneasel: { main: '#ec4899', sec: '#facc15', acc: '#fde047' },
    weavile: { main: '#db2777', sec: '#facc15', acc: '#fde047' },
    snover: { main: '#f8fafc', sec: '#3b82f6', acc: '#78350f' },
    abomasnow: { main: '#f1f5f9', sec: '#2563eb', acc: '#6366f1' },
    swinub: { main: '#4ade80', sec: '#16a34a', acc: '#f472b6' },
    piloswine: { main: '#eab308', sec: '#ca8a04', acc: '#f8fafc' },
    mamoswine: { main: '#65a30d', sec: '#38bdf8', acc: '#f8fafc' },
    snorunt: { main: '#38bdf8', sec: '#1e293b', acc: '#0284c7' },
    froslass: { main: '#f8fafc', sec: '#38bdf8', acc: '#a855f7' },
    electabuzz: { main: '#f97316', sec: '#18181b', acc: '#fed7aa' },
    electivire: { main: '#f59e0b', sec: '#18181b', acc: '#38bdf8' },
    wingull: { main: '#f8fafc', sec: '#4ade80', acc: '#f59e0b' },
    pelipper: { main: '#f8fafc', sec: '#22c55e', acc: '#facc15' },
    chatot: { main: '#1e293b', sec: '#ef4444', acc: '#facc15' },
    gastrodon: { main: '#f43f5e', sec: '#fde047', acc: '#fb7185' },
    pachirisu: { main: '#f8fafc', sec: '#f472b6', acc: '#ec4899' },
    drifloon: { main: '#facc15', sec: '#38bdf8', acc: '#fef08a' },
    drifblim: { main: '#eab308', sec: '#0ea5e9', acc: '#fde047' },
    wurmple: { main: '#a855f7', sec: '#fef08a', acc: '#d8b4fe' },
    beautifly: { main: '#f472b6', sec: '#fde047', acc: '#38bdf8' },
    gastly: { main: '#312e81', sec: '#38bdf8', acc: '#7dd3fc' },
    haunter: { main: '#4c1d95', sec: '#38bdf8', acc: '#818cf8' },
    gengar: { main: '#334155', sec: '#f8fafc', acc: '#ef4444' },
    murkrow: { main: '#c026d3', sec: '#f0abfc', acc: '#facc15' },
    honchkrow: { main: '#a21caf', sec: '#f5d0fe', acc: '#eab308' },
    pikachu: { main: '#f5b12a', sec: '#8c4c1b', acc: '#f05030' },
    pichu: { main: '#f5b832', sec: '#241e18', acc: '#f08a9d' },
    raichu: { main: '#e8822a', sec: '#ffefc7', acc: '#703e1c' },
    rattata: { main: '#a8b04c', sec: '#f2efd8', acc: '#eb8098' },
    raticate: { main: '#d96e52', sec: '#f5ead6', acc: '#e88b98' },
    pidgey: { main: '#d4b44a', sec: '#fcf6dc', acc: '#7c5d22' },
    pidgeotto: { main: '#d9b84a', sec: '#fcf6dc', acc: '#f59e0b' },
    pidgeot: { main: '#e8c448', sec: '#fff8de', acc: '#facc15' },
  };
  const preset = shinyPresets[species.slug];
  if (preset) {
    return {
      main: preset.main,
      dark: shiftHex(preset.main, -42),
      light: shiftHex(preset.main, 36),
      sec: preset.sec,
      acc: preset.acc,
      outline: '#1b1916',
    };
  }
  const hueRot = (species.id * 47) % 360;
  return {
    main: `hsl(${hueRot}, 72%, 62%)`,
    dark: `hsl(${hueRot}, 68%, 40%)`,
    light: `hsl(${hueRot}, 82%, 78%)`,
    sec: `hsl(${(hueRot + 140) % 360}, 62%, 56%)`,
    acc: '#facc15',
    outline: '#1b1916',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string, stroke = '#1b1916', lw = 2.0) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 3.2,
  iris = '#1c1917',
  angry = false
) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r + 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x + 0.35, y + 0.25, r * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(x + 0.45, y + 0.3, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  if (angry) {
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - r - 1, y - r - 0.5);
    ctx.lineTo(x + r + 1, y - r * 0.35);
    ctx.stroke();
  }
}

function drawFlame(ctx: CanvasRenderingContext2D, cx: number, cy: number, s = 1, tilt = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  // Outer crimson-orange blaze
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-10, 4, -9, -7, -2, -14);
  ctx.quadraticCurveTo(0, -19, 2, -14);
  ctx.bezierCurveTo(6, -10, 8, -14, 7, -6);
  ctx.bezierCurveTo(10, 0, 7, 6, 0, 7);
  ctx.closePath();
  fillStroke(ctx, '#f97316', '#9a3412', 1.4);
  // Middle amber core
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, 4.5);
  ctx.bezierCurveTo(-5.5, 3, -5, -4, 0, -10);
  ctx.bezierCurveTo(5, -4, 5.5, 3, 0, 4.5);
  ctx.closePath();
  ctx.fill();
  // White hot spark
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.ellipse(0, 1, 2.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  fill: string,
  vein?: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.42, 0, 0);
  ctx.closePath();
  fillStroke(ctx, fill, '#1b1916', 1.6);
  if (vein) {
    ctx.strokeStyle = vein;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(len * 0.78, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHighlight(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = -0.5) {
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// =========================================================================
// INDIVIDUAL FAMILY ARTISTS (work in 64x64 logical space scaled to 80x80!)
// =========================================================================

function drawBulbasaurLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Back legs
  ctx.beginPath();
  ctx.ellipse(-10, 10, 5.5, 6.5, 0.15, 0, Math.PI * 2);
  ctx.ellipse(10, 10, 5.5, 6.5, -0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.dark);

  // Toad body
  ctx.beginPath();
  ctx.ellipse(-1, 3, 15, 11.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Teal spots
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.ellipse(-9, 2, 3.2, 2.2, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-4, 7, 2.4, 1.8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Back bulb / bud / blooming Venusaur flower
  if (stage === 1) {
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.bezierCurveTo(-15, -18, -3, -24, 1, -18);
    ctx.bezierCurveTo(6, -11, 5, -2, -1, 0);
    ctx.closePath();
    fillStroke(ctx, p.sec);
    ctx.strokeStyle = '#1f5437';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.quadraticCurveTo(-8, -12, -3, -18);
    ctx.stroke();
    drawHighlight(ctx, -9, -11, 2.4, 4.2, -0.2);
  } else if (stage === 2) {
    // Broad leaves
    drawLeaf(ctx, -6, -4, 14, -2.6, p.sec, '#265c3b');
    drawLeaf(ctx, -3, -4, 13, -0.4, p.sec, '#265c3b');
    drawLeaf(ctx, -5, -4, 10, -1.5, '#6ec47e');
    // Pink bud
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.quadraticCurveTo(-12, -17, -4, -22);
    ctx.quadraticCurveTo(3, -16, 1, -5);
    ctx.closePath();
    fillStroke(ctx, p.acc);
    drawHighlight(ctx, -7, -14, 1.8, 3.5);
  } else {
    // Giant palm leaves
    drawLeaf(ctx, -5, -5, 19, -2.75, p.sec, '#1f4f32');
    drawLeaf(ctx, -3, -5, 19, -0.35, p.sec, '#1f4f32');
    drawLeaf(ctx, -4, -5, 15, -2.2, '#4ea86d');
    drawLeaf(ctx, -4, -5, 15, -0.9, '#4ea86d');
    // Trunk
    ctx.fillStyle = '#85583a';
    drawRoundedRect(ctx, -8, -15, 7, 11, 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Red spotted petals
    for (const a of [-2.4, -1.8, -1.2, -0.6]) {
      drawLeaf(ctx, -4.5, -14, 13, a, p.acc);
    }
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-4.5, -15, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head
  ctx.beginPath();
  ctx.ellipse(9, -3, 11.5, 9.5, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Ears
  ctx.beginPath();
  ctx.moveTo(2, -9);
  ctx.lineTo(1, -16);
  ctx.lineTo(7, -11);
  ctx.closePath();
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.moveTo(12, -10);
  ctx.lineTo(16, -16);
  ctx.lineTo(18, -9);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Cute snout & smile
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8, 2.5);
  ctx.quadraticCurveTo(13, 4.5, 18, 2);
  ctx.stroke();

  // Front legs
  ctx.beginPath();
  ctx.ellipse(5, 11.5, 4.6, 5.2, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 10.5, 4.2, 4.8, -0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Eyes
  drawEye(ctx, 7, -3.5, 2.8, stage === 3 ? '#d9483b' : '#b91c1c', stage >= 2);
  drawEye(ctx, 15.5, -3.5, 2.4, stage === 3 ? '#d9483b' : '#b91c1c', stage >= 2);
  drawHighlight(ctx, 6, -9.5, 3.5, 1.8);
  ctx.restore();
}

function drawCharmanderLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  // Smooth bipedal dragon-lizard with curved tail flame (NO monkey ears/face mask!)
  const s = stage === 3 ? 1.06 : stage === 2 ? 1.0 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Charizard large teal-lined wings behind body
  if (stage === 3) {
    // Left wing
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(-26, -24);
    ctx.lineTo(-23, -10);
    ctx.lineTo(-19, -4);
    ctx.lineTo(-11, 4);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(-22, -19);
    ctx.lineTo(-19, -6);
    ctx.lineTo(-11, 1);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
    // Right wing
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(24, -24);
    ctx.lineTo(22, -11);
    ctx.lineTo(18, -5);
    ctx.lineTo(10, 2);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(20, -19);
    ctx.lineTo(17, -7);
    ctx.lineTo(10, 0);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
  }

  // Long sleek curved lizard tail
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.bezierCurveTo(-18, 8, -22, -2, -18, -11);
  ctx.bezierCurveTo(-16, -6, -13, 0, -6, 1);
  ctx.closePath();
  fillStroke(ctx, p.main);
  drawFlame(ctx, -18.5, -13, stage === 3 ? 0.72 : 0.62, -0.15);

  // Back leg
  ctx.beginPath();
  ctx.ellipse(-6, 12, 4.8, 6.2, 0.2, 0, Math.PI * 2);
  fillStroke(ctx, p.dark);

  // Torso (round reptilian belly)
  ctx.beginPath();
  ctx.ellipse(0, 3, stage === 3 ? 11.5 : 9.8, 12.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Cream belly patch
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(2.5, 4.5, stage === 3 ? 7.2 : 6, 8.8, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Front leg
  ctx.beginPath();
  ctx.ellipse(6, 12.5, 4.8, 5.8, -0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Tiny claws
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.arc(9.5, 16, 1.3, 0, Math.PI * 2);
  ctx.arc(11.3, 14.8, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Reptile arm
  ctx.beginPath();
  ctx.ellipse(9, 2, 4.2, 6.4, -0.55, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Neck + reptilian snout head
  ctx.beginPath();
  ctx.ellipse(3, -10.5, 10.5, 9, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Snout jutting forward
  ctx.beginPath();
  ctx.ellipse(10.5, -8.5, 5.5, 4.2, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Head horn(s) for Charmeleon / Charizard
  if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-10, -23);
    ctx.lineTo(1, -17);
    ctx.closePath();
    fillStroke(ctx, p.main);
  } else if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-3, -16);
    ctx.lineTo(-9, -27);
    ctx.lineTo(1, -18);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(4, -17);
    ctx.lineTo(2, -26);
    ctx.lineTo(8, -17);
    ctx.closePath();
    fillStroke(ctx, p.main);
  }

  // Nostril & smile
  ctx.fillStyle = '#1b1916';
  ctx.beginPath();
  ctx.arc(13.2, -9.8, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(6, -6.2);
  ctx.quadraticCurveTo(10.5, -5.2, 14.5, -7.2);
  ctx.stroke();

  drawEye(ctx, 6.5, -12, 2.9, stage >= 2 ? '#0f766e' : '#1d4ed8', stage >= 2);
  drawHighlight(ctx, 1, -16, 3.2, 1.5);
  ctx.restore();
}

function drawChimcharLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  // UNMISTAKABLE FIRE MONKEY / APE!
  // Big round ears with peach inner circle, cream heart-shaped face mask, forehead swirl tuft,
  // belly swirl, curled monkey limbs, and ROARING BUTT FLAME (Chimchar) / flaming tail (Monferno) / blazing crown (Infernape)!
  const s = stage === 3 ? 1.08 : stage === 2 ? 1.02 : 0.98;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  if (stage === 1) {
    // === CHIMCHAR ===
    // Roaring flame directly from its rear end (NO lizard tail!)
    drawFlame(ctx, -12, 5, 0.92, -0.55);

    // Back curly monkey foot
    ctx.beginPath();
    ctx.ellipse(-7, 13, 4.4, 3.2, 0.1, 0, Math.PI * 2);
    fillStroke(ctx, p.dark);

    // Round torso
    ctx.beginPath();
    ctx.ellipse(0, 5, 9.5, 9.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    // Cream monkey belly with tiny swirl mark
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.ellipse(2, 6, 5.8, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(2.5, 6, 2.4, 0, Math.PI * 1.6);
    ctx.stroke();

    // Front monkey hand & foot
    ctx.beginPath();
    ctx.ellipse(8.5, 3, 3.6, 5.2, -0.65, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.ellipse(5, 13.5, 4.8, 3.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);

    // Left BIG round monkey ear (back)
    ctx.beginPath();
    ctx.arc(-11.5, -10.5, 6.6, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#f9b98c';
    ctx.beginPath();
    ctx.arc(-11.5, -10.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Right BIG round monkey ear
    ctx.beginPath();
    ctx.arc(14.5, -10, 6.0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#f9b98c';
    ctx.beginPath();
    ctx.arc(14.5, -10, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Round monkey head
    ctx.beginPath();
    ctx.ellipse(1.5, -10, 12.2, 11.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    // Swirled tuft of hair on top of head!
    ctx.beginPath();
    ctx.moveTo(-2, -19);
    ctx.bezierCurveTo(-5, -27, 4, -29, 7, -23);
    ctx.bezierCurveTo(9, -20, 4, -17, 2, -19);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(2.5, -22.5, 2.2, 0.3, Math.PI * 1.5);
    ctx.stroke();

    // Signature cream heart-shaped monkey face mask
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.arc(-1.8, -10.5, 5.2, 0, Math.PI * 2);
    ctx.arc(5.8, -10.5, 5.2, 0, Math.PI * 2);
    ctx.ellipse(2, -6.2, 7.6, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute monkey nose & happy wide grin
    ctx.fillStyle = '#5c2d1f';
    ctx.beginPath();
    ctx.ellipse(3.6, -7.2, 1.3, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, -4.5);
    ctx.quadraticCurveTo(3.6, -1.5, 8.2, -4.8);
    ctx.stroke();

    // Big glossy brown monkey eyes
    drawEye(ctx, -1.2, -11, 3.0, '#3a2114');
    drawEye(ctx, 7.0, -11, 2.9, '#3a2114');
    drawHighlight(ctx, -4, -16, 2.8, 1.6);
  } else if (stage === 2) {
    // === MONFERNO ===
    // Long fiery blue-tipped monkey tail curving up
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.bezierCurveTo(-18, 8, -22, -4, -16, -14);
    ctx.stroke();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawFlame(ctx, -16, -16, 0.72, -0.2);

    // Legs & arms
    ctx.beginPath();
    ctx.ellipse(-5, 13, 4.2, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(6, 13, 4.2, 6, -0.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    // Torso
    ctx.beginPath();
    ctx.ellipse(0.5, 3, 9.5, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.ellipse(2, 4.5, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // White fluffy neck ruff!
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.lineTo(-7, 1);
    ctx.lineTo(-2, -1);
    ctx.lineTo(3, 2);
    ctx.lineTo(8, -1);
    ctx.lineTo(12, -3);
    ctx.lineTo(8, -7);
    ctx.lineTo(-8, -7);
    ctx.closePath();
    fillStroke(ctx, '#fff9f0', '#1b1916', 1.6);

    // Ears
    ctx.beginPath();
    ctx.arc(-11, -11, 5.6, 0, Math.PI * 2);
    ctx.arc(13, -11, 5.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#f9b98c';
    ctx.beginPath();
    ctx.arc(-11, -11, 3.0, 0, Math.PI * 2);
    ctx.arc(13, -11, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Head + taller swirl crest
    ctx.beginPath();
    ctx.ellipse(1.2, -11, 10.6, 9.8, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(-1, -19);
    ctx.lineTo(2, -28);
    ctx.lineTo(6, -19);
    ctx.closePath();
    fillStroke(ctx, '#dc2626');

    // Cream face mask + signature blue/red warpaint!
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.ellipse(2, -9.5, 7.6, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Blue brow stripes
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-5, -14.5);
    ctx.lineTo(0, -12.5);
    ctx.moveTo(9, -14.5);
    ctx.lineTo(4, -12.5);
    ctx.stroke();

    // Red nose
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(2.5, -8, 1.5, 0, Math.PI * 2);
    ctx.fill();

    drawEye(ctx, -1.6, -11, 2.6, '#451a03', true);
    drawEye(ctx, 6.6, -11, 2.6, '#451a03', true);
  } else {
    // === INFERNAPE ===
    // Giant roaring golden-orange flame crown!
    drawFlame(ctx, 1, -24, 1.05, 0);

    // Legs
    ctx.beginPath();
    ctx.ellipse(-6, 13, 4.4, 7, 0.18, 0, Math.PI * 2);
    ctx.ellipse(7, 13, 4.4, 7, -0.18, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Gold ankle cuffs
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, 14, 8, 3);
    ctx.fillRect(3, 14, 8, 3);

    // Athletic white chest armor torso
    ctx.beginPath();
    ctx.ellipse(0.5, 2, 10.5, 11.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f7f1de');
    // Red abdomen swirl band
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.quadraticCurveTo(0.5, 10, 8, 6);
    ctx.stroke();

    // Gold shoulder pauldrons!
    ctx.beginPath();
    ctx.ellipse(-10.5, -3.5, 5.2, 4.2, -0.35, 0, Math.PI * 2);
    ctx.ellipse(11.5, -3.5, 5.2, 4.2, 0.35, 0, Math.PI * 2);
    fillStroke(ctx, '#facc15', '#92400e', 1.6);

    // Blue-red fierce monkey head
    ctx.beginPath();
    ctx.ellipse(1, -12, 9.6, 8.8, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
    // Red mask markings
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-7, -15);
    ctx.lineTo(1, -12);
    ctx.lineTo(9, -15);
    ctx.lineTo(8, -9);
    ctx.lineTo(-6, -9);
    ctx.closePath();
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.arc(-9.5, -12, 4.2, 0, Math.PI * 2);
    ctx.arc(11.5, -12, 4.2, 0, Math.PI * 2);
    fillStroke(ctx, '#facc15', '#92400e', 1.4);

    drawEye(ctx, -2, -12, 2.5, '#f59e0b', true);
    drawEye(ctx, 5.5, -12, 2.5, '#f59e0b', true);
  }
  ctx.restore();
}

function drawSquirtleLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.02 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Curled fluffy tail (bigger on Wartortle!)
  ctx.beginPath();
  if (stage === 2) {
    ctx.ellipse(-15, 4, 8.5, 7, -0.4, 0, Math.PI * 2);
    fillStroke(ctx, '#e2e8f0');
  } else if (stage === 1) {
    ctx.arc(-13, 5, 6.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
  }

  // Back turtle shell
  ctx.beginPath();
  ctx.ellipse(-5, 3, 11.5, 13.5, 0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Blastoise shoulder water cannons!
  if (stage === 3) {
    ctx.save();
    ctx.rotate(-0.4);
    drawRoundedRect(ctx, -16, -21, 7.5, 16, 2.5);
    fillStroke(ctx, '#cbd5e1', '#1b1916', 1.8);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-12.2, -21, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.32);
    drawRoundedRect(ctx, 7, -21, 7.5, 16, 2.5);
    fillStroke(ctx, '#cbd5e1', '#1b1916', 1.8);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(10.8, -21, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Belly plate
  ctx.beginPath();
  ctx.ellipse(3, 5, 9.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f3e3b8');
  ctx.strokeStyle = '#c4a86e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, 5);
  ctx.lineTo(10, 5);
  ctx.moveTo(3, -5);
  ctx.lineTo(3, 15);
  ctx.stroke();

  // Feet
  ctx.beginPath();
  ctx.ellipse(-4, 15, 4.8, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 15, 4.8, 3.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Arms
  ctx.beginPath();
  ctx.ellipse(11, 2, 4, 5.8, -0.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Head
  ctx.beginPath();
  ctx.ellipse(3.5, -10.5, 10.6, 9.6, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Wartortle winged ears
  if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-14, -22);
    ctx.lineTo(-4, -19);
    ctx.closePath();
    fillStroke(ctx, '#e2e8f0');
    ctx.beginPath();
    ctx.moveTo(11, -14);
    ctx.lineTo(19, -22);
    ctx.lineTo(10, -19);
    ctx.closePath();
    fillStroke(ctx, '#e2e8f0');
  } else if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.lineTo(-9, -23);
    ctx.lineTo(-1, -18);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(8, -16);
    ctx.lineTo(13, -23);
    ctx.lineTo(6, -18);
    ctx.closePath();
    fillStroke(ctx, p.main);
  }

  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(3, -5.8);
  ctx.quadraticCurveTo(7.5, -3.5, 12, -6);
  ctx.stroke();

  drawEye(ctx, 2, -11, 2.9, '#7c2d12', stage === 3);
  drawEye(ctx, 9.5, -11, 2.6, '#7c2d12', stage === 3);
  drawHighlight(ctx, 0, -16, 3, 1.5);
  ctx.restore();
}

function drawChikoritaLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Tail
  ctx.beginPath();
  ctx.ellipse(-12, 6, 4.5, 2.6, -0.4, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Legs
  ctx.beginPath();
  ctx.ellipse(-6, 12, 4, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 12.5, 4, 5.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Pear body
  ctx.beginPath();
  ctx.ellipse(-1, 3, 11.5, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Neck collar (buds / Meganium petals!)
  if (stage === 1) {
    for (const bx of [-5, -1, 3, 7]) {
      ctx.beginPath();
      ctx.arc(bx, -4, 2.2, 0, Math.PI * 2);
      fillStroke(ctx, '#4f9e4c', '#1b1916', 1.2);
    }
  } else if (stage === 2) {
    for (const bx of [-6, -1, 4, 9]) {
      drawRoundedRect(ctx, bx - 2, -9, 4, 7, 2);
      fillStroke(ctx, '#93c548', '#1b1916', 1.2);
    }
  } else {
    for (const a of [-0.5, 0.2, 0.9, 2.2, 2.9, 3.6]) {
      drawLeaf(ctx, 2, -3, 12.5, a, p.sec);
    }
  }

  // Head
  ctx.beginPath();
  ctx.ellipse(6, -11, 9.8, 8.2, 0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Head leaf / antennae
  if (stage < 3) {
    drawLeaf(ctx, 4, -18, stage === 2 ? 18 : 15, -2.55, p.sec, '#265c3b');
  } else {
    ctx.strokeStyle = '#d9b543';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, -18);
    ctx.quadraticCurveTo(10, -25, 16, -24);
    ctx.moveTo(2, -18);
    ctx.quadraticCurveTo(-2, -25, -8, -24);
    ctx.stroke();
  }

  drawEye(ctx, 6, -11, 2.8, '#b91c1c');
  drawEye(ctx, 13, -11, 2.3, '#b91c1c');
  drawHighlight(ctx, 4, -16, 2.6, 1.4);
  ctx.restore();
}

function drawCyndaquilLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Back fire plume!
  drawFlame(ctx, -6, -10, stage === 3 ? 1.05 : stage === 2 ? 0.85 : 0.72, -0.4);
  drawFlame(ctx, -11, -3, stage === 3 ? 0.9 : 0.65, -0.8);

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 3, stage === 3 ? 12 : 10, 11.5, 0.12, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Cream belly
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(4.5, 4.5, 6.2, 8.8, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.beginPath();
  ctx.ellipse(-4, 13.5, 4.2, 3.8, 0, 0, Math.PI * 2);
  ctx.ellipse(7, 13.5, 4.2, 3.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Snout head
  ctx.beginPath();
  ctx.ellipse(6, -9, 10, 7.5, 0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(9.5, -7.2, 6.2, 4.6, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Cute squinted Cyndaquil eyes / fierce Typhlosion eyes
  if (stage === 1) {
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -10.5);
    ctx.lineTo(9, -11.5);
    ctx.stroke();
  } else {
    drawEye(ctx, 7.5, -10.5, 2.5, '#b91c1c', true);
  }
  ctx.fillStyle = '#1b1916';
  ctx.beginPath();
  ctx.arc(14.5, -8.2, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTotodileLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.1 : stage === 2 ? 1.02 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Red dorsal spine spikes
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-10 - i * 2, -6 + i * 5);
    ctx.lineTo(-17 - i * 1.5, -4 + i * 5);
    ctx.lineTo(-10 - i * 2, -1 + i * 5);
    ctx.closePath();
    fillStroke(ctx, p.acc === '#f3d98b' ? p.sec : p.acc, '#1b1916', 1.4);
  }

  // Tail
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.lineTo(-22, 11);
  ctx.lineTo(-9, 13);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, 10.5, 11.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Yellow chest chevron (Croconaw/Feraligatr!)
  ctx.fillStyle = '#f3d98b';
  ctx.beginPath();
  ctx.ellipse(3, 5, 6.2, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big crocodile jaw head!
  ctx.beginPath();
  ctx.ellipse(5, -10, 12.5, 8.5, 0.05, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Jawline & little fangs
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -5.5);
  ctx.lineTo(17, -6.5);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(8, -5.8);
  ctx.lineTo(9.5, -2.5);
  ctx.lineTo(11, -5.9);
  ctx.moveTo(13, -6.2);
  ctx.lineTo(14.5, -3);
  ctx.lineTo(16, -6.4);
  ctx.fill();

  // Legs
  ctx.beginPath();
  ctx.ellipse(-4, 14, 4.8, 4.2, 0, 0, Math.PI * 2);
  ctx.ellipse(7, 14, 4.8, 4.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  drawEye(ctx, 4.5, -13.5, 2.8, '#b91c1c', stage >= 2);
  drawHighlight(ctx, 0, -16, 3, 1.5);
  ctx.restore();
}

function drawTreeckoLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.08 : stage === 2 ? 1.02 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Leafy gecko tail!
  drawLeaf(ctx, -6, 6, stage === 3 ? 20 : 15, -2.75, p.sec, '#1f4f2b');
  drawLeaf(ctx, -6, 8, stage === 3 ? 18 : 13, 2.7, p.sec, '#1f4f2b');

  // Red belly gecko torso
  ctx.beginPath();
  ctx.ellipse(0, 3, 8.2, 10.5, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = '#d9485f';
  ctx.beginPath();
  ctx.ellipse(3, 3.5, 4.5, 7.5, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Sceptile yellow seed orbs on back
  if (stage === 3) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-6, -2, 2.8, 0, Math.PI * 2);
    ctx.arc(-7, 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Head
  ctx.beginPath();
  ctx.ellipse(3, -10.5, 10.5, 7.8, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Grovyle head leaf!
  if (stage === 2) {
    drawLeaf(ctx, -2, -16, 16, -2.2, p.main, '#1f4f2b');
  }
  // Arm leaf blades (Grovyle/Sceptile)
  if (stage >= 2) {
    drawLeaf(ctx, 8, 2, 11, -0.4, '#8ee070');
  }

  // Legs
  ctx.beginPath();
  ctx.ellipse(-4, 13, 4, 4.8, 0.1, 0, Math.PI * 2);
  ctx.ellipse(6, 13, 4, 4.8, -0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Big yellow gecko eye
  drawEye(ctx, 6.2, -10.8, 3.1, '#eab308', stage >= 2);
  ctx.restore();
}

function drawTorchicLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.08 : stage === 2 ? 1.02 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  if (stage === 1) {
    // Round fluffy fire chick!
    // Feet
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-4, 16);
    ctx.moveTo(4, 10);
    ctx.lineTo(4, 16);
    ctx.stroke();

    // Round orange body
    ctx.beginPath();
    ctx.arc(0, 3, 10.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    // Yellow fluffy neck ruff
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.arc(-5, -3, 4.5, 0, Math.PI * 2);
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.arc(5, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(1, -11, 9.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Triple flame feather crest!
    for (const a of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.translate(0, -19);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-2.5, 0);
      ctx.lineTo(0, -9);
      ctx.lineTo(2.5, 0);
      ctx.closePath();
      fillStroke(ctx, '#facc15', '#b45309', 1.2);
      ctx.restore();
    }
    // Beak
    ctx.beginPath();
    ctx.moveTo(9, -11);
    ctx.lineTo(14.5, -9);
    ctx.lineTo(9, -7);
    ctx.closePath();
    fillStroke(ctx, '#f5c242', '#713f12', 1.4);
    drawEye(ctx, 5, -12, 2.5, '#1c1917');
  } else {
    // Tall martial-arts rooster (Combusken/Blaziken)
    ctx.beginPath();
    ctx.ellipse(-5, 11, 4.4, 8, 0.15, 0, Math.PI * 2);
    ctx.ellipse(6, 11, 4.4, 8, -0.15, 0, Math.PI * 2);
    fillStroke(ctx, stage === 3 ? '#f7eccd' : p.main);
    ctx.beginPath();
    ctx.ellipse(0, 1, 9.5, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Flowing white/cream mane (Blaziken!)
    if (stage === 3) {
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-17, -4);
      ctx.lineTo(-11, 4);
      ctx.lineTo(4, -5);
      ctx.closePath();
      fillStroke(ctx, '#f7eccd', '#1b1916', 1.5);
    }
    ctx.beginPath();
    ctx.ellipse(2, -12, 8.2, 7.6, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // V crest
    ctx.beginPath();
    ctx.moveTo(-2, -17);
    ctx.lineTo(-8, -26);
    ctx.lineTo(2, -20);
    ctx.lineTo(8, -26);
    ctx.lineTo(6, -17);
    ctx.closePath();
    fillStroke(ctx, '#facc15', '#b45309', 1.3);
    // Beak
    ctx.beginPath();
    ctx.moveTo(9, -12);
    ctx.lineTo(15, -9.5);
    ctx.lineTo(9, -7.5);
    ctx.closePath();
    fillStroke(ctx, '#f5c242', '#713f12', 1.3);
    drawEye(ctx, 5, -13, 2.5, '#0ea5e9', true);
  }
  ctx.restore();
}

function drawMudkipLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Translucent caudal fin
  ctx.beginPath();
  ctx.ellipse(-15, 3, 7, 10, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, '#cbe6f7', '#1b1916', 1.6);

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, stage === 3 ? 13 : 11, stage === 3 ? 11.5 : 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = '#d9e8f5';
  ctx.beginPath();
  ctx.ellipse(4, 6, 6.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(5, -7, 10.5, 8.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Tall head fin(s)
  ctx.beginPath();
  ctx.moveTo(3, -15);
  ctx.lineTo(1, -26);
  ctx.lineTo(9, -15);
  ctx.closePath();
  fillStroke(ctx, p.main);
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.lineTo(-10, -24);
    ctx.lineTo(2, -16);
    ctx.closePath();
    fillStroke(ctx, '#2d3748');
  }

  // Iconic orange spiky cheek gills!
  for (const dy of [-2, 1.5, 5]) {
    ctx.beginPath();
    ctx.moveTo(10, -7 + dy);
    ctx.lineTo(18, -8.5 + dy * 1.3);
    ctx.lineTo(11, -4.5 + dy);
    ctx.closePath();
    fillStroke(ctx, p.sec, '#1b1916', 1.3);
  }

  // Feet
  ctx.beginPath();
  ctx.ellipse(-4, 13, 4.4, 3.8, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 13, 4.4, 3.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  drawEye(ctx, 5.5, -8.5, 2.7, '#1c1917', stage === 3);
  ctx.restore();
}

function drawTurtwigLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Legs
  ctx.beginPath();
  ctx.ellipse(-8, 11, 4.6, 5.2, 0, 0, Math.PI * 2);
  ctx.ellipse(8, 11, 4.6, 5.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Shell dome
  ctx.beginPath();
  ctx.ellipse(-1, 2, 14.5, 11, 0, Math.PI, 0);
  ctx.lineTo(13, 6);
  ctx.lineTo(-15, 6);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  // Lower shell trim
  ctx.fillStyle = '#e8d084';
  ctx.fillRect(-14, 4, 27, 4);

  // Sprout / bushes / full Torterra tree!
  if (stage === 1) {
    ctx.strokeStyle = '#5c3c22';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(7, -14);
    ctx.lineTo(7, -21);
    ctx.stroke();
    drawLeaf(ctx, 7, -21, 9, -2.5, '#6cb84a');
    drawLeaf(ctx, 7, -21, 9, -0.5, '#6cb84a');
  } else if (stage === 2) {
    ctx.fillStyle = '#569c46';
    ctx.beginPath();
    ctx.arc(-6, -9, 6.2, 0, Math.PI * 2);
    ctx.arc(3, -10, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    // Mini tree on Torterra's shell!
    ctx.fillStyle = '#6e492e';
    ctx.fillRect(-10, -19, 5, 13);
    ctx.fillStyle = '#3f7333';
    ctx.beginPath();
    ctx.arc(-7.5, -22, 8.5, 0, Math.PI * 2);
    ctx.arc(-1, -18, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Mountain rocks
    ctx.beginPath();
    ctx.moveTo(1, -6);
    ctx.lineTo(7, -17);
    ctx.lineTo(12, -6);
    ctx.closePath();
    fillStroke(ctx, '#94a3b8', '#1b1916', 1.4);
  }

  // Head
  ctx.beginPath();
  ctx.ellipse(11, -3, 9.8, 8.6, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Jaw
  ctx.fillStyle = '#e8d084';
  ctx.beginPath();
  ctx.ellipse(12, 1.8, 7.6, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, 11.5, -5.2, 2.7, '#1c1917', stage === 3);
  ctx.restore();
}

function drawPiplupLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Feet
  ctx.beginPath();
  ctx.ellipse(-4, 15, 4.8, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 15, 4.8, 3, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f59e0b');

  // Penguin body
  ctx.beginPath();
  ctx.ellipse(0.5, 4, 10.5, 11.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = '#eff6ff';
  ctx.beginPath();
  ctx.ellipse(2, 5, 6.2, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cute buttons (or Empoleon steel tuxedo trim!)
  ctx.fillStyle = stage === 3 ? '#facc15' : '#e0f2fe';
  ctx.beginPath();
  ctx.arc(0, 2, 1.8, 0, Math.PI * 2);
  ctx.arc(4, 2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Flipper wings
  ctx.beginPath();
  ctx.ellipse(-10.5, 4, 3.5, 7.2, 0.35, 0, Math.PI * 2);
  ctx.ellipse(11.5, 4, 3.5, 7.2, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, stage === 3 ? '#1e3a8a' : p.main);

  // Round penguin head
  ctx.beginPath();
  ctx.arc(1, -10.5, 10.6, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  // White face patch
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(3, -9.2, 7.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Empoleon golden trident crown!
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(1, -10);
    ctx.lineTo(-10, -23);
    ctx.lineTo(-1, -17);
    ctx.lineTo(1, -27);
    ctx.lineTo(3, -17);
    ctx.lineTo(12, -23);
    ctx.closePath();
    fillStroke(ctx, '#facc15', '#854d0e', 1.4);
  } else if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(1, -24);
    ctx.lineTo(6, -18);
    ctx.closePath();
    fillStroke(ctx, '#facc15', '#854d0e', 1.2);
  }

  // Yellow beak
  ctx.beginPath();
  ctx.moveTo(3, -9);
  ctx.lineTo(10.5, -7);
  ctx.lineTo(3, -4.5);
  ctx.closePath();
  fillStroke(ctx, p.acc, '#854d0e', 1.4);

  drawEye(ctx, 1, -11, 2.7, '#0f172a');
  drawEye(ctx, 7.2, -11, 2.3, '#0f172a');
  ctx.restore();
}

function drawSnivyLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Coiled serpent tail with tail leaf
  ctx.beginPath();
  ctx.ellipse(-6, 12, 10, 4.8, 0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawLeaf(ctx, -14, 10, 12, -2.5, '#3b8c4c');
  // Regal neck
  ctx.beginPath();
  ctx.ellipse(2, 1, 6.2, 12, 0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Gold leaf collar!
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.lineTo(2, -7);
  ctx.lineTo(11, -2);
  ctx.lineTo(2, 4);
  ctx.closePath();
  fillStroke(ctx, p.acc, '#713f12', 1.4);
  // Snobby pointed head
  ctx.beginPath();
  ctx.ellipse(6, -12, 10.5, 6.2, 0.05, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(6.5, -9.8, 9.2, 3.2, 0.05, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, 7.5, -13, 2.6, '#b91c1c', true);
  ctx.restore();
}

function drawTepigLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.14 : stage === 2 ? 1.05 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Tail ball
  ctx.beginPath();
  ctx.arc(-13, 2, 3.8, 0, Math.PI * 2);
  fillStroke(ctx, '#ef4444');

  // Round pig torso
  ctx.beginPath();
  ctx.ellipse(0, 4, 12, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Dark diaper/armor markings
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(-5, 6, 6.8, 7.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Emboar fiery beard
  if (stage === 3) {
    drawFlame(ctx, 6, -5, 0.9, 0.4);
    drawFlame(ctx, -4, -6, 0.75, -0.4);
  }

  // Ears
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-9, -24);
  ctx.lineTo(1, -17);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.lineTo(12, -24);
  ctx.lineTo(11, -14);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  // Head + pink snout
  ctx.beginPath();
  ctx.ellipse(5, -7.5, 10, 8.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(13, -6.5, 4.4, 3.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f29ea0', '#1b1916', 1.4);
  ctx.fillStyle = '#4a1d1f';
  ctx.beginPath();
  ctx.arc(12, -6.5, 0.9, 0, Math.PI * 2);
  ctx.arc(14.3, -6.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.beginPath();
  ctx.ellipse(-5, 13.5, 4, 3.8, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 13.5, 4, 3.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  drawEye(ctx, 6, -9.8, 2.5, '#1c1917', stage >= 2);
  ctx.restore();
}

function drawOshawottLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);

  // Otter body
  ctx.beginPath();
  ctx.ellipse(0, 5, 10.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Blue collar ruff
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(0, -1, 11.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iconic chest Scalchop shell!
  ctx.beginPath();
  ctx.ellipse(2, 6, 4.5, 4.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#fef3c7', '#78350f', 1.4);

  // Head (white sea otter!)
  ctx.beginPath();
  ctx.ellipse(1, -10.5, 10.8, 9.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.acc);
  // Samurott shell helmet!
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(1, -26);
    ctx.lineTo(12, -14);
    ctx.closePath();
    fillStroke(ctx, '#e8dec3', '#1b1916', 1.6);
  }
  // Ears
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-14, -20);
  ctx.lineTo(-6, -18);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  ctx.beginPath();
  ctx.moveTo(9, -14);
  ctx.lineTo(15, -20);
  ctx.lineTo(8, -18);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  // Big brown oval nose + freckles
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.ellipse(3.5, -7.8, 2.8, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  drawEye(ctx, -1.5, -11, 2.4, '#1c1917');
  drawEye(ctx, 7.5, -11, 2.4, '#1c1917');
  ctx.restore();
}

function drawChespinLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.14 : stage === 2 ? 1.05 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Chestnut hood/shell
  ctx.beginPath();
  ctx.ellipse(0, -1, 13.5, 14, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Spikes
  ctx.beginPath();
  ctx.moveTo(-11, -10);
  ctx.lineTo(-17, -18);
  ctx.lineTo(-5, -15);
  ctx.moveTo(8, -12);
  ctx.lineTo(15, -20);
  ctx.lineTo(12, -8);
  fillStroke(ctx, p.main);
  // Brown body/face
  ctx.beginPath();
  ctx.ellipse(2, 6, 9, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  ctx.beginPath();
  ctx.ellipse(3, -6, 8.5, 7, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f5ece0');
  // Red nose
  ctx.fillStyle = p.acc;
  ctx.beginPath();
  ctx.arc(5, -4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, 1, -7.5, 2.5, '#1c1917');
  drawEye(ctx, 7.8, -7.5, 2.5, '#1c1917');
  ctx.restore();
}

function drawFennekinLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.1 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Bushy fox tail
  ctx.beginPath();
  ctx.ellipse(-13, 6, 8.5, 5.2, -0.45, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Huge fennec fox ears with red ear fur!
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-19, -26);
  ctx.lineTo(-9, -8);
  ctx.closePath();
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.acc;
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(-15, -21);
  ctx.lineTo(-9, -10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.lineTo(19, -26);
  ctx.lineTo(11, -8);
  ctx.closePath();
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.acc;
  ctx.beginPath();
  ctx.moveTo(8, -13);
  ctx.lineTo(15, -21);
  ctx.lineTo(10, -10);
  ctx.closePath();
  ctx.fill();
  // Robe / body
  ctx.beginPath();
  ctx.ellipse(0, 6, stage === 3 ? 12 : 8.2, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 3 ? '#d95838' : p.sec);
  // Head
  ctx.beginPath();
  ctx.ellipse(2, -9, 9.8, 8.4, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawEye(ctx, 1, -9.5, 2.7, '#d9483b');
  drawEye(ctx, 7.8, -9.5, 2.4, '#d9483b');
  ctx.restore();
}

function drawFroakieLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.1 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Frog legs
  ctx.beginPath();
  ctx.ellipse(-9, 10, 6.2, 4.4, -0.3, 0, Math.PI * 2);
  ctx.ellipse(9, 10, 6.2, 4.4, 0.3, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 5, 9.8, 9.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Frubbles collar / Greninja pink tongue scarf!
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.bezierCurveTo(-18, 6, -12, 12, -2, 6);
    ctx.bezierCurveTo(6, 2, 12, 0, 14, -4);
    ctx.lineTo(10, -8);
    ctx.lineTo(-10, -6);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1.6);
  } else {
    ctx.fillStyle = '#f8fafc';
    for (const bx of [-7, -3, 1, 5, 9]) {
      ctx.beginPath();
      ctx.arc(bx, -1, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  // Head
  ctx.beginPath();
  ctx.ellipse(1, -9, 11.2, 8.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Tall frog eyes!
  ctx.beginPath();
  ctx.arc(-4.5, -14.5, 4.8, 0, Math.PI * 2);
  ctx.arc(6.5, -14.5, 4.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawEye(ctx, -4.5, -14.5, 2.8, '#eab308', stage === 3);
  drawEye(ctx, 6.5, -14.5, 2.8, '#eab308', stage === 3);
  ctx.restore();
}

function drawRowletLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Owl body
  ctx.beginPath();
  ctx.ellipse(0, 1, 13.5, 14.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // White heart-mask owl face
  ctx.fillStyle = '#f8f5ec';
  ctx.beginPath();
  ctx.arc(-4.5, -5.5, 6.2, 0, Math.PI * 2);
  ctx.arc(4.5, -5.5, 6.2, 0, Math.PI * 2);
  ctx.fill();
  // Decidueye hood / Rowlet bowtie!
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(0, -24);
    ctx.lineTo(14, -6);
    ctx.lineTo(0, -11);
    ctx.closePath();
    fillStroke(ctx, '#467a52', '#1b1916', 1.6);
  }
  drawLeaf(ctx, 0, 4, 8, -0.3, '#4d9b65');
  drawLeaf(ctx, 0, 4, 8, -2.8, '#4d9b65');
  // Beak
  ctx.beginPath();
  ctx.moveTo(-2.5, -5);
  ctx.lineTo(0, -0.5);
  ctx.lineTo(2.5, -5);
  ctx.closePath();
  fillStroke(ctx, '#f59e0b', '#78350f', 1.2);
  drawEye(ctx, -4.5, -6, 2.7, '#1c1917');
  drawEye(ctx, 4.5, -6, 2.7, '#1c1917');
  ctx.restore();
}

function drawLittenLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  const fur = stage === 1 ? '#3c4048' : p.main;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Curled cat tail
  ctx.strokeStyle = fur;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.bezierCurveTo(-19, 6, -21, -8, -14, -12);
  ctx.stroke();
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.arc(-14, -12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Pointy cat ears
  ctx.beginPath();
  ctx.moveTo(-7, -14);
  ctx.lineTo(-12, -25);
  ctx.lineTo(-1, -16);
  ctx.closePath();
  fillStroke(ctx, fur, '#9ca3af', 1.4);
  ctx.beginPath();
  ctx.moveTo(6, -14);
  ctx.lineTo(12, -25);
  ctx.lineTo(10, -14);
  ctx.closePath();
  fillStroke(ctx, fur, '#9ca3af', 1.4);
  // Cat body
  ctx.beginPath();
  ctx.ellipse(0, 4, 11, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, fur, '#9ca3af', 1.4);
  // Red neck fur & Incineroar flame belt
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(1, 1, 7.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 3) {
    drawFlame(ctx, 0, 8, 0.72, 0);
  }
  // Head
  ctx.beginPath();
  ctx.ellipse(1.5, -8.5, 11, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, fur, '#9ca3af', 1.4);
  // Red forehead stripes!
  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-2, -16);
  ctx.lineTo(-2, -11);
  ctx.moveTo(2, -16.5);
  ctx.lineTo(2, -11);
  ctx.moveTo(6, -16);
  ctx.lineTo(6, -11);
  ctx.stroke();
  // Cute red cheek whiskers
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.lineTo(-15, -7);
  ctx.moveTo(12, -6);
  ctx.lineTo(18, -7);
  ctx.stroke();
  drawEye(ctx, -2, -8, 2.8, '#facc15', true);
  drawEye(ctx, 7, -8, 2.8, '#facc15', true);
  ctx.restore();
}

function drawPopplioLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Sea lion body
  ctx.beginPath();
  ctx.ellipse(0, 5, 10, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Frilled collar
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(0, -1, 12.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.arc(1, -10.5, 9.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Pink clown nose!
  ctx.beginPath();
  ctx.arc(7, -8.5, 3.2, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.3);
  drawEye(ctx, 1, -11.5, 2.5, '#1e3a8a');
  drawEye(ctx, 7.5, -11.5, 2.2, '#1e3a8a');
  ctx.restore();
}

function drawGrookeyLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.14 : stage === 2 ? 1.04 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Rillaboom drum!
  if (stage === 3) {
    drawRoundedRect(ctx, -10, 6, 20, 12, 3);
    fillStroke(ctx, '#7a5234', '#1b1916', 1.8);
  }
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, 9.5, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Leafy head hair + stick!
  ctx.beginPath();
  ctx.arc(1, -9.5, 10.2, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawLeaf(ctx, 0, -18, 12, -2.5, p.acc);
  drawLeaf(ctx, 0, -18, 12, -0.6, p.acc);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(12, -27);
  ctx.stroke();
  // Orange muzzle
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(3, -7, 6.2, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, -1, -10.5, 2.5, '#1c1917');
  drawEye(ctx, 6.5, -10.5, 2.5, '#1c1917');
  ctx.restore();
}

function drawScorbunnyLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.1 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Tall bunny ears!
  ctx.beginPath();
  ctx.ellipse(-5, -21, 3.8, 11.5, -0.18, 0, Math.PI * 2);
  ctx.ellipse(6, -21, 3.8, 11.5, 0.18, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(-5, -22, 2.0, 6.5, -0.18, 0, Math.PI * 2);
  ctx.ellipse(6, -22, 2.0, 6.5, 0.18, 0, Math.PI * 2);
  ctx.fill();
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, 8.8, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Feet
  ctx.beginPath();
  ctx.ellipse(-4, 14, 4.8, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 14, 4.8, 2.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  // Head
  ctx.beginPath();
  ctx.arc(0.5, -9, 9.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Band-aid nose mark
  ctx.fillStyle = p.acc;
  ctx.fillRect(-2, -6.5, 6, 2.4);
  drawEye(ctx, -3, -9.8, 2.5, '#b91c1c');
  drawEye(ctx, 5.5, -9.8, 2.5, '#b91c1c');
  ctx.restore();
}

function drawSobbleLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Curled chameleon tail
  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-12, 8, 6.5, 0, Math.PI * 1.5);
  ctx.stroke();
  // Tall head fin!
  ctx.beginPath();
  ctx.moveTo(-2, -16);
  ctx.lineTo(1, -28);
  ctx.lineTo(7, -16);
  ctx.closePath();
  fillStroke(ctx, p.acc);
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, 8.2, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Head
  ctx.beginPath();
  ctx.arc(1.5, -9, 10.6, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawEye(ctx, -1.5, -9.5, 3.0, '#1e3a8a');
  drawEye(ctx, 6.8, -9.5, 2.6, '#1e3a8a');
  ctx.restore();
}

function drawSprigatitoLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Cat ears
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(-11, -23);
  ctx.lineTo(-1, -15);
  ctx.closePath();
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.moveTo(6, -13);
  ctx.lineTo(11, -23);
  ctx.lineTo(9, -13);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Body
  ctx.beginPath();
  ctx.ellipse(0, 4, 9.5, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Flower/leaf collar!
  drawLeaf(ctx, 0, -2, 10, -0.4, p.sec);
  drawLeaf(ctx, 0, -2, 10, -2.7, p.sec);
  // Head
  ctx.beginPath();
  ctx.ellipse(1, -9, 10.5, 8.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Dark leaf mask
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(1.5, -9, 7.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, -2.5, -9.2, 2.8, p.acc);
  drawEye(ctx, 6.2, -9.2, 2.8, p.acc);
  ctx.restore();
}

function drawFuecocoLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Flame tuft on head (or Crocalor fiery sombrero!)
  if (stage === 2) {
    drawFlame(ctx, 0, -22, 0.9, 0);
  } else {
    drawFlame(ctx, 1, -20, 0.58, 0.1);
  }
  // Apple-red crocodile body
  ctx.beginPath();
  ctx.ellipse(0, 3, 12.2, 12, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Yellow belly square
  ctx.fillStyle = p.acc;
  ctx.fillRect(-5, 4, 10, 7);
  // Cream face mask
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(3, -8, 9, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cute single tooth
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.lineTo(6, 2);
  ctx.lineTo(8, -2);
  ctx.fill();
  drawEye(ctx, -0.5, -10, 2.6, '#1c1917');
  drawEye(ctx, 7.5, -10, 2.6, '#1c1917');
  ctx.restore();
}

function drawQuaxlyLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.12 : stage === 2 ? 1.03 : 0.96;
  ctx.save();
  ctx.translate(32, 41);
  ctx.scale(s, s);
  // Duck body
  ctx.beginPath();
  ctx.ellipse(0, 5, 9.8, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Head
  ctx.beginPath();
  ctx.arc(1, -9, 9.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Iconic blue pompadour hair!
  ctx.beginPath();
  ctx.moveTo(-9, -12);
  ctx.quadraticCurveTo(0, -28, 15, -16);
  ctx.quadraticCurveTo(4, -12, -9, -12);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  // Yellow duck bill
  ctx.beginPath();
  ctx.moveTo(6, -8);
  ctx.lineTo(15, -6);
  ctx.lineTo(6, -4);
  ctx.closePath();
  fillStroke(ctx, p.acc, '#78350f', 1.3);
  drawEye(ctx, 4.5, -10.5, 2.6, '#1e3a8a');
  ctx.restore();
}

function drawRattataLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 2 ? 1.12 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Curled rat tail
  ctx.strokeStyle = p.main;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.bezierCurveTo(-22, 6, -24, -10, -14, -12);
  ctx.stroke();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Body
  ctx.beginPath();
  ctx.ellipse(-1, 5, 12, 8.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(2, 8, 8.8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  ctx.beginPath();
  ctx.ellipse(-1, -11, 5.2, 6.2, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10, -11, 4.8, 5.8, 0.3, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.acc;
  ctx.beginPath();
  ctx.ellipse(-1, -11, 2.6, 3.6, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10, -11, 2.4, 3.2, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(7, -3, 9.5, 7.6, 0.08, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Cream lower jaw + big rodent incisor!
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(10, 1.5, 7, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(11.5, 0.5, 3, stage === 2 ? 6.5 : 4.2);
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(11.5, 0.5, 3, stage === 2 ? 6.5 : 4.2);
  // Whiskers for Raticate!
  if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(24, -5);
    ctx.moveTo(14, 0);
    ctx.lineTo(24, 1);
    ctx.stroke();
  }

  drawEye(ctx, 7.5, -5.2, 2.6, '#b91c1c', stage === 2);
  ctx.restore();
}

function drawPidgeyLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  const s = stage === 3 ? 1.16 : stage === 2 ? 1.06 : 0.96;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);
  // Tail feathers (long pink/gold for Pidgeotto/Pidgeot!)
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    fillStroke(ctx, p.acc);
  }
  // Feet
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-3, 10);
  ctx.lineTo(-3, 16);
  ctx.moveTo(5, 10);
  ctx.lineTo(5, 16);
  ctx.stroke();
  // Round bird body
  ctx.beginPath();
  ctx.ellipse(0, 3, 11.5, 9.8, 0.12, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.ellipse(2, 6, 8.2, 6.2, 0.12, 0, Math.PI * 2);
  ctx.fill();
  // Wing
  ctx.beginPath();
  ctx.ellipse(-4, 4, 8, 5.2, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.dark);
  // Head
  ctx.beginPath();
  ctx.arc(5, -7.5, 8.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Crest plumes!
  ctx.beginPath();
  ctx.moveTo(2, -14);
  ctx.lineTo(stage === 3 ? -16 : -6, stage === 3 ? -22 : -18);
  ctx.lineTo(9, -14);
  ctx.closePath();
  fillStroke(ctx, stage >= 2 ? p.acc : p.sec);
  // Beak
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.lineTo(18, -5.5);
  ctx.lineTo(12, -3.5);
  ctx.closePath();
  fillStroke(ctx, '#f59e0b', '#78350f', 1.3);
  drawEye(ctx, 8, -8.5, 2.5, '#1c1917', stage >= 2);
  ctx.restore();
}

function drawPikachuLine(ctx: CanvasRenderingContext2D, stage: number, p: Palette) {
  // Stage 1: Pichu, Stage 2: Pikachu, Stage 3: Raichu
  const s = stage === 3 ? 1.12 : stage === 1 ? 0.88 : 1.0;
  ctx.save();
  ctx.translate(32, 42);
  ctx.scale(s, s);

  // Tail!
  if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.lineTo(-16, 2);
    ctx.lineTo(-12, -4);
    ctx.lineTo(-22, -10);
    ctx.lineTo(-18, -16);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-5, 3);
    ctx.closePath();
    fillStroke(ctx, p.main);
  } else if (stage === 3) {
    // Raichu lightning whip tail!
    ctx.strokeStyle = '#3b2b1d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-24, 6, -20, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(-26, -18);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-20, -6);
    ctx.closePath();
    fillStroke(ctx, '#facc15', '#854d0e', 1.4);
  }

  // Ears
  if (stage === 1) {
    // Big black-outlined Pichu diamond ears
    ctx.beginPath();
    ctx.moveTo(-5, -13);
    ctx.lineTo(-15, -26);
    ctx.lineTo(-1, -17);
    ctx.closePath();
    fillStroke(ctx, '#1f1c18');
    ctx.fillStyle = p.main;
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(-12, -22);
    ctx.lineTo(-3, -16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.lineTo(15, -26);
    ctx.lineTo(1, -17);
    ctx.closePath();
    fillStroke(ctx, '#1f1c18');
    ctx.fillStyle = p.main;
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(12, -22);
    ctx.lineTo(3, -16);
    ctx.closePath();
    ctx.fill();
  } else if (stage === 2) {
    // Classic Pikachu black-tipped ears
    ctx.beginPath();
    ctx.ellipse(-7, -20, 3.6, 10.5, -0.35, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#1f1c18';
    ctx.beginPath();
    ctx.ellipse(-9.5, -26.5, 2.8, 4.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, -20, 3.6, 10.5, 0.35, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#1f1c18';
    ctx.beginPath();
    ctx.ellipse(11.5, -26.5, 2.8, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Raichu curled brown ears
    ctx.beginPath();
    ctx.ellipse(-9, -18, 5, 8.5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(11, -18, 5, 8.5, 0.6, 0, Math.PI * 2);
    fillStroke(ctx, '#6b3e1f');
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-12, -21, 2.6, 0, Math.PI * 2);
    ctx.arc(14, -21, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body
  ctx.beginPath();
  ctx.ellipse(0.5, 4, 10.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage === 3) {
    ctx.fillStyle = p.sec;
    ctx.beginPath();
    ctx.ellipse(2, 5, 6.2, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Feet
  ctx.beginPath();
  ctx.ellipse(-4.5, 14.5, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(6.5, 14.5, 4.5, 2.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 3 ? '#6b3e1f' : p.main);

  // Head
  ctx.beginPath();
  ctx.ellipse(1, -9, 11, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Iconic electric cheek pouches!
  ctx.fillStyle = stage === 3 ? '#facc15' : p.acc;
  ctx.beginPath();
  ctx.arc(-5.5, -5.5, 3.2, 0, Math.PI * 2);
  ctx.arc(8.5, -5.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Cute w-mouth
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-1, -4.5);
  ctx.quadraticCurveTo(1.5, -2.5, 3, -4.2);
  ctx.quadraticCurveTo(4.5, -2.5, 6.5, -4.5);
  ctx.stroke();

  drawEye(ctx, -2.2, -10.5, 2.6, '#1c1917');
  drawEye(ctx, 5.8, -10.5, 2.6, '#1c1917');
  ctx.restore();
}

function paintPokemon(ctx: CanvasRenderingContext2D, species: PokemonSpecies, isShiny: boolean) {
  const p = getPalette(species, isShiny);
  ctx.save();
  ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  // Scale 64x64 logical art smoothly into crisp 80x80 offscreen sprite
  ctx.scale(SPRITE_SIZE / 64, SPRITE_SIZE / 64);

  const family = species.family ?? species.slug;
  const stage = species.stage ?? 1;

  switch (family) {
    case 'bulbasaur':
      drawBulbasaurLine(ctx, stage, p);
      break;
    case 'charmander':
      drawCharmanderLine(ctx, stage, p);
      break;
    case 'squirtle':
      drawSquirtleLine(ctx, stage, p);
      break;
    case 'chikorita':
      drawChikoritaLine(ctx, stage, p);
      break;
    case 'cyndaquil':
      drawCyndaquilLine(ctx, stage, p);
      break;
    case 'totodile':
      drawTotodileLine(ctx, stage, p);
      break;
    case 'treecko':
      drawTreeckoLine(ctx, stage, p);
      break;
    case 'torchic':
      drawTorchicLine(ctx, stage, p);
      break;
    case 'mudkip':
      drawMudkipLine(ctx, stage, p);
      break;
    case 'turtwig':
      drawTurtwigLine(ctx, stage, p);
      break;
    case 'chimchar':
      drawChimcharLine(ctx, stage, p);
      break;
    case 'piplup':
      drawPiplupLine(ctx, stage, p);
      break;
    case 'snivy':
      drawSnivyLine(ctx, stage, p);
      break;
    case 'tepig':
      drawTepigLine(ctx, stage, p);
      break;
    case 'oshawott':
      drawOshawottLine(ctx, stage, p);
      break;
    case 'chespin':
      drawChespinLine(ctx, stage, p);
      break;
    case 'fennekin':
      drawFennekinLine(ctx, stage, p);
      break;
    case 'froakie':
      drawFroakieLine(ctx, stage, p);
      break;
    case 'rowlet':
      drawRowletLine(ctx, stage, p);
      break;
    case 'litten':
      drawLittenLine(ctx, stage, p);
      break;
    case 'popplio':
      drawPopplioLine(ctx, stage, p);
      break;
    case 'grookey':
      drawGrookeyLine(ctx, stage, p);
      break;
    case 'scorbunny':
      drawScorbunnyLine(ctx, stage, p);
      break;
    case 'sobble':
      drawSobbleLine(ctx, stage, p);
      break;
    case 'sprigatito':
      drawSprigatitoLine(ctx, stage, p);
      break;
    case 'fuecoco':
      drawFuecocoLine(ctx, stage, p);
      break;
    case 'quaxly':
      drawQuaxlyLine(ctx, stage, p);
      break;
    case 'rattata':
      drawRattataLine(ctx, stage, p);
      break;
    case 'pidgey':
      drawPidgeyLine(ctx, stage, p);
      break;
    case 'pikachu':
      drawPikachuLine(ctx, stage, p);
      break;
    default:
      if (!drawSinnohFamily(ctx, family, stage, p)) {
        drawBulbasaurLine(ctx, 1, p);
      }
      break;
  }

  // Shiny sparkles badge
  if (isShiny) {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 0.8;
    const drawStar = (sx: number, sy: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
      ctx.lineTo(sx + r, sy);
      ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
      ctx.lineTo(sx, sy + r);
      ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
      ctx.lineTo(sx - r, sy);
      ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawStar(52, 13, 5.2);
    drawStar(13, 18, 3.6);
  }

  ctx.restore();
}

export function getPokemonCanvas(slug: string, isShiny = false): HTMLCanvasElement {
  const key = `pk80_${slug}_${isShiny ? 's' : 'n'}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const species = SPECIES_BY_SLUG[slug] ?? SPECIES_BY_SLUG.bulbasaur;
  const [canvas, ctx] = makeOffscreen(SPRITE_SIZE, SPRITE_SIZE);
  paintPokemon(ctx, species, isShiny);
  canvasCache.set(key, canvas);
  return canvas;
}

export function getPokemonDataUrl(slug: string, isShiny = false): string {
  const key = `pk80_${slug}_${isShiny ? 's' : 'n'}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getPokemonCanvas(slug, isShiny).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function getBallCanvas(ball: BallType): HTMLCanvasElement {
  const key = `ball_${ball}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(40, 40);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#1f1c18';

  ctx.fillStyle = '#f8f5ed';
  ctx.beginPath();
  ctx.arc(20, 20, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(20, 20, 15, Math.PI, 0);
  ctx.closePath();
  ctx.clip();

  if (ball === 'pokeball') {
    ctx.fillStyle = '#dc3830';
    ctx.fillRect(0, 0, 40, 20);
  } else if (ball === 'greatball') {
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, 40, 20);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(6, 12);
    ctx.lineTo(13, 6);
    ctx.lineTo(16, 16);
    ctx.lineTo(9, 19);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, 12);
    ctx.lineTo(27, 6);
    ctx.lineTo(24, 16);
    ctx.lineTo(31, 19);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#24272c';
    ctx.fillRect(0, 0, 40, 20);
    ctx.fillStyle = '#f5c518';
    ctx.fillRect(9, 5, 5, 15);
    ctx.fillRect(26, 5, 5, 15);
    ctx.fillRect(9, 5, 22, 4);
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(14, 12, 4.5, 2.5, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(20, 20, 15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1f1c18';
  ctx.fillRect(5, 18, 30, 4.2);

  ctx.fillStyle = '#f8f5ed';
  ctx.beginPath();
  ctx.arc(20, 20, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ball === 'ultraball' ? '#fef08a' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(20, 20, 2.4, 0, Math.PI * 2);
  ctx.fill();

  canvasCache.set(key, c);
  return c;
}

export function getBallDataUrl(ball: BallType): string {
  const key = `ball_${ball}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getBallCanvas(ball).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function drawTrainer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  walkPhase: number,
  facingX: number,
  isMoving: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const bob = isMoving ? Math.abs(Math.sin(walkPhase * 8)) * 3.5 : Math.sin(walkPhase * 2) * 1;
  const legSwing = isMoving ? Math.sin(walkPhase * 8) * 4.2 : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const flip = facingX < -0.1 ? -1 : 1;
  ctx.scale(flip, 1);
  ctx.translate(0, -bob);
  ctx.strokeStyle = '#1f1c18';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';

  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, -7, -14 + legSwing * 0.5, 6, 14, 2.5);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 1, -14 - legSwing * 0.5, 6, 14, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(-4, -1 + legSwing * 0.5, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(4, -1 - legSwing * 0.5, 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d97706';
  drawRoundedRect(ctx, -13, -31, 8, 15, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  drawRoundedRect(ctx, -9, -32, 18, 19, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8f5ed';
  ctx.fillRect(-3.5, -31, 7, 17);

  ctx.fillStyle = '#f8d5b8';
  ctx.beginPath();
  ctx.arc(-10, -21 - legSwing * 0.4, 3.2, 0, Math.PI * 2);
  ctx.arc(10, -21 + legSwing * 0.4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8d5b8';
  ctx.beginPath();
  ctx.arc(0, -40, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(3.5, -39, 1.5, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(-2.5, -39, 1.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(-2, -43, 10, Math.PI * 0.9, Math.PI * 1.9);
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, -43, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f5ed';
  ctx.beginPath();
  ctx.arc(2, -44, 5.5, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.ellipse(6, -42, 8.5, 3, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function getPokeGoldCoinCanvas(): HTMLCanvasElement {
  const key = 'coin_pokegold';
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(28, 28);
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 2.2;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(14, 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(14, 14, 6.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a16207';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₽', 14, 14.5);

  canvasCache.set(key, c);
  return c;
}

export function getPokeGoldDataUrl(): string {
  const key = 'coin_pokegold';
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getPokeGoldCoinCanvas().toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

function drawSprayPotion(
  ctx: CanvasRenderingContext2D,
  bodyColor: string,
  bodyDark: string,
  bandColor: string,
  nozzleColor: string
): void {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Subtle drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(24, 42, 11, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trigger handle
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(27, 13);
  ctx.lineTo(34, 16);
  ctx.lineTo(32, 20);
  ctx.lineTo(26, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spray nozzle head
  ctx.fillStyle = nozzleColor;
  drawRoundedRect(ctx, 13, 8, 17, 7, 3);
  ctx.fill();
  ctx.stroke();
  // Tip dot
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 10, 3, 3);

  // Neck
  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, 19, 14, 10, 5, 2);
  ctx.fill();
  ctx.stroke();

  // Bottle body
  const grad = ctx.createLinearGradient(12, 19, 36, 40);
  grad.addColorStop(0, bodyColor);
  grad.addColorStop(1, bodyDark);
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, 13, 18, 22, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Center label band
  ctx.fillStyle = bandColor;
  ctx.fillRect(15, 25, 18, 8);
  ctx.strokeStyle = 'rgba(15,23,42,0.35)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(15, 25, 18, 8);

  // Cross emblem on label
  ctx.fillStyle = bodyDark;
  ctx.fillRect(22.5, 26.5, 3, 5);
  ctx.fillRect(21.5, 27.5, 5, 3);

  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  drawRoundedRect(ctx, 16, 20, 4, 16, 2);
  ctx.fill();

  ctx.restore();
}

export function getItemCanvas(itemId: GameItemIconId): HTMLCanvasElement {
  const key = `item_${itemId}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(48, 48);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (itemId === 'potion') {
    drawSprayPotion(ctx, '#a855f7', '#6d28d9', '#fde047', '#c084fc');
  } else if (itemId === 'super_potion') {
    drawSprayPotion(ctx, '#f97316', '#c2410c', '#fef3c7', '#fb7185');
  } else if (itemId === 'hyper_potion') {
    drawSprayPotion(ctx, '#ec4899', '#9d174d', '#fef08a', '#f472b6');
  } else if (itemId === 'max_potion') {
    drawSprayPotion(ctx, '#3b82f6', '#1d4ed8', '#e0f2fe', '#38bdf8');
  } else if (itemId === 'full_heal') {
    // Classic bright yellow aerosol cure bottle
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(24, 42, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 18, 8, 12, 7, 3);
    ctx.fill();
    ctx.stroke();

    const grad = ctx.createLinearGradient(14, 14, 34, 40);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, 14, 14, 20, 26, 7);
    ctx.fill();
    ctx.stroke();

    // Emerald cross badge
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(24, 27, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(22, 22.5, 4, 9);
    ctx.fillRect(19.5, 25, 9, 4);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    drawRoundedRect(ctx, 16.5, 17, 3.5, 18, 2);
    ctx.fill();
  } else if (itemId === 'revive') {
    // Iconic golden faceted star crystal (Revive)
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(24, 42, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer glow
    const glow = ctx.createRadialGradient(24, 24, 3, 24, 24, 20);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(24, 24, 20, 0, Math.PI * 2);
    ctx.fill();

    const drawDiamondStar = (rOuter: number, rInner: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        const px = 24 + Math.cos(ang) * r;
        const py = 23 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const crystalGrad = ctx.createLinearGradient(10, 8, 38, 38);
    crystalGrad.addColorStop(0, '#fef08a');
    crystalGrad.addColorStop(0.5, '#facc15');
    crystalGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = crystalGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.2;
    drawDiamondStar(16, 7.5);
    ctx.fill();
    ctx.stroke();

    // Inner bright crystal facet
    ctx.fillStyle = '#fefce8';
    drawDiamondStar(8.5, 4);
    ctx.fill();
  } else if (itemId === 'ability_capsule') {
    // Classic blue/white two-tone capsule
    ctx.save();
    ctx.translate(24, 24);
    ctx.rotate(-0.55);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;

    // Left blue half
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-16, -9, 16, 18, [9, 0, 0, 9]);
    ctx.fill();
    ctx.stroke();

    // Right silver/white half
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(0, -9, 16, 18, [0, 9, 9, 0]);
    ctx.fill();
    ctx.stroke();

    // Center gold ring
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-2, -9, 4, 18);
    ctx.strokeRect(-2, -9, 4, 18);

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    drawRoundedRect(ctx, -12, -6, 22, 3.5, 2);
    ctx.fill();
    ctx.restore();
  } else if (itemId === 'ability_patch') {
    // Sleek cyber-tech DNA Patch Cartridge (clearly distinct from Revive's golden star crystal)
    // Soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(24, 42, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Metallic connector pins at bottom
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    for (const px of [15, 22, 29]) {
      drawRoundedRect(ctx, px, 35, 4, 6, 1);
      ctx.fill();
      ctx.stroke();
    }

    // Outer metallic silver/slate cartridge body with chamfered top-right notch
    const bodyGrad = ctx.createLinearGradient(8, 7, 40, 38);
    bodyGrad.addColorStop(0, '#312e81');
    bodyGrad.addColorStop(0.55, '#1e1b4b');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.beginPath();
    ctx.moveTo(11, 8);
    ctx.lineTo(32, 8);
    ctx.lineTo(39, 15);
    ctx.lineTo(39, 34);
    ctx.quadraticCurveTo(39, 37, 36, 37);
    ctx.lineTo(12, 37);
    ctx.quadraticCurveTo(9, 37, 9, 34);
    ctx.lineTo(9, 11);
    ctx.quadraticCurveTo(9, 8, 11, 8);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Top-left cyan status LED
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(14, 13, 2, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark glass display window
    ctx.fillStyle = '#090d1a';
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, 13, 17, 22, 16, 3);
    ctx.fill();
    ctx.stroke();

    // Intertwined Cyan + Magenta DNA Helix inside display window
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(15, 21);
    ctx.bezierCurveTo(19, 19, 21, 31, 24, 29);
    ctx.bezierCurveTo(27, 27, 29, 19, 33, 21);
    ctx.stroke();

    ctx.strokeStyle = '#f472b6';
    ctx.beginPath();
    ctx.moveTo(15, 29);
    ctx.bezierCurveTo(19, 31, 21, 19, 24, 21);
    ctx.bezierCurveTo(27, 23, 29, 31, 33, 29);
    ctx.stroke();

    // DNA rungs
    ctx.strokeStyle = 'rgba(248,250,252,0.75)';
    ctx.lineWidth = 1.1;
    for (const rx of [18, 24, 30]) {
      ctx.beginPath();
      ctx.moveTo(rx, 22.5);
      ctx.lineTo(rx, 27.5);
      ctx.stroke();
    }
  } else if (itemId === 'badge_case') {
    // Ornate Sinnoh Emerald & Gold hinged Badge Case
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(24, 41, 16, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const caseGrad = ctx.createLinearGradient(6, 10, 42, 38);
    caseGrad.addColorStop(0, '#10b981');
    caseGrad.addColorStop(0.5, '#065f46');
    caseGrad.addColorStop(1, '#022c22');
    ctx.fillStyle = caseGrad;
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, 7, 11, 34, 26, 5);
    ctx.fill();
    ctx.stroke();

    // Velvet interior divider line
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 22);
    ctx.lineTo(40, 22);
    ctx.stroke();

    // Gold Pokéball clasp center
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 19, 18, 10, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(24, 22, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Tiny gleaming star accents
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(12, 15, 3, 3);
    ctx.fillRect(33, 28, 3, 3);
  } else {
    // Evolution Stones + Link Stone (distinct faceted gemstones!)
    const stonePalette: Record<
      EvolutionStoneId,
      { light: string; mid: string; dark: string; core: string }
    > = {
      thunder_stone: { light: '#fef08a', mid: '#facc15', dark: '#854d0e', core: '#166534' },
      water_stone: { light: '#bae6fd', mid: '#0ea5e9', dark: '#0c4a6e', core: '#e0f2fe' },
      fire_stone: { light: '#fed7aa', mid: '#f97316', dark: '#9a3412', core: '#fef08a' },
      leaf_stone: { light: '#bbf7d0', mid: '#22c55e', dark: '#14532d', core: '#dcfce7' },
      moon_stone: { light: '#e2e8f0', mid: '#64748b', dark: '#1e293b', core: '#f8fafc' },
      shiny_stone: { light: '#fef9c3', mid: '#fde047', dark: '#a16207', core: '#ffffff' },
      dusk_stone: { light: '#c084fc', mid: '#581c87', dark: '#1e1b4b', core: '#f43f5e' },
      ice_stone: { light: '#cffafe', mid: '#22d3ee', dark: '#155e75', core: '#ffffff' },
      link_stone: { light: '#a5b4fc', mid: '#6366f1', dark: '#312e81', core: '#2dd4bf' },
    };
    const pal = stonePalette[itemId as EvolutionStoneId] ?? stonePalette.thunder_stone;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 41, 12, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Faceted oval stone body
    const g = ctx.createRadialGradient(19, 17, 3, 24, 24, 18);
    g.addColorStop(0, pal.light);
    g.addColorStop(0.55, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(24, 7);
    ctx.lineTo(36, 15);
    ctx.lineTo(37, 31);
    ctx.lineTo(24, 40);
    ctx.lineTo(11, 31);
    ctx.lineTo(12, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner elemental emblem
    ctx.fillStyle = pal.core;
    ctx.strokeStyle = pal.core;
    if (itemId === 'thunder_stone') {
      ctx.beginPath();
      ctx.moveTo(26, 14);
      ctx.lineTo(19, 24);
      ctx.lineTo(24, 24);
      ctx.lineTo(21, 34);
      ctx.lineTo(29, 22);
      ctx.lineTo(24, 22);
      ctx.closePath();
      ctx.fill();
    } else if (itemId === 'link_stone') {
      // Interlocked glowing trade-link rings!
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(20, 24, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(28, 24, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (itemId === 'water_stone') {
      ctx.beginPath();
      ctx.moveTo(24, 15);
      ctx.quadraticCurveTo(31, 24, 24, 32);
      ctx.quadraticCurveTo(17, 24, 24, 15);
      ctx.fill();
    } else if (itemId === 'fire_stone') {
      ctx.beginPath();
      ctx.moveTo(24, 14);
      ctx.quadraticCurveTo(32, 24, 24, 33);
      ctx.quadraticCurveTo(16, 24, 24, 14);
      ctx.fill();
    } else if (itemId === 'leaf_stone') {
      ctx.beginPath();
      ctx.ellipse(24, 24, 5, 9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'moon_stone') {
      ctx.beginPath();
      ctx.arc(23, 24, 7, 0.5, Math.PI * 1.65);
      ctx.arc(27, 22, 6, Math.PI * 1.5, 0.65, true);
      ctx.fill();
    } else {
      // Radiant star core (shiny / dusk / ice)
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 8 : 3;
        const px = 24 + Math.cos(ang) * r;
        const py = 24 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Specular glint
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(18, 15, 3.2, 1.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  canvasCache.set(key, c);
  return c;
}

export function getItemDataUrl(itemId: GameItemIconId): string {
  const key = `item_${itemId}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getItemCanvas(itemId).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function getBadgeCanvas(badgeId: string): HTMLCanvasElement {
  const key = `badge_${badgeId}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(48, 48);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (badgeId === 'coal_badge') {
    // Sinnoh Coal Badge: bold hexagonal faceted charcoal & amber ore crest
    const g = ctx.createLinearGradient(10, 8, 38, 40);
    g.addColorStop(0, '#94a3b8');
    g.addColorStop(0.45, '#475569');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(24, 6);
    ctx.lineTo(39, 15);
    ctx.lineTo(36, 35);
    ctx.lineTo(24, 42);
    ctx.lineTo(12, 35);
    ctx.lineTo(9, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing amber crystal core
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(24, 13);
    ctx.lineTo(32, 23);
    ctx.lineTo(24, 34);
    ctx.lineTo(16, 23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(24, 16);
    ctx.lineTo(27, 23);
    ctx.lineTo(24, 28);
    ctx.lineTo(21, 23);
    ctx.closePath();
    ctx.fill();
  } else if (badgeId === 'forest_badge') {
    // Sinnoh Forest Badge: layered emerald triple-leaf & golden blossom crest
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.2;

    const drawLeaf = (cx: number, cy: number, rx: number, ry: number, rot: number, col: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawLeaf(16, 26, 7.5, 13, -0.55, '#16a34a');
    drawLeaf(32, 26, 7.5, 13, 0.55, '#16a34a');
    drawLeaf(24, 19, 8.5, 14, 0, '#4ade80');

    // Golden stem & flower core
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(24, 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(22.5, 24.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (badgeId === 'cobble_badge') {
    // Sinnoh Cobble Badge (Maylene · Fighting): crimson & silver octagonal martial crest
    const g = ctx.createLinearGradient(8, 8, 40, 40);
    g.addColorStop(0, '#fb7185');
    g.addColorStop(0.5, '#e11d48');
    g.addColorStop(1, '#881337');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(16, 7);
    ctx.lineTo(32, 7);
    ctx.lineTo(41, 16);
    ctx.lineTo(41, 32);
    ctx.lineTo(32, 41);
    ctx.lineTo(16, 41);
    ctx.lineTo(7, 32);
    ctx.lineTo(7, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(24, 13);
    ctx.lineTo(34, 24);
    ctx.lineTo(24, 35);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(24, 24, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (badgeId === 'fen_badge') {
    // Sinnoh Fen Badge (Crasher Wake · Water): triple-wave sapphire droplet crest
    const g = ctx.createLinearGradient(12, 6, 36, 42);
    g.addColorStop(0, '#7dd3fc');
    g.addColorStop(0.5, '#0284c7');
    g.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(24, 5);
    ctx.bezierCurveTo(38, 18, 41, 32, 24, 42);
    ctx.bezierCurveTo(7, 32, 10, 18, 24, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(15, 27);
    ctx.quadraticCurveTo(20, 22, 24, 27);
    ctx.quadraticCurveTo(28, 32, 33, 27);
    ctx.stroke();
  } else if (badgeId === 'relic_badge') {
    // Sinnoh Relic Badge (Fantina · Ghost): royal amethyst hourglass/orb medallion
    const g = ctx.createLinearGradient(10, 6, 38, 42);
    g.addColorStop(0, '#d8b4fe');
    g.addColorStop(0.5, '#7c3aed');
    g.addColorStop(1, '#3b0764');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(24, 16, 10, 0, Math.PI * 2);
    ctx.arc(24, 32, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(24, 24, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#581c87';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (badgeId === 'mine_badge') {
    // Sinnoh Mine Badge (Byron · Steel): heavy brushed steel shield with gold pickaxe core
    const g = ctx.createLinearGradient(8, 8, 40, 40);
    g.addColorStop(0, '#e2e8f0');
    g.addColorStop(0.5, '#64748b');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(10, 9);
    ctx.lineTo(38, 9);
    ctx.lineTo(36, 30);
    ctx.lineTo(24, 42);
    ctx.lineTo(12, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(21.5, 14, 5, 18);
    ctx.fillRect(14, 17, 20, 4.5);
  } else if (badgeId === 'icicle_badge') {
    // Sinnoh Icicle Badge (Candice · Ice): crystalline 6-point glacier snowflake gem
    const g = ctx.createLinearGradient(8, 6, 40, 42);
    g.addColorStop(0, '#ecfeff');
    g.addColorStop(0.5, '#67e8f9');
    g.addColorStop(1, '#0284c7');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const rOuter = 18;
      const rInner = 8.5;
      const ax = 24 + Math.cos(a) * rOuter;
      const ay = 24 + Math.sin(a) * rOuter;
      const bx = 24 + Math.cos(a + Math.PI / 6) * rInner;
      const by = 24 + Math.sin(a + Math.PI / 6) * rInner;
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(24, 24, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (badgeId === 'beacon_badge') {
    // Sinnoh Beacon Badge (Volkner · Electric): radiant golden sunburst & lightning beacon!
    const g = ctx.createRadialGradient(24, 24, 3, 24, 24, 19);
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.55, '#facc15');
    g.addColorStop(1, '#ca8a04');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const ax = 24 + Math.cos(a) * 19;
      const ay = 24 + Math.sin(a) * 19;
      const bx = 24 + Math.cos(a + Math.PI / 8) * 10;
      const by = 24 + Math.sin(a + Math.PI / 8) * 10;
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lightning bolt center
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(26, 13);
    ctx.lineTo(18, 25);
    ctx.lineTo(24, 25);
    ctx.lineTo(22, 35);
    ctx.lineTo(30, 23);
    ctx.lineTo(24, 23);
    ctx.closePath();
    ctx.fill();
  } else if (badgeId === 'champion_trophy') {
    // Sinnoh Champion Trophy (Cynthia · Pokémon League): golden crown & jewel chalice
    const g = ctx.createLinearGradient(10, 6, 38, 42);
    g.addColorStop(0, '#fef9c3');
    g.addColorStop(0.5, '#facc15');
    g.addColorStop(1, '#a16207');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.2;
    // Crown / Chalice body
    ctx.beginPath();
    ctx.moveTo(9, 15);
    ctx.lineTo(15, 24);
    ctx.lineTo(24, 9);
    ctx.lineTo(33, 24);
    ctx.lineTo(39, 15);
    ctx.lineTo(35, 34);
    ctx.lineTo(13, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Base pedestal
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(14, 34, 20, 6);
    ctx.strokeRect(14, 34, 20, 6);
    // Center royal gem
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(24, 24, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    // Generic gleaming crest for future region badges
    const colorMap: Record<string, [string, string]> = {
      boulder_badge: ['#94a3b8', '#475569'],
      cascade_badge: ['#38bdf8', '#0284c7'],
      thunder_badge: ['#fde047', '#ca8a04'],
      zephyr_badge: ['#7dd3fc', '#0369a1'],
      hive_badge: ['#a3e635', '#4d7c0f'],
    };
    const [c1, c2] = colorMap[badgeId] ?? ['#fde047', '#a16207'];
    const g = ctx.createLinearGradient(10, 10, 38, 38);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(24, 7);
    ctx.lineTo(38, 17);
    ctx.lineTo(33, 37);
    ctx.lineTo(24, 42);
    ctx.lineTo(15, 37);
    ctx.lineTo(10, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(24, 22, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  canvasCache.set(key, c);
  return c;
}

export function getBadgeDataUrl(badgeId: string): string {
  const key = `badge_${badgeId}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getBadgeCanvas(badgeId).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function getLeaderCanvas(leaderId: string): HTMLCanvasElement {
  const key = `leader_${leaderId}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(64, 64);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Circular portrait medallion background
  const bg = ctx.createRadialGradient(32, 24, 6, 32, 32, 30);
  if (leaderId === 'gym_roark') {
    bg.addColorStop(0, '#78350f');
    bg.addColorStop(1, '#292524');
  } else if (leaderId === 'gym_gardenia') {
    bg.addColorStop(0, '#166534');
    bg.addColorStop(1, '#052e16');
  } else if (leaderId === 'gym_maylene') {
    bg.addColorStop(0, '#9f1239');
    bg.addColorStop(1, '#3b0724');
  } else if (leaderId === 'gym_wake') {
    bg.addColorStop(0, '#0369a1');
    bg.addColorStop(1, '#082f49');
  } else if (leaderId === 'gym_fantina') {
    bg.addColorStop(0, '#6b21a8');
    bg.addColorStop(1, '#2e1065');
  } else if (leaderId === 'gym_byron') {
    bg.addColorStop(0, '#475569');
    bg.addColorStop(1, '#0f172a');
  } else if (leaderId === 'gym_candice') {
    bg.addColorStop(0, '#0e7490');
    bg.addColorStop(1, '#083344');
  } else if (leaderId === 'gym_volkner') {
    bg.addColorStop(0, '#a16207');
    bg.addColorStop(1, '#1e293b');
  } else if (leaderId === 'champion_cynthia') {
    bg.addColorStop(0, '#ca8a04');
    bg.addColorStop(0.55, '#3b0764');
    bg.addColorStop(1, '#09090b');
  } else {
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(32, 32, 29, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.clip();

  if (leaderId === 'gym_roark') {
    // Roark — Oreburgh Rock Gym Leader (red hard hat + glasses + miner jacket)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 13, 44, 38, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(26, 44, 12, 20);
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(28, 39, 8, 8);
    ctx.beginPath();
    ctx.arc(32, 31, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(19, 25, 4, 8);
    ctx.fillRect(41, 25, 4, 8);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(23, 28, 7, 5);
    ctx.strokeRect(23, 28, 7, 5);
    ctx.fillRect(34, 28, 7, 5);
    ctx.strokeRect(34, 28, 7, 5);
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.lineTo(34, 30);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(26, 29.5, 2.2, 2.5);
    ctx.fillRect(36, 29.5, 2.2, 2.5);
    ctx.beginPath();
    ctx.arc(32, 36, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(32, 23, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, 16, 21, 32, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(32, 17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (leaderId === 'gym_gardenia') {
    // Gardenia — Eterna Grass Gym Leader (short chestnut bob + green leaf cape)
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 12, 43, 40, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(25, 43);
    ctx.lineTo(39, 43);
    ctx.lineTo(32, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(32, 28, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde2c4';
    ctx.fillRect(28, 38, 8, 7);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(32, 30, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(32, 24, 13, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(42, 28);
    ctx.lineTo(37, 23);
    ctx.lineTo(32, 27);
    ctx.lineTo(27, 23);
    ctx.lineTo(22, 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(27.5, 31, 2.2, 0, Math.PI * 2);
    ctx.arc(36.5, 31, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(26.5, 29.8, 1.1, 1.1);
    ctx.fillRect(35.5, 29.8, 1.1, 1.1);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(32, 35, 3.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(41, 21, 4.5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (leaderId === 'gym_maylene') {
    // Maylene — Veilstone Fighting Gym Leader (pink pigtails + white headband + martial gi)
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 13, 44, 38, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#be123c';
    ctx.beginPath();
    ctx.moveTo(25, 44);
    ctx.lineTo(39, 44);
    ctx.lineTo(32, 54);
    ctx.closePath();
    ctx.fill();
    // Side pink pigtails
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(16, 30, 6.5, 0, Math.PI * 2);
    ctx.arc(48, 30, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Face
    ctx.fillStyle = '#fde2c4';
    ctx.fillRect(28, 38, 8, 7);
    ctx.beginPath();
    ctx.arc(32, 30, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pink bangs + white martial arts headband
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(32, 24, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(20, 21, 24, 4);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(27.5, 31, 2.2, 0, Math.PI * 2);
    ctx.arc(36.5, 31, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(32, 35, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (leaderId === 'gym_wake') {
    // Crasher Wake — Pastoria Water Gym Leader (iconic blue luchador mask + white mustache + cape!)
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 10, 42, 44, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(24, 42, 16, 6);
    // Broad face with blue wrestling mask!
    ctx.fillStyle = '#f5cba7';
    ctx.beginPath();
    ctx.arc(32, 29, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.arc(32, 27, 13.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    // Yellow mask crest & goggles
    ctx.fillStyle = '#facc15';
    ctx.fillRect(29, 14, 6, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(26.5, 27, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(37.5, 27, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Big heroic white mustache!
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(26, 35, 6, 2.8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(38, 35, 6, 2.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (leaderId === 'gym_fantina') {
    // Fantina — Hearthome Ghost Gym Leader (dramatic purple sculpted buns + ballgown + yellow X brooch)
    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 11, 43, 42, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(27, 47);
    ctx.lineTo(37, 55);
    ctx.moveTo(37, 47);
    ctx.lineTo(27, 55);
    ctx.stroke();
    // Iconic 4-bulb royal violet hair!
    ctx.fillStyle = '#7e22ce';
    for (const [hx, hy, hr] of [[18, 22, 8], [46, 22, 8], [24, 14, 7], [40, 14, 7]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.arc(32, 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#6b21a8';
    ctx.beginPath();
    ctx.arc(27.5, 30, 2.3, 0, Math.PI * 2);
    ctx.arc(36.5, 30, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#db2777';
    ctx.beginPath();
    ctx.ellipse(32, 35.5, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (leaderId === 'gym_byron') {
    // Byron — Canalave Steel Gym Leader (black & white cape + beard + rugged grey-brown hair)
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 10, 42, 44, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(25, 42, 14, 22);
    ctx.fillStyle = '#f5cba7';
    ctx.beginPath();
    ctx.arc(32, 29, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rugged swept dark hair
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(32, 22, 13.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    // Strong beard & brow
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(32, 34, 9.5, 0.15, Math.PI - 0.15);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(25, 27, 3.5, 2.6);
    ctx.fillRect(35.5, 27, 3.5, 2.6);
  } else if (leaderId === 'gym_candice') {
    // Candice — Snowpoint Ice Gym Leader (twin dark braids + white sweater + ice scarf)
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 13, 44, 38, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 42, 24, 6);
    // Dark indigo twin braids
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(14, 26, 6, 20, 3);
    ctx.roundRect(44, 26, 6, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.arc(32, 30, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(32, 23, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Yellow hairclips!
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, 23, 4, 2.5);
    ctx.fillRect(38, 23, 4, 2.5);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(27.5, 31, 2.2, 0, Math.PI * 2);
    ctx.arc(36.5, 31, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(32, 35, 3.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (leaderId === 'gym_volkner') {
    // Volkner — Sunyshore Electric Gym Leader (spiky blond hair + dark blue jacket with yellow collar!)
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 12, 43, 40, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(22, 43);
    ctx.lineTo(32, 54);
    ctx.lineTo(42, 43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde2c4';
    ctx.beginPath();
    ctx.arc(32, 31, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Iconic spiky golden blond hair!
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 28);
    ctx.lineTo(15, 16);
    ctx.lineTo(24, 19);
    ctx.lineTo(28, 10);
    ctx.lineTo(35, 18);
    ctx.lineTo(44, 12);
    ctx.lineTo(43, 21);
    ctx.lineTo(49, 25);
    ctx.lineTo(42, 28);
    ctx.lineTo(32, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cool blue eyes
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(25.5, 30, 3.2, 2.4);
    ctx.fillRect(35.3, 30, 3.2, 2.4);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(29, 36.5);
    ctx.lineTo(35, 36);
    ctx.stroke();
  } else if (leaderId === 'champion_cynthia') {
    // Champion Cynthia — Flowing golden blond hair, iconic black coat with fur collar & yellow/black hair ornaments
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(12, 18, 40, 44, 14);
    ctx.fill();
    // Black fur-trimmed Champion coat
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, 13, 44, 38, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#71717a';
    ctx.fillRect(22, 42, 20, 6);
    // Face
    ctx.fillStyle = '#fde2c4';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(32, 30, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sweeping golden bangs covering left eye
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(32, 24, 13, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(44, 35);
    ctx.lineTo(38, 25);
    ctx.lineTo(27, 34);
    ctx.lineTo(20, 27);
    ctx.closePath();
    ctx.fill();
    // Iconic black & gold teardrop hair ornaments!
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(19, 25, 3.6, 0, Math.PI * 2);
    ctx.arc(45, 25, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Calm grey-silver Champion eye
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(36.2, 30.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(32.5, 35.5, 3, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    // Classic silhouette portrait for upcoming Gym Leaders
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(32, 26, 10, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, 16, 40, 32, 22, 10);
    ctx.fill();
  }
  ctx.restore();

  // Golden outer ring
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(32, 32, 29, 0, Math.PI * 2);
  ctx.stroke();

  canvasCache.set(key, c);
  return c;
}

export function getLeaderDataUrl(leaderId: string): string {
  const key = `leader_${leaderId}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getLeaderCanvas(leaderId).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function getTmDiscCanvas(type: PokemonType, isHm = false): HTMLCanvasElement {
  const key = `tm_disc_${type}_${isHm ? 'hm' : 'tm'}`;
  const cached = canvasCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeOffscreen(64, 64);
  const baseColor = TYPE_COLORS[type] ?? '#94a3b8';

  // Soft disc drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(32, 57, 19, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer metallic disc body
  const discGrad = ctx.createRadialGradient(24, 20, 4, 32, 30, 26);
  discGrad.addColorStop(0, '#ffffff');
  discGrad.addColorStop(0.28, baseColor);
  discGrad.addColorStop(0.85, shiftHex(baseColor, -38));
  discGrad.addColorStop(1, '#0f172a');

  ctx.beginPath();
  ctx.arc(32, 30, 23, 0, Math.PI * 2);
  ctx.fillStyle = discGrad;
  ctx.fill();
  ctx.strokeStyle = isHm ? '#fde047' : '#e2e8f0';
  ctx.lineWidth = isHm ? 2.6 : 2.0;
  ctx.stroke();

  // Iridescent specular light wedge
  ctx.save();
  ctx.beginPath();
  ctx.arc(32, 30, 21, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(32, 30);
  ctx.lineTo(10, 12);
  ctx.lineTo(26, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(32, 30);
  ctx.lineTo(54, 48);
  ctx.lineTo(38, 56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Data groove ring
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(32, 30, 15, 0, Math.PI * 2);
  ctx.stroke();

  // Inner metallic hub ring
  ctx.fillStyle = isHm ? '#fef08a' : '#cbd5e1';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(32, 30, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Center spindle hole
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(32, 30, 4.2, 0, Math.PI * 2);
  ctx.fill();

  canvasCache.set(key, c);
  return c;
}

export function getTmDiscDataUrl(type: PokemonType, isHm = false): string {
  const key = `tm_disc_${type}_${isHm ? 'hm' : 'tm'}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const url = getTmDiscCanvas(type, isHm).toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}
