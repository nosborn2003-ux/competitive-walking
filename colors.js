// Every color the player sees. Change one, save, and refresh the page.
//
// Colors are written as #RRGGBB. The ones marked "see-through" have two more
// digits at the end: 00 = invisible, ff = solid.
//
// Things in the 3D world are shaded by the light, so they look a little darker on
// screen than the color written here, and each side of a block looks different.

const COLORS = {
  // --- You ---
  playerBody: "#1c49d8", // cobalt
  playerHead: "#26214d",
  playerFace: "#ffd9b3",
  playerLegs: "#8f1a28", // deep cherry

  // --- Other people ---
  // Lists: each person gets a random one from each. Add or remove colors to change
  // the mix. Nobody gets hair or clothes too close to their skin color, so a face
  // always stands out.
  npcBodies: ["#cf9a2e", "#b0532f", "#7f8a3c", "#c98b80", "#6a4330"], // mustard, rust, avocado, dusty pink, chocolate
  npcSkins: ["#ffd9b3", "#eab88c", "#cf9766", "#a66f47", "#7f5238"], // light to deep
  npcHair: ["#2b2421", "#4a3426", "#6e4f35"], // dark to light brown

  faceContrast: 25, // how different hair and clothes must be from the skin; higher = stricter
  legBrightness: 0.65, // their legs are the body color made darker: 0 = black, 1 = same as the body

  // --- The place ---
  floorLight: "#eadfc6", // the two tile colors
  floorDark: "#d9ccb0",
  walls: "#8fb0a8",
  wallTrim: "#4f7a74",   // the bands along the walls on the way to the gift shop
  background: "#e5cfae", // above the walls: pale sand
  arrow: "#56e04a",      // on the walls at each turn; brighter than the door
  kiosk: "#1f4443",      // dark teal
  door: "#2fa344",       // grass; also the goal in the food court
  doorBorder: "#1f6a2c",
  restaurants: ["#cf9a2e", "#b0532f", "#c98b80", "#6a4330"], // signs and counters; no green, so the goal stands out
  restaurantInside: "#4a3426",
  table: "#a06a42",
  chair: "#e0b873",
  chairLeg: "#6a4330",
  stool: "#cf9a2e",
  coffeeShop: "#6a4330",
  coffeeCounter: "#a06a42",
  coffeeCup: "#fff6e6",
  fountain: "#c9b48f",
  water: "#a9d3cf",
  giftShop: "#cf9a2e",   // the front of the shop
  planter: "#6a4330",
  plant: "#7f8a3c",
  shadow: "#3a2a1a",
  shadowStrength: 0.4,   // 0 = no shadows, 1 = solid

  // --- During a run ---
  clockText: "#33241c",
  clockShadow: "#ffffff66",   // see-through
  hintPanel: "#e5cfaee6",     // behind the instructions; slightly see-through
  stickRing: "#ffffffb3",     // see-through
  stickFill: "#00000033",     // see-through; also the slide button while it is empty
  stickKnob: "#ffffffcc",     // see-through
  slideButton: "#1c49d8cc",   // cobalt like you; see-through
  slideButtonText: "#ffffff",

  pauseShade: "#00000066",    // over the game while it is paused; see-through

  // --- Start and finish screens ---
  screenBackground: "#e5cfae",
  titleText: "#222222",       // also your time on the finish screen
  bestText: "#222222",
  playButton: "#2fa344", // same as the door
  playButtonText: "#ffffff",
  levelButton: "#fff6e6",
  levelText: "#222222",
  levelPicked: "#1c49d8", // the level you will play; cobalt like you
  levelPickedText: "#ffffff",
  settingsText: "#222222",       // also "Back to title"
  settingsButton: "#fff6e6",
};

// Make the colors available to style.css, for example as var(--clockText).
for (const [name, color] of Object.entries(COLORS)) {
  if (typeof color === "string") document.documentElement.style.setProperty("--" + name, color);
}
