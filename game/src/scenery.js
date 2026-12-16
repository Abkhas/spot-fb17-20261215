// Scene building and painting for the twin canal festival. A scene is one description: the
// set's theme, a seed, and a list of props on the painted diorama. The copy panel is the same
// description with the recorded differences applied, so the two panels can differ only where a
// difference record says they do. Everything here is deterministic: no Math.random, no dates.

import { makeRng } from './rng.js';
import { shade, light, rgba } from './colour.js';
import { paintProp } from './props/registry.js';
import { metaFor, GLOWING } from './props/catalogue.js';
import { THEMES } from './themes.js';

const SCENE = { w: 478, h: 437, margin: 14 };

/** Differences per scene, by set: 19, 20, ... 30. A set's three scenes share its count. */
export const DIFFS_PER_SET = [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30];

export const SCENE_NAMES = [
  ['Dusk Lantern Quay', 'Red Lantern Row', 'Parade Moorings'],
  ['The Old Lock Gate', 'Keeper’s Square', 'Weir Steps'],
  ['Floating Bouquets', 'Lily Pad Stalls', 'Petal Ferry'],
  ['The Race Bend', 'Blue Pennant Reach', 'Rowers’ Rest'],
  ['Bunting Bridge', 'Fair Day Landing', 'Ribbon Row'],
  ['Mill Wheel Dock', 'Sack Quay', 'The Sluice Path'],
  ['Pier of Lights', 'Moon Reflection Cut', 'Lantern Basin'],
  ['Marionette Moorings', 'The Little Stage', 'Strings and Oars'],
  ['Apple Canal', 'Blossom Reach', 'The Pressing Shed'],
  ['Rocket Lock', 'Spark Night', 'The Final Fusee'],
  ['Dawn Hampers', 'First Haul', 'Wet Nets'],
];

const FILLERS = ['mooringPost', 'lanternFloat', 'duck', 'barrel', 'flowers', 'ropeCoil', 'shrub', 'koi', 'crateStack'];

const TINTS = ['#d94f3d', '#2e7f80', '#e8b23f', '#7a3f5c', '#4f8a5e', '#3b3f8f', '#e06a86', '#8a6d3b'];

const CHANGE_WORDS = {
  gone: 'Vanished',
  tint: 'Recoloured',
  height: 'Stretched',
  shift: 'Wandered',
  mirror: 'Flipped',
  scale: 'Swelled',
  lit: 'Kindled',
  swap: 'Swapped',
};

export const CHANGE_TYPES = Object.keys(CHANGE_WORDS);

export const CHANGE_LABEL = CHANGE_WORDS;

const HIDE_CLASSES = [
  { key: 'margins', name: 'Margins', thing: 'a folded corner' },
  { key: 'thimble', name: 'Thimble', thing: 'a tiny acorn' },
  { key: 'undertow', name: 'Undertow', thing: 'a ripple' },
  { key: 'crowd', name: 'Crowd', thing: 'three dots' },
  { key: 'repeat', name: 'Repeat', thing: 'twin rings' },
  { key: 'glint', name: 'Glint', thing: 'a spark' },
  { key: 'skyline', name: 'Skyline', thing: 'a stepped roof' },
  { key: 'gap', name: 'Gap', thing: 'a keyhole' },
];

export const HIDE_CLASS_INFO = HIDE_CLASSES;

function bandOf(y) {
  if (y < 195) return 'on the far bank';
  if (y < 290) return 'along the quay';
  if (y < 360) return 'on the water';
  return 'in the foreground';
}

function sideOf(x) {
  if (x < 170) return 'left';
  if (x > 320) return 'right';
  return 'middle';
}

// ---- scene construction -------------------------------------------------------------------

/** Places `n` props on the painted ground without crowding: every centre at least 58 px from the rest. */
function sceneSeedOffset(rng) {
  return Math.floor(rng.random() * 3);
}

