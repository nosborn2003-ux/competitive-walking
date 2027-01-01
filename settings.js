// The settings on the start and finish screen. The sound button in it works in
// sound.js.

const settings = (function () {
  const panel = document.getElementById("settings");
  const sides = document.getElementById("sides");
  let flipped = load(); // the stick on the left and the slide button on the right
  panel.hidden = true;
  show();

  document.getElementById("open-settings").addEventListener("click", () => open(true));
  document.getElementById("close-settings").addEventListener("click", () => open(false));
  sides.addEventListener("click", () => {
    flipped = !flipped;
    show();
    sound.button();
    save();
  });

  function open(yes) {
    panel.hidden = !yes;
    sound.button();
  }

  function show() {
    sides.textContent = `Stick: ${flipped ? "left" : "right"}, Slide: ${flipped ? "right" : "left"}`;
    document.body.classList.toggle("flipped", flipped); // style.css moves them
  }

  // Some browsers block storage. The button still works, but the choice is forgotten.
  function load() {
    try {
      return localStorage.getItem("flipped") === "yes";
    } catch {
      return false;
    }
  }

  function save() {
    try {
      localStorage.setItem("flipped", flipped ? "yes" : "no");
    } catch {}
  }

  return { isFlipped: () => flipped };
})();
