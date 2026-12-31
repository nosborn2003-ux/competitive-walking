// The crowd: where each person wants to go, and how they avoid each other.
// Each person has a "kind", the set of numbers in config.js they walk by.

const crowd = (function () {
  const people = [];
  const corridor = CONFIG.corridor;
  const startY = -corridor.extraEnds;
  const endY = corridor.length + corridor.extraEnds;
  const SIGHT = 8; // people further away than this along the corridor are ignored
  const RADIANS = Math.PI / 180;

  // Random numbers that repeat for the same seed, so versions can be compared with
  // the same starting crowd.
  let seedState = crowdSeed;
  function nextRandom() {
    seedState = (seedState + 0x6d2b79f5) | 0;
    let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function random(min, max) {
    return min + nextRandom() * (max - min);
  }

  function sideLimit(person) {
    return corridor.width / 2 - person.radius;
  }

  function addPerson(kind) {
    const person = {
      kind,
      width: kind.width,
      depth: kind.depth,
      height: kind.height,
      radius: kind.radius,
      direction: nextRandom() < 0.5 ? 1 : -1, // 1 = same way as you, -1 = against you
      walkSpeed: random(kind.minSpeed, kind.maxSpeed),
      touchingPlayer: false,
    };
    pickSpot(person, false);
    person.angle = 0;

    // Try a few places, so nobody begins inside someone else.
    for (let i = 0; i < 50; i++) {
      person.x = pickSide(person);
      person.y = random(startY, endY);
      const nearYou = Math.hypot(person.x - player.x, person.y - player.y) < CONFIG.crowd.clearStart;
      const nearOther = people.some((other) =>
        Math.hypot(person.x - other.x, person.y - other.y) < person.radius + other.radius);
      if (!nearYou && !nearOther) break;
    }
    person.targetX = person.x;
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
    if (mayCross && nextRandom() < kind.crossChance) {
      const side = person.x > 0 ? -1 : 1;
      person.targetX = side * random(0.5, 1) * sideLimit(person);
      person.angle = kind.crossAngle * RADIANS;
    } else {
      person.targetX = pickSide(person);
      person.angle = kind.sidewaysAngle * RADIANS;
    }
    person.nextSpotIn = kind.moveSidewaysEvery * random(0.5, 1.5);
  }

  function update(dt) {
    sortAlongCorridor();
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
    }
    separate();
    for (const person of people) {
      const limit = sideLimit(person);
      person.x = clamp(person.x, -limit, limit);
      // Walk out through one end and come back in through the other.
      if (person.y > endY + 0.5) person.y = startY - 0.5;
      if (person.y < startY - 0.5) person.y = endY + 0.5;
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
    const sideways = clamp((person.targetX - person.x) / 0.5, -1, 1) * person.angle;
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

  for (let i = 0; i < CONFIG.crowd.people; i++) addPerson(CONFIG.walker);

  return { people, update };
})();
