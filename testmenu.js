// The test menu: picks a preset, flips toggles, and restarts the run.
//
// The choice is kept in the page address, and every change reloads the page. This
// file runs before the rest of the game, so the other files just read CONFIG.

const crowdSeed = (function () {
  const address = new URLSearchParams(location.search);
  const presetNames = Object.keys(PRESETS);
  const preset = presetNames.includes(address.get("preset")) ? address.get("preset") : presetNames[0];
  const seed = Number(address.get("crowd")) || 1;

  // The preset first, then any toggles flipped by hand.
  applyChanges(CONFIG, PRESETS[preset], "");
  let changedByHand = false;
  for (const name of Object.keys(CONFIG.toggles)) {
    if (!address.has(name)) continue;
    const on = address.get(name) === "on";
    if (on !== CONFIG.toggles[name]) changedByHand = true;
    CONFIG.toggles[name] = on;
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
  const list = document.createElement("div");
  list.id = "menu-list";
  list.hidden = true;

  addButton(menu, preset + (changedByHand ? " (changed)" : ""), false, () => {
    list.hidden = !list.hidden;
  });
  menu.append(list);

  for (const name of presetNames) {
    addButton(list, name, name === preset, () => go({ preset: name, crowd: seed }));
  }
  if (Object.keys(CONFIG.toggles).length > 0) addLine();
  for (const [name, on] of Object.entries(CONFIG.toggles)) {
    addButton(list, `${name}: ${on ? "on" : "off"}`, on, () => {
      address.set(name, on ? "off" : "on");
      go(address);
    });
  }
  addLine();
  addButton(list, "Restart", false, () => location.reload());
  addButton(list, "New crowd", false, () => {
    address.set("crowd", 1 + Math.floor(Math.random() * 9999));
    go(address);
  });

  // Touching the menu must not start the joystick.
  menu.addEventListener("pointerdown", (e) => e.stopPropagation());

  function addButton(parent, text, selected, onClick) {
    const button = document.createElement("button");
    button.textContent = text;
    button.classList.toggle("selected", selected);
    button.addEventListener("click", onClick);
    parent.append(button);
  }

  function addLine() {
    list.append(document.createElement("hr"));
  }

  function go(choices) {
    location.search = new URLSearchParams(choices).toString();
  }

  return seed;
})();
