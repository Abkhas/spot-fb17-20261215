// The footer card (about 95 px): LAST FIND medallions (before not-equal after), the why sentence
// with the fix rule, points earned, the find-value table, hide-class cell, tools cell and
// set-progress cell; then the bottom line with the instruction on the left and the scale strip
// in red numerals on the right.

import { BOARD, FOOTER, PALETTE, FONT, SCORE, TOOLS, LOCK } from '../config.js';
import { multiplier, baseTier, hintCost, rivalInterval } from '../session.js';
import { HIDE_CLASS_INFO } from '../scenery.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function classIcon(ctx, key, x, y, r) {
  const info = HIDE_CLASS_INFO.find((c) => c.key === key);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.crest;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ink;
  ctx.fillStyle = PALETTE.ink;
  ctx.lineWidth = 1.2;
  const q = r * 0.52;
  switch (key) {
    case 'margins':
      ctx.beginPath();
      ctx.moveTo(-q, q);
      ctx.lineTo(q, q);
      ctx.lineTo(q, -q);
      ctx.stroke();
      break;
    case 'thimble':
      ctx.beginPath();
      ctx.arc(0, 1, q * 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'undertow':
      ctx.beginPath();
      ctx.moveTo(-q, 0);
      ctx.quadraticCurveTo(-q / 2, -q / 2, 0, 0);
      ctx.quadraticCurveTo(q / 2, q / 2, q, 0);
      ctx.stroke();
      break;
    case 'crowd':
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * q * 0.7, 0, q * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'repeat':
      ctx.beginPath();
      ctx.arc(-q * 0.35, 0, q * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(q * 0.35, 0, q * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'glint':
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      ctx.stroke();
      break;
    case 'skyline':
      ctx.beginPath();
      ctx.moveTo(-q, q);
      ctx.lineTo(-q, -q * 0.4);
      ctx.lineTo(-q * 0.3, -q * 0.4);
      ctx.lineTo(-q * 0.3, -q);
      ctx.lineTo(q * 0.4, -q);
      ctx.lineTo(q * 0.4, 0);
      ctx.lineTo(q, 0);
      ctx.lineTo(q, q);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'gap':
      ctx.beginPath();
      ctx.arc(0, -q * 0.3, q * 0.45, Math.PI, 0);
      ctx.lineTo(q * 0.45, q * 0.7);
      ctx.lineTo(-q * 0.45, q * 0.7);
      ctx.closePath();
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, q, 0, Math.PI * 2);
      ctx.stroke();
  }
  ctx.restore();
}

function medallion(ctx, x, y, size, label, colour, mark) {
  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 1, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.crest;
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 6, 0, Math.PI * 2);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawMark(ctx, cx, cy - 2, size * 0.3, mark);
  ctx.font = `8px ${FONT.body}`;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, cx, y + size - 9);
  ctx.textAlign = 'left';
}

