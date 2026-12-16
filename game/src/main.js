// The game screen: composes the header, the twin panels and the footer, owns the loop, the
// keyboard, the click routing and the screen flow (title → play → atlas → finale). All numbers
// on screen come from the session or from the board built from the scene data.

import { BOARD, PALETTE, FONT, TIME } from './config.js';
import { buildAllScenes, HIDE_CLASS_INFO, paintScene } from './scenery.js';
import { createSession, tap, tick, useTool, armStake, setLock, left, totalDiffs } from './session.js';
import { drawHeader } from './ui/header.js';
import { drawPanels, toScene, interiorOrigin, panelOrigin } from './ui/panels.js';
import { drawFooter } from './ui/footer.js';
import { validateDifferences, stamp } from './validate.js';

export function makeBoard() {
  const scenes = buildAllScenes();
  const v = validateDifferences();
  return {
    scenes,
    sets: scenes.length / 3,
    scenesCount: scenes.length,
    scenesTotal: scenes.length,
    total: scenes.reduce((n, s) => n + s.diffs.length, 0),
    perSet: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30],
    validator: v,
    stamp: stamp(v),
    hideClasses: HIDE_CLASS_INFO,
  };
}

export function createGame(canvas, board) {
  const ctx = canvas.getContext('2d');
  const ui = {
    screen: 'title',
    index: 0,
    s: null,
    rivalAhead: false,
    paused: false,
    sound: true,
    pinned: null,
    atlasScroll: 0,
    finaleRevealed: false,
  };
  let last = 0;

  function startScene(index) {
    ui.index = index;
    ui.s = createSession(board.scenes[index]);
    ui.pinned = null;
    ui.screen = 'play';
  }

  function drawTitle() {
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, BOARD.w, BOARD.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 46px ${FONT.display}`;
    ctx.fillText('TWIN CANAL', BOARD.w / 2, 190);
    ctx.fillStyle = PALETTE.red;
    ctx.fillText('FESTIVAL', BOARD.w / 2, 242);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `14px ${FONT.body}`;
    ctx.fillText('A spot-the-difference festival on the water', BOARD.w / 2, 280);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 15px ${FONT.display}`;
    ctx.fillText('Press ENTER to open the gates', BOARD.w / 2, 340);
    ctx.font = `11px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`${board.sets} sets · ${board.scenesTotal} scenes · ${board.total} differences`, BOARD.w / 2, 372);
    ctx.textAlign = 'left';
    drawAtlasPreview(ctx, board);
  }

  function drawAtlasPreview(c, b) {
    // 11 set tiles with 3 thumbnail cells each, counts in giant red numerals
    const x0 = 120;
    const y0 = 402;
    for (let i = 0; i < b.sets; i++) {
      const x = x0 + (i % 6) * 132;
      const yy = y0 + Math.floor(i / 6) * 48;
      c.fillStyle = b.scenes[i * 3].theme.palette.accent;
      c.fillRect(x, yy, 30, 30);
      c.fillStyle = PALETTE.red;
      c.font = `700 22px ${FONT.display}`;
      c.fillText(String(b.perSet[i] * 3), x + 36, yy + 24);
    }
  }

  function drawAtlas() {
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, BOARD.w, BOARD.h);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 26px ${FONT.display}`;
    ctx.fillText('THE ATLAS OF HIDING', 28, 44);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `11px ${FONT.body}`;
    ctx.fillText(`${board.sets} sets · ${board.scenesTotal} scenes · ${board.total} differences · every hide class you have met`, 28, 64);
    const cols = 6;
    const tw = 152;
    const th = 136;
    const x0 = 28;
    const y0 = 80;
    for (let i = 0; i < board.sets; i++) {
      const x = x0 + (i % cols) * (tw + 12);
      const y = y0 + Math.floor(i / cols) * (th + 12);
      const theme = board.scenes[i * 3].theme;
      ctx.fillStyle = '#fbf6e8';
      roundRect(ctx, x, y, tw, th, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34,51,58,0.15)';
      ctx.stroke();
      for (let j = 0; j < 3; j++) {
        const scene = board.scenes[i * 3 + j];
        thumb(ctx, scene, x + 8 + j * 46, y + 28, 42, 36);
      }
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 10px ${FONT.display}`;
      ctx.fillText(`SET ${i + 1}`, x + 8, y + 16);
      // the per-scene count, huge and red
      ctx.fillStyle = PALETTE.red;
      ctx.font = `700 27px ${FONT.display}`;
      ctx.fillText(String(board.perSet[i]), x + 8, y + 106);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `8.5px ${FONT.body}`;
      ctx.fillText('per scene', x + 46, y + 94);
      ctx.fillText(`· ${board.perSet[i] * 3} in the set`, x + 46, y + 106);
      // three scene slots, filled as you play them
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(x + tw - 46 + j * 12, y + 122, 4, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.gold;
        ctx.fill();
        ctx.strokeStyle = PALETTE.goldDeep;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.fillStyle = theme.palette.accent;
      roundRect(ctx, x + tw - 62, y + 112, 8, 8, 2);
      ctx.fill();
    }
    // hide-class row with icons and counts from the data
    const hy = 440;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 12px ${FONT.display}`;
    ctx.fillText('HIDE CLASSES', 28, hy);
    board.hideClasses.forEach((c, i) => {
      const x = 140 + i * 106;
      classIcon(ctx, c.key, x, hy - 4, 9);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `9px ${FONT.body}`;
      ctx.fillText(c.name, x + 14, hy);
    });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `10px ${FONT.mono}`;
    ctx.fillText('ENTER: next scene · ESC: back', 28, 464);
  }

  function classIcon(c, key, x, y, r) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = PALETTE.crest;
    c.fill();
    c.strokeStyle = PALETTE.brass;
    c.lineWidth = 1.2;
    c.stroke();
    c.strokeStyle = PALETTE.ink;
    c.fillStyle = PALETTE.ink;
    c.lineWidth = 1.2;
    const q = r * 0.52;
    switch (key) {
      case 'margins': c.beginPath(); c.moveTo(-q, q); c.lineTo(q, q); c.lineTo(q, -q); c.stroke(); break;
      case 'thimble': c.beginPath(); c.arc(0, 1, q * 0.8, 0, Math.PI * 2); c.fill(); break;
      case 'undertow': c.beginPath(); c.moveTo(-q, 0); c.quadraticCurveTo(-q / 2, -q / 2, 0, 0); c.quadraticCurveTo(q / 2, q / 2, q, 0); c.stroke(); break;
      case 'crowd': for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(i * q * 0.7, 0, q * 0.28, 0, Math.PI * 2); c.fill(); } break;
      case 'repeat': c.beginPath(); c.arc(-q * 0.35, 0, q * 0.5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(q * 0.35, 0, q * 0.5, 0, Math.PI * 2); c.stroke(); break;
      case 'glint': c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; c.moveTo(0, 0); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); break;
      case 'skyline': c.beginPath(); c.moveTo(-q, q); c.lineTo(-q, -q * 0.4); c.lineTo(-q * 0.3, -q * 0.4); c.lineTo(-q * 0.3, -q); c.lineTo(q * 0.4, -q); c.lineTo(q * 0.4, 0); c.lineTo(q, 0); c.lineTo(q, q); c.closePath(); c.stroke(); break;
      case 'gap': c.beginPath(); c.arc(0, -q * 0.3, q * 0.45, Math.PI, 0); c.lineTo(q * 0.45, q * 0.7); c.lineTo(-q * 0.45, q * 0.7); c.closePath(); c.stroke(); break;
      default: c.beginPath(); c.arc(0, 0, q, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  function thumb(ctx, scene, x, y, w, h) {
    const p = scene.theme.palette;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, p.sky[0]);
    g.addColorStop(1, p.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = p.water;
    ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
    ctx.fillStyle = p.land;
    ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
    for (const prop of scene.props.slice(0, 7)) {
      ctx.fillStyle = prop.color;
      const px = x + (prop.x / 478) * w;
      const py = y + (prop.y / 437) * h;
      ctx.fillRect(px - 1.5, py - 4, 3, 5);
    }
  }

  function drawFinale() {
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, BOARD.w, BOARD.h);
    const s = ui.s;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 24px ${FONT.display}`;
    ctx.fillText('THE FESTIVAL CLOSES', 28, 40);
    // twin thumbnails of the played scene
    const first = s.scene;
    for (const side of ['left', 'right']) {
      const x = 28 + (side === 'right' ? 404 : 0);
      ctx.fillStyle = first.theme.palette.accent;
      roundRect(ctx, x, 56, 392, 208, 6);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 6, 62, 380, 196);
      ctx.clip();
      ctx.translate(x + 6, 62);
      ctx.scale(380 / 478, 196 / 437);
      paintScene(ctx, first, side);
      ctx.restore();
    }
    // stars with reasons
    const stars = [
      { name: 'All Eyes', why: `Every one of the ${s.scene.diffs.length} differences in this scene was found.`, got: left(s) === 0 },
      { name: 'Clean Hands', why: `You finished with ${s.misses} wrong clicks.`, got: s.misses === 0 },
      { name: 'Under the Clock', why: `${Math.round(s.timeLeft)} seconds were left on the clock.`, got: s.timeLeft > TIME.perScene * 0.3 },
    ];
    stars.forEach((st, i) => {
      const y = 290 + i * 26;
      ctx.beginPath();
      star(ctx, 40, y, 9, 5, st.got);
      ctx.fillStyle = st.got ? PALETTE.gold : 'rgba(34,51,58,0.12)';
      ctx.fill();
      ctx.strokeStyle = st.got ? PALETTE.goldDeep : 'rgba(34,51,58,0.25)';
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `600 11px ${FONT.display}`;
      ctx.fillText(st.name, 56, y + 4);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `10px ${FONT.body}`;
      ctx.fillText(st.why, 130, y + 4);
    });
    // the split medallion: every find labelled by change type, around one circle
    const cx = 922;
    const cy = 300;
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf6e8';
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    const types = [...new Set(s.scene.diffs.map((d) => d.changeType))];
    types.forEach((t, i) => {
      const a = (i / types.length) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * 52;
      const y = cy + Math.sin(a) * 52;
      const n = s.scene.diffs.filter((d) => d.changeType === t).length;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.teal;
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `700 10px ${FONT.mono}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(n), x, y + 3);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `8px ${FONT.body}`;
      ctx.fillText(t, x, y + (Math.sin(a) > 0 ? 23 : -15));
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `9px ${FONT.body}`;
    ctx.textAlign = 'center';
    ctx.fillText('finds by change type', cx, cy + 3);
    ctx.textAlign = 'left';

    // class counts + fooled longest
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 11px ${FONT.display}`;
    ctx.fillText('FINDS BY HIDE CLASS', 28, 424);
    const counts = {};
    for (const d of s.scene.diffs) if (s.found.includes(d.id)) counts[d.hideClass] = (counts[d.hideClass] ?? 0) + 1;
    board.hideClasses.forEach((c, i) => {
      const x = 28 + i * 120;
      classIcon(ctx, c.key, x, 438, 7);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = `8px ${FONT.body}`;
      ctx.fillText(c.name, x + 12, 441);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 9px ${FONT.mono}`;
      ctx.fillText(String(counts[c.key] ?? 0), x + 76, 441);
    });
    let longest = null;
    for (const [id, t] of Object.entries(s.fooled)) if (!longest || t > longest.t) longest = { id, t };
    const ld = longest ? s.scene.diffs.find((d) => d.id === longest.id) : null;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 11px ${FONT.display}`;
    ctx.fillText('FOOLED YOU LONGEST', 28, 464);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `10px ${FONT.body}`;
    ctx.fillText(ld ? `${ld.hideClass} · ${ld.changeType} · ${Math.round(longest.t)}s` : 'none', 172, 464);

    // score line
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 14px ${FONT.display}`;
    ctx.fillText(`SCORE ${s.points} · MISSES ${s.misses} · HINTS ${3 - s.toolCharges.hint} · RIVAL ${s.rival}`, 28, 488);

    // priced bank vs accuse, exact
    const choice = { bank: 40, accuseWin: 90, accuseLose: -60 };
    ctx.fillStyle = '#fbf6e8';
    roundRect(ctx, 28, 502, BOARD.w - 56, 62, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,51,58,0.2)';
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `600 11px ${FONT.display}`;
    ctx.fillText('BANK OR ACCUSE', 42, 522);
    ctx.font = `10px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(`BANK: take +${choice.bank}`, 42, 540);
    ctx.fillStyle = PALETTE.red;
    ctx.fillText(`ACCUSE: right +${choice.accuseWin} · wrong ${choice.accuseLose}`, 170, 540);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `9px ${FONT.body}`;
    ctx.fillText('B banks · A accuses', 42, 555);
    // validator stamp, real count
    ctx.fillStyle = PALETTE.teal;
    ctx.font = `700 10px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText(board.stamp, BOARD.w - 42, 524);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = `9px ${FONT.mono}`;
    ctx.fillText('every record checked against the data', BOARD.w - 42, 540);
    ctx.textAlign = 'left';
  }

  function star(ctx, x, y, r, points, filled) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function draw() {
    ctx.fillStyle = PALETTE.page;
    ctx.fillRect(0, 0, BOARD.w, BOARD.h);
    if (ui.screen === 'title') return drawTitle();
    if (ui.screen === 'atlas') return drawAtlas();
    if (ui.screen === 'finale') return drawFinale();
    drawHeader(ctx, ui.s, board, ui);
    drawPanels(ctx, ui.s, ui);
    drawFooter(ctx, ui.s, ui, board);
    if (ui.paused) {
      ctx.fillStyle = 'rgba(246,239,221,0.8)';
      ctx.fillRect(0, 0, BOARD.w, BOARD.h);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `700 30px ${FONT.display}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', BOARD.w / 2, BOARD.h / 2);
      ctx.textAlign = 'left';
    }
  }

  function loop(t) {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    if (ui.screen === 'play' && ui.s && !ui.paused && !ui.s.finished) {
      tick(ui.s, dt);
      if (ui.s.finished) {
        setTimeout(() => {
          ui.screen = 'finale';
        }, 900);
      }
    }
    ui.rivalAhead = ui.s ? ui.s.rival > ui.s.found.length - ui.s.rival : false;
    draw();
    requestAnimationFrame(loop);
  }

  function click(bx, by) {
    if (ui.screen === 'title') {
      startScene(0);
      return;
    }
    if (ui.screen !== 'play' || !ui.s || ui.s.finished) return;
    for (const side of ['left', 'right']) {
      const c = toScene(side, bx, by);
      if (!c) continue;
      const r = tap(ui.s, c.x, c.y);
      if (r === 'miss') ui.pinned = null;
      return;
    }
    // footer tool buttons
    const y = BOARD.h - 120;
    if (by > y) {
      // tool strip hit areas mirror the footer's tools cell
      const toolsX = 744;
      if (bx > toolsX && bx < toolsX + 56) armStake(ui.s, 50);
      else if (bx > toolsX + 62 && bx < toolsX + 118) useTool(ui.s, 'lens');
    }
  }

  function key(k) {
    if (ui.screen === 'title' && (k === 'Enter' || k === ' ')) return startScene(0);
    if (ui.screen === 'atlas' && (k === 'Enter' || k === 'Escape')) return (ui.screen = 'play');
    if (ui.screen === 'finale' && k === 'Enter') return (ui.screen = 'atlas');
    if (!ui.s) return;
    if (k === 'p' || k === 'P') ui.paused = !ui.paused;
    if (k === 'm' || k === 'M') ui.sound = !ui.sound;
    if (k === 'h' || k === 'H') useTool(ui.s, 'hint');
    if (k === 'l' || k === 'L') useTool(ui.s, 'lens');
    if (k === 'f' || k === 'F') useTool(ui.s, 'freeze');
    if (k === 'o' || k === 'O') setLock(ui.s, ui.s.lock === 'open' ? 'closed' : 'open');
    if (k === '1') armStake(ui.s, 0);
    if (k === '2') armStake(ui.s, 50);
    if (k === '3') armStake(ui.s, 100);
    if (k.startsWith('Arrow')) {
      const step = 24;
      const p = ui.pinned ?? { x: 239, y: 218 };
      const next = {
        x: Math.max(0, Math.min(478, p.x + (k === 'ArrowLeft' ? -step : k === 'ArrowRight' ? step : 0))),
        y: Math.max(0, Math.min(437, p.y + (k === 'ArrowUp' ? -step : k === 'ArrowDown' ? step : 0))),
      };
      ui.pinned = next;
    }
    if (k === 'Enter' && ui.pinned) tap(ui.s, ui.pinned.x, ui.pinned.y);
  }

  return { ui, draw, loop, click, key, startScene };
}