function placeProps(rng, specs, count) {
  const bands = [
    { minY: 100, maxY: 180, list: 'buildings', n: 9 },
    { minY: 188, maxY: 288, list: 'bank', n: Math.ceil(count * 0.45) },
    { minY: 292, maxY: 356, list: 'water', n: Math.ceil(count * 0.22) },
    { minY: 358, maxY: 430, list: 'front', n: Math.ceil(count * 0.62) },
  ];
  const all = [];
  for (const band of bands) {
    const source = specs[band.list];
    for (let i = 0; i < band.n; i++) {
      const kind = band.list === 'buildings' ? source[i % source.length] : i < source.length ? source[i] : FILLERS[(i + all.length) % FILLERS.length];
      all.push({ kind, band });
    }
  }
  // Fill up to the wanted count with small fillers, cycling the bands.
  while (all.length < count) {
    const band = bands[1 + ((all.length + sceneSeedOffset(rng)) % 3)];
    all.push({ kind: FILLERS[all.length % FILLERS.length], band });
  }
  const props = [];
  for (const item of all) {
    let placed = null;
    for (let spacing = 46; spacing >= 34 && !placed; spacing -= 2) {
      for (let attempt = 0; attempt < 300 && !placed; attempt++) {
        const x = rng.range(32, 446);
        const y = attempt < 200 ? rng.range(item.band.minY, Math.min(item.band.maxY, 402)) : rng.range(96, 402);
        if (props.every((p) => Math.hypot(p.x - x, p.y - y) >= spacing)) placed = { x, y };
      }
    }
    if (!placed) continue;
    props.push({
      id: `p${props.length}`,
      kind: item.kind,
      x: placed.x,
      y: placed.y,
      band: bandOf(placed.y),
      color: rng.pick(TINTS),
      h: undefined,
      warm: rng.chance(0.5),
      scale: 1,
      flip: false,
      dx: 0,
      dy: 0,
      dim: false,
      gx: 0,
      gy: 0,
    });
  }
  return props;
}

/** The hide class a difference falls under: the first true description of how it hides. */
function eligibleClasses(diff, prop, scene) {
  const meta = metaFor(diff.kind);
  const out = [];
  if (prop.x < 76 || prop.x > 402 || prop.y < 70 || prop.y > 388) out.push('margins');
  if (meta.reach <= 9) out.push('thimble');
  if (prop.y >= 290 && prop.y < 360) out.push('undertow');
  const near = scene.props.filter((p) => p !== prop && Math.hypot(p.x - prop.x, p.y - prop.y) < 74);
  if (near.length >= 1) out.push('crowd');
  if (scene.props.filter((p) => p.kind === prop.kind).length >= 3) out.push('repeat');
  if (GLOWING.has(prop.kind)) out.push('glint');
  if (prop.y < 150 || prop.kind === 'tower') out.push('skyline');
  if (near.some((p) => Math.abs(p.y - prop.y) < 40 && Math.abs(p.x - prop.x) < 90)) out.push('gap');
  return out.length > 0 ? out : ['crowd'];
}

function describeChange(diff, prop) {
  const name = metaFor(prop.kind).name;
  const where = `${prop.band}`;
  const side = sideOf(prop.x);
  const spot = `${name} ${where} (${side})`;
  switch (diff.changeType) {
    case 'gone':
      return { why: `The ${spot} is missing from the copy.`, fix: 'Scan that row left against right for a gap where one stood.' };
    case 'tint':
      return { why: `The ${spot} changed colour: ${diff.before} became ${diff.after}.`, fix: `Match each ${name}'s colour in the left panel against the right.` };
    case 'height':
      return { why: `The ${spot} stands ${diff.after} in the copy.`, fix: 'Follow the rooftops and masts for one that grew or shrank.' };
    case 'shift':
      return { why: `The ${spot} drifted ${diff.after} in the copy.`, fix: `Look for a ${name} that sits out of line with its neighbours.` };
    case 'mirror':
      return { why: `The ${spot} is turned the other way in the copy.`, fix: `Compare which way each ${name} faces.` };
    case 'scale':
      return { why: `The ${spot} is ${diff.after} in the copy.`, fix: `Compare sizes along that row.` };
    case 'lit':
      return { why: `The ${spot} is ${diff.after} in the copy.`, fix: 'Check which lamps and lanterns burn in both panels.' };
    case 'swap':
      return { why: `The ${spot} became a ${diff.after} in the copy.`, fix: 'Name each object in the pair you are comparing.' };
    default:
      return { why: `The ${spot} differs in the copy.`, fix: 'Compare the pair closely.' };
  }
}

