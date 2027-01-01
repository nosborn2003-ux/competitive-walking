// The shoulder slide: a quick turn sideways to fit through a narrow gap.
// One tap is one slide, and then it has to recharge. Updated from game.js.

const slide = (function () {
  const cfg = CONFIG.slide;
  const button = document.getElementById("slide");
  let age = Infinity; // seconds since the last slide began

  function begin() {
    if (run.isPlaying() && !run.isFrozen(false) && age >= cfg.time + cfg.recharge) age = 0;
  }

  function reset() {
    age = Infinity;
    update(0);
  }

  function update(dt) {
    age += dt;
    // 0 = facing forward, 1 = all the way sideways.
    player.sideways = age < cfg.time ? clamp(Math.min(age, cfg.time - age) / cfg.turnTime, 0, 1) : 0;
    player.radius = CONFIG.player.radius + (cfg.width / 2 - CONFIG.player.radius) * player.sideways;
  }

  // The button is empty during a slide, then its color returns from bottom to top.
  function showButton() {
    const left = cfg.time + cfg.recharge - age; // seconds until it is ready
    const charge = left <= 0 ? 1 : clamp(1 - left / cfg.recharge, 0, 1);
    button.style.setProperty("--charge", charge * 100 + "%");
  }

  button.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); // must not start the joystick
    begin();
  });

  // The key must not also press a button that was clicked earlier, such as Pause.
  for (const type of ["keydown", "keyup"]) {
    window.addEventListener(type, (e) => {
      if (!run.isPlaying() || e.key !== CONFIG.keys.slide) return;
      e.preventDefault();
      if (type === "keydown" && !e.repeat) begin();
    });
  }

  return { update, reset, showButton };
})();
