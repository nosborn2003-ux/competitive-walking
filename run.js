// One run: the clock, the best time, and the start and finish screen.

const run = (function () {
  const clock = document.getElementById("clock");
  const screen = document.getElementById("screen");
  const title = document.getElementById("title");
  const bestLine = document.getElementById("best");
  const play = document.getElementById("play");

  // Times are only comparable when the settings are the same, so each version of
  // the game keeps its own best time.
  const bestKey = "best-time-" + hash(JSON.stringify(CONFIG));

  let state = "screen"; // "screen", "ready" (waiting for the first move) or "running"
  let time = 0;
  let best = loadBest();
  if (best !== null) bestLine.textContent = `Best ${format(best)}`;
  clock.hidden = true;

  // Touching the screen must not start the joystick.
  screen.addEventListener("pointerdown", (e) => e.stopPropagation());

  function start() {
    state = "ready";
    time = 0;
    screen.hidden = true;
    clock.hidden = false;
  }

  // The clock starts when you first move.
  function tick(dt, moving) {
    if (state === "ready" && moving) state = "running";
    if (state === "running") time += dt;
  }

  function end() {
    state = "screen";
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
    clock.hidden = true;
  }

  function showClock() {
    clock.textContent = format(time) + (best === null ? "" : `\nBest ${format(best)}`);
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

  return { start, tick, end, showClock, isPlaying: () => state !== "screen" };
})();
