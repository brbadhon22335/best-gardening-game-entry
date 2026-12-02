// Moonlit Allotment — the garden itself: plots, crops, water, weeds, moths,
// the seed and harvest inventories, coins, energy, and the day/season calendar.
// Every rule the game plays by lives here; render.js only draws this state.

import {
  COLS, ROWS, PLOT_COUNT, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS,
  TOTAL_DAYS, ENERGY_PER_DAY, WATER_MAX, START_COINS, WEED_CHANCE,
  MOTH_CHANCE, HARVEST_SCORE, SEASON_BONUS_SCORE,
} from './config.js';
import { makeRng } from './random.js';

export const TOOLS = ['plant', 'water', 'harvest', 'weed'];

export function newGarden(seed) {
  return {
    seed,
    rng: makeRng(seed),
    day: 1,
    coins: START_COINS,
    energy: ENERGY_PER_DAY,
    water: WATER_MAX,
    selectedCrop: 'moonpetal',
    tool: 'plant',
    score: 0,
    harvested: 0,
    earned: 0,
    planted: 0,
    watered: 0,
    weedsPulled: 0,
    mothsShooed: 0,
    bestDay: 0,
    message: 'Welcome to your allotment. Plant a seed to begin.',
    messageAge: 0,
    // Seed inventory: how many seeds of each crop the player owns.
    seeds: { moonpetal: 3, sunberry: 1, glowroot: 0, starmelon: 0 },
    // Harvest inventory: how many of each crop were gathered (sold at once for coins).
    harvest: { moonpetal: 0, sunberry: 0, glowroot: 0, starmelon: 0 },
    // One plot: { crop: key|null, growth: watered days, watered: bool, weed: bool, moth: bool }
    plots: Array.from({ length: PLOT_COUNT }, () => ({
      crop: null, growth: 0, watered: false, weed: false, moth: false,
    })),
    over: false,
  };
}

export function seasonOf(day) {
  const idx = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return { ...SEASONS[idx], index: idx, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

export function cropOf(plot) {
  return plot.crop ? CROPS[plot.crop] : null;
}

export function isRipe(plot) {
  const crop = cropOf(plot);
  return !!crop && plot.growth >= crop.growDays;
}

// Growth stage 0..3 for drawing: sprout, leaves, buds, ripe.
export function growthStage(plot) {
  const crop = cropOf(plot);
  if (!crop) return -1;
  if (isRipe(plot)) return 3;
  return Math.min(2, Math.floor((plot.growth / crop.growDays) * 3));
}

function seasonBonus(garden, cropKey) {
  return seasonOf(garden.day).favoured === cropKey ? 2 : 1;
}

export function sellPrice(garden, cropKey) {
  return CROPS[cropKey].sellPrice * seasonBonus(garden, cropKey);
}

function spendEnergy(garden, cost) {
  if (garden.energy < cost) {
    garden.message = 'Out of energy for today — end the day to rest.';
    return false;
  }
  garden.energy -= cost;
  return true;
}

export function setMessage(garden, text) {
  garden.message = text;
  garden.messageAge = 0;
}

export function plantSeed(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (garden.over) return 'over';
  if (plot.crop) { setMessage(garden, 'That bed is already planted.'); return 'error'; }
  if (plot.weed) { setMessage(garden, 'Pull the weed first.'); return 'error'; }
  const key = garden.selectedCrop;
  if (garden.seeds[key] <= 0) {
    setMessage(garden, `No ${CROPS[key].name} seeds left — buy more in the shop.`);
    return 'error';
  }
  if (!spendEnergy(garden, 1)) return 'error';
  garden.seeds[key] -= 1;
  plot.crop = key;
  plot.growth = 0;
  plot.watered = false;
  garden.planted += 1;
  setMessage(garden, `Planted a ${CROPS[key].name} seed. Water it to help it grow.`);
  return 'plant';
}

export function waterPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (garden.over) return 'over';
  if (!plot.crop) { setMessage(garden, 'Nothing to water here.'); return 'error'; }
  if (plot.watered) { setMessage(garden, 'Already watered today.'); return 'error'; }
  if (garden.water <= 0) { setMessage(garden, 'The can is empty — refill it at the well.'); return 'error'; }
  garden.water -= 1;
  plot.watered = true;
  garden.watered += 1;
  setMessage(garden, `Watered the ${CROPS[plot.crop].name}. It will grow overnight.`);
  return 'water';
}

export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (garden.over) return 'over';
  if (!plot.crop) { setMessage(garden, 'Nothing to harvest here.'); return 'error'; }
  if (!isRipe(plot)) {
    setMessage(garden, `The ${CROPS[plot.crop].name} is not ripe yet — water it.`);
    return 'error';
  }
  const key = plot.crop;
  const price = sellPrice(garden, key);
  garden.coins += price;
  garden.earned += price;
  garden.harvest[key] += 1;
  garden.harvested += 1;
  garden.score += HARVEST_SCORE;
  plot.crop = null;
  plot.growth = 0;
  plot.watered = false;
  setMessage(garden, `Harvested ${CROPS[key].name} for ${price} coins${price > CROPS[key].sellPrice ? ' (season bonus!)' : ''}.`);
  return 'harvest';
}

