// The food court: one big room with restaurants along the edges, bars and tables in
// the middle, and the goal in the far left corner.
//
// Places are written from the room's left front corner: x goes right, y goes away
// from the entrance. They are parts of the room's size (0 to 1) or meters.

function foodCourtMap() {
  const cfg = CONFIG.foodCourt;
  const { size, walkway } = cfg;
  const entrance = 0.77 * size;        // the middle of the entrance
  const startDepth = cfg.entranceLength; // from the start to the room

  const blocks = [];  // what you bump into
  const boxes = [];   // what you see
  const floors = [];  // rectangles of floor
  const shadows = [];

  // From the room's corner to the game's coordinates, where you start at (0, 0).
  const gameX = (x) => x - entrance;
  const gameY = (y) => y + startDepth;

  function addBlock(x1, x2, y1, y2) {
    blocks.push({
      x: gameX((x1 + x2) / 2), halfWidth: (x2 - x1) / 2,
      startY: gameY(y1), endY: gameY(y2), touchingPlayer: false,
    });
  }

  function addRoundBlock(x, y, radius) {
    blocks.push({ x: gameX(x), y: gameY(y), radius, touchingPlayer: false });
  }

  // look.sides makes it round-ish, with that many sides. look.only draws one face:
  // "left", "right", "front" (toward the entrance) or "back".
  function addBox(x1, x2, y1, y2, bottom, top, color, look = {}) {
    boxes.push({
      x: gameX((x1 + x2) / 2), y: gameY((y1 + y2) / 2),
      width: x2 - x1, length: y2 - y1, bottom, top, color, ...look,
    });
  }

  function addShadow(x1, x2, y1, y2) {
    shadows.push({ x: gameX((x1 + x2) / 2), y: gameY((y1 + y2) / 2), width: x2 - x1, length: y2 - y1 });
  }

  function addFloor(x1, x2, y1, y2) {
    floors.push({ x: gameX((x1 + x2) / 2), y: gameY((y1 + y2) / 2), width: x2 - x1, length: y2 - y1 });
  }

  // --- The edges ---

  const DEPTH = 6; // of the restaurants, so the camera stays inside them
  const HEIGHT = cfg.wallHeight;
  const mallEnd = 0.61 * size; // the left side is open to the mall up to here
  const MALL = 9;              // how much of the mall you can see
  const left = entrance - cfg.entranceWidth / 2;
  const right = entrance + cfg.entranceWidth / 2;
  const back = -startDepth - 8; // the end of the entrance, behind you

  function addWall(x1, x2, y1, y2) {
    addBlock(x1, x2, y1, y2);
    addBox(x1, x2, y1, y2, 0, HEIGHT, "walls");
  }

  // The front of a restaurant, drawn on a wall: a counter, an opening and a sign.
  // from and to are along the wall, at is where the wall is, and face is the way it looks.
  function addRestaurant(from, to, at, face, color) {
    const out = face === "left" || face === "front" ? -1 : 1;
    const panel = (a, b, bottom, top, panelColor, offset) => {
      const near = Math.min(at, at + out * offset);
      const far = Math.max(at, at + out * offset);
      const sideways = face === "left" || face === "right";
      if (sideways) addBox(near, far, a, b, bottom, top, panelColor, { only: face });
      else addBox(a, b, near, far, bottom, top, panelColor, { only: face });
    };
    panel(from + 0.4, to - 0.4, 0, 1.1, color, 0.02);
    panel(from + 0.4, to - 0.4, 1.1, 2.7, "restaurantInside", 0.02);
    panel(from + 0.4, to - 0.4, 2.7, 3.6, color, 0.02);
  }

  function addRestaurants(edges, at, face, colors) {
    for (let i = 0; i + 1 < edges.length; i++) {
      addRestaurant(edges[i] * size, edges[i + 1] * size, at, face, `restaurants.${colors[i]}`);
    }
  }

  addFloor(0, size, 0, size);
  addFloor(left, right, back, 0);
  addFloor(-MALL, 0, 0, mallEnd);

  // The far side, the right side, the two sides of the entrance, and the left corner.
  addWall(-DEPTH, size + DEPTH, size, size + DEPTH);
  addWall(size, size + DEPTH, -DEPTH, size);
  addWall(-MALL, left, -DEPTH, 0);
  addWall(right, size, -DEPTH, 0);
  addWall(-DEPTH, 0, mallEnd, size);
  addRestaurants([0, 0.33, 0.6, 0.85, 1], size, "front", [0, 1, 2, 3]);
  addRestaurants([0, 0.13, 0.39, 0.61, 0.85, 1], size, "left", [2, 0, 1, 2, 0]);
  addRestaurants([0.01, 0.22], 0, "back", [2]);
  addRestaurants([0.27, 0.56], 0, "back", [1]);
  addRestaurants([0.61, 0.8], 0, "right", [2]);
  addRestaurant(0.8 * size, size, 0, "right", "door"); // the goal

  // The entrance, and the mall behind the planters.
  addWall(left - DEPTH, left, back, -DEPTH);
  addWall(right, right + DEPTH, back, -DEPTH);
  addWall(left - DEPTH, right + DEPTH, back - DEPTH, back);
  addWall(-MALL - DEPTH, -MALL, -DEPTH, mallEnd + DEPTH);
  addWall(-MALL, -DEPTH, mallEnd, mallEnd + DEPTH);

  // Planters with gaps. Only the crowd will use the gaps, so you can't walk through.
  addBlock(-0.8, 0.4, 0, mallEnd);
  const planters = Math.round(mallEnd / cfg.planterSpacing);
  for (let i = 0; i < planters; i++) {
    const from = (i / planters) * mallEnd + cfg.planterGap / 2;
    const to = ((i + 1) / planters) * mallEnd - cfg.planterGap / 2;
    addBox(-0.8, 0.4, from, to, 0, 0.6, "planter");
    addBox(-0.65, 0.25, from + 0.15, to - 0.15, 0.6, 1.1, "plant");
    addShadow(-1.1, 0.7, from - 0.3, to + 0.3);
  }

  // --- The bars ---

  // People cross the room between these two lines.
  const crossFrom = 0.36 * size;
  const crossTo = 0.45 * size;
  const bar = cfg.barWidth;
  const innerLeft = walkway + bar;
  const innerFront = walkway + bar;
  const barEnd = 0.6 * size;

  function addStool(x, y) {
    addRoundBlock(x, y, 0.2);
    addBox(x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0, 0.7, "stool", { sides: 8 });
  }

  // Stools along a line, where either x or y stays the same.
  function addStools(x1, x2, y1, y2) {
    const length = Math.max(x2 - x1, y2 - y1);
    const count = Math.floor(length / cfg.stoolSpacing) + 1;
    for (let i = 0; i < count; i++) {
      const part = (i * cfg.stoolSpacing) / length;
      addStool(x1 + (x2 - x1) * part, y1 + (y2 - y1) * part);
    }
  }

  function addBar(x1, x2, y1, y2) {
    addBlock(x1, x2, y1, y2);
    addBox(x1, x2, y1, y2, 0, 1.1, "kiosk");
    addShadow(x1 - 0.4, x2 + 0.4, y1 - 0.4, y2 + 0.4);
  }

  addBar(walkway, innerLeft, crossTo, 0.73 * size);
  addStools(walkway - 0.5, walkway - 0.5, crossTo + 0.8, 0.73 * size - 0.4);
  addStools(innerLeft + 0.5, innerLeft + 0.5, crossTo + 0.8, 0.73 * size - 0.4);

  addBar(walkway, innerLeft, innerFront, crossFrom); // these two make an L
  addBar(walkway, barEnd, walkway, innerFront);
  addStools(walkway - 0.5, walkway - 0.5, walkway + 0.4, crossFrom - 0.4);
  addStools(innerLeft + 0.5, innerLeft + 0.5, innerFront + 1.5, crossFrom - 0.4);
  addStools(walkway + 1, barEnd - 0.4, walkway - 0.5, walkway - 0.5);
  addStools(innerLeft + 1.8, barEnd - 0.4, innerFront + 0.5, innerFront + 0.5);

  // --- The tables ---

  // toward is the direction of the table, as [x, y].
  function addChair(x, y, toward) {
    const half = 0.22;
    addRoundBlock(x, y, 0.25);
    addBox(x - half, x + half, y - half, y + half, 0.38, 0.45, "chair");
    addBox(x - 0.16, x + 0.16, y - 0.16, y + 0.16, 0, 0.38, "chairLeg");
    const backX = x - toward[0] * (half - 0.03);
    const backY = y - toward[1] * (half - 0.03);
    const halfX = toward[0] ? 0.03 : half;
    const halfY = toward[1] ? 0.03 : half;
    addBox(backX - halfX, backX + halfX, backY - halfY, backY + halfY, 0.45, 0.85, "chair");
  }

  function addRoundTable(x, y) {
    const r = cfg.tableRadius;
    addRoundBlock(x, y, r);
    addBox(x - r, x + r, y - r, y + r, 0.68, 0.75, "table", { sides: 12 });
    addBox(x - 0.08, x + 0.08, y - 0.08, y + 0.08, 0, 0.68, "chairLeg");
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      addChair(x + dx * (r + 0.35), y + dy * (r + 0.35), [-dx, -dy]);
    }
    addShadow(x - r - 0.8, x + r + 0.8, y - r - 0.8, y + r + 0.8);
  }

  function addLongTable(x, y) {
    const halfLength = cfg.longTableLength / 2;
    addBlock(x - 0.5, x + 0.5, y - halfLength, y + halfLength);
    addBox(x - 0.5, x + 0.5, y - halfLength, y + halfLength, 0.68, 0.75, "table");
    addBox(x - 0.1, x + 0.1, y - halfLength + 0.3, y + halfLength - 0.3, 0, 0.68, "chairLeg");
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) addChair(x + side * 0.85, y + end * halfLength / 2, [-side, 0]);
    }
    addShadow(x - 1.3, x + 1.3, y - halfLength - 0.3, y + halfLength + 0.3);
  }

  // Fill an area with groups of up to 2 by 2 tables, evenly spread.
  function addTables(x1, x2, y1, y2, addTable, spacingX, spacingY) {
    const columns = Math.max(1, Math.round((x2 - x1) / cfg.groupSpacing));
    const rows = Math.max(1, Math.round((y2 - y1) / cfg.groupSpacing));
    const cellX = (x2 - x1) / columns;
    const cellY = (y2 - y1) / rows;
    const acrossX = cellX - spacingX > 4.5 ? 2 : 1; // leave at least 2 m between groups
    const acrossY = cellY - spacingY > 4.5 ? 2 : 1;
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        for (let i = 0; i < acrossX; i++) {
          for (let j = 0; j < acrossY; j++) {
            addTable(
              x1 + cellX * (column + 0.5) + (i - (acrossX - 1) / 2) * spacingX,
              y1 + cellY * (row + 0.5) + (j - (acrossY - 1) / 2) * spacingY);
          }
        }
      }
    }
  }

  const far = size - walkway;
  const spacing = cfg.tableSpacing;
  addTables(innerLeft + 1.5, 0.61 * size, crossTo, far, addRoundTable, spacing, spacing);
  addTables(innerLeft + 1.5, 0.61 * size, innerFront + 1, crossFrom, addRoundTable, spacing, spacing);
  addTables(0.65 * size, far, crossTo, far, addLongTable, spacing, spacing + 0.7);
  addTables(0.65 * size, far, walkway + 1, crossFrom, addLongTable, spacing, spacing + 0.7);

  // --- The goal ---

  const goal = {
    x: gameX(1.5 + cfg.goalSize / 2), y: gameY(0.9 * size),
    width: cfg.goalSize, length: cfg.goalSize,
  };

  return {
    blocks, boxes, floors, shadows, goal,
    isFinished: (body) =>
      Math.abs(body.x - goal.x) < goal.width / 2 && Math.abs(body.y - goal.y) < goal.length / 2,
    goalText: "Race to the green square",
  };
}
