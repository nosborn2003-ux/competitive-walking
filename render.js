// Draws the game with WebGL. Everything is a box.
//
// The game uses flat coordinates: x is right, y is forward along the corridor,
// and heading is an angle where 0 is forward and positive turns right.
// WebGL's forward is -z, so a game position (x, y) is drawn at (x, height, -y).

const render = (function () {
  const color = readColors();
  const FLOOR_TILE = 1; // meters

  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) {
    document.body.textContent = "This game needs WebGL, which this browser has turned off.";
    throw new Error("WebGL is not available");
  }

  const program = buildProgram(
    `attribute vec3 aPosition;
     attribute vec3 aNormal, aColor;
     uniform mat4 uCamera;
     uniform vec3 uCenter, uSize, uOffset;
     uniform float uHeading, uNormalSign, uSwing, uTip, uTwist, uHip;
     varying vec3 vNormal, vWorld, vColor;
     varying vec2 vPatch;
     vec3 turn(vec3 v, float angle) {
       float c = cos(angle), s = sin(angle);
       return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
     }
     // Twist, swing forward and back, then tip to the right.
     vec3 bend(vec3 v) {
       v = turn(v, uTwist);
       float c = cos(uSwing), s = sin(uSwing);
       v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
       c = cos(uTip), s = sin(uTip);
       return vec3(c * v.x + s * v.y, c * v.y - s * v.x, v.z);
     }
     void main() {
       vec3 hip = vec3(0.0, uHip, 0.0);
       vWorld = turn(bend(aPosition * uSize + uOffset - hip) + hip, uHeading) + uCenter;
       vPatch = aPosition.xz * uSize.xz;
       vColor = aColor;
       vNormal = turn(bend(aNormal), uHeading) * uNormalSign;
       gl_Position = uCamera * vec4(vWorld, 1.0);
     }`,
    `precision highp float;
     uniform vec3 uColor, uEye, uTileLight, uTileDark, uSize;
     uniform float uTile, uShadow, uSoftness;
     varying vec3 vNormal, vWorld, vColor;
     varying vec2 vPatch;
     void main() {
       if (uShadow > 0.0) {
         // A flat dark patch that fades out toward its edges.
         vec2 inside = smoothstep(0.0, uSoftness, uSize.xz * 0.5 - abs(vPatch));
         gl_FragColor = vec4(uColor, uShadow * inside.x * inside.y);
         return;
       }
       float light = 0.72 + 0.28 * dot(normalize(vNormal), normalize(vec3(0.4, 0.8, 0.45)));
       vec3 color = uColor * vColor;
       if (uTile > 0.0 && vNormal.y > 0.5) {
         vec2 tile = floor(vWorld.xz / uTile);
         vec3 middle = (uTileLight + uTileDark) * 0.5;
         color = mod(tile.x + tile.y, 2.0) > 0.5 ? uTileDark : uTileLight;
         // Fade the tiles with distance so they don't flicker far away.
         color = mix(middle, color, exp(-distance(vWorld, uEye) / 20.0));
       }
       gl_FragColor = vec4(color * light, 1.0);
     }`
  );
  gl.useProgram(program);

  const uniform = {};
  for (const name of ["uCamera", "uCenter", "uSize", "uOffset", "uHeading",
                      "uNormalSign", "uSwing", "uTip", "uTwist", "uHip", "uColor", "uEye", "uTile",
                      "uTileLight", "uTileDark", "uShadow", "uSoftness"]) {
    uniform[name] = gl.getUniformLocation(program, name);
  }

  const cube = buildCube();
  const sceneries = new Map(); // one for each map that was drawn
  use(cube);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.uniform1f(uniform.uNormalSign, 1); // only the corridor changes this, while it is drawn
  gl.uniform3fv(uniform.uTileLight, color.floorLight);
  gl.uniform3fv(uniform.uTileDark, color.floorDark);

  let topDown = false;
  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === CONFIG.keys.topDown && !e.repeat) topDown = !topDown;
  });

  function drawGame(player, people, cameraHeading) {
    clear(color.background);
    setCamera(player, cameraHeading);
    if (isCorridor) {
      drawCorridor();
      drawShadows([player, ...people], map.blocks.map(kioskShadow));
      for (const kiosk of map.blocks) drawKiosk(kiosk);
      drawDoor();
    } else {
      drawFloors();
      drawShadows([player, ...people], map.shadows.filter((shadow) => isNear(shadow, player)));
      drawScenery();
    }
    drawPerson(player, color.playerBody, color.playerHead, color.playerLegs, color.playerFace);
    for (const person of people) {
      const look = pick(looks, person.skinLook);
      const body = pick(look.bodies, person.bodyLook);
      const legs = body.map((c) => c * COLORS.legBrightness);
      drawPerson(person, body, pick(look.hair, person.hairLook), legs, look.skin);
    }
  }

  // The start and finish screen: your character walking on the spot, seen from the
  // front and a little to the side.
  const model = { ...player, x: 0, y: 0, heading: Math.PI - 0.5, speed: 1.2, stride: 0 };
  function drawCharacter(dt, space) {
    moveLegs(model, dt);
    clear(color.screenBackground);
    // Fit the character between the text above and below, up to a largest size.
    const distance = 4;
    const screenHeight = canvas.clientHeight;
    const room = Math.max(space.bottom - space.top, 10);
    const meter = Math.min((room * 0.8) / model.height, screenHeight * 0.22); // in pixels
    const above = screenHeight / 2 - (space.top + space.bottom) / 2; // how far to move it up, in pixels
    const middle = model.height / 2 - above / meter;
    lookFrom([0, middle + 0.6, distance], [0, middle, 0], [0, 1, 0], screenHeight / 2 / meter / distance);
    drawShadows([model], []);
    drawPerson(model, color.playerBody, color.playerHead, color.playerLegs, color.playerFace);
  }

  // For each skin color, the hair and clothes that differ enough from it.
  const looks = color.npcSkins.map((skin) => ({
    skin,
    hair: standOut(color.npcHair, skin),
    bodies: standOut(color.npcBodies, skin),
  }));

  function standOut(list, skin) {
    const far = list.filter((item) => difference(item, skin) >= COLORS.faceContrast);
    if (far.length > 0) return far;
    return [list.reduce((a, b) => (difference(b, skin) > difference(a, skin) ? b : a))];
  }

  // How different two colors look to the eye (distance in the CIELAB color space).
  function difference(a, b) {
    const labA = toLab(a);
    const labB = toLab(b);
    return Math.hypot(labA[0] - labB[0], labA[1] - labB[1], labA[2] - labB[2]);
  }

  function toLab(rgb) {
    const [r, g, b] = rgb.map((v) => (v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92));
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  // look is a number from 0 to 1 that decides which color of a list someone gets.
  function pick(list, look) {
    return list[Math.floor(look * list.length)];
  }

  function clear(background) {
    resize();
    gl.clearColor(...background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  function setCamera(player, heading) {
    const cam = CONFIG.camera;
    const forwardX = Math.sin(heading);
    const forwardY = Math.cos(heading);
    let eye, target, up;
    if (topDown) {
      eye = [player.x, cam.topDownHeight, -player.y];
      target = [player.x, 0, -player.y];
      up = [forwardX, 0, -forwardY];
    } else {
      eye = [player.x - forwardX * cam.distance, cam.height, -(player.y - forwardY * cam.distance)];
      target = [player.x + forwardX * cam.lookAhead, 1, -(player.y + forwardY * cam.lookAhead)];
      up = [0, 1, 0];
    }

    const aspect = canvas.width / canvas.height;
    const halfView = Math.max(
      Math.tan((cam.fieldOfView * Math.PI) / 360),
      Math.tan((cam.minSideView * Math.PI) / 360) / aspect
    );
    lookFrom(eye, target, up, halfView);
  }

  function lookFrom(eye, target, up, halfView) {
    const aspect = canvas.width / canvas.height;
    gl.uniformMatrix4fv(uniform.uCamera, false,
      multiply(perspective(halfView, aspect, 0.1, 500), lookAt(eye, target, up)));
    gl.uniform3fv(uniform.uEye, eye);
  }

  // The corridor is one big box seen from the inside, with no top. Walls between
  // the camera and the corridor are not drawn, so they never block the view.
  function drawCorridor() {
    const c = CONFIG.corridor;
    const fullLength = c.length + c.behindStart;
    gl.cullFace(gl.FRONT);
    gl.uniform1f(uniform.uNormalSign, -1);
    gl.uniform1f(uniform.uTile, FLOOR_TILE);
    drawBox({ x: 0, y: (c.length - c.behindStart) / 2, heading: 0 }, [c.width, c.wallHeight, fullLength],
      [0, c.wallHeight / 2, 0], color.walls, 30);
    gl.uniform1f(uniform.uTile, 0);
    gl.uniform1f(uniform.uNormalSign, 1);
    gl.cullFace(gl.BACK);
  }

  function drawDoor() {
    const { x, width, height } = CONFIG.door;
    const at = { x, y: CONFIG.corridor.length, heading: 0 };
    const frame = 0.3;
    // The frame is a bigger box behind the door, so only its edge shows.
    drawBox(at, [width + frame * 2, height + frame, 0.1], [0, (height + frame) / 2, 0], color.doorBorder, 36);
    drawBox(at, [width, height, 0.3], [0, height / 2, 0], color.door, 36);
  }

  function drawKiosk(kiosk) {
    const length = kiosk.endY - kiosk.startY;
    const { height } = CONFIG.kiosks;
    drawBox({ x: 0, y: kiosk.startY + length / 2, heading: 0 },
      [kiosk.halfWidth * 2, height, length], [0, height / 2, 0], color.kiosk, 36);
  }

  function kioskShadow(kiosk) {
    const length = kiosk.endY - kiosk.startY;
    return { x: kiosk.x, y: kiosk.startY + length / 2, width: kiosk.halfWidth * 2 + 0.8, length: length + 0.8 };
  }

  // Shadows far away are too small to see.
  function isNear(patch, player) {
    const reach = 30;
    return Math.abs(patch.x - player.x) < reach + patch.width / 2
      && Math.abs(patch.y - player.y) < reach + patch.length / 2;
  }

  function drawFloors() {
    gl.uniform1f(uniform.uTile, FLOOR_TILE);
    for (const floor of map.floors) {
      drawBox({ x: floor.x, y: floor.y, heading: 0 }, [floor.width, 0, floor.length], [0, 0, 0],
        color.floorLight, 6, 0, 30);
    }
    gl.uniform1f(uniform.uTile, 0);
    if (!map.goal) return;
    // The goal: a green square with a darker border, just above the floor.
    const { x, y, width, length } = map.goal;
    const at = { x, y, heading: 0 };
    drawBox(at, [width, 0, length], [0, 0, 0], color.doorBorder, 6, 0.01, 30);
    drawBox(at, [width - 0.5, 0, length - 0.5], [0, 0, 0], color.door, 6, 0.02, 30);
  }

  // Everything on the map that never moves, drawn in one go because it is a lot.
  function drawScenery() {
    if (!sceneries.has(map)) sceneries.set(map, buildScenery(map.boxes));
    const scenery = sceneries.get(map);
    use(scenery);
    drawBox({ x: 0, y: 0, heading: 0 }, [1, 1, 1], [0, 0, 0], [1, 1, 1], scenery.count);
    use(cube);
  }

  // Soft patches on the floor. They are drawn right after the floor and before
  // everything that stands on it.
  function drawShadows(people, patches) {
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); // keeps them from flickering against the floor
    gl.polygonOffset(-1, -4);
    gl.uniform1f(uniform.uShadow, COLORS.shadowStrength);

    gl.uniform1f(uniform.uSoftness, 0.35);
    for (const person of people) {
      gl.uniform1f(uniform.uTwist, slideTwist(person));
      drawBox(person, [person.width + 0.4, 0, person.depth + 0.5], [0, 0, 0], color.shadow, 6, 0, 30);
    }
    gl.uniform1f(uniform.uTwist, 0);
    gl.uniform1f(uniform.uSoftness, 0.5);
    for (const { x, y, width, length } of patches) {
      drawBox({ x, y, heading: 0 }, [width, 0, length], [0, 0, 0], color.shadow, 6, 0, 30);
    }

    gl.uniform1f(uniform.uShadow, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  // In a shoulder slide everything but the head turns sideways.
  function slideTwist(person) {
    return ((person.sideways || 0) * Math.PI) / 2;
  }

  // Two legs, a body and a head, with a face that marks the front.
  function drawPerson(person, bodyColor, headColor, legColor, faceColor) {
    const { width, depth, height } = person;
    const hip = height * CONFIG.legs.length;
    const headHeight = height * 0.16;
    const headDepth = depth * 0.8;
    const bodyHeight = height - headHeight - hip;

    // How far the legs must swing to cover one step.
    const furthest = Math.min(Math.asin(Math.min(1, stepLength(person.speed) / (2 * hip))),
      (CONFIG.legs.maxSwing * Math.PI) / 180);
    const swing = furthest * Math.sin(person.stride);
    // Swung legs reach less far down, so lower the whole person to keep the feet on the floor.
    const lift = -hip * (1 - Math.cos(swing));

    const sideways = slideTwist(person);
    gl.uniform1f(uniform.uHip, hip);
    gl.uniform1f(uniform.uTwist, sideways);
    for (const side of [-1, 1]) {
      gl.uniform1f(uniform.uSwing, swing * side);
      drawBox(person, [width * 0.38, hip, depth * 0.65], [side * width * 0.25, hip / 2, 0], legColor, 36, lift);
    }
    // Everything above the hip moves together after a bump.
    const pose = person.hit ? hitPose(person) : { forward: 0, right: 0, twist: 0 };
    bend(pose.forward, pose.right, pose.twist + sideways);

    drawBox(person, [width, bodyHeight, depth], [0, hip + bodyHeight / 2, 0], bodyColor, 36, lift);
    bend(pose.forward, pose.right, pose.twist);
    // The head: hair at the back and on top, and a face that fills the rest of the
    // front, level with the hair.
    const headWidth = width * 0.55;
    const chin = height - headHeight;
    const faceHeight = headHeight * 0.7;
    const faceDepth = headDepth * 0.3;
    const front = -(headDepth - faceDepth) / 2;
    drawBox(person, [headWidth, headHeight, headDepth - faceDepth],
      [0, chin + headHeight / 2, faceDepth / 2], headColor, 36, lift);
    drawBox(person, [headWidth, headHeight - faceHeight, faceDepth],
      [0, chin + (headHeight + faceHeight) / 2, front], headColor, 36, lift);
    drawBox(person, [headWidth, faceHeight, faceDepth],
      [0, chin + faceHeight / 2, front], faceColor, 36, lift);
    bend(0, 0, 0);
  }

  function bend(forward, right, twist) {
    gl.uniform1f(uniform.uSwing, -forward);
    gl.uniform1f(uniform.uTip, right);
    gl.uniform1f(uniform.uTwist, twist);
  }

  // offset is [right, up, back] from the point on the floor.
  function drawBox(at, size, offset, boxColor, vertexCount, lift = 0, firstVertex = 0) {
    gl.uniform3f(uniform.uCenter, at.x, lift, -at.y);
    gl.uniform1f(uniform.uHeading, at.heading);
    gl.uniform3fv(uniform.uSize, size);
    gl.uniform3fv(uniform.uOffset, offset);
    gl.uniform3fv(uniform.uColor, boxColor);
    gl.drawArrays(gl.TRIANGLES, firstVertex, vertexCount);
  }

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
  }

  // Turn the "#RRGGBB" colors into the 0-to-1 numbers WebGL uses.
  function readColors() {
    const result = {};
    const read = (name, text) => {
      const match = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(text);
      if (!match) {
        alert(`colors.js: ${name} should look like #1a2b3c, but it is ${text}.`);
        return [1, 0, 1];
      }
      const number = parseInt(match[1], 16);
      return [number >> 16, (number >> 8) & 255, number & 255].map((part) => part / 255);
    };
    for (const [name, value] of Object.entries(COLORS)) {
      if (Array.isArray(value)) result[name] = value.map((text) => read(name, text));
      else if (typeof value === "string") result[name] = read(name, value);
    }
    return result;
  }

  // --- WebGL setup and matrix math ---

  function buildProgram(vertexSource, fragmentSource) {
    const result = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result, shader);
    }
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
    return result;
  }

  // A 1x1x1 cube. The top face is last, so drawing 30 vertices leaves it off.
  function buildCube() {
    // For each face: normal, then two edges where edge1 x edge2 = normal.
    const faces = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
      [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    ];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    const data = [];
    for (const [normal, edge1, edge2] of faces) {
      for (const [a, b] of corners) {
        for (let i = 0; i < 3; i++) data.push((normal[i] + a * edge1[i] + b * edge2[i]) / 2);
        data.push(...normal);
      }
    }
    return makeShape(data, false);
  }

  // The map's boxes as one shape, with a color for every corner.
  function buildScenery(boxes) {
    const data = [];
    const faces = { right: [1, 0, 0], left: [-1, 0, 0], front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0] };
    for (const box of boxes) {
      if (box.wall) {
        addWall(box);
        continue;
      }
      const middle = [box.x, (box.bottom + box.top) / 2, -box.y];
      const half = [box.width / 2, (box.top - box.bottom) / 2, box.length / 2];
      const paint = box.color.split(".").reduce((found, name) => found[name], color);
      const point = (x, y, z) => [middle[0] + x * half[0], middle[1] + y * half[1], middle[2] + z * half[2]];

      // Two triangles, or one if d is left out, with their corners in the order WebGL
      // needs to know which side is the outside.
      const addFace = (normal, a, b, c, d) => {
        const edge1 = b.map((v, i) => v - a[i]);
        const edge2 = c.map((v, i) => v - a[i]);
        const order = dot(cross(edge1, edge2), normal) > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
        for (const corner of d ? order : order.slice(0, 3)) data.push(...corner, ...normal, ...paint);
      };

      if (box.sides) {
        for (let i = 0; i < box.sides; i++) {
          const [x1, z1, x2, z2, nx, nz] = [0, 1, 0.5].flatMap((step) => {
            const angle = ((i + step) / box.sides) * 2 * Math.PI;
            return [Math.cos(angle), Math.sin(angle)];
          });
          addFace([nx, 0, nz], point(x1, -1, z1), point(x2, -1, z2), point(x2, 1, z2), point(x1, 1, z1));
          addFace([0, 1, 0], point(0, 1, 0), point(x1, 1, z1), point(x2, 1, z2));
        }
        continue;
      }
      for (const name of box.only ? [box.only] : Object.keys(faces)) {
        const n = faces[name];
        const corner = (a, b) => {
          if (n[0]) return point(n[0], a, b);
          return n[1] ? point(a, 1, b) : point(a, b, n[2]);
        };
        addFace(n, corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1));
      }
    }
    return makeShape(data, true);

    // One side of a wall, facing left of the way from its first point to its second. With
    // a tip, it narrows to a point at that height. flip makes it face the other way.
    function addWall({ wall: [[x1, y1], [x2, y2]], bottom, top, tip, flip, color: name }) {
      const length = Math.hypot(x2 - x1, y2 - y1) * (flip ? -1 : 1);
      const normal = [(y1 - y2) / length, 0, (x1 - x2) / length];
      const [a, b, c, d] = [[x1, bottom, -y1], [x1, top, -y1], [x2, tip || top, -y2], [x2, tip || bottom, -y2]];
      const corners = flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
      for (const corner of corners) data.push(...corner, ...normal, ...color[name]);
    }
  }

  // data has a position and a normal for every corner, and a color if hasColor.
  function makeShape(data, hasColor) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return { buffer, hasColor, count: data.length / (hasColor ? 9 : 6) };
  }

  // Draw this shape from now on.
  function use(shape) {
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.buffer);
    const stride = shape.hasColor ? 36 : 24;
    [["aPosition", 0], ["aNormal", 12], ["aColor", 24]].forEach(([name, start]) => {
      const location = gl.getAttribLocation(program, name);
      if (name === "aColor" && !shape.hasColor) {
        gl.disableVertexAttribArray(location);
        gl.vertexAttrib3f(location, 1, 1, 1);
        return;
      }
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, stride, start);
    });
  }

  function perspective(halfView, aspect, near, far) {
    const f = 1 / halfView;
    return [
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0,
    ];
  }

  function lookAt(eye, target, up) {
    const f = normalize([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
    const s = normalize(cross(f, up));
    const u = cross(s, f);
    return [
      s[0], u[0], -f[0], 0,
      s[1], u[1], -f[1], 0,
      s[2], u[2], -f[2], 0,
      -dot(s, eye), -dot(u, eye), dot(f, eye), 1,
    ];
  }

  function multiply(a, b) {
    const out = [];
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let i = 0; i < 4; i++) sum += a[i * 4 + row] * b[col * 4 + i];
        out.push(sum);
      }
    }
    return out;
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  function normalize(v) {
    const length = Math.hypot(...v);
    return v.map((n) => n / length);
  }

  return { game: drawGame, character: drawCharacter };
})();
