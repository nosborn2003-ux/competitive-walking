// The corridor: low kiosks down the middle, and a door at the far end. The walls are
// handled in game.js.

function corridorMap() {
  const { length, behindStart, width } = CONFIG.corridor;
  const blocks = makeKiosks();
  // The crowd also walks around the floor in front of the door, so nobody blocks you
  // there. It reaches past the wall, where people come in from.
  const crowdBlocks = [...blocks, {
    x: CONFIG.door.x,
    halfWidth: CONFIG.door.width / 2,
    startY: length - CONFIG.door.clearSpace,
    endY: length + 10,
  }];
  // Everyone walks the same straight route.
  const route = {
    pieces: [{ x: 0, y: 0, heading: 0, from: 0, to: length, width }],
    start: -behindStart,
    end: length,
    loopLength: length + behindStart + 1, // people walk half a meter past each end
    obstacles: crowdBlocks,
  };
  return {
    blocks, crowdBlocks,
    people: CONFIG.crowd.people,
    pickRoute: () => route,
    isFinished: (body) => body.y >= length,
    goalText: "Race to the green door",
  };
}

function makeKiosks() {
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
}