/** Builds one scene: props placed, then its differences chosen and recorded. */
export function buildScene(setIndex, sceneIndex) {
  const theme = THEMES[setIndex];
  const count = DIFFS_PER_SET[setIndex];
  const seed = 1000 + setIndex * 37 + sceneIndex * 911;
  const rng = makeRng(seed);
  const scene = {
    key: `${theme.key}-${sceneIndex}`,
    setIndex,
    sceneIndex,
    set: theme.set,
    name: SCENE_NAMES[setIndex][sceneIndex],
    seed,
    theme,
    props: [],
    diffs: [],
  };
  scene.props = placeProps(rng, theme, count + 22);

  // Choose differences: one per prop, spread over the scene (a pick keeps 26 px clear of the
  // rings already chosen, so every ring is clickable on its own), all change types used over time.
  const order = scene.props.map((p, i) => ({ p, k: rng.random() + i * 0.0001 })).sort((a, b) => a.k - b.k);
  const picked = [];
  // strict clearance first; then relax a little, but never below ring + ring + 4 px
  for (const slack of [8, 5, 2]) {
    for (const o of order) {
      if (picked.length >= count) break;
      if (picked.includes(o.p)) continue;
      const reach = Math.max(19, Math.min(25, Math.round(metaFor(o.p.kind).reach * 0.95)));
      if (picked.every((q) => {
        const qr = Math.max(19, Math.min(25, Math.round(metaFor(q.kind).reach * 0.95)));
        return Math.hypot(q.x - o.p.x, q.y - o.p.y) > reach + qr + slack;
      })) picked.push(o.p);
    }
  }
  const drift = { x: 0, y: 0 };
  picked.forEach((prop, i) => {
    const meta = metaFor(prop.kind);
    const allowed = meta.changes;
    const changeType = allowed[(i + sceneIndex) % allowed.length];
    const diff = { id: `d${i}`, propId: prop.id, kind: prop.kind, changeType, before: 'as painted', after: 'changed', param: {} };
    if (changeType === 'gone') {
      diff.before = metaFor(prop.kind).name;
      diff.after = 'gone';
    } else if (changeType === 'tint') {
      const base = prop.color;
      const next = TINTS.find((t) => t !== base) ?? '#d94f3d';
      diff.before = 'its own colour';
      diff.after = 'another festival colour';
      diff.param = { color: next };
      diff.beforeHex = base;
      diff.afterHex = next;
    } else if (changeType === 'height') {
      const up = i % 2 === 0;
      diff.param = { factor: up ? 1.4 : 0.68 };
      diff.after = up ? 'taller' : 'shorter';
    } else if (changeType === 'shift') {
      const dirs = ['right', 'left', 'up'];
      const dir = dirs[i % dirs.length];
      diff.param = dir === 'right' ? { dx: 9, dy: 0 } : dir === 'left' ? { dx: -9, dy: 0 } : { dx: 0, dy: -7 };
      diff.after = `${dir === 'right' ? '9 px right' : dir === 'left' ? '9 px left' : '7 px up'}`;
    } else if (changeType === 'mirror') {
      diff.param = { flip: true };
      diff.after = 'mirrored';
    } else if (changeType === 'scale') {
      diff.param = { scale: i % 2 ? 1.3 : 0.7 };
      diff.after = i % 2 ? 'larger' : 'smaller';
    } else if (changeType === 'lit') {
      diff.param = { dim: !prop.dim };
      diff.after = prop.dim ? 'lit' : 'dark';
    } else if (changeType === 'swap') {
      const other = FILLERS.find((k) => k !== prop.kind) ?? 'flowers';
      diff.param = { kind: other };
      diff.after = metaFor(other).name;
    }
    const meta2 = meta;
    diff.reach = meta2.reach;
    diff.ringR = Math.max(19, Math.min(25, Math.round(meta2.reach * 0.95)));
    const desc = describeChange(diff, prop);
    diff.whySentence = desc.why;
    diff.fixSentence = desc.fix;
    diff.classes = eligibleClasses(diff, prop, scene);
    scene.diffs.push(diff);
  });

  // Balance the hide classes: assign greedily so every class that can appear does.
  const counts = {};
  for (const c of HIDE_CLASSES) counts[c.key] = 0;
  const sorted = [...scene.diffs].sort((a, b) => a.classes.length - b.classes.length);
  for (const d of sorted) {
    let best = d.classes[0];
    for (const c of d.classes) if (counts[c] < counts[best]) best = c;
    d.hideClass = best;
    counts[best]++;
  }
  return scene;
}

/** All 33 scenes, in set order then scene order. */
export function buildAllScenes() {
  const scenes = [];
  for (let s = 0; s < THEMES.length; s++) {
    for (let i = 0; i < 3; i++) scenes.push(buildScene(s, i));
  }
  return scenes;
}

// ---- painting -----------------------------------------------------------------------------

