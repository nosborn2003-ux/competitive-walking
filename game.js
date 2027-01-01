// Moves the player and the camera, handles bumps, and runs the game loop.
// Angles are in radians here: 0 is forward along the corridor, positive is right.

const MAX_STEP = 1 / 120; // long frames are split up, so speed doesn't depend on frame rate
const topSpeed = CONFIG.momentum.topSpeed;

let cameraHeading = 0;
let bendLook = 0;        // how far the view is turned toward a bend coming up, on top of cameraHeading
const onCameraRoute = { route: null, piece: 0, radius: 0 }; // where you are on it
let cameraSpin = 0;      // how fast the camera is turning, radians per second
let catchingUp = false;  // the camera is swinging fast after a sharp turn
let cameraLead = 0;      // how far the camera has turned without steering you

// What the player is touching: direction toward it, and its speed away from the player.
let contacts = [];
const touchingWall = { left: false, right: false, back: false, end: false };

// Start from the beginning. The seed decides the crowd.
function startRun(seed) {
  crowdSeed = seed;
  Object.assign(player, { x: 0, y: 0, heading: 0, speed: 0, stumble: 0, hit: null });
  cameraHeading = cameraSpin = cameraLead = bendLook = 0;
  onCameraRoute.route = map.cameraRoute;
  onCameraRoute.piece = 0;
  catchingUp = false;
  contacts = [];
  for (const wall in touchingWall) touchingWall[wall] = false;
  for (const block of map.blocks) block.touchingPlayer = false;
  slide.reset();
  crowd.start(seed);
  run.start();
  sound.music("game");
}

for (const id of ["play", "restart"]) {
  document.getElementById(id).addEventListener("click", () => {
    sound.button();
    stick.release(); // so a finger still on the stick doesn't start the clock
    startRun(newCrowdSeed());
  });
}

function update(dt) {
  if (!run.isPlaying() || run.isFrozen(isStickHeld())) return;
  run.tick(dt, isStickHeld());
  slide.update(dt);
  movePlayer(dt);
  crowd.update(dt);
  contacts = [];
  for (const person of crowd.people) touchPerson(person);
  touchBlocks();
  if (isCorridor) touchWalls();
  // The crowd can't push you off the start before the clock runs.
  if (run.isWaiting()) player.x = player.y = 0;
  moveCamera(dt);
  lookIntoBend(dt);
  if (map.isFinished(player)) {
    run.end();
    sound.finish();
    sound.music("title", 1.2); // after the finish sound
    stick.release();
  }
}

function movePlayer(dt) {
  const cfg = CONFIG.player;

  // The stick's angle is relative to the camera, before it looks into a bend.
  const push = Math.min(Math.hypot(stick.x, stick.y), 1);
  let turnLeft = 0; // how far you still have to turn
  if (push > 0) {
    const stickAngle = Math.atan2(stick.x, stick.y);
    cameraLead = limitLead(cameraLead, stickAngle);
    turnLeft = angleBetween(player.heading, cameraHeading - cameraLead + stickAngle);
    const mostTurn = maxTurnSpeed() * dt;
    player.heading += clamp(turnLeft * ease(dt, cfg.turnTime), -mostTurn, mostTurn);
  } else {
    cameraLead = 0;
  }
  const forwardX = Math.sin(player.heading);
  const forwardY = Math.cos(player.heading);

  let wantedSpeed = push * topSpeed;
  // Steering away from where you are heading brakes you: a little for a small
  // turn, all the way to a stop for a quarter turn or more.
  const lost = 1 - Math.max(0, Math.cos(turnLeft));
  wantedSpeed *= 1 - lost * CONFIG.momentum.sharpTurnSlowdown;
  // Pushing against something: keep only the speed along it, plus its own speed.
  for (const contact of contacts) {
    const into = forwardX * contact.x + forwardY * contact.y;
    if (into <= 0) continue;
    const along = Math.sqrt(Math.max(0, 1 - into * into));
    wantedSpeed = Math.min(wantedSpeed, wantedSpeed * along + Math.max(0, contact.speed));
  }
  // Stumbling: you can't speed up yet.
  player.stumble = Math.max(0, player.stumble - dt);
  if (player.stumble > 0) wantedSpeed = Math.min(wantedSpeed, player.speed);

  const easeTime = wantedSpeed > player.speed ? cfg.speedUpTime : cfg.slowDownTime;
  const eased = player.speed + (wantedSpeed - player.speed) * ease(dt, easeTime);
  // Above walking speed, speed can only build slowly.
  const m = CONFIG.momentum;
  const build = m.buildTime > 0 ? ((m.topSpeed - m.walkSpeed) / m.buildTime) * dt : Infinity;
  player.speed = Math.min(eased, Math.max(player.speed, m.walkSpeed) + build);
  player.x += forwardX * player.speed * dt;
  player.y += forwardY * player.speed * dt;
  // A foot lands each time the legs are furthest apart, which is where this changes sign.
  const before = Math.cos(player.stride);
  moveLegs(player, dt);
  if (before * Math.cos(player.stride) < 0) sound.footstep(player.speed / topSpeed, before < 0);
  updateHit(player, dt);
}

