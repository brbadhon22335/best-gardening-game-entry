// Moonlit Allotment — input: mouse clicks on plots, toolbar and buttons, plus
// keyboard shortcuts. Input never mutates the garden directly; it calls the
// rules in garden.js and returns which sound the action should play.

import { applyTool, buySeeds, endDay, refillWater, setMessage, TOOLS, cropKeys } from './garden.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';

// Layout mirrors render.js: the hit areas live in one place so clicks land
// exactly where the drawing says they do.
export const LAYOUT = {
  beds: { x: 60, y: 150, w: 700, h: 460, cols: 4, rows: 3, gap: 14 },
  toolBelt: { x: 60, y: 640, w: 700, h: 76 },
  shop: { x: 800, y: 140, w: 420, h: 270 },
  calendar: { x: 800, y: 420, w: 420, h: 130 },
  well: { x: 800, y: 565, w: 200, h: 50 },
  endDay: { x: 1020, y: 565, w: 200, h: 50 },
  title: { x: 440, y: 560, w: 400, h: 70 },
};

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function plotIndexAt(garden, x, y) {
  const b = LAYOUT.beds;
  if (!inRect(x, y, b)) return -1;
  const cellW = (b.w - (b.cols - 1) * b.gap) / b.cols;
  const cellH = (b.h - (b.rows - 1) * b.gap) / b.rows;
  const col = Math.floor((x - b.x) / (cellW + b.gap));
  const row = Math.floor((y - b.y) / (cellH + b.gap));
  if (col < 0 || col >= b.cols || row < 0 || row >= b.rows) return -1;
  const lx = x - b.x - col * (cellW + b.gap);
  const ly = y - b.y - row * (cellH + b.gap);
  if (lx > cellW || ly > cellH) return -1;
  return row * b.cols + col;
}

function toolIndexAt(x, y) {
  const t = LAYOUT.toolBelt;
  if (!inRect(x, y, t)) return -1;
  const slotW = t.w / TOOLS.length;
  const i = Math.floor((x - t.x) / slotW);
  return i >= 0 && i < TOOLS.length ? i : -1;
}

function shopCropAt(x, y) {
  const s = LAYOUT.shop;
  if (!inRect(x, y, s)) return -1;
  const rowH = 44;
  const i = Math.floor((y - (s.y + 52)) / rowH);
  return i >= 0 && i < cropKeys().length ? i : -1;
}

function playResult(result) {
  if (result === 'plant') sfx.plant();
  else if (result === 'water') sfx.water();
  else if (result === 'harvest') sfx.harvest();
  else if (result === 'weed') sfx.weed();
  else if (result === 'moth') sfx.moth();
  else if (result === 'coin') sfx.coin();
  else if (result === 'error') sfx.error();
}

// Click on the play screen. Returns 'day' | 'season' | 'year' when the day ends.
export function handlePlayClick(garden, x, y) {
  unlockAudio();
  const toolIdx = toolIndexAt(x, y);
  if (toolIdx >= 0) {
    garden.tool = TOOLS[toolIdx];
    setMessage(garden, toolHint(garden.tool));
    return null;
  }
  const shopIdx = shopCropAt(x, y);
  if (shopIdx >= 0) {
    const key = cropKeys()[shopIdx];
    garden.selectedCrop = key;
    garden.tool = 'plant';
    playResult(buySeeds(garden, key, 1));
    return null;
  }
  if (inRect(x, y, LAYOUT.well)) {
    playResult(refillWater(garden));
    return null;
  }
  if (inRect(x, y, LAYOUT.endDay)) {
    const result = endDay(garden);
    if (result === 'season') sfx.season();
    else if (result === 'year') sfx.dayEnd();
    else sfx.dayEnd();
    return result;
  }
  const plotIdx = plotIndexAt(garden, x, y);
  if (plotIdx >= 0) {
    playResult(applyTool(garden, plotIdx));
    return null;
  }
  return null;
}

export function toolHint(tool) {
  if (tool === 'plant') return 'Planting — pick a seed in the shop, then click a bed.';
  if (tool === 'water') return 'Watering — click a planted bed. Watered crops grow overnight.';
  if (tool === 'harvest') return 'Harvesting — click a ripe crop to sell it for coins.';
  return 'Weeding — click a weed to pull it out.';
}

export function handleKey(garden, screen, key) {
  unlockAudio();
  if (key === 'm' || key === 'M') {
    toggleMute();
    return null;
  }
  if (screen === 'title') {
    if (key === 'Enter' || key === ' ') return 'start';
    return null;
  }
  if (screen === 'over') {
    if (key === 'r' || key === 'R' || key === 'Enter') return 'restart';
    return null;
  }
  // Play screen shortcuts.
  if (key >= '1' && key <= '4') {
    garden.selectedCrop = cropKeys()[Number(key) - 1];
    garden.tool = 'plant';
    setMessage(garden, toolHint('plant'));
    return null;
  }
  if (key === 'w' || key === 'W') { garden.tool = 'water'; setMessage(garden, toolHint('water')); return null; }
  if (key === 'h' || key === 'H') { garden.tool = 'harvest'; setMessage(garden, toolHint('harvest')); return null; }
  if (key === 'x' || key === 'X') { garden.tool = 'weed'; setMessage(garden, toolHint('weed')); return null; }
  if (key === ' ') {
    const result = endDay(garden);
    sfx.dayEnd();
    return result;
  }
  if (key === 'r' || key === 'R') return 'restart';
  return null;
}
