// Moonlit Allotment — tuning: crops, seasons, economy.
// Every number the garden rules use lives here so the balance is one edit away.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The allotment: 4 beds across, 3 down.
export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;

// A season is 7 days; a year is 4 seasons (28 days), then the year-end screen.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#8fd694', favoured: 'moonpetal', note: 'Moonpetals pay double' },
  { name: 'Summer', color: '#ffd166', favoured: 'sunberry', note: 'Sunberries pay double' },
  { name: 'Autumn', color: '#ef8354', favoured: 'glowroot', note: 'Glowroots pay double' },
  { name: 'Winter', color: '#a8d8ea', favoured: 'starmelon', note: 'Star Melons pay double' },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

// Crops: growDays counts watered days to ripen; stages draw sprout -> leaves -> buds -> ripe.
export const CROPS = {
  moonpetal: {
    name: 'Moonpetal', seedCost: 2, sellPrice: 6, growDays: 2,
    sprout: '#c9f2c7', leaf: '#5fae5a', bloom: '#e8d5ff', ripe: '#b388ff',
    desc: 'Fast. Ripe in 2 days.',
  },
  sunberry: {
    name: 'Sunberry', seedCost: 5, sellPrice: 14, growDays: 3,
    sprout: '#d8f3b0', leaf: '#4d9e4d', bloom: '#ffe066', ripe: '#ff6b35',
    desc: 'Steady. Ripe in 3 days.',
  },
  glowroot: {
    name: 'Glowroot', seedCost: 8, sellPrice: 22, growDays: 4,
    sprout: '#cfe8ff', leaf: '#3e7cb1', bloom: '#9be7ff', ripe: '#00e5ff',
    desc: 'Glows. Ripe in 4 days.',
  },
  starmelon: {
    name: 'Star Melon', seedCost: 10, sellPrice: 30, growDays: 5,
    sprout: '#ffe3c2', leaf: '#2e7d32', bloom: '#fff3b0', ripe: '#2ec4b6',
    desc: 'Slow. Ripe in 5 days.',
  },
};
export const CROP_ORDER = ['moonpetal', 'sunberry', 'glowroot', 'starmelon'];

// Energy: each day's actions. Planting, weeding and refilling the can cost 1;
// watering is free but limited by the can; harvesting is free.
export const ENERGY_PER_DAY = 12;
export const WATER_MAX = 6;
export const START_COINS = 20;

// Each morning a weed may sprout on a random plot, and a glow-moth may visit a crop.
export const WEED_CHANCE = 0.30;
export const MOTH_CHANCE = 0.22;

// Points: score is coins earned over the year plus a harvest bonus.
export const HARVEST_SCORE = 25;
export const SEASON_BONUS_SCORE = 100;
