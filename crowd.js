// The crowd: where each person wants to go, and how they avoid each other.
// Each person has a "kind", the set of numbers in config.js they walk by.

const crowd = (function () {
  const people = [];
  const bunches = [];
  const corridor = CONFIG.corridor;
  const startY = -corridor.behindStart;
  const endY = corridor.length;
  const loopLength = endY - startY + 1; // people walk half a meter past each end
  const SIGHT = 8; // people further away than this along the corridor are ignored
  const RADIANS = Math.PI / 180;

  // Random numbers that repeat for the same seed, so versions can be compared with
  // the same starting crowd.
  let nextRandom;

  function random(min, max) {
    return min + nextRandom() * (max - min);
  }

  function sideLimit(person) {
    return corridor.width / 2 - person.radius;
  }

  function createPerson(kind) {
    return {
      kind,
      width: kind.width,
      depth: kind.depth,
      height: kind.height,
      radius: kind.radius,
      direction: nextRandom() < 0.5 ? 1 : -1, // 1 = same way as you, -1 = against you
      walkSpeed: random(kind.minSpeed, kind.maxSpeed),
      touchingPlayer: false,
      hit: null,     // like the player's
      bunch: null,
      kiosk: null,   // the kiosk they are walking around, if any
      kioskSide: 0,  // 1 = passing it on the right side of the corridor, -1 = on the left
      stride: Math.random() * 2 * Math.PI, // only for looks, so it does not use the crowd's seed
      bodyLook: Math.random(), // which of the colors in colors.js they get
      hairLook: Math.random(),
      skinLook: Math.random(),
      voice: Math.random(), // how high their voice is
      quietUntil: 0, // they don't start talking again before this time
    };
  }

  // Someone walking alone.
  function addPerson(kind) {
    const person = createPerson(kind);
    pickSpot(person, false);
    person.angle = 0;

    // Try a few places, so nobody begins inside someone else.
    for (let i = 0; i < 50; i++) {
      person.x = pickSide(person);
      person.y = random(startY, endY);
      const nearYou = Math.hypot(person.x - player.x, person.y - player.y) < CONFIG.crowd.clearStart;
      const nearOther = people.some((other) =>
        Math.hypot(person.x - other.x, person.y - other.y) < person.radius + other.radius);
      const inKiosk = crowdObstacles.some((kiosk) => kioskContact(kiosk, person).gap < 0);
      if (!nearYou && !nearOther && !inKiosk) break;
    }
    person.targetX = person.x;
    startWalking(person);
  }

  function startWalking(person) {
    person.heading = person.direction > 0 ? 0 : Math.PI;
    person.speed = person.walkSpeed;
    people.push(person);
  }

  // Everyone keeps to their own right, more or less strictly.
  function pickSide(person) {
    const limit = sideLimit(person);
    return person.direction * random(-limit * (1 - person.kind.keepToSide), limit);
  }

  // Choose a new place across the corridor to walk toward.
  function pickSpot(person, mayCross = true) {
    const kind = person.kind;
    if (person.bunch) {
      pickPlaceInBunch(person);
      person.angle = kind.sidewaysAngle * RADIANS;
    } else if (mayCross && nextRandom() < kind.crossChance) {
      const side = person.x > 0 ? -1 : 1;
      person.targetX = side * random(0.5, 1) * sideLimit(person);
      person.angle = kind.crossAngle * RADIANS;
    } else {
      person.targetX = pickSide(person);
      person.angle = kind.sidewaysAngle * RADIANS;
    }
    person.nextSpotIn = kind.moveSidewaysEvery * random(0.5, 1.5);
  }

  // --- Bunches ---
  // A bunch is a moving point. Each member has a place next to that point, walks
  // toward it, and sometimes picks a new one, so the gaps keep shifting.

  function addBunch(direction, y, size) {
    const cfg = CONFIG.clumps;
    const kind = {
      ...CONFIG.walker,
      avoidYou: cfg.avoidYou,
      moveSidewaysEvery: cfg.shiftEvery,
      sidewaysAngle: cfg.shiftAngle,
    };
    // Leave the start clear.
    const clear = CONFIG.crowd.clearStart + cfg.depth / 2;
    if (Math.abs(y - player.y) < clear) y = player.y + (y < player.y ? -clear : clear);

    const bunch = { direction, y, speed: cfg.speed + random(-1, 1) * cfg.speedVariation, members: [] };
    pickBunchSpot(bunch);
    bunches.push(bunch);
    for (let i = 0; i < size; i++) {
      const person = createPerson(kind);
      person.direction = direction;
      person.walkSpeed = bunch.speed;
      person.bunch = bunch;
      bunch.members.push(person);
      pickSpot(person);
      person.x = placeX(person);
      person.y = bunch.y + person.placeY;
      startWalking(person);
    }
  }

  // Where the middle of the bunch walks: on its own side, as far as its width allows.
  function pickBunchSpot(bunch) {
    const room = Math.max(0, (corridor.width - CONFIG.clumps.width) / 2 - CONFIG.walker.radius);
    bunch.x = bunch.direction * random(0.4, 1) * room;
    bunch.nextSpotIn = CONFIG.walker.moveSidewaysEvery * random(1, 3);
  }

  // Try a few places and take the one with the most room.
  function pickPlaceInBunch(person) {
    const { width, depth } = CONFIG.clumps;
    let mostRoom = -1;
    for (let i = 0; i < 5; i++) {
      const x = random(-0.5, 0.5) * width;
      const y = random(-0.5, 0.5) * depth;
      let room = Infinity;
      for (const mate of person.bunch.members) {
        if (mate !== person && mate.placeX !== undefined) {
          room = Math.min(room, Math.hypot(x - mate.placeX, y - mate.placeY));
        }
      }
      if (room > mostRoom) {
        mostRoom = room;
        person.placeX = x;
        person.placeY = y;
      }
    }
  }

  function placeX(person) {
    const limit = sideLimit(person);
    return clamp(person.bunch.x + person.placeX, -limit, limit);
  }

  function moveBunch(bunch, dt) {
    bunch.nextSpotIn -= dt;
    if (bunch.nextSpotIn <= 0) pickBunchSpot(bunch);

    // The point goes where its members really are, so it never leaves them behind.
    let drift = 0;
    for (const person of bunch.members) drift += loopDistance(bunch.y + person.placeY, person.y);
    bunch.y += drift / bunch.members.length;

    // Members speed up or slow down to stay in their place. They never slow down
    // much, because whoever is stuck behind them would have to stop too.
    const slowest = bunch.speed * CONFIG.clumps.waitSpeed;
    for (const person of bunch.members) {
      const behind = loopDistance(person.y, bunch.y + person.placeY) * bunch.direction;
      person.walkSpeed = clamp(bunch.speed + behind * 0.8, slowest, bunch.speed + 0.6);
      person.targetX = placeX(person);
    }
  }

  // Distance along the corridor, where walking out one end leads in at the other.
  function loopDistance(from, to) {
    const distance = to - from;
    return distance - Math.round(distance / loopLength) * loopLength;
  }

  function addBunches() {
    const cfg = CONFIG.clumps;
    const sizes = [];
    let left = Math.round(CONFIG.crowd.people * cfg.share);
    while (left > 0) {
      const size = Math.max(2, Math.round(cfg.size + random(-1, 1) * cfg.sizeVariation));
      sizes.push(Math.min(size, left));
      left -= size;
    }
    // Every other bunch walks against you, and each direction is spread out evenly.
    const pairs = Math.ceil(sizes.length / 2);
    sizes.forEach((size, i) => {
      const y = startY + ((Math.floor(i / 2) + random(0.2, 0.8)) / pairs) * (endY - startY);
      addBunch(i % 2 === 0 ? 1 : -1, y, size);
    });
  }

  // --- Every step ---

  function update(dt) {
    sortAlongCorridor();
    for (const bunch of bunches) moveBunch(bunch, dt);
    updateDirection(player);
    for (const person of people) updateDirection(person);
    for (let i = 0; i < people.length; i++) {
      const person = people[i];
      person.nextSpotIn -= dt;
      if (person.nextSpotIn <= 0) pickSpot(person);
      steer(person, i);
    }
    for (const person of people) {
      const kind = person.kind;
      person.heading += angleBetween(person.heading, person.wantedHeading) * ease(dt, kind.turnTime);
      person.speed += (person.wantedSpeed - person.speed) * ease(dt, kind.speedChangeTime);
      person.x += Math.sin(person.heading) * person.speed * dt;
      person.y += Math.cos(person.heading) * person.speed * dt;
      moveLegs(person, dt);
      updateHit(person, dt);
    }
    separate();
    for (const person of people) {
      for (const kiosk of crowdObstacles) pushOutOfKiosk(kioskContact(kiosk, person), person);
      const limit = sideLimit(person);
      person.x = clamp(person.x, -limit, limit);
      // Walk out through one end and come back in through the other.
      if (person.y > endY + 0.5) person.y -= loopLength;
      if (person.y < startY - 0.5) person.y += loopLength;
    }
  }

  // Keep the list in order along the corridor, so each person only has to check
  // their neighbors in the list. It is almost in order already, so this is quick.
  function sortAlongCorridor() {
    for (let i = 1; i < people.length; i++) {
      const person = people[i];
      let j = i - 1;
      while (j >= 0 && people[j].y > person.y) {
        people[j + 1] = people[j];
        j--;
      }
      people[j + 1] = person;
    }
  }

  // Worked out once per step, because every neighbor check needs it.
  function updateDirection(body) {
    body.sin = Math.sin(body.heading);
    body.cos = Math.cos(body.heading);
    body.vx = body.sin * body.speed;
    body.vy = body.cos * body.speed;
  }

  // Decide the direction and speed a person wants right now.
  function steer(person, index) {
    let { targetX, angle } = person;
    const ahead = findKioskAhead(person);
    if (person.kiosk) {
      targetX = besideKioskX(person);
      // Turn sharply enough to be beside it in time.
      const needed = Math.atan2(Math.abs(targetX - person.x), Math.max(ahead, 0.3));
      angle = Math.max(angle, Math.min(needed, 80 * RADIANS));
    }
    const sideways = clamp((targetX - person.x) / 0.5, -1, 1) * angle;
    const straight = person.direction > 0 ? sideways : Math.PI - sideways;

    const result = { dodge: 0, speed: person.walkSpeed };
    for (let i = index + 1; i < people.length && people[i].y - person.y < SIGHT; i++) {
      avoid(person, people[i], 1, result);
    }
    for (let i = index - 1; i >= 0 && person.y - people[i].y < SIGHT; i--) {
      avoid(person, people[i], 1, result);
    }
    avoid(person, player, person.kind.avoidYou, result);

    const maxDodge = person.kind.dodgeAngle * RADIANS;
    person.wantedHeading = straight + clamp(result.dodge, -1, 1) * maxDodge;
    person.wantedSpeed = result.speed;
  }

  // Finds the kiosk someone has to walk around now, and returns how far ahead it is.
  function findKioskAhead(person) {
    for (const kiosk of crowdObstacles) {
      const near = person.direction > 0 ? kiosk.startY - person.y : person.y - kiosk.endY;
      const far = person.direction > 0 ? kiosk.endY - person.y : person.y - kiosk.startY;
      if (near > CONFIG.kiosks.crowdSeesAt || far < -person.radius) continue;
      if (person.kiosk !== kiosk) {
        // Choose a side once and stick to it: the side they were heading for, or
        // their own right if that spot is behind the kiosk.
        person.kiosk = kiosk;
        const blocked = Math.abs(person.targetX - kiosk.x) < kiosk.halfWidth + person.radius;
        person.kioskSide = near <= 0 ? Math.sign(person.x - kiosk.x) || 1
          : blocked ? person.direction : Math.sign(person.targetX - kiosk.x);
        // If nobody fits between it and the wall on that side, take the other one.
        const edge = kiosk.x + person.kioskSide * (kiosk.halfWidth + person.radius);
        if (Math.abs(edge) > sideLimit(person)) person.kioskSide *= -1;
      }
      return near;
    }
    person.kiosk = null;
    return Infinity;
  }

  // Squeeze the spot they wanted into the space between the kiosk and the wall.
  function besideKioskX(person) {
    const { kiosk, kioskSide } = person;
    const limit = sideLimit(person);
    const outer = kioskSide * limit;
    const inner = clamp(
      kiosk.x + kioskSide * (kiosk.halfWidth + person.radius + person.kind.personalSpace), -limit, limit);
    return inner + (outer - inner) * Math.min(1, Math.abs(person.targetX) / limit);
  }

  // Turn away from a coming collision, and slow down behind someone close ahead.
  function avoid(person, other, strength, result) {
    const dy = other.y - person.y;
    if (Math.abs(dy) > SIGHT) return;
    const dx = other.x - person.x;
    const { sin, cos } = person;
    const ahead = dx * sin + dy * cos;
    if (ahead <= 0) return;

    const vx = other.vx - person.vx;
    const vy = other.vy - person.vy;
    const bodies = person.radius + other.radius;

    // When will the two be closest, and how close?
    const speedSquared = vx * vx + vy * vy;
    const time = speedSquared > 0.0001 ? -(dx * vx + dy * vy) / speedSquared : -1;
    if (time > 0 && time < person.kind.lookAheadTime) {
      const nearX = dx + vx * time;
      const nearY = dy + vy * time;
      const near = Math.sqrt(nearX * nearX + nearY * nearY);
      const wanted = bodies + person.kind.personalSpace;
      if (near < wanted) {
        const urgency = 1 - time / person.kind.lookAheadTime;
        const toTheRight = nearX * cos - nearY * sin;
        // On a dead-center course, go right.
        const turn = toTheRight > 0.05 ? -1 : 1;
        result.dodge += turn * urgency * (1.5 - near / wanted) * strength;
      }
    }

    // Match the speed of someone right in front, but never stop completely, so
    // two people face to face can still shuffle past each other.
    const beside = Math.abs(dx * cos - dy * sin);
    if (beside < bodies * 0.9) {
      const gap = ahead - bodies;
      const otherSpeed = Math.max(0, other.vx * sin + other.vy * cos);
      const limit = Math.max(0.25, otherSpeed + gap / 0.5);
      if (limit < person.walkSpeed) {
        result.speed = Math.min(result.speed, person.walkSpeed + (limit - person.walkSpeed) * strength);
      }
    }
  }

  // Bodies are solid: push overlapping people apart.
  function separate() {
    for (let i = 0; i < people.length; i++) {
      for (let j = i + 1; j < people.length && people[j].y - people[i].y < 1; j++) {
        pushApart(people[i], people[j]);
      }
    }
  }

  // Replace everyone with a new crowd. The same seed always gives the same crowd.
  function start(seed) {
    nextRandom = makeRandom(seed);
    people.length = 0;
    bunches.length = 0;
    addBunches();
    while (people.length < CONFIG.crowd.people) addPerson(CONFIG.walker);
    for (const person of people) {
      for (const kiosk of crowdObstacles) pushOutOfKiosk(kioskContact(kiosk, person), person);
    }
  }

  return { people, update, start };
})();
