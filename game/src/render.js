// Moonlit Allotment — every pixel the game draws: night sky, beds, crops at
// each growth stage, weeds, moths, the tool belt (with the watering can),
// the seed shop, the harvest inventory, the season calendar, and the screens.
// Drawing only reads the garden state; the rules live in garden.js.

import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, WATER_MAX, ENERGY_PER_DAY } from './config.js';
import { seasonOf, cropOf, isRipe, growthStage, sellPrice, TOOLS } from './garden.js';
import { LAYOUT } from './input.js';
import { isMuted } from './audio.js';

const TOOL_LABELS = { plant: 'Plant', water: 'Water', harvest: 'Harvest', weed: 'Weed' };
const TOOL_KEYS = { plant: '1-4', water: 'W', harvest: 'H', weed: 'X' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, garden) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, '#0d1b3e');
  grad.addColorStop(0.55, '#1c2f57');
  grad.addColorStop(1, '#2c4a6b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Stars, fixed by the garden seed so they never twinkle differently per run.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173 + 41) % CANVAS_W;
    const sy = (i * 97 + 13) % 120;
    ctx.globalAlpha = 0.35 + ((i * 37) % 60) / 100;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // The moon, top right.
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(1180, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath();
  ctx.arc(1168, 52, 7, 0, Math.PI * 2);
  ctx.arc(1190, 72, 5, 0, Math.PI * 2);
  ctx.fill();
  // Moonlight wash over the beds.
  ctx.fillStyle = 'rgba(255, 238, 194, 0.05)';
  ctx.fillRect(0, 130, CANVAS_W, 500);
}

function drawHud(ctx, garden) {
  const season = seasonOf(garden.day);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Moonlit Allotment', 60, 48);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText('Plant by moonlight. Water by day. Harvest before the year ends.', 60, 76);

  ctx.textAlign = 'right';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Coins  ${garden.coins}`, 1120, 40);
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText(`Score  ${garden.score}`, 1120, 68);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#a8d8ea';
  ctx.fillText(`Energy  ${garden.energy}/${ENERGY_PER_DAY}`, 1120, 96);
  ctx.fillStyle = '#7ec8e3';
  ctx.fillText(`Water  ${garden.water}/${WATER_MAX}`, 1120, 120);

  // Day + season chip, centre top.
  ctx.textAlign = 'center';
  ctx.fillStyle = season.color;
  roundRect(ctx, 520, 18, 240, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#1d2b1d';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Day ${garden.day} · ${season.name}`, 640, 47);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText(`${season.note} — day ${season.dayInSeason} of ${DAYS_PER_SEASON}`, 640, 84);
}

