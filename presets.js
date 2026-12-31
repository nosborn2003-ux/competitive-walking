// Versions of the game to compare, shown in the test menu.
//
// Each preset lists only what is different from config.js. To make your own,
// add a line like this, using names from config.js:
//   "Faster": { momentum: { topSpeed: 4 } },
//
// The first preset is the one you get when you just open the game.

const PRESETS = {
  "Current": {},

  // An angle that is never reached, so the fast catch-up never starts.
  "Old camera": { camera: { sharpTurnAngle: 360 } },
};
