// One run: the clock, the best time, and what is shown on screen.

const run = (function () {
  const clock = document.getElementById("clock");
  const finish = document.getElementById("finish");
  const RESTART_DELAY = 0.5; // seconds, so a stray tap at the door doesn't restart

  // Times are only comparable when the settings are the same, so each version of
  // the game keeps its own best time.
  const bestKey = "best-time-" + hash(JSON.stringify(CONFIG));

  let state = "ready"; // "ready", "running" or "finished"
  let time = 0;
  let finishedAt = 0;
  let best = loadBest();

  function reset() {
    state = "ready";
    time = 0;
    finish.hidden = true;
  }

  // The clock starts when you first move.
  function tick(dt, moving) {
    if (state === "ready" && moving) state = "running";
    if (state === "running") time += dt;
  }

  function end() {
    state = "finished";
    finishedAt = performance.now();
    if (best === null || time < best) {
      best = time;
      saveBest(best);
    }
    finish.textContent = `Time ${format(time)}\nBest ${format(best)}\n\nTap to restart`;
    finish.hidden = false;
  }

  function show() {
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

  return {
    reset, tick, end, show,
    isFinished: () => state === "finished",
    canRestart: () => state === "finished" && performance.now() - finishedAt > RESTART_DELAY * 1000,
  };
})();
