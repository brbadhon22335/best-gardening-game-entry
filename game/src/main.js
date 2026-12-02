// Moonlit Allotment — the loop: one canvas, three screens (title, play, year-end),
// mouse + keyboard input, and deterministic ?shot= staging for screenshots.

import { CANVAS_W, CANVAS_H } from './config.js';
import { newGarden } from './garden.js';
import { render } from './render.js';
import { handlePlayClick, handleKey, plotIndexAt, LAYOUT } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let garden;
let screen;
if (shot) {
  const staged = stageShot(shot, seed);
  garden = staged.garden;
  screen = staged.screen;
} else {
  garden = newGarden(seed);
  screen = 'title';
}

let hoverPlot = -1;
let lastFrame = 0;

function draw(now) {
  if (now - lastFrame > 500) garden.messageAge += 1;
  lastFrame = now;
  render(ctx, garden, screen, hoverPlot);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (CANVAS_W / rect.width);
  const y = (event.clientY - rect.top) * (CANVAS_H / rect.height);
  if (screen === 'title') {
    if (x >= LAYOUT.title.x && x <= LAYOUT.title.x + LAYOUT.title.w && y >= LAYOUT.title.y && y <= LAYOUT.title.y + LAYOUT.title.h) {
      garden = newGarden(seed);
      screen = 'play';
    }
    return;
  }
  if (screen === 'over') {
    if (x >= LAYOUT.title.x && x <= LAYOUT.title.x + LAYOUT.title.w && y >= LAYOUT.title.y + 40 && y <= LAYOUT.title.y + 40 + LAYOUT.title.h) {
      garden = newGarden(seed);
      screen = 'play';
    }
    return;
  }
  const result = handlePlayClick(garden, x, y);
  if (result === 'year') screen = 'over';
});

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (CANVAS_W / rect.width);
  const y = (event.clientY - rect.top) * (CANVAS_H / rect.height);
  hoverPlot = screen === 'play' ? plotIndexAt(garden, x, y) : -1;
  canvas.style.cursor = hoverPlot >= 0 ? 'pointer' : 'default';
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  const result = handleKey(garden, screen, event.key);
  if (result === 'start') {
    garden = newGarden(seed);
    screen = 'play';
  } else if (result === 'restart') {
    garden = newGarden(seed);
    screen = 'play';
  } else if (result === 'year') {
    screen = 'over';
  }
});