// In radians per second. The faster you go, the slower you turn.
function maxTurnSpeed() {
  const m = CONFIG.momentum;
  const hurry = clamp((player.speed - m.walkSpeed) / (m.topSpeed - m.walkSpeed), 0, 1);
  return (m.turnSpeedWalking + (m.turnSpeedAtTop - m.turnSpeedWalking) * hurry) * (Math.PI / 180);
}

function touchPerson(person) {
  const dx = person.x - player.x;
  const dy = person.y - player.y;
  const distance = Math.hypot(dx, dy) || 0.001;
  const gap = distance - person.radius - player.radius;
  person.touchingPlayer = touch(gap, person.touchingPlayer, dx / distance, dy / distance,
    Math.sin(person.heading) * person.speed, Math.cos(person.heading) * person.speed, person);
  pushApart(player, person);
}

function touchBlocks() {
  for (const block of map.blocks) {
    const contact = blockContact(block, player);
    block.touchingPlayer = touch(contact.gap, block.touchingPlayer, contact.x, contact.y, 0, 0);
    pushOutOfBlock(contact, player);
  }
}

// The corridor's walls. On other maps the walls are blocks.
function touchWalls() {
  const corridor = CONFIG.corridor;
  const side = corridor.width / 2 - player.radius;
  const back = -corridor.behindStart + player.radius;
  // The far wall has an opening at the door.
  const atDoor = Math.abs(player.x - CONFIG.door.x) < CONFIG.door.width / 2 - player.radius;
  const end = atDoor ? Infinity : corridor.length - player.radius;
  touchingWall.left = touch(player.x + side, touchingWall.left, -1, 0, 0, 0);
  touchingWall.right = touch(side - player.x, touchingWall.right, 1, 0, 0, 0);
  touchingWall.back = touch(player.y - back, touchingWall.back, 0, -1, 0, 0);
  touchingWall.end = touch(end - player.y, touchingWall.end, 0, 1, 0, 0);
  player.x = clamp(player.x, -side, side);
  player.y = clamp(player.y, back, end);
}

// Handles one thing the player may be touching, and returns whether they are.
// (nx, ny) points from the player to it, (vx, vy) is its velocity.
// person is only given when it is someone in the crowd.
// A bump only counts when the touch begins, not for every moment it lasts.
function touch(gap, wasTouching, nx, ny, vx, vy, person) {
  if (gap > 0.1) return false;
  if (gap > 0.01) return wasTouching;

  const itsSpeed = vx * nx + vy * ny;
  contacts.push({ x: nx, y: ny, speed: itsSpeed });
  if (!wasTouching) {
    const yourSpeed = (Math.sin(player.heading) * nx + Math.cos(player.heading) * ny) * player.speed;
    bump(yourSpeed - itsSpeed, nx, ny, person);
  }
  return true;
}

function bump(closingSpeed, nx, ny, person) {
  if (closingSpeed <= 0) return;
  const cfg = CONFIG.bump;
  const hardness = Math.pow(Math.min(closingSpeed / cfg.hardSpeed, 1), cfg.lightHitForgiveness);
  const lost = player.speed * hardness * cfg.maxSpeedLoss;
  player.speed -= lost;
  const strength = lost / topSpeed;
  player.stumble = Math.max(player.stumble, cfg.stumbleTime * strength);
  // You are knocked away from it, and it is knocked away from you.
  knock(player, strength, -nx, -ny);
  sound.bump(strength);
  if (person) {
    knock(person, strength * cfg.otherReaction, nx, ny);
    sound.complain(person, strength, player, viewHeading());
  }
}

