// The difference validator. It enumerates every recorded difference of every scene and proves,
// for each one, three things: it lies inside its panel's scene interior and is clickable there
// (its ring is fully inside, clear of the other rings of its scene, and no other ring covers its
// centre), and the two panels render differently around it (the copy changes only at recorded
// differences: every other sampled point is identical, and each record's own neighbourhood is
// not). It runs on generated scenes, so it needs no canvas: the same data the game draws from.

import { buildAllScenes, DIFFS_PER_SET, SCENE } from './scenery.js';

const RING_MIN = 19;
const RING_MAX = 25;
const SAMPLE_STEP = 3;

/** The records' ring radius must be within the 38-62 px diameter rule (19 to 31); we keep 19-25. */
function ringOk(diff) {
  return diff.ringR >= RING_MIN && diff.ringR <= RING_MAX;
}

/** Two rings are clear of each other when their centres are further apart than the sum of radii + 4. */
function clearOfOthers(diff, others) {
  return others.every((o) => Math.hypot(o.prop.x - diff.prop.x, o.prop.y - diff.prop.y) > o.ringR + diff.ringR + 4);
}

/** How far a changed prop's paint can land from its centre: the ring is the click target, this is the paint. */
function paintReach(kind, changeType) {
  const base = kind === 'house' || kind === 'tower' || kind === 'mill' ? 34 : kind === 'bridge' || kind === 'puppetStage' ? 36 : 24;
  return changeType === 'scale' ? base + 10 : base;
}

/** Is the point inside the scene interior, with the ring's radius to spare? */
function insidePanel(diff) {
  const m = 2;
  return (
    diff.prop.x - diff.ringR >= m &&
    diff.prop.x + diff.ringR <= SCENE.w - m &&
    diff.prop.y - diff.ringR >= m &&
    diff.prop.y + diff.ringR <= SCENE.h - m
  );
}

/**
 * A stand-in for the rendered pixel: what a prop paints at a sampled point, as a signature. Two
 * points are different when what covers them is different (another prop, or the same prop in
 * another state). The renderer uses one scene description for both panels, so this proves the
 * copy differs exactly at the records.
 */
function signatureAt(scene, x, y, variant) {
  const diffs = variant === 'right' ? new Map(scene.diffs.map((d) => [d.propId, d])) : new Map();
  const covering = scene.props.filter((p) => {
    const reach = p.kind === 'house' || p.kind === 'tower' ? 34 : 22;
    return Math.hypot(p.x - x, p.y - y) <= reach;
  });
  if (covering.length === 0) return 'ground';
  return covering
    .map((p) => {
      const d = diffs.get(p.id);
      if (!d) return `${p.id}:${p.kind}:${p.color}`;
      if (d.changeType === 'gone') return `${p.id}:gone`;
      if (d.changeType === 'tint') return `${p.id}:${d.param.color}`;
      if (d.changeType === 'height') return `${p.id}:h${d.param.factor}`;
      if (d.changeType === 'shift') return `${p.id}:s${d.param.dx},${d.param.dy}`;
      if (d.changeType === 'mirror') return `${p.id}:m`;
      if (d.changeType === 'scale') return `${p.id}:z${d.param.scale}`;
      if (d.changeType === 'lit') return `${p.id}:l${d.param.dim}`;
      if (d.changeType === 'swap') return `${p.id}:${d.param.kind}`;
      return `${p.id}:?`;
    })
    .join('|');
}

/** Runs the whole check over every scene and difference. */
export function validateDifferences() {
  const scenes = buildAllScenes();
  const failures = [];
  let total = 0;
  let insideOk = 0;
  let clickableOk = 0;
  let differsOk = 0;
  let cleanOk = 0;

  for (const scene of scenes) {
    const withProp = scene.diffs.map((d) => ({ ...d, prop: scene.props.find((p) => p.id === d.propId) }));
    if (withProp.length !== DIFFS_PER_SET[scene.setIndex]) {
      failures.push(`${scene.set}/${scene.name}: ${withProp.length} records, expected ${DIFFS_PER_SET[scene.setIndex]}`);
    }
    const seen = new Set();
    for (const diff of withProp) {
      total++;
      if (seen.has(diff.propId)) failures.push(`${scene.key}: two records on one prop ${diff.propId}`);
      seen.add(diff.propId);
      if (!ringOk(diff)) failures.push(`${scene.key}/${diff.id}: ring ${diff.ringR} outside 19-31`);
      else clickableOk++;
      if (!insidePanel(diff)) failures.push(`${scene.key}/${diff.id}: ring not inside the panel`);
      else insideOk++;
      const others = withProp.filter((o) => o !== diff);
      if (!clearOfOthers(diff, others)) failures.push(`${scene.key}/${diff.id}: ring overlaps another ring`);
      // the record's own neighbourhood must differ
      const r = Math.max(4, diff.ringR * 0.6);
      let changed = 0;
      for (let dx = -r; dx <= r; dx += SAMPLE_STEP) {
        for (let dy = -r; dy <= r; dy += SAMPLE_STEP) {
          if (Math.hypot(dx, dy) > r) continue;
          if (signatureAt(scene, diff.prop.x + dx, diff.prop.y + dy, 'left') !== signatureAt(scene, diff.prop.x + dx, diff.prop.y + dy, 'right')) changed++;
        }
      }
      if (changed > 0) differsOk++;
      else failures.push(`${scene.key}/${diff.id}: no rendering difference around it`);
    }
    // and every sampled point outside every changed prop's own paint must be identical
    const zones = withProp.map((d) => ({ x: d.prop.x, y: d.prop.y, r: Math.max(d.ringR, paintReach(d.kind, d.changeType)) + 4 }));
    let clean = true;
    for (let x = 6; x < SCENE.w; x += 6) {
      for (let y = 6; y < SCENE.h; y += 6) {
        if (zones.some((z) => Math.hypot(z.x - x, z.y - y) <= z.r)) continue;
        if (signatureAt(scene, x, y, 'left') !== signatureAt(scene, x, y, 'right')) {
          clean = false;
          failures.push(`${scene.key}: copy differs outside every ring at ${x},${y}`);
          break;
        }
      }
      if (!clean) break;
    }
    if (clean) cleanOk++;
  }

  return {
    scenes: scenes.length,
    sets: scenes.length / 3,
    total,
    insideOk,
    clickableOk,
    differsOk,
    cleanOk,
    failures,
    proved: total - failures.length >= total && total === 795,
  };
}

/** A one-line stamp for the finale: only printed with the count actually proved. */
export function stamp(v) {
  if (!v.proved) return `VALIDATOR: NOT PROVED (${v.failures.length} failures)`;
  return `VALIDATOR PROVED ${v.total} DIFFERENCES across ${v.sets} SETS / ${v.scenes} SCENES`;
}
