// The levels players can choose on the title screen, in order.

const LEVELS = [
  { map: "corridor", name: "Corridor" },
  { map: "giftShop", name: "Gift shop" },
];

// The game opens with the level in the address (from the test menu) or the one that was
// picked last. A test menu preset with a map that isn't a level stays as it is.
(function () {
  const isLevel = (name) => LEVELS.some((level) => level.map === name);
  const asked = new URLSearchParams(location.search).get("map");
  if (isLevel(asked)) CONFIG.map = asked;
  else if (isLevel(CONFIG.map) && isLevel(loadLevel())) CONFIG.map = loadLevel();
})();

// Some browsers block storage. The picker still works, but the choice is forgotten.
function loadLevel() {
  try {
    return localStorage.getItem("level");
  } catch {
    return null;
  }
}

function saveLevel(name) {
  try {
    localStorage.setItem("level", name);
  } catch {}
}
