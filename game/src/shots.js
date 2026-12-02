// Moonlit Allotment — deterministic staging for screenshots. A URL like
// ?shot=garden&seed=1 replays the same scripted play every time, through the
// same rules real clicks use (plantSeed / waterPlot / endDay), with the seeded
// RNG, so the screenshots are real renders of the game's own code.

import { newGarden, plantSeed, waterPlot, endDay, harvestPlot, refillWater, isRipe } from './garden.js';

const FULL_PATTERN = [
  [0, 'moonpetal'], [1, 'sunberry'], [2, 'glowroot'], [3, 'starmelon'],
  [4, 'sunberry'], [5, 'moonpetal'], [6, 'starmelon'], [7, 'sunberry'],
  [8, 'glowroot'], [9, 'moonpetal'], [10, 'sunberry'], [11, 'glowroot'],
];

function waterAll(garden) {
  for (let i = 0; i < garden.plots.length; i++) {
    const plot = garden.plots[i];
    if (plot.crop && !plot.watered) {
      if (garden.water <= 0) refillWater(garden);
      waterPlot(garden, i);
    }
  }
}

function plantPattern(garden, pattern) {
  for (const [plot, crop] of pattern) {
    garden.selectedCrop = crop;
    garden.tool = 'plant';
    plantSeed(garden, plot);
  }
}

// Plant the full pattern on day 1, then water and sleep `days` nights.
function playDays(garden, days, pattern) {
  plantPattern(garden, pattern);
  for (let d = 0; d < days; d++) {
    waterAll(garden);
    endDay(garden);
  }
  return garden;
}

// Play a whole year: water every day, and every fourth day harvest what is
// ripe and replant the empty beds, so the year-end screen shows real earnings.
function playYear(garden) {
  plantPattern(garden, FULL_PATTERN);
  for (let d = 0; d < 28; d++) {
    waterAll(garden);
    if (d % 4 === 3) {
      for (let i = 0; i < garden.plots.length; i++) {
        if (garden.plots[i].crop && isRipe(garden.plots[i])) harvestPlot(garden, i);
      }
      for (let i = 0; i < garden.plots.length; i++) {
        if (!garden.plots[i].crop && !garden.plots[i].weed) {
          garden.selectedCrop = FULL_PATTERN[i][1];
          garden.tool = 'plant';
          plantSeed(garden, i);
        }
      }
    }
    endDay(garden);
  }
  return garden;
}

export function stageShot(shot, seed) {
  let garden;
  if (shot === 'title') {
    garden = newGarden(seed);
    return { garden, screen: 'title' };
  }
  if (shot === 'garden') {
    // Day 6, Summer: mixed stages across the beds, watering can in hand.
    garden = newGarden(seed);
    garden.seeds = { moonpetal: 6, sunberry: 6, glowroot: 6, starmelon: 6 };
    garden.coins = 46;
    playDays(garden, 5, FULL_PATTERN);
    garden.tool = 'water';
    garden.message = 'Day 6 — Spring. The beds are thirsty; the can is in your hand.';
    return { garden, screen: 'play' };
  }
  if (shot === 'harvest') {
    // Day 15, Autumn: ripe crops harvested for coins, fresh seeds in the ground.
    garden = newGarden(seed);
    garden.seeds = { moonpetal: 6, sunberry: 6, glowroot: 6, starmelon: 6 };
    playDays(garden, 14, FULL_PATTERN);
    for (let i = 0; i < garden.plots.length; i++) {
      if (garden.plots[i].crop && isRipe(garden.plots[i])) harvestPlot(garden, i);
    }
    plantPattern(garden, [[0, 'moonpetal'], [5, 'sunberry'], [9, 'glowroot']]);
    waterAll(garden);
    garden.tool = 'harvest';
    garden.message = 'Day 15 — Autumn. Ripe crops glow — harvest them for double Glowroot coins.';
    return { garden, screen: 'play' };
  }
  if (shot === 'year') {
    garden = newGarden(seed);
    garden.seeds = { moonpetal: 40, sunberry: 40, glowroot: 40, starmelon: 40 };
    playYear(garden);
    return { garden, screen: 'over' };
  }
  garden = newGarden(seed);
  return { garden, screen: 'play' };
}
