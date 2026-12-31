// The player, and small helpers shared by the player and the crowd.

const player = {
  x: 0,
  y: 0,
  heading: 0,
  speed: 0,
  stumble: 0, // seconds left before you can speed up again
  width: CONFIG.player.width,
  depth: CONFIG.player.depth,
  height: CONFIG.player.height,
  radius: CONFIG.player.radius,
};

// How much of the remaining difference to close in dt, whatever the frame rate.
function ease(dt, time) {
  return time > 0 ? 1 - Math.exp(-dt / time) : 1;
}

function angleBetween(from, to) {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Move two overlapping bodies apart, each by half.
function pushApart(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.radius + b.radius;
  const squared = dx * dx + dy * dy;
  if (squared >= reach * reach) return;
  const distance = Math.sqrt(squared) || 0.001;
  const push = (reach - distance) / 2 / distance;
  a.x -= dx * push;
  a.y -= dy * push;
  b.x += dx * push;
  b.y += dy * push;
}
