// Routes: the way the crowd walks through a map. A route is a line down the middle of
// where people walk, made of straight stretches and round bends.
//
// A place on a route has two numbers: along (meters from where you start) and across
// (meters to the right of the middle line, for someone walking the same way as you).

// points is a list of corners. Each has x and y, width (of the stretch after it) and
// bend (the radius of its turn). behind is how much of the route comes before (0, 0).
function makeRoute(points, behind) {
  const pieces = [];
  let along = -behind;

  function addPiece(piece, length) {
    pieces.push({ ...piece, from: along, to: along + length });
    along += length;
  }

  let from = points[0];
  for (let i = 1; i < points.length; i++) {
    const corner = points[i];
    const next = points[i + 1];
    const width = points[i - 1].width;
    const heading = Math.atan2(corner.x - from.x, corner.y - from.y);
    let length = Math.hypot(corner.x - from.x, corner.y - from.y);
    let bend = null;
    if (next) {
      const nextHeading = Math.atan2(next.x - corner.x, next.y - corner.y);
      const turn = angleBetween(heading, nextHeading);
      const half = Math.tan(Math.abs(turn) / 2);
      // The bend starts this far before the corner, and ends as far after it.
      const cut = Math.min(corner.bend * half, length * 0.9,
        Math.hypot(next.x - corner.x, next.y - corner.y) / 2);
      if (cut > 0.01) bend = { cut, turn, radius: cut / half, nextHeading };
    }
    if (bend) length -= bend.cut;
    addPiece({ x: from.x, y: from.y, heading, width }, length);
    if (!bend) {
      from = corner;
      continue;
    }
    const startX = corner.x - Math.sin(heading) * bend.cut;
    const startY = corner.y - Math.cos(heading) * bend.cut;
    const side = Math.sign(bend.turn); // 1 = turns right
    addPiece({
      heading, side, radius: bend.radius, width: Math.min(width, corner.width),
      centerX: startX + Math.cos(heading) * side * bend.radius,
      centerY: startY - Math.sin(heading) * side * bend.radius,
    }, bend.radius * Math.abs(bend.turn));
    from = {
      x: corner.x + Math.sin(bend.nextHeading) * bend.cut,
      y: corner.y + Math.cos(bend.nextHeading) * bend.cut,
    };
  }
  return { pieces, start: -behind, end: along, loopLength: along + behind + 1, obstacles: [] };
}

// Where someone is on a piece of their route, and which way the route goes there.
function placeOnPiece(piece, body) {
  if (!piece.radius) {
    const dx = body.x - piece.x;
    const dy = body.y - piece.y;
    const sin = Math.sin(piece.heading);
    const cos = Math.cos(piece.heading);
    return { along: piece.from + dx * sin + dy * cos, across: dx * cos - dy * sin, heading: piece.heading };
  }
  const { side, radius } = piece;
  const rightX = (piece.centerX - body.x) * side;
  const rightY = (piece.centerY - body.y) * side;
  const turned = angleBetween(piece.heading, Math.atan2(-rightY, rightX)) * side;
  return {
    along: piece.from + turned * radius,
    across: side * (radius - Math.hypot(rightX, rightY)),
    heading: piece.heading + turned * side,
  };
}

// Update a person's place on their route from where they are.
function findOnRoute(person) {
  const { pieces } = person.route;
  let place = placeOnPiece(pieces[person.piece], person);
  // They only ever move on to the piece before or after.
  const next = person.piece + (place.along > pieces[person.piece].to ? 1 : place.along < pieces[person.piece].from ? -1 : 0);
  if (next !== person.piece && pieces[next]) {
    person.piece = next;
    place = placeOnPiece(pieces[next], person);
  }
  person.along = place.along;
  person.across = place.across;
  person.routeHeading = place.heading;
  person.limit = pieces[person.piece].width / 2 - person.radius; // the furthest across they can be
}

// Put a person at a place on their route.
function putOnRoute(person, along, across) {
  const { pieces } = person.route;
  let index = pieces.findIndex((piece) => along <= piece.to);
  if (index < 0) index = pieces.length - 1;
  const piece = pieces[index];
  const ahead = along - piece.from;
  if (piece.radius) {
    const heading = piece.heading + (ahead / piece.radius) * piece.side;
    const out = across - piece.side * piece.radius;
    person.x = piece.centerX + Math.cos(heading) * out;
    person.y = piece.centerY - Math.sin(heading) * out;
  } else {
    const sin = Math.sin(piece.heading);
    const cos = Math.cos(piece.heading);
    person.x = piece.x + sin * ahead + cos * across;
    person.y = piece.y + cos * ahead - sin * across;
  }
  person.piece = index;
  findOnRoute(person);
}
