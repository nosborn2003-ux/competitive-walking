// The player, and small helpers shared by the player and the crowd.

const player = {
  x: 0,
  y: 0,
  heading: 0,
  speed: 0,
  stumble: 0, // seconds left before you can speed up again
  hit: null,  // the bump the body is reacting to, if any
  width: CONFIG.player.width,
  depth: CONFIG.player.depth,
  height: CONFIG.player.height,
  radius: CONFIG.player.radius,
  sideways: 0, // how far you are turned for a shoulder slide, from 0 to 1
  stride: 0,  // where in the walking cycle the legs are, in radians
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

// Move the legs on by the distance walked. One step is half a cycle (pi).
function moveLegs(body, dt) {
  const step = stepLength(body.speed);
  if (step > 0) body.stride = (body.stride + (Math.PI * body.speed * dt) / step) % (2 * Math.PI);
}

// Slower people take shorter steps, down to nothing when they stop.
function stepLength(speed) {
  return CONFIG.legs.stepLength * Math.sqrt(Math.max(0, speed) / 1.2);
}

// Knock a body toward (x, y), which only changes how it looks.
function knock(body, strength, x, y) {
  // A light brush doesn't interrupt the reaction to a harder hit.
  if (strength <= 0 || (body.hit && body.hit.strength > strength)) return;
  const { forward, right } = fromBody(body, x, y);
  // The shoulder that was hit gives way: hit on the front right, it turns right.
  const twist = (right > 0 ? -1 : 1) * (forward > 0 ? -1 : 1);
  body.hit = { strength, x, y, twist, age: 0 };
}

function updateHit(body, dt) {
  if (!body.hit) return;
  body.hit.age += dt;
  if (body.hit.age >= CONFIG.bump.reactionTime) body.hit = null;
}

// How far the body is tipped and twisted right now, in radians: quickly away, then
// more slowly back.
function hitPose(body) {
  const { knockAngle, twistAngle, reactionTime } = CONFIG.bump;
  const { strength, x, y, twist, age } = body.hit;
  const amount = strength * Math.sin(Math.PI * Math.sqrt(Math.min(age / reactionTime, 1))) * (Math.PI / 180);
  const { forward, right } = fromBody(body, x, y);
  return {
    forward: forward * amount * knockAngle,
    right: right * amount * knockAngle,
    twist: twist * amount * twistAngle,
  };
}

// A direction in the corridor, as seen by someone facing their own way.
function fromBody(body, x, y) {
  const sin = Math.sin(body.heading);
  const cos = Math.cos(body.heading);
  return { forward: x * sin + y * cos, right: x * cos - y * sin };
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

// Random numbers from 0 to 1 that repeat for the same seed.
function makeRandom(seed) {
  let state = seed;
  return function () {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
