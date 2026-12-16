// One playthrough of a scene, without any drawing: the finds, misses, streak, points, rival,
// stake, tools, lock fork and timer, as plain data with the exact numbers the HUD shows. The
// game screen and the screenshot mode drive this same session, so what is drawn and what is
// scored can never drift apart.

import { SCORE, RIVAL, TOOLS, LOCK, TIME, STAKE } from './config.js';

export function createSession(scene) {
  return {
    scene,
    found: [], // difference ids, in find order
    misses: 0,
    streak: 0,
    points: 0,
    earned: [], // points per find
    wrongAt: null, // { x, y, t }
    popAt: null, // { x, y, text, t }
    rival: 0,
    rivalClock: RIVAL.firstAfter,
    rivalAhead: false,
    lock: 'open',
    stake: 0,
    stakeArmed: false,
    lastSettle: null, // { stake, win, profit, penalty }
    toolCharges: { hint: TOOLS.hint.charges, lens: TOOLS.lens.charges, freeze: TOOLS.freeze.charges },
    hint: null, // { x, y }
    lensUntil: 0,
    frozenUntil: 0,
    timeLeft: TIME.perScene,
    finished: false,
    fooled: {}, // diff id -> seconds it went unfound
    clock: 0,
  };
}

export function multiplier(s) {
  if (s.streak >= SCORE.streakTierAt * 2) return SCORE.multipliers[2];
  if (s.streak >= SCORE.streakTierAt) return SCORE.multipliers[1];
  return SCORE.multipliers[0];
}

export function baseTier(foundSoFar) {
  if (foundSoFar >= SCORE.baseTierAfter2) return SCORE.base[2];
  if (foundSoFar >= SCORE.baseTierAfter) return SCORE.base[1];
  return SCORE.base[0];
}

export function pointsFor(s) {
  const base = baseTier(s.found.length);
  const m = multiplier(s);
  const lockMult = 1 + (s.lock === 'open' ? LOCK.open.pointBonus : LOCK.closed.pointBonus);
  return Math.round(base * m * lockMult);
}

export function totalDiffs(s) {
  return s.scene.diffs.length;
}

export function left(s) {
  return totalDiffs(s) - s.found.length;
}

export function rivalInterval(s) {
  return (RIVAL.baseInterval * (s.lock === 'open' ? LOCK.open.rivalSpeed : LOCK.closed.rivalSpeed));
}

export function hintCost(s) {
  return Math.round(TOOLS.hint.cost * (s.lock === 'closed' ? LOCK.closed.hintCostFactor : 1));
}

/** Exact settle for a stake on a tap: a hit returns the stake plus equal profit times the tier, a miss loses it. */
export function stakeSettle(s, hit) {
  if (s.stake === 0) return { stake: 0, win: 0, penalty: 0 };
  return hit
    ? { stake: s.stake, win: s.stake * multiplier(s), penalty: 0 }
    : { stake: s.stake, win: -s.stake, penalty: SCORE.missPenaltySec };
}

/** Blind-tap expected value, exact and negative by construction: one random click of the scene. */
export function blindEV(s) {
  const remaining = left(s);
  const cells = s.scene.props.length + remaining; // clickable things: each prop, each landed difference
  const p = remaining / cells;
  const reward = p * pointsFor(s);
  const cost = (1 - p) * (s.stake + SCORE.missPenaltySec * 2);
  return { p, reward, cost, ev: reward - cost, remaining, cells, stake: s.stake };
}

/** Seconds the rival needs for its next claim, shown as a countdown. */
export function rivalCountdown(s) {
  return Math.max(0, Math.ceil(s.rivalClock));
}

/** Apply a click at scene coordinates (in the 478x437 interior). Returns 'hit', 'miss' or 'found'. */
export function tap(s, x, y) {
  if (s.finished) return 'found';
  const hit = s.scene.diffs.find((d) => {
    if (s.found.includes(d.id)) return false;
    const p = s.scene.props.find((q) => q.id === d.propId);
    return Math.hypot(p.x - x, p.y - y) <= d.ringR;
  });
  const settle = stakeSettle(s, Boolean(hit));
  if (s.stakeArmed) s.lastSettle = settle;
  if (hit) {
    const p = s.scene.props.find((q) => q.id === hit.propId);
    const points = pointsFor(s);
    s.found.push(hit.id);
    s.streak++;
    s.points += points + (s.stakeArmed ? settle.win : 0);
    if (s.stakeArmed) s.stake = 0;
    s.earned.push(points);
    s.popAt = { x: p.x, y: p.y, text: `+${points}`, t: s.clock };
    s.hint = null;
    s.fooled[hit.id] = s.clock;
    if (left(s) === 0) s.finished = true;
    return 'hit';
  }
  s.misses++;
  s.streak = 0;
  s.timeLeft -= SCORE.missPenaltySec;
  if (s.stakeArmed) s.stake = 0;
  s.wrongAt = { x, y, t: s.clock };
  return 'miss';
}

/** Advance the clocks by dt seconds. Freeze stops the timer and the rival. */
export function tick(s, dt) {
  if (s.finished) return;
  s.clock += dt;
  if (s.clock < s.frozenUntil) return;
  s.timeLeft -= dt;
  s.rivalClock -= dt;
  if (s.rivalClock <= 0) {
    const unclaimed = s.scene.diffs.filter((d) => !s.found.includes(d.id));
    if (unclaimed.length > 0) {
      const pick = unclaimed[0];
      s.found.push(pick.id);
      s.rival++;
      s.fooled[pick.id] = s.clock;
      s.rivalAhead = s.rival > s.found.length - s.rival;
      if (left(s) === 0) s.finished = true;
    }
    s.rivalClock = rivalInterval(s);
  }
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    s.finished = true;
  }
}

export function armStake(s, value) {
  s.stake = STAKE.steps.includes(value) ? value : 0;
  s.stakeArmed = s.stake > 0;
}

export function setLock(s, which) {
  s.lock = which === 'closed' ? 'closed' : 'open';
}

export function useTool(s, tool) {
  if (s.toolCharges[tool] <= 0) return false;
  const cost = tool === 'hint' ? hintCost(s) : TOOLS[tool].cost;
  if (s.points < cost) return false;
  s.points -= cost;
  s.toolCharges[tool]--;
  if (tool === 'hint') {
    const unclaimed = s.scene.diffs.filter((d) => !s.found.includes(d.id));
    if (unclaimed.length === 0) return false;
    // The hint never points at a target: it shows a dashed ellipse on a prop that is NOT a difference.
    const clean = s.scene.props.filter((p) => !s.scene.diffs.some((d) => d.propId === p.id));
    const pick = (clean.length > 0 ? clean : s.scene.props)[(s.found.length * 7) % Math.max(1, (clean.length || s.scene.props.length))];
    s.hint = { x: pick.x, y: pick.y };
  }
  if (tool === 'lens') s.lensUntil = s.clock + 8;
  if (tool === 'freeze') s.frozenUntil = s.clock + 8;
  return true;
}

/** The finale: safe bank or accuse, on one difference, with exact numbers printed first. */
export function finaleChoice(s, claimId) {
  const d = s.scene.diffs.find((q) => q.id === claimId);
  const bank = 40;
  const accuseWin = 90;
  const accuseLose = -60;
  return { diff: d, bank, accuseWin, accuseLose };
}
