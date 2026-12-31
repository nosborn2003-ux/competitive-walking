// Low blocks down the middle of the corridor.

const kiosks = (function () {
  const list = [];
  const cfg = CONFIG.kiosks;
  const random = makeRandom(cfg.layout);
  const vary = (amount) => (random() * 2 - 1) * amount;

  let y = cfg.firstAt;
  while (true) {
    const length = Math.max(1, cfg.length + vary(cfg.lengthVariation));
    if (y + length > CONFIG.corridor.length - cfg.clearEnd) return list;
    list.push({ startY: y, endY: y + length, x: 0, halfWidth: cfg.width / 2, touchingPlayer: false });
    y += length + Math.max(1, cfg.gap + vary(cfg.gapVariation));
  }
})();

// Everything the crowd walks around: the kiosks, and the floor in front of the door,
// so nobody blocks you there. It reaches past the wall, where people come in from.
const crowdObstacles = [
  ...kiosks,
  {
    x: CONFIG.door.x,
    halfWidth: CONFIG.door.width / 2,
    startY: CONFIG.corridor.length - CONFIG.door.clearSpace,
    endY: CONFIG.corridor.length + 10,
  },
];

// The gap between a body and a kiosk (negative = overlapping), and the direction
// from the body to the kiosk.
function kioskContact(kiosk, body) {
  const dx = clamp(body.x, kiosk.x - kiosk.halfWidth, kiosk.x + kiosk.halfWidth) - body.x;
  const dy = clamp(body.y, kiosk.startY, kiosk.endY) - body.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance > 0) return { gap: distance - body.radius, x: dx / distance, y: dy / distance };

  // The body's center is inside: the way out is through the nearest side.
  const ways = [
    { depth: body.x - (kiosk.x - kiosk.halfWidth), x: 1, y: 0 },
    { depth: kiosk.x + kiosk.halfWidth - body.x, x: -1, y: 0 },
    { depth: body.y - kiosk.startY, x: 0, y: 1 },
    { depth: kiosk.endY - body.y, x: 0, y: -1 },
  ];
  const nearest = ways.reduce((a, b) => (b.depth < a.depth ? b : a));
  return { gap: -nearest.depth - body.radius, x: nearest.x, y: nearest.y };
}

function pushOutOfKiosk(contact, body) {
  if (contact.gap >= 0) return;
  body.x += contact.x * contact.gap;
  body.y += contact.y * contact.gap;
}
