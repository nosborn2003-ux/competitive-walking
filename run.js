// One run: the clock, the best time, and the start and finish screen.

const run = (function () {
  const clock = document.getElementById("clock");
  const screen = document.getElementById("screen");
  const title = document.getElementById("title");
  const bestLine = document.getElementById("best");
  const play = document.getElementById("play");
  const restart = document.getElementById("restart");
  const hint = document.getElementById("hint");

  // Times are only comparable when the settings are the same, so each version of
  // the game keeps its own best time. Sound settings and switched-off toggles don't
  // matter.
  const togglesOn = Object.fromEntries(Object.entries(CONFIG.toggles).filter(([, on]) => on));
  const bestKey = "best-time-" + hash(JSON.stringify({
    ...CONFIG,
    toggles: togglesOn,
    sound: undefined,
  }));

  let state = "screen"; // "screen", "ready" (waiting for the first move) or "running"
  let time = 0;
  let best = loadBest();
  if (best !== null) bestLine.textContent = `Best ${format(best)}`;
  clock.hidden = restart.hidden = hint.hidden = true;

  // Touching the screen or the restart button must not start the joystick.
  for (const part of [screen, restart]) {
    part.addEventListener("pointerdown", (e) => e.stopPropagation());
  }

  function start() {
    state = "ready";
    document.body.classList.add("playing");
    time = 0;
    screen.hidden = true;
    clock.hidden = restart.hidden = hint.hidden = false;
  }

  // The clock starts when you first move.
  function tick(dt, moving) {
    if (state === "ready" && moving) {
      state = "running";
      hint.hidden = true;
    }
    if (state === "running") time += dt;
  }

  function end() {
    state = "screen";
    document.body.classList.remove("playing");
    if (best === null || time < best) {
      best = time;
      saveBest(best);
    }
    // Your time takes the place of the title.
    title.textContent = format(time);
    screen.classList.add("finished");
    bestLine.textContent = `Best ${format(best)}`;
    play.textContent = "Play again";
    screen.hidden = false;
    clock.hidden = restart.hidden = true;
  }

  // The part of the start and finish screen without text, in pixels from the top.
  function openSpace() {
    return {
      top: title.getBoundingClientRect().bottom,
      bottom: (best === null ? play : bestLine).getBoundingClientRect().top,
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
      return Number(localStorage.getItem(bestKey)) || null;
    } catch {
      return null;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(bestKey, value);
    } catch {}
  }

  function hash(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
    return h;
  }

  return { start, tick, end, openSpace, showClock, isWaiting: () => state === "ready", isPlaying: () => state !== "screen" };
})();
