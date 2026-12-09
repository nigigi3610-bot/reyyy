const sceneArtCanvases = [...document.querySelectorAll(".scene-art-canvas")];

function createSceneArt(canvas) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser does not support canvas artwork.");

  const sceneName = canvas.dataset.scene;
  const random = (() => {
    let seed = sceneName.length * 31337 + canvas.id.length * 701;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  })();
  const stars = Array.from({ length: 95 }, () => ({
    x: random(),
    y: random(),
    size: 0.6 + random() * 1.4,
    phase: random() * Math.PI * 2,
  }));
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let frameId = 0;
  let lastFrameTime = 0;
  const sceneStartTime = performance.now();

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw(performance.now());
  }

  function text(x, y, value, color, size, align = "center") {
    context.fillStyle = color;
    context.font = `${size}px Consolas, "Courier New", monospace`;
    context.textAlign = align;
    context.textBaseline = "middle";
    context.fillText(value, x, y);
  }

  function drawStars(time) {
    for (const star of stars) {
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.8 + star.phase));
      context.fillStyle = `rgba(217, 232, 255, ${alpha})`;
      context.fillRect(star.x * width, star.y * height, star.size, star.size);
    }
  }

  function smooth(from, to, value) {
    const range = Math.abs(to - from);
    if (range === 0) return value < from ? 0 : 1;
    const position = Math.max(0, Math.min(1, (value - Math.min(from, to)) / range));
    const amount = from < to ? position : 1 - position;
    return amount * amount * (3 - 2 * amount);
  }

  function drawAsciiPath(path, bounds, time, colors, glyphs, seed) {
    context.save();
    context.beginPath();
    path();
    context.clip();
    const gradient = context.createLinearGradient(bounds.left, bounds.top, bounds.right, bounds.bottom);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    context.fillStyle = gradient;
    context.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

    const stepX = Math.max(6, Math.min(9, width / 145));
    const stepY = stepX * 1.45;
    const fontSize = stepX * 1.08;
    for (let y = bounds.top + stepY / 2; y < bounds.bottom; y += stepY) {
      for (let x = bounds.left + stepX / 2; x < bounds.right; x += stepX) {
        const noise = Math.sin(x * 0.17 + y * 0.11 + seed) * Math.cos(y * 0.09 - time * 0.2);
        const ridge = 0.5 + 0.5 * noise;
        const character = glyphs[Math.min(glyphs.length - 1, Math.floor(ridge * glyphs.length))];
        const shade = 0.28 + ridge * 0.58;
        context.fillStyle = `rgba(255, 246, 232, ${shade})`;
        context.font = `${fontSize}px Consolas, "Courier New", monospace`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(character, x, y);
      }
    }
    context.restore();
    context.beginPath();
    path();
    context.strokeStyle = colors[colors.length - 1];
    context.lineWidth = Math.max(1, stepX * 0.18);
    context.stroke();
  }

  function drawCake(time) {
    const cycle = time % 17;
    const build = smooth(0, 4.2, cycle);
    const centerX = width / 2;
    const unit = Math.min(width, height);
    const cakeWidth = Math.min(width * 0.58, unit * 0.74) * (0.32 + build * 0.68);
    const cakeHeight = unit * 0.32 * (0.32 + build * 0.68);
    const topY = height * 0.49 + (1 - build) * unit * 0.19;
    const frontY = topY + cakeHeight * 0.17;
    const bottomY = topY + cakeHeight * 0.76;
    const left = centerX - cakeWidth * 0.5;
    const right = centerX + cakeWidth * 0.5;
    const plateY = height * 0.79;
    const cell = Math.max(7, unit / 48);
    const flicker = 0.82 + 0.1 * Math.sin(cycle * 13) + 0.06 * Math.sin(cycle * 29 + 1) + 0.04 * Math.sin(cycle * 47 + 2);

    const plateGlow = context.createRadialGradient(centerX, plateY, unit * 0.04, centerX, plateY, unit * 0.44);
    plateGlow.addColorStop(0, "rgba(255, 201, 140, .22)");
    plateGlow.addColorStop(1, "rgba(255, 91, 145, 0)");
    context.fillStyle = plateGlow;
    context.fillRect(0, plateY - unit * 0.4, width, unit * 0.8);

    for (let ring = 0; ring < 4; ring += 1) {
      context.beginPath();
      context.ellipse(centerX, plateY + ring * cell * 0.15, cakeWidth * (0.44 + ring * 0.035), unit * (0.035 + ring * 0.006), 0, 0, Math.PI * 2);
      context.strokeStyle = ring === 0 ? "rgba(255, 226, 182, .72)" : `rgba(255, 183, 120, ${0.42 - ring * 0.07})`;
      context.lineWidth = ring === 0 ? 1.6 : 1;
      context.stroke();
      for (let angle = 0; angle < Math.PI * 2; angle += 0.18) {
        const x = centerX + Math.cos(angle) * cakeWidth * (0.44 + ring * 0.035);
        const y = plateY + Math.sin(angle) * unit * (0.035 + ring * 0.006) + ring * cell * 0.15;
        text(x, y, ring === 0 ? "." : "·", "rgba(255, 225, 176, .65)", 8);
      }
    }

    const topPath = () => {
      context.moveTo(centerX, topY);
      context.lineTo(left, frontY);
      context.quadraticCurveTo(centerX, frontY + cakeHeight * 0.19, right, frontY);
      context.closePath();
    };
    const sidePath = () => {
      context.moveTo(left, frontY);
      context.quadraticCurveTo(centerX, frontY + cakeHeight * 0.19, right, frontY);
      context.lineTo(right, bottomY);
      context.quadraticCurveTo(centerX, bottomY + cakeHeight * 0.13, left, bottomY);
      context.closePath();
    };

    context.save();
    context.beginPath();
    context.rect(0, plateY - cakeHeight * build, width, cakeHeight * build + unit);
    context.clip();
    drawAsciiPath(
      sidePath,
      { left, top: frontY, right, bottom: bottomY + cakeHeight * 0.14 },
      cycle,
      ["#6d3427", "#d18b4f", "#fff1d2", "#db9755", "#853d36"],
      " .,:~=+*#",
      4
    );

    const layers = [
      { top: frontY + cakeHeight * 0.18, bottom: frontY + cakeHeight * 0.29, colors: ["#5b302c", "#e7b276", "#ffe4b1"], chars: " .,:;o0" },
      { top: frontY + cakeHeight * 0.31, bottom: frontY + cakeHeight * 0.39, colors: ["#f1d8d1", "#fff6ed", "#ffe4d5"], chars: " .:-~=+" },
      { top: frontY + cakeHeight * 0.42, bottom: frontY + cakeHeight * 0.57, colors: ["#61342f", "#d68d52", "#f7c37d"], chars: " .,:;o0" },
    ];
    layers.forEach((layer, index) => {
      context.save();
      context.beginPath();
      context.rect(left - 2, layer.top, cakeWidth + 4, layer.bottom - layer.top);
      context.clip();
      drawAsciiPath(
        sidePath,
        { left, top: layer.top, right, bottom: layer.bottom },
        cycle + index,
        layer.colors,
        layer.chars,
        index * 4
      );
      context.restore();
    });

    drawAsciiPath(
      topPath,
      { left, top: topY, right, bottom: frontY + cakeHeight * 0.2 },
      cycle,
      ["#fff7e8", "#ffe1d1", "#e96b91", "#bb436b"],
      " .,:;*#@",
      2
    );
    context.restore();

    const candleY = topY - unit * 0.08;
    const candleHeight = unit * 0.15;
    const candleWidth = Math.max(12, unit * 0.035);
    const candleX = centerX;
    const candleGlow = context.createRadialGradient(candleX, candleY - unit * 0.07, 0, candleX, candleY - unit * 0.07, unit * 0.3);
    candleGlow.addColorStop(0, `rgba(255, 195, 91, ${0.24 * flicker * smooth(4.4, 5.2, cycle)})`);
    candleGlow.addColorStop(1, "rgba(255, 117, 55, 0)");
    context.fillStyle = candleGlow;
    context.fillRect(candleX - unit * 0.3, candleY - unit * 0.37, unit * 0.6, unit * 0.5);

    if (cycle > 3.7) {
      context.save();
      context.beginPath();
      context.roundRect(candleX - candleWidth / 2, candleY, candleWidth, candleHeight, candleWidth * 0.18);
      context.clip();
      const candleGradient = context.createLinearGradient(candleX - candleWidth / 2, 0, candleX + candleWidth / 2, 0);
      candleGradient.addColorStop(0, "#ff9ab3");
      candleGradient.addColorStop(0.5, "#fff1d8");
      candleGradient.addColorStop(1, "#e65b84");
      context.fillStyle = candleGradient;
      context.fillRect(candleX - candleWidth / 2, candleY, candleWidth, candleHeight);
      for (let y = candleY + cell * 0.4; y < candleY + candleHeight; y += cell * 0.75) {
        text(candleX, y, y % 2 ? "/" : "\\", "rgba(206, 80, 110, .8)", cell * 0.95);
      }
      context.restore();
      context.strokeStyle = "#49302a";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(candleX, candleY);
      context.lineTo(candleX, candleY - unit * 0.025);
      context.stroke();
    }

    if (cycle > 4.2) {
      const flameX = candleX + Math.sin(cycle * 2.3) * unit * 0.008;
      const flameY = candleY - unit * 0.035;
      const flameHeight = unit * 0.085 * flicker;
      const flameWidth = unit * 0.04;
      context.save();
      context.translate(flameX, flameY);
      context.shadowBlur = unit * 0.045;
      context.shadowColor = "#ffae42";
      context.beginPath();
      context.moveTo(0, -flameHeight);
      context.bezierCurveTo(flameWidth, -flameHeight * 0.58, flameWidth * 0.75, flameHeight * 0.45, 0, flameHeight * 0.5);
      context.bezierCurveTo(-flameWidth * 0.8, flameHeight * 0.42, -flameWidth, -flameHeight * 0.48, 0, -flameHeight);
      const flameGradient = context.createLinearGradient(0, -flameHeight, 0, flameHeight * 0.5);
      flameGradient.addColorStop(0, "#fff7c0");
      flameGradient.addColorStop(0.4, "#ffcc66");
      flameGradient.addColorStop(1, "#ff7d32");
      context.fillStyle = flameGradient;
      context.fill();
      context.restore();
      for (let index = 0; index < 5; index += 1) {
        const drift = Math.sin(cycle * 2.1 + index * 1.7) * flameWidth;
        text(flameX + drift, flameY - flameHeight * (0.5 + index * 0.22), index % 2 ? "." : "*", "rgba(255, 225, 154, .7)", 8);
      }
    }

    if (cycle > 7.5) {
      const messageAlpha = smooth(7.5, 8.4, cycle);
      context.save();
      context.globalAlpha = messageAlpha;
      text(centerX, height * 0.17, "HAPPY BIRTHDAY", "#ffe2a6", Math.min(21, unit * 0.038));
      context.restore();
    }

    if (cycle > 6.2) {
      const confettiTime = cycle - 6.2;
      for (let index = 0; index < 58; index += 1) {
        const seedX = ((index * 0.61803398875) % 1) * width;
        const speed = 26 + (index % 7) * 7;
        const y = (confettiTime * speed + index * 31) % height;
        const x = seedX + Math.sin(confettiTime * (0.8 + (index % 5) * 0.13) + index) * unit * 0.018;
        const glyph = ["*", "+", "o", "/", "\\", "."][index % 6];
        const color = ["#ff8eb9", "#ffd58a", "#8ce4a0", "#8dd9ff"][index % 4];
        text(x, y, glyph, color, 8 + (index % 3) * 2);
      }
    }
  }

  function drawBlackHole(time) {
    const centerX = width / 2;
    const centerY = height * 0.52;
    const aspect = width / height;
    const cellWidth = Math.max(5, width / 150);
    const cellHeight = cellWidth * 1.42;
    const columns = Math.ceil(width / cellWidth);
    const rows = Math.ceil(height / cellHeight);
    const unit = 0.11;
    const innerRadius = unit * 1.55;
    const outerRadius = unit * 5.4;
    const tilt = 17 * Math.PI / 180;
    const cycle = time % 20;
    const flashAt = 7.8;
    const afterFlash = Math.max(cycle - flashAt, 0);
    const spin = 0.06 * cycle + 0.28 * (afterFlash - 0.8 * (1 - Math.exp(-afterFlash / 0.8)));
    const camera = smooth(0, 1, smooth(flashAt - 0.3, flashAt + 2.3, cycle));
    const zoom = 1 + 0.28 * camera;
    const inclination = 0.12 + 0.09 * camera;
    const ringProgress = smooth(0.3, 2.5, cycle);
    const diskOn = smooth(5, 7.8, cycle);
    const auraOn = smooth(2.2, 4, cycle) * (1 - 0.65 * diskOn);
    const flash = Math.exp(-(((cycle - flashAt) / 0.22) ** 2));
    const glyphLevels = [" .,:~", "+*^01", "|/\\-_", "#()xX"];
    const colorLevels = [
      [190, 38, 12],
      [242, 78, 20],
      [255, 124, 34],
      [255, 172, 78],
      [255, 222, 168],
    ];

    function gas(angle, radius) {
      const phase = angle - Math.pow(Math.max(radius / innerRadius, 0.01), -1.5) * spin;
      const logRadius = Math.log(Math.max(radius / unit, 0.001));
      const wave = 46 * logRadius + 0.9 * Math.sin(phase + 3 * logRadius);
      let flow = 0.55 + 0.3 * Math.sin(wave) + 0.15 * Math.sin(2.3 * wave + 2 * phase)
        + 0.12 * Math.sin(3 * phase - 7 * logRadius + 0.3 * cycle);
      for (const [ringRadius, start, speed] of [[1.8, 0, 0.95], [2.4, 2.1, 0.8], [3.2, 4.2, 0.65]]) {
        let difference = (angle - start - speed * cycle + Math.PI) % (Math.PI * 2);
        if (difference < 0) difference += Math.PI * 2;
        difference -= Math.PI;
        const tail = difference > 0 ? Math.exp(-((difference / 0.18) ** 2)) : Math.exp(difference / 0.9);
        flow += 0.9 * smooth(flashAt, flashAt + 1, cycle) * tail
          * Math.exp(-(((logRadius - Math.log(ringRadius)) / 0.07) ** 2));
      }
      return { flow, phase, logRadius };
    }

    const glow = context.createRadialGradient(centerX, centerY, height * unit * 0.5, centerX, centerY, height * unit * 3);
    glow.addColorStop(0, "rgba(2, 1, 7, .98)");
    glow.addColorStop(0.36, "rgba(100, 21, 17, .2)");
    glow.addColorStop(0.72, "rgba(239, 94, 30, .08)");
    glow.addColorStop(1, "rgba(5, 6, 12, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    for (let row = 0; row < rows; row += 1) {
      const y = 0.5 - (row + 0.5) / rows;
      for (let column = 0; column < columns; column += 1) {
        let x = ((column + 0.5) / columns - 0.5) * aspect;
        let py = y;
        const cosine = Math.cos(tilt);
        const sine = Math.sin(tilt);
        let u = (x * cosine + py * sine) / zoom;
        let v = (-x * sine + py * cosine + 0.02 * camera) / zoom;
        const radius = Math.hypot(u, v);
        const angle = Math.atan2(v, u);
        const diskU = u;
        const diskV = v / inclination;
        const diskRadius = Math.hypot(diskU, diskV);
        const diskAngle = Math.atan2(diskV, diskU);
        const gasState = gas(diskAngle, Math.max(diskRadius, 0.001));
        const innerEdge = smooth(innerRadius, innerRadius + 0.25 * unit, diskRadius);
        const outerEdge = smooth(outerRadius, outerRadius - 2.2 * unit, diskRadius);
        let disk = 1.5 * innerEdge * outerEdge * gasState.flow
          * (innerRadius / Math.max(diskRadius, 0.001))
          * (1 - 0.25 * diskU / Math.max(diskRadius, 0.001));
        const diskSpan = unit + diskOn * (outerRadius * 1.1 - unit);
        disk *= diskOn
          * smooth(diskSpan, diskSpan - 0.6 * unit, Math.abs(diskU))
          * (0.55 + 0.45 * smooth(flashAt - 0.3, flashAt + 0.1, cycle));

        const top = 0.5 - 0.5 * Math.sin(angle - tilt);
        const side = Math.abs(Math.cos(angle - tilt)) ** 10;
        const outside = Math.max(radius - 1.1 * unit, 0);
        const band = Math.exp(-((outside / (0.2 * unit + 0.24 * unit * top + 0.45 * unit * side)) ** 2))
          * Math.exp(-((Math.min(radius - 1.1 * unit, 0) / (0.2 * unit)) ** 2));
        const haloRadius = (1 - side) * (innerRadius + Math.max(radius - unit, 0) * 2.6)
          + side * Math.max(radius, innerRadius);
        const haloGas = gas(angle - tilt, haloRadius);
        const halo = 1.2 * band * haloGas.flow * (0.5 + 0.8 * top)
          * (1 - 0.25 * Math.cos(angle - tilt)) * smooth(5, 7.2, cycle);

        const ringAngle = ((angle + Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const ring = Math.exp(-(((radius - 1.02 * unit) / (0.045 * unit)) ** 2))
          * smooth(ringAngle / (Math.PI * 2), ringAngle / (Math.PI * 2) + 0.09, ringProgress * 1.08);
        const puff = 0.5 + 0.25 * Math.sin(2 * angle + 5 * radius - 0.45 * cycle)
          + 0.15 * Math.sin(4.6 * angle - 5 * radius + 0.7 * cycle);
        const reach = 0.32 * unit * (0.7 + 0.6 * puff);
        const aura = auraOn * Math.exp(-((Math.max(radius - unit, 0) / reach) ** 1.6)) * (0.6 + 0.4 * puff);
        const shockFront = unit + afterFlash * 0.55;
        const shock = cycle > flashAt
          ? Math.exp(-(((radius - shockFront) / (0.02 * unit)) ** 2)) * Math.exp(-afterFlash / 0.5) * 0.9
          : 0;
        let heat = Math.max(ring * (0.9 + 0.3 * diskOn), aura * 0.55 + halo + disk, shock) * (1 + 1.4 * flash);
        const inside = radius < unit * 0.97;
        if (inside && (v <= 0 || disk <= 0.2)) heat = 0;
        if (heat < 0.07) continue;

        const level = Math.min(glyphLevels.length - 1, Math.floor(heat * 3.6));
        const tangent = Math.atan2(-Math.cos(angle), Math.sin(angle));
        const ringGlyph = Math.abs(Math.sin(tangent)) > 0.82 ? "|" : Math.abs(Math.cos(tangent)) > 0.82 ? "-" : tangent > 0 ? "/" : "\\";
        const sample = Math.floor((gasState.phase * 2 + gasState.logRadius * 6 + column * 0.73 + row * 1.31) % 12);
        const glyphs = glyphLevels[Math.min(level, glyphLevels.length - 1)];
        const character = ring > 0.25 && ring > disk && ring > halo
          ? ringGlyph
          : glyphs[(sample + Math.floor(gasState.flow * 3)) % glyphs.length];
        const color = colorLevels[Math.min(4, Math.floor(Math.min(heat, 1.15) * 4.1))];
        const alpha = Math.min(1, 0.34 + heat * 0.8);
        const pixelX = (column + 0.5) * (width / columns);
        const pixelY = centerY + (row - rows / 2) * (height / rows);
        text(pixelX, pixelY, character, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`, cellWidth * 1.1);
      }
    }
  }

  function drawRose(time) {
    const cycle = time % 20;
    const bloomProgress = Math.max(0, Math.min(1, (cycle - 5.5) / 9));
    const open = bloomProgress * (2 - bloomProgress) * 0.55
      + bloomProgress * bloomProgress * (3 - 2 * bloomProgress) * 0.45;
    const drawHead = (cycle - 0.3) / 5.1 * 1.66;
    const sway = 0.22 * Math.sin(Math.max(cycle - 7, 0) * 0.35) * smooth(0, 1, (cycle - 7) / 4);
    const cameraAngle = sway;
    const points = [];
    const palette = ["#be1636", "#ff2240", "#ff7892", "#ffb0cc", "#fff0d0"];
    const texture = " .,:;-=+*ox%#@";
    const headY = 0.22;
    const cameraDistance = Math.hypot(1.8, 4);
    const cameraUpY = 4 / cameraDistance;
    const cameraUpZ = -1.8 / cameraDistance;
    const virtualScale = Math.min(width / 1080, height / 960);
    const virtualSize = 1080 * virtualScale;

    function revealAt(order) {
      const soft = order >= 1 ? 0.09 : 0.05;
      return smooth(0, 1, (drawHead - order) / soft);
    }

    function stemCurve(s) {
      return {
        x: 0.045 * Math.sin(s * 3.100222 + 0.4) - 0.02,
        y: -1.150222 + s * (headY + 1.15),
        z: 0.020222 * Math.sin(s * 2),
      };
    }

    function project(x, y, z) {
      const turnedX = x * Math.cos(cameraAngle) + z * Math.sin(cameraAngle);
      const turnedZ = -x * Math.sin(cameraAngle) + z * Math.cos(cameraAngle);
      const relativeY = y - 1.75;
      const relativeZ = turnedZ - 4;
      const depth = relativeY * (-1.8 / cameraDistance) + relativeZ * (-4 / cameraDistance);
      if (depth <= 0.2) return null;
      const perspective = 1.45 / depth;
      return {
        x: width / 2 + turnedX * perspective * virtualSize,
        y: height / 2 - (relativeY * cameraUpY + relativeZ * cameraUpZ) * perspective * virtualSize,
        depth,
      };
    }

    function addPoint(x, y, z, color, glyph, size, reveal) {
      if (reveal <= 0) return;
      const projected = project(x, y, z);
      if (!projected) return;
      points.push({
        x: projected.x,
        y: projected.y,
        depth: projected.depth,
        color,
        glyph,
        size: size * virtualScale * 4 / projected.depth,
        reveal,
      });
    }

    for (let index = 0; index <= 180; index += 1) {
      const s = index / 180;
      const reveal = revealAt(s);
      if (reveal <= 0) continue;
      const center = stemCurve(s);
      for (let side = 0; side < 12; side += 1) {
        const angle = side / 12 * Math.PI * 2;
        const radius = 0.026 + 0.006 * (1 - s);
        const light = 0.5 + 0.5 * Math.cos(angle - 0.7);
        const color = light > 0.72 ? "#b3f0a2" : light > 0.42 ? "#63bf72" : "#357c4d";
        addPoint(center.x + Math.cos(angle) * radius, center.y, center.z + Math.sin(angle) * radius, color, texture[(side + index) % 7 + 4], 15, reveal);
      }
    }

    const leaves = [{ at: 0.32, side: -1, length: 0.42, lift: 0.35, twist: 1 }, { at: 0.55, side: 1, length: 0.36, lift: 0.45, twist: -1 }];
    leaves.forEach((leaf) => {
      const base = stemCurve(leaf.at);
      const direction = [leaf.side * Math.cos(leaf.lift), Math.sin(leaf.lift), 0.25 * leaf.twist];
      const directionLength = Math.hypot(...direction);
      const d = direction.map((value) => value / directionLength);
      const wide = [d[1], -d[0], 0];
      const wideLength = Math.hypot(...wide);
      const wv = wide.map((value) => value / wideLength);
      const up = [wv[1] * d[2] - wv[2] * d[1], wv[2] * d[0] - wv[0] * d[2], wv[0] * d[1] - wv[1] * d[0]];
      for (let along = 0; along <= 32; along += 1) {
        const s = along / 32;
        const order = leaf.at + 0.05 + s * 0.25;
        const reveal = revealAt(order);
        if (reveal <= 0) continue;
        const halfWidth = 0.15 * Math.sin(Math.PI * s) ** 0.75 * leaf.length / 0.42;
        for (let across = -8; across <= 8; across += 1) {
          const v = across / 8;
          const widthOffset = v * halfWidth;
          const lift = 0.05 * Math.abs(v) - 0.1 * s * s;
          const x = base.x + d[0] * (0.07 + s * leaf.length) + wv[0] * widthOffset + up[0] * lift;
          const y = base.y + d[1] * (0.07 + s * leaf.length) + wv[1] * widthOffset + up[1] * lift;
          const z = base.z + d[2] * (0.07 + s * leaf.length) + wv[2] * widthOffset + up[2] * lift;
          const color = Math.abs(v) < 0.3 ? "#a4e69a" : Math.abs(v) < 0.7 ? "#5ebd70" : "#34794a";
          addPoint(x, y, z, color, across === 0 ? "|" : texture[(along + across + 6) % 7 + 2], 15, reveal);
        }
      }
    });

    for (let index = 0; index < 5; index += 1) {
      for (let step = 0; step <= 26; step += 1) {
        const s = step / 26;
        const beta = (1.05 + 0.35 * open) + (0.55 + 0.75 * open) * s;
        const length = 0.36 - 0.06 * open;
        for (let across = -4; across <= 4; across += 1) {
          const v = across / 4;
          const radius = 0.045 + length * s * Math.sin(beta);
          const angle = index * Math.PI * 2 / 5 + 0.3
            + v * 0.1 * (1 - s) ** 1.3 / Math.max(radius / 0.2, 0.25);
          const order = 1 + 0.1 * s;
          const reveal = revealAt(order);
          const x = Math.cos(angle) * radius;
          const y = headY + 0.02 + length * s * Math.cos(beta);
          const z = Math.sin(angle) * radius;
          addPoint(x, y, z, v === 0 ? "#a4e69a" : "#5ebd70", v === 0 ? "|" : texture[(step + across + 6) % 8 + 2], 15, reveal);
        }
      }
    }

    const angularSteps = 300;
    const radialSteps = 24;
    const minAngle = 2.2 * Math.PI;
    const angleRange = 17.8 * Math.PI;
    for (let angular = 0; angular < angularSteps; angular += 1) {
      const theta = minAngle + angular / (angularSteps - 1) * angleRange;
      const thetaProgress = angular / (angularSteps - 1);
      const thetaNorm = thetaProgress;
      const petalId = Math.floor(3.6 * theta / (Math.PI * 2));
      const angleEase = Math.PI / 2 * Math.exp(-theta / ((1.6 + 4 * open) * Math.PI));
      const wave = ((3.6 * theta) % (Math.PI * 2)) / Math.PI;
      const profile = 1 - 0.5 * (1.25 * (1 - wave) ** 2 - 0.25) ** 2;

      for (let radial = 0; radial < radialSteps; radial += 1) {
        const v = radial / (radialSteps - 1);
        const lobe = 1.95653 * v * v * (1.27689 * v - 1) ** 2 * Math.sin(angleEase);
        const radius = profile * (v * Math.sin(angleEase) + lobe * Math.cos(angleEase));
        let x = radius * Math.sin(theta) * 0.8;
        let y = profile * (v * Math.cos(angleEase) - lobe * Math.sin(angleEase)) * 0.8;
        let z = radius * Math.cos(theta) * 0.8;
        y *= 0.84 + 0.16 * open;
        x *= 1.05 - 0.05 * open;
        z *= 1.05 - 0.05 * open;
        y += headY;

        const budRadius = 0.17 * v ** 0.7 * (1 - v) ** 0.75 / 0.367 * (1 - 0.3 * thetaNorm) + 0.003;
        const budX = budRadius * Math.sin(theta);
        const budY = headY + 0.03 + 0.52 * v * (1 - 0.06 * thetaNorm);
        const budZ = budRadius * Math.cos(theta);
        const budMix = smooth(0, 0.6, open);
        x = budX * (1 - budMix) + x * budMix;
        y = budY * (1 - budMix) + y * budMix;
        z = budZ * (1 - budMix) + z * budMix;

        const order = 1.1 + v * 0.42 + (1 - thetaProgress) * 0.1;
        const reveal = revealAt(order);
        if (reveal <= 0.01) continue;
        const edge = v > 0.93;
        const colorIndex = Math.min(palette.length - 1, Math.floor(thetaProgress * 3.7 + v * 1.2));
        const shimmer = Math.sin(cycle * 3 + petalId * 1.7 + v * 9) > 0.92;
        const color = shimmer ? "#fff0d0" : edge ? "#ffb0af" : palette[colorIndex];
        const glyphIndex = Math.min(texture.length - 1, Math.floor((0.2 + v * 0.8) * (texture.length - 1)));
        addPoint(x, y, z, color, shimmer ? "*" : edge ? (angular % 2 ? "." : "'") : texture[glyphIndex], 15, reveal);
      }
    }

    points.sort((a, b) => b.depth - a.depth);
    for (const point of points) {
      if (point.x < -12 || point.x > width + 12 || point.y < -12 || point.y > height + 12) continue;
      context.globalAlpha = Math.min(1, 0.35 + point.reveal * 0.65);
      text(point.x, point.y, point.glyph, point.color, point.size);
    }
    context.globalAlpha = 1;

    if (open > 0.82) {
      for (let drop = 0; drop < 7; drop += 1) {
        const fall = (cycle * 0.12 + drop * 0.137) % 0.8;
        const point = project(Math.sin(drop * 12.1) * 0.13, headY - fall * 0.72, 0);
        if (point && point.y < height * 0.92) text(point.x, point.y, fall < 0.1 ? "*" : ".", "rgba(255, 235, 206, .68)", 8);
      }
    }
  }

  function drawDiamondRing(time) {
    const unit = Math.min(width, height);
    const centerX = width * 0.5;
    const centerY = height * 0.63;
    const turn = time * 0.34;
    const tilt = 0.62 + Math.sin(time * 0.24) * 0.08;
    const points = [];

    for (let around = 0; around < 180; around += 1) {
      const angle = around / 180 * Math.PI * 2;
      for (let tube = 0; tube < 10; tube += 1) {
        const cross = tube / 10 * Math.PI * 2;
        const radius = 0.55 + 0.065 * Math.cos(cross);
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        const z = 0.065 * Math.sin(cross);
        const tiltedY = y * Math.cos(tilt) - z * Math.sin(tilt);
        const tiltedZ = y * Math.sin(tilt) + z * Math.cos(tilt);
        const turnedX = x * Math.cos(turn) + tiltedZ * Math.sin(turn);
        const turnedZ = -x * Math.sin(turn) + tiltedZ * Math.cos(turn);
        const depth = 2.8 - turnedZ;
        const perspective = 2.3 / depth;
        points.push({
          x: centerX + turnedX * unit * 0.52 * perspective,
          y: centerY - tiltedY * unit * 0.33 * perspective,
          depth,
          color: Math.sin(cross) > 0.55 ? "#fff0bc" : "#c8a556",
          glyph: (around + tube) % 11 === 0 ? "*" : ".",
          size: Math.max(5, unit * 0.018 / depth),
        });
      }
    }

    points.sort((a, b) => b.depth - a.depth);
    for (const point of points) {
      text(point.x, point.y, point.glyph, point.color, point.size);
    }

    const gemTop = centerY - unit * 0.39;
    const girdleY = gemTop + unit * 0.075;
    const tipY = gemTop + unit * 0.22;
    const halfWidth = unit * 0.105;
    const tableWidth = unit * 0.05;
    const glow = context.createRadialGradient(centerX, gemTop + unit * 0.1, 0, centerX, gemTop + unit * 0.1, unit * 0.31);
    glow.addColorStop(0, "rgba(255, 237, 191, .24)");
    glow.addColorStop(1, "rgba(255, 237, 191, 0)");
    context.fillStyle = glow;
    context.fillRect(centerX - unit * 0.32, gemTop - unit * 0.1, unit * 0.64, unit * 0.48);

    function facet(vertices, color) {
      context.beginPath();
      vertices.forEach(([x, y], index) => {
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.fillStyle = color;
      context.fill();
      context.strokeStyle = "rgba(255, 249, 224, .9)";
      context.lineWidth = 1;
      context.stroke();
    }

    const left = centerX - halfWidth;
    const right = centerX + halfWidth;
    context.strokeStyle = "#d8bc78";
    context.lineWidth = Math.max(2, unit * 0.008);
    context.beginPath();
    context.moveTo(centerX - unit * 0.075, girdleY);
    context.lineTo(centerX - unit * 0.045, centerY - unit * 0.14);
    context.moveTo(centerX + unit * 0.075, girdleY);
    context.lineTo(centerX + unit * 0.045, centerY - unit * 0.14);
    context.moveTo(centerX - unit * 0.045, centerY - unit * 0.14);
    context.lineTo(centerX + unit * 0.045, centerY - unit * 0.14);
    context.stroke();
    facet([[centerX - tableWidth, gemTop], [centerX + tableWidth, gemTop], [right, girdleY], [left, girdleY]], "#dff9f4");
    facet([[centerX - tableWidth, gemTop], [left, girdleY], [centerX, tipY]], "rgba(143, 214, 225, .92)");
    facet([[centerX + tableWidth, gemTop], [right, girdleY], [centerX, tipY]], "rgba(255, 246, 214, .94)");
    facet([[left, girdleY], [right, girdleY], [centerX, tipY]], "rgba(172, 214, 220, .88)");
    text(centerX, gemTop + unit * 0.07, "*", "#ffffff", Math.max(12, unit * 0.065));
    const sparkle = 0.5 + 0.5 * Math.sin(time * 3);
    text(centerX - unit * 0.17, gemTop + unit * 0.02, sparkle > 0.4 ? "+" : ".", "#fff0bc", Math.max(8, unit * 0.035));
    text(centerX + unit * 0.17, gemTop + unit * 0.12, sparkle < 0.7 ? "+" : ".", "#fff0bc", Math.max(8, unit * 0.035));
  }

  function drawMoneyRain(time) {
    const unit = Math.min(width, height);

    for (let index = 0; index < 16; index += 1) {
      const phase = (time * (0.25 + (index % 4) * 0.035) + index * 0.137) % 1;
      const x = width * (0.04 + (index * 0.61803398875 % 0.92))
        + Math.sin(time * 1.15 + index * 2.4) * unit * 0.055;
      const y = -unit * 0.13 + phase * (height + unit * 0.3);
      const angle = Math.sin(time * 1.4 + index * 2.1) * 0.48;
      const scale = 0.62 + (index % 4) * 0.12;
      const billWidth = unit * 0.19;
      const billHeight = unit * 0.105;

      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.scale(scale, scale);
      context.fillStyle = "rgba(21, 92, 63, .82)";
      context.strokeStyle = "rgba(190, 245, 180, .92)";
      context.lineWidth = 1.5;
      context.fillRect(-billWidth / 2, -billHeight / 2, billWidth, billHeight);
      context.strokeRect(-billWidth / 2, -billHeight / 2, billWidth, billHeight);
      context.strokeStyle = "rgba(132, 211, 135, .76)";
      context.strokeRect(-billWidth * 0.42, -billHeight * 0.36, billWidth * 0.84, billHeight * 0.72);
      context.font = `bold ${Math.max(9, unit * 0.027)}px Consolas, "Courier New", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#d6f1bd";
      context.fillText("$", 0, 0);
      context.font = `${Math.max(6, unit * 0.014)}px Consolas, "Courier New", monospace`;
      context.fillText("100", -billWidth * 0.29, -billHeight * 0.2);
      context.fillText("100", billWidth * 0.29, billHeight * 0.2);
      context.fillStyle = "rgba(221, 255, 201, .8)";
      context.fillText("* . *", 0, -billHeight * 0.29);
      context.restore();
    }

    for (let index = 0; index < 24; index += 1) {
      const drift = time * 0.42 + index * 2.399;
      const x = (index * 0.61803398875 % 1) * width;
      const y = ((time * (0.16 + (index % 3) * 0.035) + index * 0.173) % 1) * height;
      text(x + Math.sin(drift) * unit * 0.025, y, index % 5 === 0 ? "$" : ".", "rgba(197, 250, 168, .7)", index % 5 === 0 ? 11 : 7);
    }
  }

  function drawCatKnight(time) {
    const cycle = time % 12;
    const pullback = smooth(0.25, 5.5, cycle);
    const unit = Math.min(width, height);
    const zoom = 1.38 - 0.38 * pullback;
    const scale = unit * 0.23 * zoom;
    const wind = Math.sin(time * 2.4);
    const glint = 0.5 + 0.5 * Math.sin(time * 3.2);

    context.save();
    context.translate(width * 0.5, height * 0.76);
    context.scale(scale, scale);

    function drawKnightAsciiPath(path, bounds, frame, colors, glyphs, seed) {
      context.save();
      context.beginPath();
      path();
      context.clip();
      const gradient = context.createLinearGradient(bounds.left, bounds.top, bounds.right, bounds.bottom);
      colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
      context.fillStyle = gradient;
      context.fillRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);

      const stepX = 0.048;
      const stepY = stepX * 1.45;
      for (let y = bounds.top + stepY / 2; y < bounds.bottom; y += stepY) {
        for (let x = bounds.left + stepX / 2; x < bounds.right; x += stepX) {
          const noise = Math.sin(x * 13 + y * 8 + seed) * Math.cos(y * 7 - frame * 0.2);
          const ridge = 0.5 + 0.5 * noise;
          const character = glyphs[Math.min(glyphs.length - 1, Math.floor(ridge * glyphs.length))];
          context.fillStyle = `rgba(255, 246, 232, ${0.28 + ridge * 0.58})`;
          context.font = "0.052px Consolas, 'Courier New', monospace";
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText(character, x, y);
        }
      }
      context.restore();
      context.beginPath();
      path();
      context.strokeStyle = colors[colors.length - 1];
      context.lineWidth = 0.006;
      context.stroke();
    }

    function knightText(x, y, value, color, size) {
      context.fillStyle = color;
      context.font = `${size / scale}px Consolas, "Courier New", monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(value, x, y);
    }

    const capePath = () => {
      context.moveTo(-0.2, -0.65);
      context.bezierCurveTo(-0.55, -0.72 + wind * 0.04, -0.95, -0.22 + wind * 0.08, -1.1, 0.03 + wind * 0.05);
      context.bezierCurveTo(-0.7, -0.05 - wind * 0.04, -0.24, 0.03, 0.15, -0.1);
      context.closePath();
    };
    drawKnightAsciiPath(capePath, { left: -1.15, top: -0.82, right: 0.2, bottom: 0.1 }, time, ["#241b37", "#56364d", "#b86476"], " .,:;~=+*#", 2);

    const bodyPath = () => {
      context.moveTo(-0.37, -0.25);
      context.lineTo(-0.31, -0.72);
      context.quadraticCurveTo(0, -1.32, 0.31, -0.72);
      context.lineTo(0.38, -0.25);
      context.quadraticCurveTo(0, -0.08, -0.37, -0.25);
      context.closePath();
    };
    drawKnightAsciiPath(bodyPath, { left: -0.42, top: -1.08, right: 0.42, bottom: -0.06 }, time, ["#273944", "#637d83", "#d1d6c6"], " .,:;~=+*#@", 1);
    context.strokeStyle = "#d9c184";
    context.lineWidth = 0.025;
    context.beginPath();
    context.moveTo(-0.31, -0.62);
    context.lineTo(0.31, -0.62);
    context.moveTo(-0.28, -0.28);
    context.lineTo(0.28, -0.28);
    context.stroke();
    knightText(0, -0.47, "o", "#ffe6ac", 18);

    const helmetPath = () => {
      context.moveTo(-0.3, -1.12);
      context.lineTo(-0.26, -1.48);
      context.lineTo(-0.14, -1.34);
      context.quadraticCurveTo(0, -1.46, 0.14, -1.34);
      context.lineTo(0.27, -1.48);
      context.lineTo(0.3, -1.12);
      context.quadraticCurveTo(0, -0.97, -0.3, -1.12);
      context.closePath();
    };
    drawKnightAsciiPath(helmetPath, { left: -0.34, top: -1.52, right: 0.34, bottom: -0.96 }, time, ["#596a70", "#b7c4bd", "#f2dfb6"], " .,:;~=+*#@", 3);

    context.strokeStyle = "#e7d19c";
    context.lineWidth = 0.035;
    context.beginPath();
    context.moveTo(-0.28, -1.16);
    context.quadraticCurveTo(0, -1.08, 0.28, -1.16);
    context.stroke();
    knightText(-0.14, -1.19, "*", "#ff8db7", 12);
    knightText(0.14, -1.19, "*", "#ff8db7", 12);
    knightText(0, -1.26, "w", "#f9e9cf", 13);

    const swordX = 0.62;
    context.save();
    context.translate(swordX, -0.28);
    context.rotate(-0.12 + Math.sin(time * 1.1) * 0.018);
    context.beginPath();
    context.moveTo(-0.055, 0);
    context.lineTo(-0.045, -0.78);
    context.lineTo(0, -1.02);
    context.lineTo(0.045, -0.78);
    context.lineTo(0.055, 0);
    context.closePath();
    const blade = context.createLinearGradient(-0.05, 0, 0.05, 0);
    blade.addColorStop(0, "#607b83");
    blade.addColorStop(0.48, `rgba(255,255,232,${0.75 + glint * 0.25})`);
    blade.addColorStop(1, "#7ca2a4");
    context.fillStyle = blade;
    context.fill();
    context.strokeStyle = "#e7d5a5";
    context.lineWidth = 0.035;
    context.beginPath();
    context.moveTo(-0.16, -0.05);
    context.lineTo(0.16, -0.05);
    context.moveTo(0, -0.05);
    context.lineTo(0, 0.22);
    context.stroke();
    context.restore();

    for (let tuft = 0; tuft < 35; tuft += 1) {
      const x = -1.1 + ((tuft * 0.618) % 1) * 2.2;
      const y = Math.sin(tuft * 4.7) * 0.04;
      const sway = Math.sin(time * 2 + tuft) * 0.03;
      knightText(x, y + sway, tuft % 3 ? "/" : "|", tuft % 4 ? "rgba(113, 179, 105, .6)" : "rgba(211, 210, 147, .72)", 9);
    }
    context.restore();
    text(width * 0.5, height * 0.93, "BRAVE HEART · SOFT PAWS · READY FOR ADVENTURE", "#9ed6a3", 9);
  }

  function heartContains(x, y) {
    const curve = x * x + y * y - 1;
    return curve * curve * curve - x * x * y * y * y <= 0;
  }

  function drawHeartGlyph(cx, cy, radius, rotation, color, time, pulse) {
    const step = Math.max(6, Math.min(9, radius / 18));
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    for (let y = -1.35; y <= 1.15; y += 0.1) {
      for (let x = -1.2; x <= 1.2; x += 0.1) {
        if (!heartContains(x, y)) continue;
        const rotatedX = x * cosine - y * sine;
        const rotatedY = x * sine + y * cosine;
        const shimmer = 0.7 + 0.3 * Math.sin(time * 2 + x * 7 + y * 5);
        text(
          cx + rotatedX * radius * pulse,
          cy - rotatedY * radius * pulse,
          shimmer > 0.94 ? "*" : shimmer > 0.83 ? "+" : ".",
          shimmer > 0.94 ? "#fff1d2" : shimmer > 0.83 ? "#ffb2c5" : color,
          step
        );
      }
    }
  }

  function drawGoodLuck(time) {
    const unit = Math.min(width, height);
    const centerX = width / 2;
    const centerY = height * 0.46;
    const radius = unit * 0.235;
    const turn = time * 0.32;
    const phrases = ["GOOD LUCK", "LYCKA TILL", "BONNE CHANCE", "BUENA SUERTE"];
    const leaves = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];

    leaves.forEach((angle, index) => {
      context.save();
      context.translate(centerX, centerY);
      context.rotate(angle);
      context.scale(Math.max(0.12, Math.abs(Math.cos(turn))), 1);
      const leafPath = () => {
        context.moveTo(0, 0);
        context.bezierCurveTo(-radius * 0.46, -radius * 0.16, -radius * 1.08, -radius * 0.43, -radius * 0.9, -radius * 0.68);
        context.bezierCurveTo(-radius * 0.72, -radius * 0.98, -radius * 0.22, -radius * 0.96, 0, -radius * 0.72);
        context.bezierCurveTo(radius * 0.22, -radius * 0.96, radius * 0.72, -radius * 0.98, radius * 0.9, -radius * 0.68);
        context.bezierCurveTo(radius * 1.08, -radius * 0.43, radius * 0.46, -radius * 0.16, 0, 0);
        context.closePath();
      };
      const shades = index % 2
        ? ["#163d2b", "#3f9f5d", "#8ce4a0"]
        : ["#123622", "#338e51", "#a9f1aa"];
      drawAsciiPath(
        leafPath,
        { left: -radius, top: -radius, right: radius, bottom: 0 },
        time + index,
        shades,
        " .,:;~=+*#@",
        index * 3
      );
      context.beginPath();
      context.moveTo(0, -radius * 0.08);
      context.quadraticCurveTo(radius * 0.12, -radius * 0.45, 0, -radius * 0.82);
      context.strokeStyle = "rgba(201, 255, 195, .72)";
      context.lineWidth = Math.max(1, unit * 0.002);
      context.stroke();
      text(0, -radius * 0.52, phrases[index], "rgba(233, 255, 217, .94)", Math.max(7, unit * 0.019));
      context.restore();
    });

    context.save();
    context.strokeStyle = "rgba(111, 201, 123, .86)";
    context.lineWidth = Math.max(3, unit * 0.014);
    context.beginPath();
    context.moveTo(centerX, centerY + radius * 0.02);
    context.bezierCurveTo(centerX + unit * 0.13, centerY + unit * 0.15, centerX - unit * 0.1, centerY + unit * 0.32, centerX + unit * 0.02, height * 0.92);
    context.stroke();
    context.restore();

    for (let index = 0; index < 20; index += 1) {
      const angle = time * 0.3 + index * 2.4;
      const distance = unit * (0.24 + (index % 5) * 0.045);
      text(centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance * 0.72, index % 5 ? "." : "+", "rgba(155, 255, 173, .48)", 8);
    }
  }

  function drawSkippedBeat(time) {
    const unit = Math.min(width, height);
    const beat = time % 1.6;
    const first = Math.exp(-10 * beat);
    const secondPhase = (beat - 0.28 + 1.6) % 1.6;
    const second = 0.55 * Math.exp(-10 * secondPhase);
    const centerX = width / 2;
    const centerY = height * 0.44;
    const pulse = 1 + 0.19 * Math.max(first, second);
    const radius = unit * 0.235;

    for (let ring = 0; ring < 5; ring += 1) {
      const expansion = (beat * 0.72 + ring / 5) % 1;
      context.beginPath();
      context.ellipse(centerX, centerY, radius * (1.08 + expansion * 1.08), radius * (0.84 + expansion * 0.72), 0, 0, Math.PI * 2);
      context.strokeStyle = `rgba(255, ${105 + Math.round(44 * (1 - expansion))}, ${151 + Math.round(60 * (1 - expansion))}, ${(1 - expansion) * (0.16 + 0.32 * Math.max(first, second))})`;
      context.lineWidth = 1 + (1 - expansion) * 1.4;
      context.stroke();
    }

    const glow = context.createRadialGradient(centerX, centerY, radius * 0.15, centerX, centerY, radius * 1.8);
    glow.addColorStop(0, `rgba(255, 78, 124, ${0.19 + 0.25 * Math.max(first, second)})`);
    glow.addColorStop(1, "rgba(255, 30, 82, 0)");
    context.fillStyle = glow;
    context.fillRect(centerX - radius * 2, centerY - radius * 2, radius * 4, radius * 4);

    drawHeartGlyph(centerX, centerY, radius, 0, "#fa557e", time, pulse);
    text(centerX, centerY + radius * 1.55, "MY HEART · FOR YOU", "#ffd9df", 10);

    const traceLeft = width * 0.08;
    const traceRight = width * 0.92;
    const traceY = height * 0.82;
    const traceWidth = traceRight - traceLeft;
    const travelingPeak = ((time * 0.24) % 1) * traceWidth;
    context.beginPath();
    context.moveTo(traceLeft, traceY);
    for (let step = 0; step <= 180; step += 1) {
      const x = traceLeft + (step / 180) * traceWidth;
      const distance = Math.abs(x - (traceLeft + travelingPeak));
      const peak = Math.max(0, 1 - distance / (unit * 0.105));
      const doublePeak = Math.max(0, 1 - Math.abs(distance - unit * 0.035) / (unit * 0.045)) * 0.65;
      const baseline = Math.sin(step * 0.11 + time * 0.8) * 1.4;
      const y = traceY - peak * unit * 0.12 + doublePeak * unit * 0.07 + baseline;
      context.lineTo(x, y);
    }
    context.strokeStyle = `rgba(255, 126, 158, ${0.42 + Math.max(first, second) * 0.5})`;
    context.lineWidth = Math.max(1.2, unit * 0.003);
    context.shadowBlur = 12;
    context.shadowColor = "#ff557f";
    context.stroke();
    context.shadowBlur = 0;

    if (Math.max(first, second) > 0.65) {
      for (let spark = 0; spark < 12; spark += 1) {
        const angle = spark / 12 * Math.PI * 2;
        const distance = radius * (1.12 + Math.max(first, second) * 0.3);
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance * 0.8;
        text(x, y, spark % 3 ? "." : "*", "rgba(255, 231, 207, .8)", spark % 3 ? 8 : 10);
      }
    }
  }

  function drawSwanBody(cx, cy, rx, ry, facing, time) {
    const bodyStep = Math.max(6, Math.min(10, rx / 17));
    for (let y = -ry; y <= ry; y += bodyStep) {
      for (let x = -rx; x <= rx; x += bodyStep) {
        const distance = (x / rx) ** 2 + (y / ry) ** 2;
        if (distance > 1) continue;
        const feather = Math.sin(x * 0.08 + time * 0.7) + Math.cos(y * 0.13 - time);
        const glyph = distance > 0.78 ? (x * y > 0 ? "/" : "\\") : feather > 0.7 ? "~" : feather < -0.5 ? "." : "-";
        const color = distance > 0.78 ? "#eff6ec" : feather > 0.8 ? "#f8fff8" : "#b8d2cf";
        text(cx + x, cy + y, glyph, color, bodyStep * 1.05);
      }
    }

    context.save();
    context.translate(cx, cy);
    context.scale(facing, 1);
    context.strokeStyle = "rgba(240, 250, 245, .83)";
    context.lineWidth = ry * 0.52;
    context.beginPath();
    context.ellipse(0, -ry * 0.1, rx * 0.57, ry * 0.58, -0.1, Math.PI * 1.08, Math.PI * 1.94);
    context.stroke();
    context.strokeStyle = "rgba(159, 190, 188, .74)";
    context.lineWidth = Math.max(1.5, ry * 0.09);
    for (let feather = 0; feather < 7; feather += 1) {
      const startX = -rx * 0.43 + feather * rx * 0.1;
      context.beginPath();
      context.moveTo(startX, -ry * 0.36);
      context.quadraticCurveTo(startX + rx * 0.25, -ry * 0.85, startX + rx * 0.48, -ry * 0.24);
      context.stroke();
    }
    context.restore();

    const rootX = cx + facing * rx * 0.42;
    const rootY = cy - ry * 0.16;
    const headX = cx + facing * rx * 1.58;
    const bow = 0.18 * Math.sin(time * 0.6);
    const headY = cy - ry * (2.65 + bow);
    const controlOneX = cx + facing * rx * 1.06;
    const controlTwoX = headX - facing * rx * 0.08;
    context.beginPath();
    context.moveTo(rootX, rootY);
    context.bezierCurveTo(
      controlOneX, cy - ry * 2.85,
      controlTwoX, headY - ry * 0.15,
      headX, headY
    );
    context.strokeStyle = "rgba(226, 242, 235, .48)";
    context.lineWidth = Math.max(10, ry * 0.58);
    context.lineCap = "round";
    context.stroke();
    context.strokeStyle = "#e9f4ed";
    context.lineWidth = Math.max(5, ry * 0.36);
    context.stroke();

    for (let step = 0; step <= 34; step += 1) {
      const t = step / 34;
      const inverse = 1 - t;
      const x = inverse ** 3 * rootX + 3 * inverse ** 2 * t * controlOneX
        + 3 * inverse * t ** 2 * controlTwoX + t ** 3 * headX;
      const y = inverse ** 3 * rootY + 3 * inverse ** 2 * t * (cy - ry * 2.85)
        + 3 * inverse * t ** 2 * (headY - ry * 0.15) + t ** 3 * headY;
      if (step % 2 === 0) text(x, y, step % 4 ? ")" : ")", "#f5fbf4", Math.max(8, ry * 0.29));
    }

    context.beginPath();
    context.ellipse(headX, headY, ry * 0.27, ry * 0.2, 0, 0, Math.PI * 2);
    context.fillStyle = "#eff8f1";
    context.fill();
    const billY = headY + ry * 0.03;
    context.beginPath();
    context.moveTo(headX + facing * ry * 0.12, billY);
    context.lineTo(headX + facing * ry * 0.62, billY + ry * 0.1);
    context.lineTo(headX + facing * ry * 0.12, billY + ry * 0.18);
    context.closePath();
    context.fillStyle = "#e9ad5b";
    context.fill();
    text(headX - facing * ry * 0.04, headY - ry * 0.035, ".", "#28312e", 8);
  }

  function drawSwans(time) {
    const unit = Math.min(width, height);
    const centerX = width / 2;
    const cycle = time % 27;
    const approach = smooth(1.5, 8.5, cycle);
    const hold = smooth(16, 25, cycle);
    const waterY = height * 0.72;
    const bodyY = height * 0.66;
    const leftX = width * (0.18 + 0.17 * approach + 0.44 * hold);
    const rightX = width * (0.82 - 0.17 * approach - 0.54 * hold);
    const leftScale = 0.58 + 0.42 * approach - 0.12 * hold;
    const rightScale = 0.52 + 0.48 * approach - 0.12 * hold;
    const meetGlow = smooth(7.5, 9.5, cycle) * (1 - smooth(13, 17, cycle));
    const ripplePhase = cycle % 2.3;

    const lake = context.createLinearGradient(0, waterY, 0, height);
    lake.addColorStop(0, "rgba(37, 100, 111, .15)");
    lake.addColorStop(1, "rgba(5, 19, 26, .05)");
    context.fillStyle = lake;
    context.fillRect(0, waterY, width, height - waterY);

    for (let row = 0; row < 7; row += 1) {
      const y = waterY + unit * (0.035 + row * 0.028);
      const shimmer = Math.sin(cycle * 1.1 + row * 1.4) * unit * 0.012;
      context.beginPath();
      context.moveTo(width * 0.14 + shimmer, y);
      context.bezierCurveTo(width * 0.34, y - 4, width * 0.64, y + 4, width * 0.86 - shimmer, y);
      context.strokeStyle = `rgba(117, 184, 191, ${0.1 + (6 - row) * 0.012})`;
      context.lineWidth = 1;
      context.stroke();
    }

    const leftRx = unit * 0.15 * leftScale;
    const leftRy = unit * 0.064 * leftScale;
    const rightRx = unit * 0.14 * rightScale;
    const rightRy = unit * 0.06 * rightScale;
    drawSwanBody(leftX, bodyY + Math.sin(time * 1.2) * 2, leftRx, leftRy, 1, time);
    drawSwanBody(rightX, bodyY + Math.sin(time * 1.2 + 1.8) * 2, rightRx, rightRy, -1, time + 0.6);

    for (let index = 0; index < 5; index += 1) {
      const progress = (ripplePhase / 2.3 + index / 5) % 1;
      const alpha = (1 - progress) * (0.15 + meetGlow * 0.28);
      context.beginPath();
      context.ellipse(centerX, waterY + 4, unit * (0.035 + progress * 0.25), unit * (0.009 + progress * 0.02), 0, 0, Math.PI * 2);
      context.strokeStyle = `rgba(170, 226, 218, ${alpha})`;
      context.lineWidth = 1.2;
      context.stroke();
    }

    if (meetGlow > 0.4) {
      const heartPulse = 1 + 0.05 * Math.sin(time * 2.1);
      drawHeartGlyph(centerX, height * 0.37, unit * 0.055, 0, `rgba(255, 205, 200, ${meetGlow})`, time, heartPulse);
    }
    text(centerX, height * 0.94, "TWO SWANS - ONE HEART", "rgba(211, 240, 233, .8)", 9);
  }

  function draw(timestamp) {
    frameId = 0;
    if (!document.hidden && timestamp - lastFrameTime < 32) {
      frameId = window.requestAnimationFrame(draw);
      return;
    }
    lastFrameTime = timestamp;
    const time = (timestamp - sceneStartTime) / 1000;
    context.clearRect(0, 0, width, height);
    if (sceneName === "black-hole") drawStars(time);
    if (sceneName === "cake") drawCake(time);
    else if (sceneName === "black-hole") drawBlackHole(time);
    else if (sceneName === "diamond-ring") drawDiamondRing(time);
    else if (sceneName === "money-rain") drawMoneyRain(time);
    else if (sceneName === "rose") drawRose(time);
    else if (sceneName === "cat-knight") drawCatKnight(time);
    else if (sceneName === "good-luck") drawGoodLuck(time);
    else if (sceneName === "skipped-beat") drawSkippedBeat(time);
    else if (sceneName === "swans") drawSwans(time);
    else throw new Error(`Unknown ASCII scene: ${sceneName}`);

    if (!document.hidden) {
      frameId = window.requestAnimationFrame(draw);
    }
  }

  function stopOrStart() {
    if (document.hidden) {
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      draw(performance.now());
    } else if (!frameId) {
      frameId = window.requestAnimationFrame(draw);
    }
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", stopOrStart);
  resize();
  if (!document.hidden) stopOrStart();
  return stopOrStart;
}

sceneArtCanvases.forEach(createSceneArt);
