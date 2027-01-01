// The map being played. Everything solid on it is a "block": a rectangle, a circle if
// it has a radius, or a thin wall if it has points. The maps themselves are in
// kiosks.js, foodcourt.js and giftshop.js.
//
// A map has:
//   blocks      what you can bump into
//   crowdBlocks what the crowd can bump into
//   people      how many people walk around
//   pickRoute   gives someone a route (see routes.js); without it there is no crowd
//   line        the places of people waiting in a line, if there is one
//   start       where you begin is always (0, 0), facing forward
//   isFinished  whether someone has reached the goal
//   goalText    the instruction that says where to go

let map;
let isCorridor;

// The gap between a body and a block (negative = overlapping), and the direction
// from the body to the block.
function blockContact(block, body) {
  if (block.radius) {
    const dx = block.x - body.x;
    const dy = block.y - body.y;
    const distance = Math.hypot(dx, dy) || 0.001;
    return { gap: distance - block.radius - body.radius, x: dx / distance, y: dy / distance };
  }

  if (block.points) {
    const nearest = nearestOnWall(block.points, body);
    // Someone pushed just behind the wall is overlapping it, and has to come back.
    const distance = nearest.isBehind ? -nearest.distance : nearest.distance;
    return { gap: distance - body.radius, x: nearest.dx / distance, y: nearest.dy / distance };
  }

  const dx = clamp(body.x, block.x - block.halfWidth, block.x + block.halfWidth) - body.x;
  const dy = clamp(body.y, block.startY, block.endY) - body.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance > 0) return { gap: distance - body.radius, x: dx / distance, y: dy / distance };

  // The body's center is inside: the way out is through the nearest side.
  const ways = [
    { depth: body.x - (block.x - block.halfWidth), x: 1, y: 0 },
    { depth: block.x + block.halfWidth - body.x, x: -1, y: 0 },
    { depth: body.y - block.startY, x: 0, y: 1 },
    { depth: block.endY - body.y, x: 0, y: -1 },
  ];
  const nearest = ways.reduce((a, b) => (b.depth < a.depth ? b : a));
  return { gap: -nearest.depth - body.radius, x: nearest.x, y: nearest.y };
}

// A quick check, to skip blocks that are too far away to touch.
function isNearBlock({ bounds }, { x, y, radius }) {
  return x > bounds.left - radius && x < bounds.right + radius && y > bounds.back - radius && y < bounds.front + radius;
}

function blockBounds({ points, x, y, radius, halfWidth, startY, endY }) {
  if (points) {
    const xs = points.map((point) => point[0]);
    const ys = points.map((point) => point[1]);
    return { left: Math.min(...xs), right: Math.max(...xs), back: Math.min(...ys), front: Math.max(...ys) };
  }
  if (radius) return { left: x - radius, right: x + radius, back: y - radius, front: y + radius };
  return { left: x - halfWidth, right: x + halfWidth, back: startY, front: endY };
}

// The closest place on a wall, as seen from the body. The floor is on the left of the
// way from each point to the next.
function nearestOnWall(points, body) {
  let nearest = { distance: Infinity };
  for (let i = 0; i + 1 < points.length; i++) {
    const [x, y] = points[i];
    const wallX = points[i + 1][0] - x;
    const wallY = points[i + 1][1] - y;
    const part = clamp(((body.x - x) * wallX + (body.y - y) * wallY) / (wallX * wallX + wallY * wallY), 0, 1);
    const dx = x + wallX * part - body.x;
    const dy = y + wallY * part - body.y;
    const distance = Math.hypot(dx, dy) || 0.001;
    if (distance < nearest.distance) {
      const isBehind = distance < 0.6 && part > 0 && part < 1 && wallX * dy - wallY * dx > 0;
      nearest = { distance, dx, dy, isBehind };
    }
  }
  return nearest;
}

function pushOutOfBlock(contact, body) {
  if (contact.gap >= 0) return;
  body.x += contact.x * contact.gap;
  body.y += contact.y * contact.gap;
}

const makeMap = { corridor: corridorMap, foodCourt: foodCourtMap, giftShop: giftShopMap };
const madeMaps = {};

function setMap(name) {
  CONFIG.map = name;
  isCorridor = name === "corridor";
  if (!madeMaps[name]) {
    madeMaps[name] = makeMap[name]();
    for (const block of madeMaps[name].crowdBlocks || []) block.bounds = blockBounds(block);
  }
  map = madeMaps[name];
  // The test menu only shows the numbers that matter on this map.
  for (const row of document.querySelectorAll("#menu [data-map]")) row.hidden = row.dataset.map !== name;
}

setMap(CONFIG.map);
