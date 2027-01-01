// On-screen joystick in a bottom corner. Any touch or click on its half of the
// screen moves it.
// stick.x and stick.y go from -1 to 1 (right and up are positive).

const stick = { x: 0, y: 0 };

(function () {
  const base = document.getElementById("stick");
  const knob = document.getElementById("knob");
  const radius = CONFIG.stick.radius;
  let pointerId = null;
  let centerX = 0;
  let centerY = 0;

  base.style.width = base.style.height = radius * 2 + "px";

  function move(e) {
    let dx = e.clientX - centerX;
    let dy = e.clientY - centerY;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) {
      dx *= radius / distance;
      dy *= radius / distance;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    // Start from zero at the edge of the dead zone, so there is no sudden jump.
    const push = Math.min(distance / radius, 1);
    const dead = CONFIG.stick.deadZone;
    const strength = Math.max(0, (push - dead) / (1 - dead));
    stick.x = push > 0 ? (dx / radius / push) * strength : 0;
    stick.y = push > 0 ? (-dy / radius / push) * strength : 0;
  }

  function release() {
    pointerId = null;
    stick.x = stick.y = 0;
    knob.style.transform = "";
  }

  window.addEventListener("pointerdown", (e) => {
    if (pointerId !== null || e.button !== 0) return;
    const onLeft = e.clientX < window.innerWidth / 2;
    if (onLeft !== settings.isFlipped()) return;
    pointerId = e.pointerId;
    const place = base.getBoundingClientRect();
    centerX = place.left + radius;
    centerY = place.top + radius;
    move(e);
  });
  window.addEventListener("pointermove", (e) => {
    if (e.pointerId === pointerId) move(e);
  });
  for (const type of ["pointerup", "pointercancel"]) {
    window.addEventListener(type, (e) => {
      if (e.pointerId === pointerId) release();
    });
  }
  window.addEventListener("blur", release);
  stick.release = release;
  window.addEventListener("contextmenu", (e) => e.preventDefault());
})();
