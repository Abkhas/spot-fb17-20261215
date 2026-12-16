// The HUD header band (max 52 px, one line): title, FOUND | LEFT in huge numerals, streak dots
// with the multiplier, the segmented TIME bar with clock and wrong-click note, and points.
// Every number here is read from the session or the board data at runtime.

import { BOARD, HEADER, PALETTE, FONT, SCORE, STAKE } from '../config.js';
import { left, totalDiffs, multiplier, rivalCountdown } from '../session.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawHeader(ctx, s, board, ui) {
  const h = HEADER.h;
  ctx.fillStyle = PALETTE.crest;
  ctx.fillRect(0, 0, BOARD.w, h);
  ctx.fillStyle = 'rgba(34,51,58,0.25)';
  ctx.fillRect(0, h - 2, BOARD.w, 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, h - 2, BOARD.w, 1);

  // title, small, left
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 ${HEADER.titleSize}px ${FONT.display}`;
  ctx.fillText('TWIN CANAL FESTIVAL', 14, 17);
  ctx.font = `10px ${FONT.body}`;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`${s.scene.set} · set ${s.scene.setIndex + 1}/${board.sets} · scene ${s.scene.sceneIndex + 1}/3`, 14, 35);
  // stake chips and the lock fork state, both priced/printed exactly
  let hx = 14;
  ctx.font = `8.5px ${FONT.mono}`;
  for (const step of STAKE.steps) {
    const on = s.stake === step && s.stake > 0;
    ctx.fillStyle = on ? PALETTE.gold : 'rgba(34,51,58,0.1)';
    roundRect(ctx, hx, 42, 26, 8, 2);
    ctx.fill();
    ctx.fillStyle = on ? PALETTE.ink : PALETTE.inkSoft;
    ctx.fillText(`${step}`, hx + 8, 49);
    hx += 30;
  }
  ctx.fillStyle = s.lock === 'open' ? PALETTE.teal : PALETTE.red;
  ctx.fillText(`LOCK ${s.lock.toUpperCase()}`, hx + 4, 49);

  // FOUND n | LEFT n huge
  let x = 208;
  const found = s.found.length;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `10px ${FONT.body}`;
  ctx.fillText('FOUND', x, 12);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = `700 ${HEADER.foundSize}px ${FONT.display}`;
  ctx.fillText(String(found), x, 33);
  const fw = ctx.measureText(String(found)).width;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `20px ${FONT.body}`;
  ctx.fillText('|', x + fw + 8, 30);
  x = x + fw + 26;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `10px ${FONT.body}`;
  ctx.fillText('LEFT', x, 12);
  ctx.fillStyle = PALETTE.red;
  ctx.font = `700 ${HEADER.foundSize}px ${FONT.display}`;
  ctx.fillText(String(left(s)), x, 33);

  // streak dots then the multiplier
  x = 318;
  for (let i = 0; i < 5; i++) {
    const on = s.streak > 0 && i < Math.min(5, s.streak);
    ctx.beginPath();
    ctx.arc(x + i * 11, 22, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = on ? PALETTE.gold : 'rgba(34,51,58,0.18)';
    ctx.fill();
    if (on) {
      ctx.strokeStyle = PALETTE.goldDeep;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.font = `700 13px ${FONT.display}`;
  ctx.fillText(`x${multiplier(s)}`, x + 62, 22);

  // segmented TIME bar + clock + wrong click note
  const barX = 408;
  const barW = 104;
  const frac = Math.max(0, Math.min(1, s.timeLeft / 90));
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const on = frac * segs > i + 0.15;
    ctx.fillStyle = on ? (frac < 0.3 ? PALETTE.red : PALETTE.teal) : 'rgba(34,51,58,0.14)';
    ctx.fillRect(barX + i * (barW / segs), 15, barW / segs - 2, 9);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 14px ${FONT.mono}`;
  const mm = Math.floor(s.timeLeft / 60);
  const ss = Math.floor(s.timeLeft % 60);
  ctx.fillText(`TIME ${mm}:${String(ss).padStart(2, '0')}`, barX, 35);
  ctx.fillStyle = PALETTE.red;
  ctx.font = `8px ${FONT.body}`;
  ctx.fillText(`WRONG -${SCORE.missPenaltySec}s`, barX + 70, 35);

  // points, top-right
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `700 ${HEADER.pointsSize}px ${FONT.display}`;
  ctx.textAlign = 'right';
  ctx.fillText(String(s.points), BOARD.w - 14, 30);
  ctx.font = `9px ${FONT.body}`;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText('POINTS', BOARD.w - 14, 45);
  ctx.textAlign = 'left';

  // rival lock-keeper, one lane right of the clock
  const rivalX = barX + barW + 20;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`YOU ${s.found.length} · RIVAL ${s.rival}`, rivalX, 18);
  ctx.fillText(`next ${rivalCountdown(s)}s`, rivalX, 30);
  ctx.fillStyle = ui.rivalAhead ? PALETTE.red : PALETTE.teal;
  ctx.font = `700 9px ${FONT.body}`;
  ctx.fillText(ui.rivalAhead ? 'RIVAL AHEAD' : 'you lead', rivalX, 43);
}