function drawCrop(ctx, x, y, size, cropKey, stage, moth) {
  const crop = CROPS[cropKey];
  const cx = x + size / 2;
  const base = y + size - 8;
  // Soil mound.
  ctx.fillStyle = '#5a3a28';
  ctx.beginPath();
  ctx.ellipse(cx, base, size * 0.32, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  const stemH = size * (0.22 + stage * 0.16);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + 4, base - stemH * 0.6, cx, base - stemH);
  ctx.stroke();
  if (stage === 0) {
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 7, base - 8, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, base - 8, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Leaves.
    ctx.fillStyle = crop.leaf;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * size * 0.16, base - stemH * 0.45, size * 0.16, size * 0.07, dir * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 1) {
      ctx.beginPath();
      ctx.ellipse(cx, base - stemH * 0.8, size * 0.12, size * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = crop.bloom;
      ctx.beginPath();
      ctx.arc(cx, base - stemH - 6, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      // Ripe: glowing fruit.
      ctx.save();
      ctx.shadowColor = crop.ripe;
      ctx.shadowBlur = 16;
      ctx.fillStyle = crop.ripe;
      for (const [dx, dy] of [[-12, -8], [10, -14], [0, -26]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base - stemH + dy, size * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = crop.bloom;
      ctx.beginPath();
      ctx.arc(cx, base - stemH - 4, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (moth) drawMoth(ctx, cx, base - stemH - 26);
}

function drawWeed(ctx, x, y, size) {
  const cx = x + size / 2;
  const base = y + size - 8;
  ctx.strokeStyle = '#3f6b2f';
  ctx.lineWidth = 3;
  for (const [dx, h] of [[-14, 26], [-5, 36], [5, 30], [14, 22]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, base);
    ctx.quadraticCurveTo(cx + dx + 3, base - h * 0.7, cx + dx + 8, base - h);
    ctx.stroke();
  }
}

function drawMoth(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
  ctx.shadowColor = '#ffe9a8';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(x - 6, y, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(x + 6, y, 7, 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4f2a';
  ctx.beginPath();
  ctx.ellipse(x, y, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBeds(ctx, garden, hoverPlot) {
  const b = LAYOUT.beds;
  const cellW = (b.w - (b.cols - 1) * b.gap) / b.cols;
  const cellH = (b.h - (b.rows - 1) * b.gap) / b.rows;
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('The Beds', b.x, b.y - 12);
  garden.plots.forEach((plot, i) => {
    const col = i % b.cols;
    const row = Math.floor(i / b.cols);
    const x = b.x + col * (cellW + b.gap);
    const y = b.y + row * (cellH + b.gap);
    ctx.fillStyle = plot.watered ? '#4a3220' : '#6b4a2f';
    roundRect(ctx, x, y, cellW, cellH, 10);
    ctx.fill();
    ctx.strokeStyle = hoverPlot === i ? '#ffd166' : '#8a6a45';
    ctx.lineWidth = hoverPlot === i ? 3 : 1.5;
    ctx.stroke();
    // Soil rows.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.moveTo(x + 10, y + (cellH / 4) * r);
      ctx.lineTo(x + cellW - 10, y + (cellH / 4) * r);
      ctx.stroke();
    }
    if (plot.crop) {
      drawCrop(ctx, x + 14, y + 10, Math.min(cellW, cellH) - 28, plot.crop, growthStage(plot), plot.moth);
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = isRipe(plot) ? '#ffd166' : '#e8e0cc';
      ctx.textAlign = 'center';
      const label = isRipe(plot) ? `${CROPS[plot.crop].name} — RIPE!` : CROPS[plot.crop].name;
      ctx.fillText(label, x + cellW / 2, y + cellH - 8);
      ctx.textAlign = 'left';
      if (plot.watered) {
        drawDroplet(ctx, x + 14, y + 14);
      }
    } else if (plot.weed) {
      drawWeed(ctx, x + 14, y + 10, Math.min(cellW, cellH) - 28);
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = '#8fd694';
      ctx.textAlign = 'center';
      ctx.fillText('Weed — pull it!', x + cellW / 2, y + cellH - 8);
      ctx.textAlign = 'left';
    } else {
      ctx.font = '14px Georgia, serif';
      ctx.fillStyle = 'rgba(245,240,225,0.45)';
      ctx.textAlign = 'center';
      ctx.fillText('empty bed', x + cellW / 2, y + cellH / 2);
      ctx.textAlign = 'left';
    }
  });
}

function drawDroplet(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#7ec8e3';
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.quadraticCurveTo(x + 6, y + 1, x, y + 6);
  ctx.quadraticCurveTo(x - 6, y + 1, x, y - 7);
  ctx.fill();
  ctx.restore();
}

function drawSproutIcon(ctx, cx, cy, selected) {
  ctx.save();
  ctx.strokeStyle = selected ? '#ffd166' : '#8fd694';
  ctx.fillStyle = selected ? '#ffd166' : '#8fd694';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 10);
  ctx.lineTo(cx, cy - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy - 4, 9, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + 8, cy - 4, 9, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBasketIcon(ctx, cx, cy, selected) {
  ctx.save();
  ctx.strokeStyle = selected ? '#ffd166' : '#e8b04b';
  ctx.fillStyle = selected ? '#ffd166' : '#e8b04b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - 4);
  ctx.lineTo(cx + 14, cy - 4);
  ctx.lineTo(cx + 10, cy + 12);
  ctx.lineTo(cx - 10, cy + 12);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 6, cy - 8, 4, 0, Math.PI * 2);
  ctx.arc(cx + 5, cy - 9, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeedIcon(ctx, cx, cy, selected) {
  ctx.save();
  ctx.strokeStyle = selected ? '#ffd166' : '#5fae5a';
  ctx.lineWidth = 3;
  for (const [dx, h] of [[-10, 18], [-3, 24], [4, 20], [11, 14]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 12);
    ctx.quadraticCurveTo(cx + dx + 2, cy + 12 - h * 0.7, cx + dx + 5, cy + 12 - h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, s, selected) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = selected ? '#ffd166' : '#7ec8e3';
  // Body.
  roundRect(ctx, 0, 8, 34, 22, 6);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = selected ? '#ffd166' : '#7ec8e3';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(32, 14);
  ctx.lineTo(46, 2);
  ctx.stroke();
  // Handle.
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(17, 8, 9, Math.PI, 0);
  ctx.stroke();
  // Drops.
  ctx.fillStyle = '#a8d8ea';
  ctx.beginPath();
  ctx.arc(50, 8, 2.5, 0, Math.PI * 2);
  ctx.arc(54, 14, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToolBelt(ctx, garden) {
  const t = LAYOUT.toolBelt;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('Tools', t.x, t.y - 12);
  const slotW = t.w / TOOLS.length;
  TOOLS.forEach((tool, i) => {
    const x = t.x + i * slotW;
    const selected = garden.tool === tool;
    ctx.fillStyle = selected ? '#3d5a3d' : '#22344f';
    roundRect(ctx, x + 4, t.y, slotW - 8, t.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : '#4a5a75';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    if (tool === 'water') {
      drawWateringCan(ctx, x + 16, t.y + 16, 1.1, selected);
    } else if (tool === 'plant') {
      drawSproutIcon(ctx, x + slotW / 2, t.y + 30, selected);
    } else if (tool === 'harvest') {
      drawBasketIcon(ctx, x + slotW / 2, t.y + 30, selected);
    } else {
      drawWeedIcon(ctx, x + slotW / 2, t.y + 30, selected);
    }
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = selected ? '#ffd166' : '#e8e0cc';
    ctx.textAlign = 'center';
    ctx.fillText(`${TOOL_LABELS[tool]}  (${TOOL_KEYS[tool]})`, x + slotW / 2, t.y + 62);
    ctx.textAlign = 'left';
  });
  if (garden.tool === 'plant') {
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = '#c9d6e8';
    ctx.fillText(`Planting: ${CROPS[garden.selectedCrop].name} — pick another seed in the shop.`, t.x, t.y + t.h + 22);
  }
}

function drawShop(ctx, garden) {
  const s = LAYOUT.shop;
  ctx.fillStyle = '#1d2b45';
  roundRect(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#4a5a75';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('Seed Shop — click to buy & select', s.x + 16, s.y + 28);
  CROP_ORDER.forEach((key, i) => {
    const y = s.y + 52 + i * 44;
    const selected = garden.selectedCrop === key;
    if (selected) {
      ctx.fillStyle = '#2c4a6b';
      roundRect(ctx, s.x + 8, y - 18, s.w - 16, 38, 8);
      ctx.fill();
    }
    ctx.fillStyle = CROPS[key].ripe;
    ctx.beginPath();
    ctx.arc(s.x + 28, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#f5f0e1';
    ctx.fillText(`${CROPS[key].name} — ${CROPS[key].desc}`, s.x + 46, y + 5);
    ctx.textAlign = 'right';
    ctx.fillStyle = garden.seeds[key] > 0 ? '#ffd166' : '#8a94a6';
    ctx.fillText(`${CROPS[key].seedCost}c · own ${garden.seeds[key]}`, s.x + s.w - 16, y + 5);
    ctx.textAlign = 'left';
  });
  // Harvest inventory.
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText(`Harvest basket — ${garden.harvested} picked this year`, s.x + 16, s.y + 52 + CROP_ORDER.length * 44 + 8);
  ctx.font = '15px Georgia, serif';
  const parts = CROP_ORDER.filter((k) => garden.harvest[k] > 0).map((k) => `${CROPS[k].name} ×${garden.harvest[k]}`);
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText(parts.length > 0 ? parts.join('   ') : 'Nothing harvested yet — ripe crops sell the moment you pick them.', s.x + 16, s.y + 52 + CROP_ORDER.length * 44 + 30);
}

function drawCalendar(ctx, garden) {
  const c = LAYOUT.calendar;
  ctx.fillStyle = '#1d2b45';
  roundRect(ctx, c.x, c.y, c.w, c.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#4a5a75';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('Season Calendar', c.x + 16, c.y + 28);
  const cellW = (c.w - 32) / TOTAL_DAYS;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const season = seasonOf(d);
    const x = c.x + 16 + (d - 1) * cellW;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = d === garden.day ? 1 : d < garden.day ? 0.35 : 0.75;
    roundRect(ctx, x + 1, c.y + 44, cellW - 2, 34, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === garden.day) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#c9d6e8';
  ctx.textAlign = 'left';
  let sx = c.x + 16;
  SEASONS.forEach((season, i) => {
    ctx.fillStyle = season.color;
    ctx.fillText(season.name, sx, c.y + 98);
    sx += DAYS_PER_SEASON * cellW;
  });
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText(`${seasonOf(garden.day).name} favours ${CROPS[seasonOf(garden.day).favoured].name} — double price.`, c.x + 16, c.y + 118);
}

function drawSideButtons(ctx, garden) {
  const w = LAYOUT.well;
  ctx.fillStyle = garden.water >= WATER_MAX ? '#2c4a6b' : '#3d6b8e';
  roundRect(ctx, w.x, w.y, w.w, w.h, 10);
  ctx.fill();
  ctx.fillStyle = '#f5f0e1';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Refill at the Well', w.x + w.w / 2, w.y + 31);
  const e = LAYOUT.endDay;
  ctx.fillStyle = '#7a5a2e';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffeec2';
  ctx.fillText('End Day  (Space)', e.x + e.w / 2, e.y + 31);
  ctx.textAlign = 'left';
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#8a94a6';
  ctx.fillText(`M: ${isMuted() ? 'unmute sound' : 'mute sound'} · R: restart`, 800, 648);
}

function drawMessage(ctx, garden) {
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#ffeec2';
  ctx.textAlign = 'center';
  ctx.fillText(garden.message, CANVAS_W / 2, 768);
  ctx.textAlign = 'left';
}

function drawTitleScreen(ctx, garden) {
  drawSky(ctx, garden);
  // A sleepy garden backdrop: a few beds with sprouts.
  ctx.fillStyle = 'rgba(20, 32, 56, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeec2';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Moonlit Allotment', CANVAS_W / 2, 250);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText('A gardening game in four seasons', CANVAS_W / 2, 296);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#f5f0e1';
  ctx.fillText('Plant seeds · Water them · Harvest ripe crops · Mind the weeds and glow-moths', CANVAS_W / 2, 360);
  ctx.fillText('Each season pays double for one crop — plant what the season rewards.', CANVAS_W / 2, 390);
  ctx.fillText('28 days. One year. How rich can your garden grow?', CANVAS_W / 2, 420);
  const b = LAYOUT.title;
  ctx.fillStyle = '#7a5a2e';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffeec2';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Start Gardening  (Enter)', CANVAS_W / 2, b.y + 45);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#8a94a6';
  ctx.fillText('Mouse to plant, water and harvest · Keys 1-4 seeds · W water · H harvest · X weed · Space end day', CANVAS_W / 2, 680);
  ctx.textAlign = 'left';
}

function drawYearEndScreen(ctx, garden) {
  drawSky(ctx, garden);
  ctx.fillStyle = 'rgba(20, 32, 56, 0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffeec2';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The Year Is Done', CANVAS_W / 2, 200);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#c9d6e8';
  ctx.fillText('Four seasons of moonlight, mud and harvest.', CANVAS_W / 2, 244);
  const rows = [
    ['Final Score', `${garden.score}`],
    ['Coins earned', `${garden.earned}`],
    ['Crops harvested', `${garden.harvested}`],
    ['Seeds planted', `${garden.planted}`],
    ['Beds watered', `${garden.watered}`],
    ['Weeds pulled', `${garden.weedsPulled}`],
    ['Moths shooed', `${garden.mothsShooed}`],
    ['Best single day', `${garden.bestDay} coins`],
  ];
  ctx.font = '20px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const y = 300 + i * 34;
    ctx.fillStyle = '#c9d6e8';
    ctx.textAlign = 'right';
    ctx.fillText(label, CANVAS_W / 2 - 20, y);
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'left';
    ctx.fillText(value, CANVAS_W / 2 + 20, y);
  });
  const b = LAYOUT.title;
  ctx.fillStyle = '#7a5a2e';
  roundRect(ctx, b.x, b.y + 40, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffeec2';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Garden Again  (R)', CANVAS_W / 2, b.y + 85);
  ctx.textAlign = 'left';
}

export function render(ctx, garden, screen, hoverPlot) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (screen === 'title') {
    drawTitleScreen(ctx, garden);
    return;
  }
  if (screen === 'over') {
    drawYearEndScreen(ctx, garden);
    return;
  }
  drawSky(ctx, garden);
  drawHud(ctx, garden);
  drawBeds(ctx, garden, hoverPlot);
  drawToolBelt(ctx, garden);
  drawShop(ctx, garden);
  drawCalendar(ctx, garden);
  drawSideButtons(ctx, garden);
  drawMessage(ctx, garden);
}
