// One run: the clock, the best time, and the start and finish screen.

const run = (function () {
  const clock = document.getElementById("clock");
  const screen = document.getElementById("screen");
  const title = document.getElementById("title");
  const bestLine = document.getElementById("best");
  const gameName = title.textContent;
  const picker = document.getElementById("levels");
  const play = document.getElementById("play");
  const backToTitle = document.getElementById("back-to-title");
  const pause = document.getElementById("pause");
  const pauseMenu = document.getElementById("pause-menu");
  const hint = document.getElementById("hint");

  // Times are only comparable when the settings are the same, so each level and each
  // version of the game keeps its own best time. Sound settings and switched-off
  // toggles don't matter.
  function bestKey() {
    const togglesOn = Object.fromEntries(Object.entries(CONFIG.toggles).filter(([, on]) => on));
    return "best-time-" + hash(JSON.stringify({
      ...CONFIG,
      toggles: togglesOn,
      sound: undefined,
      // The corridor's best times are from before there were other maps.
      map: isCorridor ? undefined : CONFIG.map,
      // Each map only depends on its own numbers.
      foodCourt: CONFIG.map === "foodCourt" ? CONFIG.foodCourt : undefined,
      giftShop: CONFIG.map === "giftShop" ? CONFIG.giftShop : undefined,
    }));
  }

  let state = "screen"; // "screen", "ready" (waiting for the first move) or "running"
  let time = 0;
  let best = null;
  let paused = false;
  let resuming = false; // the menu is closed, but the game waits until you hold the stick again
  clock.hidden = pause.hidden = hint.hidden = pauseMenu.hidden = true;

  for (const level of LEVELS) {
    const button = document.createElement("button");
    button.textContent = level.name;
    button.dataset.level = level.map;
    button.addEventListener("click", () => {
      sound.button();
      setMap(level.map);
      saveLevel(level.map);
      showLevel();
    });
    picker.append(button);
  }
  backToTitle.addEventListener("click", () => {
    sound.button();
    showTitle();
  });
  showTitle();

  function showTitle() {
    title.textContent = gameName;
    screen.classList.remove("finished");
    play.textContent = "Play";
    picker.hidden = false;
    backToTitle.hidden = true;
    showLevel();
  }

  // Everything that depends on which level is picked.
  function showLevel() {
    for (const button of picker.children) button.classList.toggle("selected", button.dataset.level === CONFIG.map);
    document.getElementById("goal-text").textContent = map.goalText;
    best = loadBest();
    showBest();
  }

  // Without a best time the line stays empty, so nothing moves when you switch levels.
  function showBest() {
    bestLine.textContent = best === null ? "\u00a0" : `Best ${format(best)}`;
  }

  pause.addEventListener("click", () => {
    sound.button();
    stick.release();
    paused = true;
    hint.hidden = true;
    pauseMenu.hidden = false;
  });
  document.getElementById("resume").addEventListener("click", () => {
    sound.button();
    paused = false;
    pauseMenu.hidden = true;
    resuming = state === "running";
    hint.hidden = false;
  });
  document.getElementById("leave").addEventListener("click", () => {
    sound.button();
    sound.music("title");
    showScreen();
    showTitle();
  });

  // Touching these must not start the joystick.
  for (const part of [screen, pause, pauseMenu]) {
    part.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  function start() {
    state = "ready";
    document.body.classList.add("playing");
    time = 0;
    paused = resuming = false;
    screen.hidden = pauseMenu.hidden = true;
    clock.hidden = pause.hidden = hint.hidden = false;
  }

  // Whether the game stands still, because it is paused or waits for the stick after that.
  function isFrozen(moving) {
    if (resuming && moving) {
      resuming = false;
      hint.hidden = true;
    }
    return paused || resuming;
  }

  // The clock starts when you first move.
  function tick(dt, moving) {
    if (state === "ready" && moving) {
      state = "running";
      hint.hidden = true;
    }
    if (state === "running") time += dt;
  }

  // From the game to the start or finish screen.
  function showScreen() {
    state = "screen";
    document.body.classList.remove("playing");
    screen.hidden = false;
    clock.hidden = pause.hidden = hint.hidden = pauseMenu.hidden = true;
  }

  function end() {
    showScreen();
    if (best === null || time < best) {
      best = time;
      saveBest(best);
    }
    // Your time takes the place of the title.
    title.textContent = format(time);
    screen.classList.add("finished");
    showBest();
    play.textContent = "Play again";
    picker.hidden = true;
    backToTitle.hidden = false;
  }

  // The part of the start and finish screen without text, in pixels from the top.
  function openSpace() {
    return {
      top: title.getBoundingClientRect().bottom,
      bottom: bestLine.getBoundingClientRect().top,
    };
  }

  function showClock() {
    clock.innerHTML = format(time).replace(/\d/g, `<span class="digit">$&</span>`);
  }

  function format(seconds) {
    const hundredths = Math.round(seconds * 100);
    const minutes = Math.floor(hundredths / 6000);
    const rest = ((hundredths % 6000) / 100).toFixed(2);
    return minutes > 0 ? `${minutes}:${rest.padStart(5, "0")}` : rest;
  }

  // Some browsers block storage. The game still works, but forgets the best time.
  function loadBest() {
    try {
      return Number(localStorage.getItem(bestKey())) || null;
    } catch {
      return null;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(bestKey(), value);
    } catch {}
  }

  function hash(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
    return h;
  }

  return { start, tick, end, isFrozen, openSpace, showClock, isWaiting: () => state === "ready", isPlaying: () => state !== "screen" };
})();
