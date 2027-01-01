// Versions of the game to compare, shown in the test menu.
//
// Each preset lists only what is different from config.js. To make your own,
// add a line like this, using names from config.js:
//   "Bigger bunches": { clumps: { size: 7 } },
//
// The first preset is the one you get when you just open the game.

const PRESETS = {
  "Current": {},
  "Food court": { map: "foodCourt" },
};

// Numbers you can change with - and + in the test menu.
// Add needs: "name" to one to hide it unless that toggle is switched on, and
// map: "name" to show it only on that map.
const ADJUSTMENTS = [
  { label: "Slide time", setting: "slide.time", step: 0.1, min: 0.3, max: 2 },
  { label: "Slide recharge", setting: "slide.recharge", step: 0.25, min: 0, max: 5 },
  { label: "People", setting: "crowd.people", step: 10, min: 0, max: 250, map: "corridor" },
  { label: "People", setting: "giftShop.people", step: 10, min: 0, max: 250, map: "giftShop" },
  { label: "People in line", setting: "giftShop.peopleInLine", step: 1, min: 0, max: 8, map: "giftShop" },
  { label: "Look into turns from", setting: "giftShop.bendLookAhead", step: 1, min: 4, max: 25, map: "giftShop" },
  { label: "Stick realigns in", setting: "giftShop.bendAlignTime", step: 0.1, min: 0.1, max: 2, map: "giftShop" },
  { label: "Most camera turn", setting: "giftShop.bendMostTurn", step: 10, min: 0, max: 90, map: "giftShop" },
  { label: "Kiosk width", setting: "kiosks.width", step: 0.5, min: 1, max: 5, map: "corridor" },
  { label: "Space between", setting: "kiosks.gap", step: 1, min: 5, max: 30, map: "corridor" },
  { label: "Share in bunches", setting: "clumps.share", step: 0.1, min: 0, max: 1, map: "corridor" },
  { label: "Bunch size", setting: "clumps.size", step: 1, min: 2, max: 12, map: "corridor" },
  { label: "Bunch width", setting: "clumps.width", step: 0.5, min: 1, max: 7, map: "corridor" },
  { label: "Bunch speed", setting: "clumps.speed", step: 0.1, min: 0.4, max: 1.7, map: "corridor" },
];