export function pullWeed(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (garden.over) return 'over';
  if (!plot.weed) { setMessage(garden, 'No weed here.'); return 'error'; }
  if (!spendEnergy(garden, 1)) return 'error';
  plot.weed = false;
  garden.weedsPulled += 1;
  setMessage(garden, 'Weed pulled. The bed breathes again.');
  return 'weed';
}

export function shooMoth(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (garden.over) return 'over';
  if (!plot.moth) return 'error';
  plot.moth = false;
  garden.mothsShooed += 1;
  setMessage(garden, 'Shooed the glow-moth away before it nibbled.');
  return 'moth';
}

export function refillWater(garden) {
  if (garden.over) return 'over';
  if (garden.water >= WATER_MAX) { setMessage(garden, 'The can is already full.'); return 'error'; }
  if (!spendEnergy(garden, 1)) return 'error';
  garden.water = WATER_MAX;
  setMessage(garden, 'Refilled the watering can at the well.');
  return 'water';
}

export function buySeeds(garden, cropKey, count = 1) {
  if (garden.over) return 'over';
  const cost = CROPS[cropKey].seedCost * count;
  if (garden.coins < cost) {
    setMessage(garden, `Not enough coins for ${CROPS[cropKey].name} seeds (${cost}c).`);
    return 'error';
  }
  garden.coins -= cost;
  garden.seeds[cropKey] += count;
  setMessage(garden, `Bought ${count} ${CROPS[cropKey].name} seed${count > 1 ? 's' : ''} for ${cost} coins.`);
  return 'coin';
}

export function applyTool(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (plot.moth) return shooMoth(garden, plotIndex);
  if (garden.tool === 'plant') return plantSeed(garden, plotIndex);
  if (garden.tool === 'water') return waterPlot(garden, plotIndex);
  if (garden.tool === 'harvest') return harvestPlot(garden, plotIndex);
  if (garden.tool === 'weed') return pullWeed(garden, plotIndex);
  return 'error';
}

// Advance to the next morning: watered crops grow, weeds and moths may arrive,
// the season may turn, energy and water reset. Returns 'day' | 'season' | 'year'.
export function endDay(garden) {
  if (garden.over) return 'over';
  const dayEarned = garden.earned - (garden.dayStartEarned ?? 0);
  garden.bestDay = Math.max(garden.bestDay, dayEarned);
  garden.dayStartEarned = garden.earned;

  for (const plot of garden.plots) {
    if (plot.crop && plot.watered) plot.growth += 1;
    if (plot.crop && plot.moth) plot.growth = Math.max(0, plot.growth - 1);
    plot.watered = false;
    plot.moth = false;
  }

  const prevSeason = seasonOf(garden.day);
  garden.day += 1;

  if (garden.day > TOTAL_DAYS) {
    garden.over = true;
    garden.score += garden.earned;
    setMessage(garden, 'The year is done — what a garden!');
    return 'year';
  }

  garden.energy = ENERGY_PER_DAY;
  garden.water = WATER_MAX;

  const season = seasonOf(garden.day);
  const seasonTurned = season.index !== prevSeason.index;
  if (seasonTurned) {
    garden.score += SEASON_BONUS_SCORE;
    setMessage(garden, `${season.name} arrives! ${season.note}.`);
    return 'season';
  }

  // Morning surprises: a weed on a random plot, a moth on a random crop.
  if (garden.rng() < WEED_CHANCE) {
    const idx = Math.floor(garden.rng() * PLOT_COUNT);
    const plot = garden.plots[idx];
    if (!plot.weed && !plot.crop) plot.weed = true;
  }
  if (garden.rng() < MOTH_CHANCE) {
    const cropped = garden.plots.map((p, i) => (p.crop ? i : -1)).filter((i) => i >= 0);
    if (cropped.length > 0) {
      const idx = cropped[Math.floor(garden.rng() * cropped.length)];
      garden.plots[idx].moth = true;
      setMessage(garden, 'A glow-moth is nibbling a crop — click it to shoo it away!');
      return 'day';
    }
  }
  setMessage(garden, `Day ${garden.day} — ${season.name}. The garden wakes up.`);
  return 'day';
}

export function plotAt(garden, col, row) {
  return row * COLS + col;
}

export function cropKeys() {
  return [...CROP_ORDER];
}