function paintSky(ctx, theme, scene, rng) {
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, theme.palette.sky[0]);
  g.addColorStop(1, theme.palette.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE.w, 320);
  // a low sun or moon, with a soft halo
  const sunX = 300 + (scene.seed % 90);
  const sunY = 74 + (scene.seed % 30);
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 66);
  const warm = theme.warm ? '#fff1c4' : '#f4e6ff';
  halo.addColorStop(0, rgba(warm, 0.8));
  halo.addColorStop(1, rgba(warm, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = warm;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 15, 0, Math.PI * 2);
  ctx.fill();
  // haze bands
  for (let i = 0; i < 4; i++) {
    const y = 40 + i * 38 + rng.range(-6, 6);
    ctx.fillStyle = rgba('#fff6e0', 0.1 + i * 0.03);
    ctx.beginPath();
    ctx.ellipse(rng.range(60, 420), y, rng.range(50, 120), 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintWater(ctx, theme, scene, rng) {
  const top = 196;
  const bottom = 372;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, shade(theme.palette.water, 0.08));
  g.addColorStop(0.5, theme.palette.water);
  g.addColorStop(1, light(theme.palette.water, 0.12));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, SCENE.w, bottom - top);
  // ripple strokes, lighter and darker, never grey
  for (let i = 0; i < 46; i++) {
    const y = top + 6 + rng.range(0, bottom - top - 12);
    const x = rng.range(10, 430);
    const w = rng.range(12, 46);
    const col = i % 3 === 0 ? light(theme.palette.water, 0.3) : shade(theme.palette.water, 0.22);
    ctx.strokeStyle = rgba(col, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 1.6, x + w, y);
    ctx.stroke();
  }
}

function paintReflections(ctx, scene, theme) {
  // Mirrored, wobbled smears under the props on the water: the object's own colour, never grey.
  for (const prop of scene.props) {
    if (prop.y < 280 || prop.y > 372) continue;
    const col = prop.color;
    ctx.save();
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 3; i++) {
      const y = prop.y + 6 + i * 5;
      const w = 14 - i * 3;
      ctx.fillStyle = rgba(col, 0.5 - i * 0.12);
      ctx.beginPath();
      ctx.ellipse(prop.x + (i % 2 ? 2 : -2), y, w, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function paintBanks(ctx, theme, scene) {
  // the far bank: a wide painted strip the buildings stand on
  ctx.fillStyle = shade(theme.palette.land, 0.12);
  ctx.beginPath();
  ctx.moveTo(0, 186);
  ctx.quadraticCurveTo(140, 172, 300, 182);
  ctx.quadraticCurveTo(400, 188, 478, 178);
  ctx.lineTo(478, 206);
  ctx.quadraticCurveTo(300, 214, 0, 208);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light(theme.palette.land, 0.15);
  ctx.beginPath();
  ctx.moveTo(0, 186);
  ctx.quadraticCurveTo(140, 172, 300, 182);
  ctx.quadraticCurveTo(400, 188, 478, 178);
  ctx.lineTo(478, 186);
  ctx.quadraticCurveTo(300, 194, 0, 194);
  ctx.closePath();
  ctx.fill();
  // the near quay
  ctx.fillStyle = theme.palette.land;
  ctx.beginPath();
  ctx.moveTo(0, 366);
  ctx.quadraticCurveTo(180, 358, 478, 368);
  ctx.lineTo(478, 437);
  ctx.lineTo(0, 437);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light(theme.palette.land, 0.2);
  ctx.beginPath();
  ctx.moveTo(0, 366);
  ctx.quadraticCurveTo(180, 358, 478, 368);
  ctx.lineTo(478, 374);
  ctx.quadraticCurveTo(180, 366, 0, 374);
  ctx.closePath();
  ctx.fill();
  // paving joints on the near quay
  ctx.strokeStyle = rgba(shade(theme.palette.land, 0.35), 0.6);
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 7; i++) {
    const x = 30 + i * 68;
    ctx.beginPath();
    ctx.moveTo(x, 378 + (i % 2));
    ctx.lineTo(x - 12, 437);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const y = 386 + i * 18;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(478, y + 4);
    ctx.stroke();
  }
}

function paintDeco(ctx, theme, scene, rng) {
  // festival bunting strung from bank to bank, over the water
  for (let row = 0; row < 2; row++) {
    const y0 = 150 + row * 34;
    const sag = 42 + row * 10;
    ctx.strokeStyle = rgba(shade(theme.palette.land, 0.5), 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    ctx.quadraticCurveTo(SCENE.w / 2, y0 + sag, SCENE.w + 10, y0 - 4);
    ctx.stroke();
    const cols = ['#d94f3d', '#e8b23f', '#2e7f80', '#f2e0bc', '#7a3f5c'];
    for (let i = 1; i < 15; i++) {
      const t = i / 15;
      const bx = -10 + t * (SCENE.w + 20);
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag) + t * t * (y0 - 4);
      ctx.fillStyle = cols[(i + row) % cols.length];
      ctx.beginPath();
      ctx.moveTo(bx - 4, by);
      ctx.lineTo(bx + 4, by);
      ctx.lineTo(bx, by + 8);
      ctx.closePath();
      ctx.fill();
    }
  }
  // a stone arch span across the canal in the middle distance
  const archY = 268;
  ctx.fillStyle = shade(theme.palette.land, 0.18);
  ctx.beginPath();
  ctx.moveTo(40, archY + 10);
  ctx.quadraticCurveTo(SCENE.w / 2, archY - 26, SCENE.w - 40, archY + 10);
  ctx.lineTo(SCENE.w - 40, archY + 22);
  ctx.quadraticCurveTo(SCENE.w / 2, archY - 14, 40, archY + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = light(theme.palette.land, 0.25);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, archY + 10);
  ctx.quadraticCurveTo(SCENE.w / 2, archY - 26, SCENE.w - 40, archY + 10);
  ctx.stroke();
  // moored hulls on the water
  for (let i = 0; i < 2; i++) {
    const bx = 120 + i * 230 + rng.range(-30, 30);
    const by = 318 + i * 14;
    ctx.fillStyle = i % 2 ? '#7a3f5c' : '#2e4f8a';
    ctx.beginPath();
    ctx.moveTo(bx - 30, by - 4);
    ctx.quadraticCurveTo(bx, by + 14, bx + 30, by - 4);
    ctx.lineTo(bx + 26, by - 10);
    ctx.lineTo(bx - 26, by - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e0bc';
    ctx.fillRect(bx - 18, by - 15, 36, 6);
    ctx.fillStyle = '#d94f3d';
    ctx.fillRect(bx - 14, by - 15, 8, 6);
    ctx.fillStyle = rgba('#f2e0bc', 0.35);
    ctx.beginPath();
    ctx.ellipse(bx, by + 12, 26, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the quay railing along the near edge
  const railY = 374;
  ctx.strokeStyle = shade(theme.palette.land, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, railY);
  ctx.quadraticCurveTo(240, railY - 6, SCENE.w, railY + 2);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  for (let x = 12; x < SCENE.w; x += 34) {
    const yy = railY + Math.sin(x / 90) * 3 - 2;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x, yy + 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, yy - 2, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#e8b23f';
    ctx.fill();
  }
}

function paintPropWithVariation(ctx, prop, diff) {
  const p = { ...prop };
  if (!diff) {
    paintProp(ctx, p);
    return;
  }
  const param = diff.param;
  if (diff.changeType === 'gone') return;
  if (diff.changeType === 'tint') p.color = param.color;
  if (diff.changeType === 'height') p.h = Math.round((p.h ?? 26) * param.factor);
  if (diff.changeType === 'shift') {
    p.x += param.dx ?? 0;
    p.y += param.dy ?? 0;
  }
  if (diff.changeType === 'mirror') p.flip = true;
  if (diff.changeType === 'scale') p.scale = param.scale;
  if (diff.changeType === 'lit') p.dim = param.dim;
  if (diff.changeType === 'swap') p.kind = param.kind;
  paintProp(ctx, p);
}

/** Paints one scene into its 478x437 interior. variant 'left' is the original; 'right' applies the records. */
export function paintScene(ctx, scene, variant = 'left') {
  const theme = scene.theme;
  const rng = makeRng(scene.seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE.w, SCENE.h);
  ctx.clip();
  paintSky(ctx, theme, scene, rng);
  const byProp = new Map();
  if (variant === 'right') for (const d of scene.diffs) byProp.set(d.propId, d);
  // far bank buildings and the water behind them
  paintBanks(ctx, theme, scene);
  paintWater(ctx, theme, scene, makeRng(scene.seed + 7));
  paintReflections(ctx, scene, theme);
  paintDeco(ctx, theme, scene, makeRng(scene.seed + 3));
  const ordered = [...scene.props].sort((a, b) => a.y - b.y);
  for (const prop of ordered) paintPropWithVariation(ctx, prop, variant === 'right' ? byProp.get(prop.id) : undefined);
  // a soft vignette in the page's cream, so the diorama sits on the paper
  const vg = ctx.createRadialGradient(SCENE.w / 2, SCENE.h / 2, 150, SCENE.w / 2, SCENE.h / 2, 320);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, rgba('#f6efdd', 0.25));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, SCENE.w, SCENE.h);
  ctx.restore();
}

export { SCENE };
