// Versions of the game to compare, shown in the test menu.
//
// Each preset lists only what is different from config.js. To make your own,
// add a line like this, using names from config.js:
//   "Bigger bunches": { clumps: { size: 7 } },
//
// The first preset is the one you get when you just open the game.

const PRESETS = {
  "Current": {},
};

// Numbers you can change with - and + in the test menu.
// Add needs: "name" to one to hide it unless that toggle is switched on.
const ADJUSTMENTS = [
  { label: "Slide time", setting: "slide.time", step: 0.1, min: 0.3, max: 2 },
  { label: "Slide recharge", setting: "slide.recharge", step: 0.25, min: 0, max: 5 },
  { label: "People", setting: "crowd.people", step: 10, min: 0, max: 250 },
  { label: "Kiosk width", setting: "kiosks.width", step: 0.5, min: 1, max: 5 },
  { label: "Space between", setting: "kiosks.gap", step: 1, min: 5, max: 30 },
  { label: "Share in bunches", setting: "clumps.share", step: 0.1, min: 0, max: 1 },
  { label: "Bunch size", setting: "clumps.size", step: 1, min: 2, max: 12 },
  { label: "Bunch width", setting: "clumps.width", step: 0.5, min: 1, max: 7 },
  { label: "Bunch speed", setting: "clumps.speed", step: 0.1, min: 0.4, max: 1.7 },
];