// A small drawn mark for a change, not its label text: the shape says what moved.
function drawMark(ctx, cx, cy, r, mark) {
  const { changeType, beforeHex, afterHex, after } = mark;
  const ink = PALETTE.ink;
  if (beforeHex && afterHex && /^#[0-9a-f]{6}$/i.test(beforeHex) && /^#[0-9a-f]{6}$/i.test(afterHex)) {
    ctx.fillStyle = beforeHex;
    ctx.beginPath();
    ctx.arc(cx - r * 0.45, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = afterHex;
    ctx.beginPath();
    ctx.arc(cx + r * 0.45, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 1.6;
  switch (changeType) {
    case 'height': // a mast that grew: short post, then a taller one beside it
      ctx.beginPath(); ctx.moveTo(cx - r * 0.5, cy + r); ctx.lineTo(cx - r * 0.5, cy + r * 0.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy + r); ctx.lineTo(cx + r * 0.5, cy - r); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy - r); ctx.lineTo(cx + r, cy - r * 0.55); ctx.lineTo(cx + r * 0.5, cy - r * 0.2); ctx.closePath(); ctx.fill();
      break;
    case 'scale': // wider: a narrow hull, then a wide one
      ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.4, r * 0.3, r * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.5, r * 0.9, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'swap': // two things traded places
      ctx.beginPath(); ctx.moveTo(cx - r, cy - r * 0.3); ctx.lineTo(cx + r * 0.6, cy - r * 0.3); ctx.lineTo(cx + r * 0.1, cy - r * 0.75); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r, cy + r * 0.4); ctx.lineTo(cx - r * 0.6, cy + r * 0.4); ctx.lineTo(cx - r * 0.1, cy + r * 0.85); ctx.stroke();
      break;
    case 'gone': // there, then not there: solid square, dashed outline
      ctx.fillRect(cx - r, cy - r * 0.6, r * 0.9, r * 1.2);
      ctx.save(); ctx.setLineDash([2, 2]); ctx.strokeRect(cx + r * 0.1, cy - r * 0.6, r * 0.9, r * 1.2); ctx.restore();
      break;
    case 'lit': // a lamp on: dark bulb, glowing bulb
      ctx.beginPath(); ctx.arc(cx - r * 0.5, cy, r * 0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + r * 0.55, cy, r * 0.6, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + r * 0.55 + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); ctx.lineTo(cx + r * 0.55 + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1); ctx.stroke(); }
      break;
    case 'shift': // moved along
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + r, cy); ctx.lineTo(cx + r * 0.4, cy - r * 0.5); ctx.lineTo(cx + r * 0.4, cy + r * 0.5); ctx.closePath(); ctx.fill();
      break;
    case 'tint': // the hue turned
      ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy + r * 0.6); ctx.lineTo(cx - r, cy + r * 0.6); ctx.closePath(); ctx.fill();
      break;
    default: {
      // count or none of the rest: pips saying how many
      const n = Math.max(1, Math.min(5, parseInt(String(after), 10) || 2));
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(cx + (i - (n - 1) / 2) * r * 0.6, cy, r * 0.2, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}

function wrapText(ctx, text, maxW, maxLines) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        // last allowed line: everything left, trimmed to fit
        return [...lines, fitText(ctx, words.slice(i).join(' '), maxW)];
      }
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export function drawFooter(ctx, s, ui, board) {
  const y = FOOTER.y;
  ctx.fillStyle = '#fbf6e8';
  roundRect(ctx, 10, y, BOARD.w - 20, FOOTER.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,51,58,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // LAST FIND: before != after medallions + why + fix + points earned
  const last = s.found.length > 0 ? s.scene.diffs.find((d) => d.id === s.found[s.found.length - 1]) : null;
  const mx = 22;
  const my = y + 11;
  const size = FOOTER.medallion;
  medallion(ctx, mx, my, size, 'BEFORE', PALETTE.inkSoft, last ? { ...last, after: last.before } : { changeType: 'count', after: 1 });
  ctx.fillStyle = PALETTE.red;
  ctx.font = `700 18px ${FONT.display}`;
  ctx.fillText('≠', mx + size + 6, my + size / 2 + 6);
  medallion(ctx, mx + size + 26, my, size, 'AFTER', PALETTE.teal, last ?? { changeType: 'count', after: 1 });

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 12px ${FONT.display}`;
  ctx.fillText('LAST FIND', 22, y + 12 - 10 + 0);
  const tx = mx + size * 2 + 46;
  ctx.font = `600 11.5px ${FONT.display}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `600 11.5px ${FONT.display}`;
  const whyLines = wrapText(ctx, last ? last.whySentence : 'Find a difference and its story lands here.', 330, 2);
  whyLines.forEach((line, i) => ctx.fillText(line, tx, y + 18 + i * 13));
  ctx.font = `10.5px ${FONT.body}`;
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText(fitText(ctx, last ? `FIX RULE: ${last.fixSentence}` : 'FIX RULE: compare the pair, row by row.', 330), tx, y + 44);
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.font = `700 12px ${FONT.display}`;
  ctx.fillText(last ? `+${s.earned[s.earned.length - 1]} points · ${last.hideClass} · ${last.changeType}` : '0 points', tx, y + 60);
  if (s.lastSettle && s.lastSettle.stake > 0) {
    ctx.fillStyle = s.lastSettle.win >= 0 ? PALETTE.ok : PALETTE.red;
    ctx.font = `11px ${FONT.mono}`;
    ctx.fillText(
      `STAKE ${s.lastSettle.stake} → ${s.lastSettle.win >= 0 ? `+${s.lastSettle.win}` : `${s.lastSettle.win}`}${s.lastSettle.penalty ? ` -${s.lastSettle.penalty}s` : ''}`,
      tx, y + 70,
    );
  }

  // find-value table: base by find number, times the multiplier
  const vx = 566;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText('FIND VALUE', vx, y + 16);
  const rows = [
    ['first ten', SCORE.base[0]],
    ['past ten', SCORE.base[1]],
    ['past twenty', SCORE.base[2]],
  ];
  rows.forEach(([label, val], i) => {
    const ry = y + 30 + i * 13;
    const active = baseTier(s.found.length) === val;
    ctx.fillStyle = active ? PALETTE.ink : PALETTE.inkSoft;
    ctx.font = `${active ? '600 ' : ''}10px ${FONT.body}`;
    ctx.fillText(label, vx, ry);
    ctx.textAlign = 'right';
    ctx.fillText(`${val}×${multiplier(s)}=${val * multiplier(s)}`, vx + 112, ry);
    ctx.textAlign = 'left';
  });

  // hide-class cell
  const hx = 690;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText('HIDE CLASS', hx, y + 16);
  const cls = last ? last.hideClass : 'crowd';
  classIcon(ctx, cls, hx + 9, y + 31, 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `10px ${FONT.body}`;
  ctx.fillText(cls, hx + 22, y + 34);
  const info = HIDE_CLASS_INFO.find((c) => c.key === cls);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText(info ? info.thing : '', hx + 22, y + 46);

  // lock fork cell: state, label and the exact effects table
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText('LOCK FORK', hx, y + 60);
  ctx.fillStyle = s.lock === 'open' ? PALETTE.teal : PALETTE.red;
  ctx.font = `700 10px ${FONT.display}`;
  ctx.fillText(LOCK[s.lock].label, hx + 52, y + 60);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `7.5px ${FONT.mono}`;
  const eff = s.lock === 'open'
    ? `pts +15% · rival +20% · drift ${LOCK.open.driftEvery}s`
    : `pts normal · rival -20% · hint ${hintCost(s)}p`;
  ctx.fillText(eff, hx, y + 80);

  // tools cell: charges as dots, priced
  const tx2 = 834;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText('TOOLS', tx2, y + 16);
  let dx = tx2;
  for (const [tool, cfg] of Object.entries(TOOLS)) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `8.5px ${FONT.mono}`;
    const cost = tool === 'hint' ? hintCost(s) : cfg.cost;
    ctx.fillText(`${tool.toUpperCase()} ${cost}`, dx, y + 32);
    for (let i = 0; i < cfg.charges; i++) {
      ctx.beginPath();
      ctx.arc(dx + 3 + i * 7, y + 41, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = i < s.toolCharges[tool] ? PALETTE.teal : 'rgba(34,51,58,0.2)';
      ctx.fill();
    }
    dx += 62;
  }

  // set-progress cell
  const px = 1000;
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `9px ${FONT.body}`;
  ctx.fillText('SET PROGRESS', px, y + 16);
  ctx.textAlign = 'left';
  for (let i = 0; i < 11; i++) {
    const cx = px - 6 - (i % 4) * 14;
    const cy = y + 32 + Math.floor(i / 4) * 14;
    const done = i < s.scene.setIndex;
    const now = i === s.scene.setIndex;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = done ? PALETTE.teal : now ? PALETTE.gold : 'rgba(34,51,58,0.12)';
    ctx.fill();
    ctx.strokeStyle = now ? PALETTE.goldDeep : 'rgba(34,51,58,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `8.5px ${FONT.mono}`;
  ctx.fillText(`set ${s.scene.setIndex + 1}/${board.sets}`, px, y + 74);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`${board.total} diffs`, px, y + 84);
  ctx.textAlign = 'left';

  // bottom line: instruction left, scale strip right in red numerals
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = `10px ${FONT.body}`;
  ctx.fillText('Click what differs in either panel · arrows + Enter pin · H hint · L lens · 1/2/3 stake · O lock · P pause · M sound', 14, y + FOOTER.h + 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.red;
  ctx.font = `700 13px ${FONT.display}`;
  ctx.fillText(`${board.sets} SETS · ${board.scenesTotal} SCENES · ${board.total} DIFFERENCES`, BOARD.w - 14, y + FOOTER.h + 13);
  ctx.textAlign = 'left';
}
