// Draws the game with WebGL. Everything is a box.
//
// The game uses flat coordinates: x is right, y is forward along the corridor,
// and heading is an angle where 0 is forward and positive turns right.
// WebGL's forward is -z, so a game position (x, y) is drawn at (x, height, -y).

const render = (function () {
  const COLORS = {
    background: [0.73, 0.77, 0.8],
    corridor: [0.8, 0.8, 0.76],
    kiosk: [0.72, 0.56, 0.4],
    door: [0.15, 0.75, 0.3],
    player: [0.9, 0.35, 0.2],
    playerHead: [0.15, 0.13, 0.3],
    crowd: [0.35, 0.5, 0.68],
    face: [1, 0.85, 0.7],
  };
  const FLOOR_TILE = 1;

  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) {
    document.body.textContent = "This game needs WebGL, which this browser has turned off.";
    throw new Error("WebGL is not available");
  }

  const program = buildProgram(
    `attribute vec3 aPosition;
     attribute vec3 aNormal;
     uniform mat4 uCamera;
     uniform vec3 uCenter, uSize, uOffset;
     uniform float uHeading, uNormalSign, uSwing, uHip;
     varying vec3 vNormal, vWorld;
     vec3 turn(vec3 v) {
       float c = cos(uHeading), s = sin(uHeading);
       return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
     }
     // Swing forward and back, for legs.
     vec3 swing(vec3 v) {
       float c = cos(uSwing), s = sin(uSwing);
       return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
     }
     void main() {
       vec3 hip = vec3(0.0, uHip, 0.0);
       vWorld = turn(swing(aPosition * uSize + uOffset - hip) + hip) + uCenter;
       vNormal = turn(swing(aNormal)) * uNormalSign;
       gl_Position = uCamera * vec4(vWorld, 1.0);
     }`,
    `precision highp float;
     uniform vec3 uColor, uEye;
     uniform float uTile;
     varying vec3 vNormal, vWorld;
     void main() {
       float light = 0.72 + 0.28 * dot(normalize(vNormal), normalize(vec3(0.4, 0.8, 0.45)));
       if (uTile > 0.0 && vNormal.y > 0.5) {
         vec2 tile = floor(vWorld.xz / uTile);
         float dark = mod(tile.x + tile.y, 2.0);
         // Fade the tiles with distance so they don't flicker far away.
         light -= 0.12 * (dark - 0.5) * exp(-distance(vWorld, uEye) / 20.0);
       }
       gl_FragColor = vec4(uColor * light, 1.0);
     }`
  );
  gl.useProgram(program);

  const uniform = {};
  for (const name of ["uCamera", "uCenter", "uSize", "uOffset", "uHeading",
                      "uNormalSign", "uSwing", "uHip", "uColor", "uEye", "uTile"]) {
    uniform[name] = gl.getUniformLocation(program, name);
  }

  buildCube();
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  let topDown = false;
  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === CONFIG.keys.topDown && !e.repeat) topDown = !topDown;
  });

  function draw(player, people, cameraHeading) {
    resize();
    gl.clearColor(...COLORS.background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    setCamera(player, cameraHeading);
    drawCorridor();
    for (const kiosk of kiosks) drawKiosk(kiosk);
    drawDoor();
    drawPerson(player, COLORS.player, COLORS.playerHead);
    for (const person of people) drawPerson(person, COLORS.crowd, COLORS.crowd);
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
      [0, c.wallHeight / 2, 0], COLORS.corridor, 30);
    gl.uniform1f(uniform.uTile, 0);
    gl.uniform1f(uniform.uNormalSign, 1);
    gl.cullFace(gl.BACK);
  }

  function drawDoor() {
    const { x, width, height } = CONFIG.door;
    const thickness = 0.1;
    drawBox({ x, y: CONFIG.corridor.length - thickness / 2, heading: 0 },
      [width, height, thickness], [0, height / 2, 0], COLORS.door, 36);
  }

  function drawKiosk(kiosk) {
    const length = kiosk.endY - kiosk.startY;
    const { height } = CONFIG.kiosks;
    drawBox({ x: 0, y: kiosk.startY + length / 2, heading: 0 },
      [kiosk.halfWidth * 2, height, length], [0, height / 2, 0], COLORS.kiosk, 36);
  }

  // Two legs, a body and a head, with a lighter face that marks the front.
  function drawPerson(person, bodyColor, headColor) {
    const { width, depth, height } = person;
    const hip = height * CONFIG.legs.length;
    const headHeight = height * 0.16;
    const headDepth = depth * 0.8;
    const headMiddle = height - headHeight / 2;
    const bodyHeight = height - headHeight - hip;

    // How far the legs must swing to cover one step.
    const furthest = Math.min(Math.asin(Math.min(1, stepLength(person.speed) / (2 * hip))),
      (CONFIG.legs.maxSwing * Math.PI) / 180);
    const swing = furthest * Math.sin(person.stride);
    // Swung legs reach less far down, so lower the whole person to keep the feet on the floor.
    const lift = -hip * (1 - Math.cos(swing));

    const legColor = bodyColor.map((c) => c * 0.65);
    gl.uniform1f(uniform.uHip, hip);
    for (const side of [-1, 1]) {
      gl.uniform1f(uniform.uSwing, swing * side);
      drawBox(person, [width * 0.38, hip, depth * 0.65], [side * width * 0.25, hip / 2, 0], legColor, 36, lift);
    }
    gl.uniform1f(uniform.uSwing, 0);

    drawBox(person, [width, bodyHeight, depth], [0, hip + bodyHeight / 2, 0], bodyColor, 36, lift);
    drawBox(person, [width * 0.55, headHeight, headDepth], [0, headMiddle, 0], headColor, 36, lift);
    drawBox(person, [width * 0.45, headHeight * 0.7, 0.04],
      [0, headMiddle, -headDepth / 2 - 0.02], COLORS.face, 36, lift);
  }

  // offset is [right, up, back] from the point on the floor.
  function drawBox(at, size, offset, color, vertexCount, lift = 0) {
    gl.uniform3f(uniform.uCenter, at.x, lift, -at.y);
    gl.uniform1f(uniform.uHeading, at.heading);
    gl.uniform3fv(uniform.uSize, size);
    gl.uniform3fv(uniform.uOffset, offset);
    gl.uniform3fv(uniform.uColor, color);
    gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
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
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [["aPosition", 0], ["aNormal", 12]].forEach(([name, start]) => {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, start);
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

  return draw;
})();
