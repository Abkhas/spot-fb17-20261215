// Boot: sizes the canvas, builds the board from the scene data, then either runs the game or,
// with ?shot=NAME, stages one of the four screenshots and sets window.__shotReady when painted.

import { BOARD } from './config.js';
import { makeBoard, createGame } from './main.js';
import { buildShots, applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = BOARD.w;
canvas.height = BOARD.h;
const status = document.getElementById('status');
const board = makeBoard();
const game = createGame(canvas, board);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

function announce(msg) {
  status.textContent = msg;
}

if (shotName) {
  const shots = buildShots(board);
  const shot = shots.find((s) => s.id === shotName) ?? shots[0];
  applyShot(game.ui, shot);
  // a final session has finished, so the finale screen draws from it
  game.draw();
  requestAnimationFrame(() => {
    game.draw();
    window.__shotReady = true;
  });
} else {
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const bx = ((e.clientX - r.left) / r.width) * BOARD.w;
    const by = ((e.clientY - r.top) / r.height) * BOARD.h;
    game.click(bx, by);
    announce(game.ui.screen === 'play' && game.ui.s ? `${game.ui.s.found.length} found, ${game.ui.s.points} points` : game.ui.screen);
  });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    game.key(e.key);
  });
  announce('Twin Canal Festival. Press Enter to start.');
  requestAnimationFrame(game.loop);
}
