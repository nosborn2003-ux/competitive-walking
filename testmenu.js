// The test menu: picks a preset, flips toggles, adjusts numbers, and restarts the run.
//
// The choice is kept in the page address, and every change reloads the page. This
// file runs before the rest of the game, so the other files just read CONFIG.
// Players don't see the menu. To show it, add ?test to the end of the address.

let crowdSeed = (function () {
  const address = new URLSearchParams(location.search);
  const presetNames = Object.keys(PRESETS);
  const preset = presetNames.includes(address.get("preset")) ? address.get("preset") : presetNames[0];
  const seed = Number(address.get("crowd")) || newCrowdSeed();

  // The preset first, then any toggles flipped by hand.
  applyChanges(CONFIG, PRESETS[preset], "");
  let changedByHand = false;
  for (const name of Object.keys(CONFIG.toggles)) {
    if (!address.has(name)) continue;
    const on = address.get(name) === "on";
    if (on !== CONFIG.toggles[name]) changedByHand = true;
    CONFIG.toggles[name] = on;
  }

  // Then any numbers changed with - and +.
  for (const { setting, min, max } of ADJUSTMENTS) {
    if (!address.has(setting)) continue;
    const value = Number(address.get(setting));
    if (!Number.isFinite(value)) continue;
    if (value !== getSetting(setting)) changedByHand = true;
    setSetting(setting, Math.min(Math.max(value, min), max));
  }

  function getSetting(path) {
    const [section, name] = path.split(".");
    return CONFIG[section][name];
  }

  function setSetting(path, value) {
    const [section, name] = path.split(".");
    CONFIG[section][name] = value;
  }

  function applyChanges(target, changes, path) {
    for (const [key, value] of Object.entries(changes)) {
      if (!(key in target)) {
        alert(`presets.js, "${preset}": there is no setting called ${path}${key} in config.js.`);
      } else if (typeof value === "object") {
        applyChanges(target[key], value, path + key + ".");
      } else {
        target[key] = value;
      }
    }
  }

  // --- The menu itself ---

  const menu = document.getElementById("menu");
  menu.hidden = !address.has("test"); // only shown when the address ends with ?test
  const list = document.createElement("div");
  list.id = "menu-list";
  list.hidden = true;

  addButton(menu, preset + (changedByHand ? " (changed)" : ""), false, () => {
    list.hidden = !list.hidden;
  });
  menu.append(list);

  for (const name of presetNames) {
    addButton(list, name, name === preset, () => go({ test: "", preset: name, crowd: crowdSeed }));
  }
  addLine();
  for (const [name, on] of Object.entries(CONFIG.toggles)) {
    addButton(list, `${name}: ${on ? "on" : "off"}`, on, () => {
      address.set(name, on ? "off" : "on");
      goSameCrowd();
    });
  }
  for (const adjustment of ADJUSTMENTS) {
    if (!adjustment.needs || CONFIG.toggles[adjustment.needs]) addAdjustment(adjustment);
  }
  addLine();
  const restart = addButton(list, "Restart", false, goSameCrowd);
  addButton(list, "New crowd", false, () => {
    address.set("crowd", newCrowdSeed());
    address.set("map", CONFIG.map);
    go(address);
  });

  // Touching the menu must not start the joystick.
  menu.addEventListener("pointerdown", (e) => e.stopPropagation());

  // A row with - and +. The new number is used from the next restart, so you can
  // tap several times first.
  function addAdjustment({ label, setting, step, min, max, map }) {
    const row = document.createElement("div");
    if (map) row.dataset.map = map; // map.js hides it on the other maps
    row.className = "adjustment";
    const text = document.createElement("span");
    let value = getSetting(setting);
    const show = () => { text.textContent = `${label}: ${value}`; };
    const change = (amount) => {
      value = Math.min(Math.max(value + amount, min), max);
      value = Math.round(value * 100) / 100; // avoid numbers like 0.30000000000000004
      address.set(setting, value);
      show();
      restart.textContent = "Restart to apply";
      restart.classList.add("selected");
    };
    show();
    addButton(row, "\u2212", false, () => change(-step));
    row.append(text);
    addButton(row, "+", false, () => change(step));
    list.append(row);
  }

  function addButton(parent, text, selected, onClick) {
    const button = document.createElement("button");
    button.textContent = text;
    button.classList.toggle("selected", selected);
    button.addEventListener("click", onClick);
    parent.append(button);
    return button;
  }

  function addLine() {
    list.append(document.createElement("hr"));
  }

  // Keep the crowd that is on screen, so versions can be compared.
  function goSameCrowd() {
    address.set("crowd", crowdSeed);
    address.set("map", CONFIG.map);
    go(address);
  }

  function go(choices) {
    const next = "?" + new URLSearchParams(choices).toString();
    if (next === location.search) location.reload();
    else location.search = next;
  }

  return seed;
})();

// Every run gets a new crowd, unless the test menu asks for the same one.
function newCrowdSeed() {
  return 1 + Math.floor(Math.random() * 999999);
}

