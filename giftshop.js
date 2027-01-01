// The way to the gift shop: an entrance, an easy turn, a hall with two kiosks, a sharper
// turn at a coffee shop with a line, three lanes between planters, and a fountain.
//
// Places are in meters from where you start: x goes right, y goes forward.

function giftShopMap() {
  const cfg = CONFIG.giftShop;
  const HEIGHT = cfg.wallHeight;
  const blocks = [];      // what you bump into
  const crowdBlocks = []; // what the crowd bumps into
  const boxes = [];       // what you see
  const shadows = [];

  const rectangle = (x1, x2, y1, y2) => ({
    x: (x1 + x2) / 2, halfWidth: (x2 - x1) / 2, startY: y1, endY: y2, touchingPlayer: false,
  });

  function addSolid(block) {
    blocks.push(block);
    crowdBlocks.push(block);
  }

  function addBox(x1, x2, y1, y2, bottom, top, color, look = {}) {
    boxes.push({
      x: (x1 + x2) / 2, y: (y1 + y2) / 2, width: x2 - x1, length: y2 - y1, bottom, top, color, ...look,
    });
  }

  function addRound(x, y, radius, bottom, top, color) {
    addBox(x - radius, x + radius, y - radius, y + radius, bottom, top, color, { sides: 24 });
  }

  function addShadow(x1, x2, y1, y2) {
    shadows.push({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, width: x2 - x1 + 0.8, length: y2 - y1 + 0.8 });
  }

  // --- Walls ---

  // A wall along a list of points, with the floor on its left. Every wall is one thing
  // to bump into, so sliding along a round one is not a new bump at each point.
  function addWall(points, isSolid = true) {
    for (let i = 0; i + 1 < points.length; i++) {
      const wall = [points[i], points[i + 1]];
      const trim = cfg.trimHeight;
      boxes.push({ wall, bottom: 0, top: trim, color: "wallTrim" });
      boxes.push({ wall, bottom: trim, top: HEIGHT - trim, color: "walls" });
      boxes.push({ wall, bottom: HEIGHT - trim, top: HEIGHT, color: "wallTrim" });
    }
    if (isSolid) addSolid({ points, touchingPlayer: false });
  }

  // An arrow halfway up a wall. The shaft follows a list of points, so it can go along a
  // round wall. It faces left of the way it points, or right with flip.
  function addArrow(shaft, tip, flip = false) {
    const middle = HEIGHT / 2;
    for (let i = 0; i + 1 < shaft.length; i++) {
      boxes.push({ wall: [shaft[i], shaft[i + 1]], bottom: middle - 0.3, top: middle + 0.3, flip, color: "arrow" });
    }
    boxes.push({ wall: [shaft[shaft.length - 1], tip], bottom: middle - 0.8, top: middle + 0.8, tip: middle, flip, color: "arrow" });
  }

  // Points around a quarter circle, from one angle to another (0 = right, 90 = forward).
  function curve(x, y, radius, fromAngle, toAngle) {
    return Array.from({ length: 9 }, (_, i) => {
      const angle = ((fromAngle + ((toAngle - fromAngle) * i) / 8) * Math.PI) / 180;
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    });
  }

  const LEFT = -55;    // the last hall, from wall to wall
  const RIGHT = -42;
  const MIDDLE = (LEFT + RIGHT) / 2;
  const GOAL_Y = 62;   // the front of the gift shop
  const SIDE_FROM = 48; // the openings beside the fountain
  const SIDE_TO = 58;

  // Right side of the entrance, the round outer corner, and the hall.
  addWall([[4, -10], ...curve(-2, 18, 6, 0, 90), [-38, 24]]);
  addWall([[-38, 24], [RIGHT, 28]]); // the second inside corner, cut off
  addWall([[RIGHT, 28], [RIGHT, SIDE_FROM]]);
  addWall([[RIGHT, SIDE_TO], [RIGHT, GOAL_Y]]);
  addWall([[LEFT, GOAL_Y], [LEFT, SIDE_TO]]);
  addWall([[LEFT, SIDE_FROM], ...curve(LEFT + 6, 19, 6, 180, 270), [-43, 13]]);
  addWall([[-43, 13], [-38, 16]]);
  addWall([[-38, 16], [-7, 16]]);
  addWall([[-7, 16], [-4, 13]]); // the first inside corner, cut off
  addWall([[-4, 13], [-4, -10]]);
  addWall([[-4, -10], [4, -10]], false);
  blocks.push(rectangle(-4, 4, -11, -10)); // the crowd walks in and out here

  // An arrow on the wall you walk toward, at each turn.
  addArrow(curve(-2, 18, 5.93, 44, 75), [-2.25, 23.93]); // straight ahead of the start
  addArrow([[LEFT + 0.05, 20.5], [LEFT + 0.05, 23]], [LEFT + 0.05, 24.6], true); // in sight past the corner

  // The openings lead to halls where the crowd walks out of sight.
  const sideWalls = [
    [[RIGHT, SIDE_FROM], [RIGHT + 6, SIDE_FROM]], [[RIGHT + 6, SIDE_FROM], [RIGHT + 6, 36]],
    [[RIGHT + 12, 36], [RIGHT + 12, 70]],
    [[RIGHT + 6, 70], [RIGHT + 6, SIDE_TO]], [[RIGHT + 6, SIDE_TO], [RIGHT, SIDE_TO]],
  ];
  for (const wall of sideWalls) {
    addWall(wall);
    addWall(wall.map(([x, y]) => [LEFT + RIGHT - x, y]).reverse());
  }

  const floors = [
    [-4, 4, -10, 24], [-42, -4, 13, 28], [LEFT, RIGHT, 13, GOAL_Y],
    [LEFT - 6, LEFT, SIDE_FROM, SIDE_TO], [RIGHT, RIGHT + 6, SIDE_FROM, SIDE_TO],
    [LEFT - 12, LEFT - 6, 36, 70], [RIGHT + 6, RIGHT + 12, 36, 70],
  ].map(([x1, x2, y1, y2]) => ({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, width: x2 - x1, length: y2 - y1 }));

  // --- Along the way ---

  const HALL_Y = 20; // the middle of the hall
  const kiosks = [[-20, -14], [-34, -28]];
  const kioskHalf = CONFIG.kiosks.width / 2;
  for (const [x1, x2] of kiosks) {
    addSolid(rectangle(x1, x2, HALL_Y - kioskHalf, HALL_Y + kioskHalf));
    addBox(x1, x2, HALL_Y - kioskHalf, HALL_Y + kioskHalf, 0, CONFIG.kiosks.height, "kiosk");
    addShadow(x1, x2, HALL_Y - kioskHalf, HALL_Y + kioskHalf);
  }

  // The coffee shop: a counter with a big cup on top.
  const shop = { x1: -51.4, x2: -46.4, y1: 17.2, y2: 22.2 };
  const cupX = (shop.x1 + shop.x2) / 2;
  const cupY = (shop.y1 + shop.y2) / 2;
  addSolid(rectangle(shop.x1, shop.x2, shop.y1, shop.y2));
  addBox(shop.x1, shop.x2, shop.y1, shop.y2, 0, 1, "coffeeShop");
  addBox(shop.x1 - 0.1, shop.x2 + 0.1, shop.y1 - 0.1, shop.y2 + 0.1, 1, 1.1, "coffeeCounter");
  addRound(cupX, cupY, 0.7, 1.1, 2.6, "coffeeCup");
  addRound(cupX, cupY, 0.74, 1.5, 2.15, "coffeeShop");
  addRound(cupX, cupY, 0.78, 2.6, 2.75, "coffeeShop");
  addShadow(shop.x1, shop.x2, shop.y1, shop.y2);

  // The line starts at the corner of the counter and sticks out toward the cut-off corner.
  const line = Array.from({ length: cfg.peopleInLine }, (_, i) => {
    const out = (0.4 + i * cfg.lineSpacing) * Math.SQRT1_2;
    return { x: shop.x2 + out, y: shop.y2 + out, heading: -0.75 * Math.PI };
  });

  function addPlanter(x1, x2, y1, y2) {
    addBox(x1, x2, y1, y2, 0, cfg.planterHeight * 0.55, "planter");
    addBox(x1 + 0.15, x2 - 0.15, y1 + 0.15, y2 - 0.15, cfg.planterHeight * 0.55, cfg.planterHeight, "plant");
    addShadow(x1, x2, y1, y2);
  }

  // Two long planters make three lanes that are equally wide.
  const planterHalf = 0.6;
  const laneWidth = (RIGHT - LEFT - planterHalf * 4) / 3;
  const laneStep = laneWidth + planterHalf * 2;
  for (const side of [-1, 1]) {
    const x = MIDDLE + (side * laneStep) / 2;
    addSolid(rectangle(x - planterHalf, x + planterHalf, 32, 44));
    addPlanter(x - planterHalf, x + planterHalf, 32, 44);

    // Short planters in the openings. Only the crowd can use the gap between them.
    const edge = side < 0 ? LEFT - 1.2 : RIGHT;
    blocks.push(rectangle(edge, edge + 1.2, SIDE_FROM, SIDE_TO));
    for (const [y1, y2] of [[SIDE_FROM, 51.5], [54.5, SIDE_TO]]) {
      crowdBlocks.push(rectangle(edge, edge + 1.2, y1, y2));
      addPlanter(edge, edge + 1.2, y1, y2);
    }
  }

  const FOUNTAIN_Y = 53;
  addSolid({ x: MIDDLE, y: FOUNTAIN_Y, radius: 3, touchingPlayer: false });
  addRound(MIDDLE, FOUNTAIN_Y, 3, 0, 0.5, "fountain");
  addRound(MIDDLE, FOUNTAIN_Y, 2.6, 0.5, 0.52, "water");
  addRound(MIDDLE, FOUNTAIN_Y, 0.9, 0.5, 0.8, "fountain");
  addRound(MIDDLE, FOUNTAIN_Y, 0.3, 0.8, 1.2, "water");
  addShadow(MIDDLE - 3, MIDDLE + 3, FOUNTAIN_Y - 3, FOUNTAIN_Y + 3);

  // --- The gift shop ---

  const doorHalf = cfg.doorWidth / 2;
  addWall([[RIGHT, GOAL_Y], [LEFT, GOAL_Y]], false);
  addSolid({ points: [[RIGHT, GOAL_Y], [MIDDLE + doorHalf, GOAL_Y]], touchingPlayer: false });
  addSolid({ points: [[MIDDLE - doorHalf, GOAL_Y], [LEFT, GOAL_Y]], touchingPlayer: false });
  const addFront = (x1, x2, bottom, top, color, out) =>
    addBox(x1, x2, GOAL_Y - out, GOAL_Y, bottom, top, color, { only: "front" });
  addFront(LEFT + 0.4, RIGHT - 0.4, 0, HEIGHT - 0.1, "giftShop", 0.02);
  addFront(LEFT + 0.9, MIDDLE - doorHalf - 0.8, 0.7, 2.1, "restaurantInside", 0.04); // windows
  addFront(MIDDLE + doorHalf + 0.8, RIGHT - 0.9, 0.7, 2.1, "restaurantInside", 0.04);
  addFront(MIDDLE - doorHalf - 0.3, MIDDLE + doorHalf + 0.3, 0, CONFIG.door.height + 0.3, "doorBorder", 0.06);
  addFront(MIDDLE - doorHalf, MIDDLE + doorHalf, 0, CONFIG.door.height, "door", 0.08);

  // --- Where the crowd walks ---

  // Everyone keeps to their own right: most people going your way take the short way
  // past the line, and most people coming toward you go around the coffee shop.
  function pickRoute(direction, random) {
    const short = random() < (direction > 0 ? cfg.shortWay : 1 - cfg.shortWay);
    const chance = random();
    const lane = short ? (chance < 0.5 ? 1 : chance < 0.9 ? 0 : -1) : chance < 0.65 ? -1 : 0;
    const laneX = MIDDLE + lane * laneStep;
    const point = (x, y, width, bend) => ({ x, y, width, bend });

    const points = [point(0, -10, 8), point(0, HALL_Y, 8, 6)];
    if (short) {
      points.push(point(-35.4, HALL_Y, 2, 6));
      if (lane === 1) points.push(point(laneX, -15.4 - laneX, laneWidth, 5));
      else points.push(point(-43.5, 28.1, 2.4, 5), point(laneX, 31, laneWidth, 3));
    } else {
      points.push(point(-38, HALL_Y, 3.6, 6), point(-43.5, 15.1, 3.6, 6), point(MIDDLE - laneStep, 15.1, 3.4, 3));
      if (lane === 0) points.push(point(MIDDLE - laneStep, 27, 2.6, 3), point(laneX, 31, laneWidth, 3));
    }

    // Past the fountain and out through an opening. Some go around the far side of it.
    const around = lane !== 0 && random() < 0.25;
    const near = lane || (random() < 0.5 ? 1 : -1);
    const exit = around ? -near : near;
    if (around) {
      points.push(point(laneX, 57.8, 2.4, 3), point(MIDDLE + exit * 2.5, 57.8, 2.4, 3),
        point(MIDDLE + exit * 6.5, FOUNTAIN_Y, 2.6, 3));
    } else {
      if (lane === 0) points.push(point(laneX, 45.5, 2.6, 3), point(MIDDLE + near * laneStep, 49, 2.6, 3));
      points.push(point(MIDDLE + near * laneStep, FOUNTAIN_Y, 2.6, 3));
    }
    const sideX = MIDDLE + exit * 15.5;
    points.push(point(sideX, FOUNTAIN_Y, 5, 3), point(sideX, random() < 0.5 ? 69 : 37, 5));

    const route = makeRoute(points, 10);
    // The kiosks, as places on the route. The hall is straight, so they stay rectangles.
    const hallStart = route.pieces[2];
    for (const [x1, x2] of kiosks) {
      const startY = placeOnPiece(hallStart, { x: x2, y: HALL_Y }).along;
      route.obstacles.push({ startY, endY: startY + x2 - x1, x: 0, halfWidth: kioskHalf });
    }
    return route;
  }

  // The way you go, for the camera: past the line, with the second turn a bit late so the
  // camera doesn't turn while you are still at the kiosk.
  const cameraRoute = makeRoute([
    { x: 0, y: -10, width: 8 }, { x: 0, y: HALL_Y, width: 8, bend: 6 }, { x: -39, y: HALL_Y, width: 8, bend: 6 },
    { x: MIDDLE, y: 31, width: 8, bend: 5 }, { x: MIDDLE, y: GOAL_Y + 20, width: 8 },
  ], 10);

  return {
    blocks, crowdBlocks, boxes, floors, shadows, line, pickRoute, cameraRoute,
    people: cfg.people,
    isFinished: (body) => body.y >= GOAL_Y && Math.abs(body.x - MIDDLE) < doorHalf,
    goalText: "Race to the gift shop",
  };
}