function moveCamera(dt) {
  const cfg = CONFIG.camera;
  const radians = Math.PI / 180;
  const behindBy = angleBetween(cameraHeading, player.heading);

  const sharp = Math.abs(behindBy) > cfg.sharpTurnAngle * radians;
  const finished = cameraLead === 0 && (isStickHeld() || Math.abs(behindBy) < 5 * radians);
  if (sharp) catchingUp = true;
  else if (finished) catchingUp = false;

  let wantedSpin;
  if (catchingUp) {
    const fastest = cfg.sharpSwingSpeed * radians;
    wantedSpin = clamp(behindBy / cfg.sharpSwingTime, -fastest, fastest);
  } else {
    // The normal gentle swing: fastest when you walk sideways at full speed.
    wantedSpin = Math.sin(behindBy) * (player.speed / topSpeed) * cfg.swingSpeed * radians;
  }
  cameraSpin += (wantedSpin - cameraSpin) * ease(dt, cfg.swingSmoothing);
  cameraHeading += cameraSpin * dt;

  // The stick is relative to the camera, so a fast swing would keep turning you in
  // circles. While catching up, remember the swing so it does not steer you.
  if (catchingUp && isStickHeld()) cameraLead += cameraSpin * dt;
}

// The way the camera points.
function viewHeading() {
  return cameraHeading + bendLook;
}

// Turn the view toward where the path goes, before you get to a bend.
function lookIntoBend(dt) {
  if (!map.cameraRoute) return;
  const cfg = CONFIG.giftShop;
  const radians = Math.PI / 180;
  onCameraRoute.x = player.x;
  onCameraRoute.y = player.y;
  findOnRoute(onCameraRoute);
  const placeAt = (along) => {
    const place = { route: map.cameraRoute, radius: 0 };
    putOnRoute(place, along, 0);
    return place;
  };
  const { along } = onCameraRoute;
  const here = placeAt(along);
  const ahead = placeAt(along + cfg.bendLookAhead);
  const pathHeading = Math.atan2(ahead.x - here.x, ahead.y - here.y);

  // How much the path bends around here. On a straight stretch this is nothing, and the
  // camera only follows you.
  const before = placeAt(Math.max(along - cfg.bendLookBehind, map.cameraRoute.start));
  const bend = angleBetween(before.routeHeading, pathHeading);
  const missing = angleBetween(cameraHeading, pathHeading);
  const most = Math.min(Math.abs(bend), cfg.bendMostTurn * radians);
  const isHelpful = missing * bend > 0 && Math.abs(angleBetween(player.heading, pathHeading)) < Math.PI * 0.6;
  const wanted = isHelpful ? clamp(missing, -most, most) : 0;
  bendLook += (wanted - bendLook) * ease(dt, cfg.bendTurnTime);

  // Once more of the bend is behind you than ahead, hand the turn over to the camera you
  // steer by. The view stays the same, but up on the stick becomes up on the screen again.
  const passed = angleBetween(before.routeHeading, here.routeHeading);
  const left = angleBetween(here.routeHeading, pathHeading);
  if (passed * bendLook > 0 && Math.abs(passed) > Math.abs(left)) {
    const share = 1 - Math.abs(left / passed);
    const handOver = bendLook * share * ease(dt, cfg.bendAlignTime);
    cameraHeading += handOver;
    bendLook -= handOver;
  }
}

function isStickHeld() {
  return stick.x !== 0 || stick.y !== 0;
}

// Hand control back as the thumb returns toward "up": the lead can never be more
// than the stick's own angle, so up always means straight ahead on the screen.
function limitLead(lead, stickAngle) {
  const low = Math.min(0, stickAngle);
  const high = Math.max(0, stickAngle);
  // The same angle can be written three ways. Use the one that changes least.
  let best = 0;
  let leastChange = Infinity;
  for (const same of [lead, lead - 2 * Math.PI, lead + 2 * Math.PI]) {
    const limited = clamp(same, low, high);
    if (Math.abs(limited - same) < leastChange) {
      leastChange = Math.abs(limited - same);
      best = limited;
    }
  }
  return best;
}

let lastTime = performance.now();
function frame(now) {
  // Cap long gaps, such as coming back from another tab.
  const elapsed = clamp((now - lastTime) / 1000, 0, 0.1);
  lastTime = now;
  const steps = Math.ceil(elapsed / MAX_STEP);
  for (let i = 0; i < steps; i++) update(elapsed / steps);
  if (run.isPlaying()) {
    render.game(player, crowd.people, viewHeading());
    run.showClock();
    slide.showButton();
    if (!run.isFrozen(false)) sound.crowdAround(crowd.people, player, viewHeading(), elapsed);
  } else {
    render.character(elapsed, run.openSpace());
  }
  requestAnimationFrame(frame);
}
// Restarting from the test menu goes straight into the run.
if (new URLSearchParams(location.search).has("crowd")) startRun(crowdSeed);
requestAnimationFrame(frame);
