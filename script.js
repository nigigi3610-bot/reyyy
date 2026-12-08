const canvas = document.getElementById("artCanvas");
const context = canvas.getContext("2d", { alpha: false });
const motionButton = document.getElementById("motionButton");
const heartAnimation = document.getElementById("heartAnimation");
const isFlower = document.body.dataset.scene === "flower";
const usesHeartVideo = !isFlower && Boolean(heartAnimation);
const glyphs = "01<>/{}*+";
const cache = document.createElement("canvas");
const cacheContext = cache.getContext("2d");
let width = 0;
let height = 0;
let pixelRatio = 1;
let rain = [];
let motes = [];
let flowerLayers = [];
let motionEnabled = true;
let animationFrame = 0;
let animationStart = performance.now();

if (!context || !cacheContext) {
  throw new Error("This page needs a browser with Canvas support.");
}

function heartContains(x, y) {
  const heartY = -y;
  const curve = x * x + heartY * heartY - 1;
  return curve * curve * curve - x * x * heartY * heartY * heartY <= 0;
}

function drawHeartPath(target, centerX, centerY, radius) {
  target.beginPath();
  for (let index = 0; index <= 180; index += 1) {
    const angle = (index / 180) * Math.PI * 2;
    const x = 16 * Math.sin(angle) ** 3;
    const y =
      13 * Math.cos(angle) -
      5 * Math.cos(2 * angle) -
      2 * Math.cos(3 * angle) -
      Math.cos(4 * angle);
    const pointX = centerX + (x / 17) * radius * 1.08;
    const pointY = centerY - (y / 17) * radius * 1.08;
    if (index === 0) target.moveTo(pointX, pointY);
    else target.lineTo(pointX, pointY);
  }
  target.closePath();
}

function drawHeartArtwork() {
  const centerX = width / 2;
  const centerY = height * 0.57;
  const radius = Math.min(width * 0.37, height * 0.34);
  const glow = cacheContext.createRadialGradient(
    centerX,
    centerY,
    radius * 0.1,
    centerX,
    centerY,
    radius * 1.4
  );
  glow.addColorStop(0, "rgba(255, 50, 149, 0.16)");
  glow.addColorStop(0.7, "rgba(255, 30, 133, 0.07)");
  glow.addColorStop(1, "rgba(255, 30, 133, 0)");
  cacheContext.fillStyle = glow;
  cacheContext.fillRect(0, 0, width, height);

  drawHeartPath(cacheContext, centerX, centerY, radius);
  const heartFill = cacheContext.createLinearGradient(
    centerX - radius,
    centerY - radius,
    centerX + radius,
    centerY + radius
  );
  heartFill.addColorStop(0, "rgba(255, 154, 218, 0.28)");
  heartFill.addColorStop(0.38, "rgba(255, 57, 162, 0.22)");
  heartFill.addColorStop(1, "rgba(139, 20, 109, 0.34)");
  cacheContext.fillStyle = heartFill;
  cacheContext.shadowColor = "#ff2f98";
  cacheContext.shadowBlur = 30;
  cacheContext.fill();
  cacheContext.shadowBlur = 0;
  cacheContext.lineWidth = 1.4;
  cacheContext.strokeStyle = "rgba(255, 187, 225, 0.8)";
  cacheContext.stroke();

  cacheContext.save();
  cacheContext.globalCompositeOperation = "lighter";
  cacheContext.shadowColor = "#ff80c8";
  cacheContext.shadowBlur = 3;
  cacheContext.textAlign = "center";
  for (let y = -1.25; y <= 1.2; y += 0.052) {
    for (let x = -1.15; x <= 1.15; x += 0.052) {
      if (!heartContains(x, y)) continue;
      const seed = Math.abs(Math.sin(x * 91.7 + y * 43.3) * 10000);
      cacheContext.fillStyle = `hsla(${320 + (seed % 44)}, 100%, 78%, ${0.34 + (seed % 60) / 100})`;
      cacheContext.font = `${8 + (seed % 4)}px Consolas, monospace`;
      cacheContext.fillText(
        glyphs[Math.floor(seed) % glyphs.length],
        centerX + x * radius,
        centerY + y * radius
      );
    }
  }
  cacheContext.restore();
}

function drawBranch(target, startX, startY, endX, endY, bend, thickness) {
  const gradient = target.createLinearGradient(startX, startY, endX, endY);
  gradient.addColorStop(0, "#194b35");
  gradient.addColorStop(0.5, "#4ebd72");
  gradient.addColorStop(1, "#9df29b");
  target.beginPath();
  target.moveTo(startX, startY);
  target.quadraticCurveTo(
    (startX + endX) / 2 + bend,
    (startY + endY) / 2,
    endX,
    endY
  );
  target.strokeStyle = gradient;
  target.lineWidth = thickness;
  target.lineCap = "round";
  target.shadowColor = "#56ef91";
  target.shadowBlur = 7;
  target.stroke();
  target.shadowBlur = 0;
}

function drawLeaf(target, x, y, length, angle, shade) {
  target.save();
  target.translate(x, y);
  target.rotate(angle);
  const gradient = target.createLinearGradient(0, 0, 0, -length);
  gradient.addColorStop(0, "#20563d");
  gradient.addColorStop(0.45, "#4ea96b");
  gradient.addColorStop(1, "#bbf5a4");
  target.beginPath();
  target.moveTo(0, 0);
  target.bezierCurveTo(-length * 0.23, -length * 0.2, -length * 0.3, -length * 0.82, 0, -length);
  target.bezierCurveTo(length * 0.28, -length * 0.8, length * 0.22, -length * 0.17, 0, 0);
  target.fillStyle = gradient;
  target.shadowColor = "#4be887";
  target.shadowBlur = 8;
  target.fill();
  target.shadowBlur = 0;
  target.strokeStyle = "rgba(198, 255, 196, 0.62)";
  target.lineWidth = 0.9;
  target.stroke();
  target.beginPath();
  target.moveTo(0, -2);
  target.quadraticCurveTo(length * 0.04, -length * 0.5, 0, -length * 0.94);
  target.strokeStyle = `hsla(${shade}, 90%, 88%, 0.7)`;
  target.lineWidth = 0.8;
  target.stroke();
  target.restore();
}

function drawLilyPetal(target, centerX, centerY, angle, length, petalWidth, hue, seed) {
  target.save();
  target.translate(centerX, centerY);
  target.rotate(angle);
  target.beginPath();
  target.moveTo(0, 0);
  target.bezierCurveTo(
    -petalWidth * 0.36, -length * 0.08,
    -petalWidth * 0.9, -length * 0.24,
    -petalWidth * 0.76, -length * 0.48
  );
  target.bezierCurveTo(
    -petalWidth * 0.65, -length * 0.72,
    -petalWidth * 0.26, -length * 0.91,
    -petalWidth * 0.04, -length
  );
  target.quadraticCurveTo(petalWidth * 0.1, -length * 1.035, petalWidth * 0.2, -length * 0.96);
  target.bezierCurveTo(
    petalWidth * 0.62, -length * 0.78,
    petalWidth * 0.88, -length * 0.58,
    petalWidth * 0.75, -length * 0.38
  );
  target.bezierCurveTo(
    petalWidth * 0.68, -length * 0.16,
    petalWidth * 0.24, -length * 0.06,
    0, 0
  );
  target.closePath();
  const petalGradient = target.createLinearGradient(0, 0, 0, -length);
  petalGradient.addColorStop(0, `hsl(${hue - 13}, 76%, 33%)`);
  petalGradient.addColorStop(0.12, `hsl(${hue - 6}, 88%, 48%)`);
  petalGradient.addColorStop(0.34, `hsl(${hue - 1}, 98%, 65%)`);
  petalGradient.addColorStop(0.7, `hsl(${hue + 3}, 92%, 81%)`);
  petalGradient.addColorStop(1, "rgba(255, 247, 239, 0.98)");
  target.fillStyle = petalGradient;
  target.shadowColor = `hsla(${hue}, 100%, 62%, 0.62)`;
  target.shadowBlur = 7;
  target.fill();
  target.shadowBlur = 0;
  target.strokeStyle = "rgba(255, 225, 233, 0.42)";
  target.lineWidth = Math.max(0.65, petalWidth * 0.008);
  target.stroke();

  target.save();
  target.clip();
  const centerLight = target.createRadialGradient(
    0, -length * 0.48, 1,
    0, -length * 0.48, petalWidth * 0.92
  );
  centerLight.addColorStop(0, "rgba(255, 249, 240, 0.42)");
  centerLight.addColorStop(0.5, "rgba(255, 227, 234, 0.14)");
  centerLight.addColorStop(1, "rgba(170, 15, 73, 0.2)");
  target.fillStyle = centerLight;
  target.fillRect(-petalWidth, -length, petalWidth * 2, length);

  const midrib = target.createLinearGradient(-petalWidth * 0.08, 0, petalWidth * 0.08, 0);
  midrib.addColorStop(0, "rgba(255, 255, 255, 0)");
  midrib.addColorStop(0.5, "rgba(255, 250, 239, 0.3)");
  midrib.addColorStop(1, "rgba(255, 255, 255, 0)");
  target.beginPath();
  target.moveTo(0, -length * 0.08);
  target.quadraticCurveTo(petalWidth * 0.08, -length * 0.45, petalWidth * 0.02, -length * 0.94);
  target.strokeStyle = midrib;
  target.lineWidth = Math.max(0.8, petalWidth * 0.034);
  target.stroke();

  for (let side = -1; side <= 1; side += 2) {
    for (let vein = 0; vein < 3; vein += 1) {
      const startT = 0.18 + vein * 0.15;
      const spread = 0.22 + vein * 0.08;
      target.beginPath();
      target.moveTo(side * petalWidth * 0.025, -length * startT);
      target.quadraticCurveTo(
        side * petalWidth * spread * 0.58,
        -length * (startT + 0.11),
        side * petalWidth * spread,
        -length * (startT + 0.22)
      );
      target.strokeStyle = `rgba(255, 252, 240, ${0.1 - vein * 0.012})`;
      target.lineWidth = Math.max(0.55, petalWidth * 0.006);
      target.stroke();
      target.beginPath();
      target.moveTo(side * petalWidth * spread, -length * (startT + 0.22));
      target.quadraticCurveTo(
        side * petalWidth * (spread + 0.08),
        -length * (startT + 0.31),
        side * petalWidth * (spread + 0.11),
        -length * (startT + 0.37)
      );
      target.strokeStyle = "rgba(190, 31, 83, 0.12)";
      target.lineWidth = Math.max(0.5, petalWidth * 0.004);
      target.stroke();
    }
  }

  for (let spot = 0; spot < 34; spot += 1) {
    const randomX = Math.abs(Math.sin(seed * 31 + spot * 17.13) * 10000) % 1;
    const randomY = Math.abs(Math.sin(seed * 13 + spot * 7.71) * 10000) % 1;
    const t = 0.1 + randomY * 0.32;
    const x = (randomX - 0.5) * petalWidth * 0.7;
    const spotSize = 0.7 + randomX * 1.1;
    target.beginPath();
    target.ellipse(x, -length * t, spotSize, spotSize * 0.66, randomX, 0, Math.PI * 2);
    target.fillStyle = spot % 4 === 0 ? "rgba(105, 8, 43, 0.72)" : "rgba(255, 248, 239, 0.36)";
    target.fill();
  }
  target.restore();
  target.restore();
}

function drawLilyLayer(shape) {
  const size = shape.radius * 2.8;
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(size * pixelRatio);
  layer.height = Math.ceil(size * pixelRatio);
  const target = layer.getContext("2d");
  target.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const center = size / 2;

  const halo = target.createRadialGradient(center, center, 2, center, center, shape.radius * 1.28);
  halo.addColorStop(0, "rgba(255, 100, 158, 0.16)");
  halo.addColorStop(0.55, "rgba(244, 70, 145, 0.06)");
  halo.addColorStop(1, "rgba(200, 30, 130, 0)");
  target.fillStyle = halo;
  target.fillRect(0, 0, size, size);

  const lengths = [1.08, 0.86, 1.03, 0.89, 1.1, 0.84];
  for (const index of [0, 2, 4, 1, 3, 5]) {
    const angle = shape.rotation + (index / 6) * Math.PI * 2 + Math.sin(index * 2.7) * 0.035;
    const length = shape.radius * lengths[index];
  const petalWidth = length * (index % 2 === 0 ? 0.43 : 0.38);
  drawLilyPetal(target, center, center, angle, length, petalWidth, 337 + (index % 3) * 3, index + shape.phase);
  }

  const core = target.createRadialGradient(
    center - shape.radius * 0.04,
    center - shape.radius * 0.05,
    1,
    center,
    center,
    shape.radius * 0.16
  );
  core.addColorStop(0, "#fff2bd");
  core.addColorStop(0.4, "#e7893e");
  core.addColorStop(1, "#841c55");
  target.beginPath();
  target.arc(center, center, shape.radius * 0.15, 0, Math.PI * 2);
  target.fillStyle = core;
  target.fill();

  for (let index = 0; index < 6; index += 1) {
    const angle = shape.rotation + (index / 6) * Math.PI * 2 + 0.18;
    const length = shape.radius * (0.48 + (index % 3) * 0.045);
    const controlAngle = angle + Math.sin(index * 1.7) * 0.13;
    const endX = center + Math.cos(angle) * length;
    const endY = center + Math.sin(angle) * length;
    target.beginPath();
    target.moveTo(center, center);
    target.quadraticCurveTo(
      center + Math.cos(controlAngle) * length * 0.55,
      center + Math.sin(controlAngle) * length * 0.55,
      endX,
      endY
    );
    const filament = target.createLinearGradient(center, center, endX, endY);
    filament.addColorStop(0, "rgba(255, 224, 172, 0.84)");
    filament.addColorStop(0.58, "#ffe5a0");
    filament.addColorStop(1, "#f3b74e");
    target.strokeStyle = filament;
    target.lineWidth = Math.max(1, shape.radius * 0.012);
    target.shadowColor = "#ffe06c";
    target.shadowBlur = 3;
    target.stroke();
    target.shadowBlur = 0;
    target.save();
    target.translate(endX, endY);
    target.rotate(angle);
    const anther = target.createLinearGradient(-shape.radius * 0.06, 0, shape.radius * 0.06, 0);
    anther.addColorStop(0, "#9d3e2d");
    anther.addColorStop(0.48, "#ffc65e");
    anther.addColorStop(1, "#d96632");
    target.beginPath();
    target.ellipse(0, 0, shape.radius * 0.057, shape.radius * 0.022, 0, 0, Math.PI * 2);
    target.fillStyle = anther;
    target.fill();
    target.strokeStyle = "rgba(255, 231, 173, 0.78)";
    target.lineWidth = 0.7;
    target.stroke();
    target.fillStyle = "rgba(160, 63, 35, 0.56)";
    for (let pollen = 0; pollen < 3; pollen += 1) {
      target.beginPath();
      target.arc((pollen - 1) * shape.radius * 0.018, (pollen % 2) * shape.radius * 0.007, shape.radius * 0.004, 0, Math.PI * 2);
      target.fill();
    }
    target.restore();
  }

  return { ...shape, canvas: layer, size };
}

function drawRosePetal(target, center, angle, length, petalWidth, hue, seed) {
  target.save();
  target.translate(center, center);
  target.rotate(angle);
  const fill = target.createLinearGradient(-petalWidth, -length, petalWidth, 0);
  fill.addColorStop(0, `hsl(${hue - 3}, 96%, 39%)`);
  fill.addColorStop(0.42, `hsl(${hue}, 100%, 64%)`);
  fill.addColorStop(0.76, `hsl(${hue + 5}, 100%, 76%)`);
  fill.addColorStop(1, `hsl(${hue - 2}, 88%, 48%)`);
  target.beginPath();
  target.moveTo(0, 0);
  target.bezierCurveTo(-petalWidth * 0.84, -length * 0.22, -petalWidth, -length * 0.72, -petalWidth * 0.47, -length * 0.94);
  target.quadraticCurveTo(0, -length * 1.1, petalWidth * 0.47, -length * 0.94);
  target.bezierCurveTo(petalWidth, -length * 0.72, petalWidth * 0.84, -length * 0.22, 0, 0);
  target.closePath();
  target.fillStyle = fill;
  target.shadowColor = "#ff4a9f";
  target.shadowBlur = 9;
  target.fill();
  target.shadowBlur = 0;
  target.strokeStyle = "rgba(255, 210, 235, 0.65)";
  target.lineWidth = Math.max(0.8, petalWidth * 0.018);
  target.stroke();
  target.beginPath();
  target.moveTo(0, -length * 0.08);
  target.quadraticCurveTo(petalWidth * 0.1, -length * 0.48, 0, -length * 0.88);
  target.strokeStyle = "rgba(255, 239, 249, 0.34)";
  target.lineWidth = Math.max(1, petalWidth * 0.07);
  target.stroke();

  for (let spot = 0; spot < 8; spot += 1) {
    const random = Math.abs(Math.sin(seed * 19 + spot * 12.7) * 10000) % 1;
    target.beginPath();
    target.arc(
      (random - 0.5) * petalWidth * 0.72,
      -length * (0.25 + random * 0.48),
      0.55 + (spot % 2) * 0.45,
      0,
      Math.PI * 2
    );
    target.fillStyle = "rgba(255, 235, 246, 0.52)";
    target.fill();
  }
  target.restore();
}

function drawRoseLayer(shape) {
  const size = shape.radius * 2.8;
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(size * pixelRatio);
  layer.height = Math.ceil(size * pixelRatio);
  const target = layer.getContext("2d");
  target.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const center = size / 2;
  const halo = target.createRadialGradient(center, center, 2, center, center, shape.radius * 1.3);
  halo.addColorStop(0, "rgba(255, 76, 158, 0.2)");
  halo.addColorStop(1, "rgba(210, 30, 104, 0)");
  target.fillStyle = halo;
  target.fillRect(0, 0, size, size);

  const rings = [
    { count: 9, length: 0.72, width: 0.45, hue: 345 },
    { count: 8, length: 0.59, width: 0.42, hue: 351 },
    { count: 6, length: 0.45, width: 0.39, hue: 356 },
    { count: 4, length: 0.31, width: 0.35, hue: 2 },
  ];
  rings.forEach((ring, ringIndex) => {
    for (let index = 0; index < ring.count; index += 1) {
      const angle = shape.rotation + (index / ring.count) * Math.PI * 2 + ringIndex * 0.19;
      drawRosePetal(
        target,
        center,
        angle,
        shape.radius * ring.length,
        shape.radius * ring.width,
        ring.hue + (index % 3) * 2,
        index + ringIndex * 13 + shape.phase
      );
    }
  });

  const heart = target.createRadialGradient(center, center, 1, center, center, shape.radius * 0.2);
  heart.addColorStop(0, "#ffd2df");
  heart.addColorStop(0.35, "#d62b63");
  heart.addColorStop(1, "#641b42");
  target.beginPath();
  target.arc(center, center, shape.radius * 0.19, 0, Math.PI * 2);
  target.fillStyle = heart;
  target.fill();
  target.save();
  target.globalCompositeOperation = "lighter";
  target.textAlign = "center";
  for (let y = center - shape.radius * 0.65; y < center + shape.radius * 0.65; y += 12) {
    for (let x = center - shape.radius * 0.65; x < center + shape.radius * 0.65; x += 12) {
      const distance = Math.hypot(x - center, y - center);
      if (distance > shape.radius * 0.68) continue;
      const seed = Math.abs(Math.sin(x * 13.7 + y * 31.9 + shape.phase) * 10000);
      target.fillStyle = `rgba(255, 231, 244, ${0.18 + (seed % 25) / 100})`;
      target.font = "7px Consolas, monospace";
      target.fillText(glyphs[Math.floor(seed) % glyphs.length], x, y);
    }
  }
  target.restore();
  return { ...shape, canvas: layer, size };
}

function drawTulipPetal(target, center, angle, length, petalWidth, shade) {
  target.save();
  target.translate(center, center);
  target.rotate(angle);
  const fill = target.createLinearGradient(-petalWidth, 0, petalWidth, -length);
  fill.addColorStop(0, `hsl(${shade - 7}, 87%, 42%)`);
  fill.addColorStop(0.38, `hsl(${shade}, 100%, 64%)`);
  fill.addColorStop(0.7, `hsl(${shade + 4}, 100%, 76%)`);
  fill.addColorStop(1, "#ffe4ee");
  target.beginPath();
  target.moveTo(-petalWidth * 0.38, length * 0.12);
  target.bezierCurveTo(-petalWidth * 0.88, -length * 0.16, -petalWidth * 0.75, -length * 0.74, -petalWidth * 0.18, -length * 0.96);
  target.quadraticCurveTo(0, -length * 0.76, petalWidth * 0.17, -length * 0.98);
  target.bezierCurveTo(petalWidth * 0.75, -length * 0.75, petalWidth * 0.88, -length * 0.18, petalWidth * 0.4, length * 0.12);
  target.quadraticCurveTo(0, length * 0.26, -petalWidth * 0.38, length * 0.12);
  target.closePath();
  target.fillStyle = fill;
  target.shadowColor = "#ff62a8";
  target.shadowBlur = 9;
  target.fill();
  target.shadowBlur = 0;
  target.strokeStyle = "rgba(255, 226, 239, 0.72)";
  target.lineWidth = 0.9;
  target.stroke();
  target.beginPath();
  target.moveTo(0, length * 0.12);
  target.quadraticCurveTo(petalWidth * 0.05, -length * 0.35, 0, -length * 0.89);
  target.strokeStyle = "rgba(255, 241, 247, 0.42)";
  target.lineWidth = Math.max(1, petalWidth * 0.07);
  target.stroke();
  target.restore();
}

function drawTulipLayer(shape) {
  const size = shape.radius * 2.8;
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(size * pixelRatio);
  layer.height = Math.ceil(size * pixelRatio);
  const target = layer.getContext("2d");
  target.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  const center = size / 2;

  for (let index = 0; index < 3; index += 1) {
    drawTulipPetal(
      target,
      center,
      shape.rotation + (index - 1) * 0.38,
      shape.radius * (index === 1 ? 0.92 : 0.81),
      shape.radius * (index === 1 ? 0.47 : 0.44),
      338 + index * 6
    );
  }
  drawTulipPetal(target, center, shape.rotation - 0.12, shape.radius * 0.69, shape.radius * 0.34, 346);
  drawTulipPetal(target, center, shape.rotation + 0.16, shape.radius * 0.66, shape.radius * 0.33, 330);

  const base = target.createLinearGradient(center, center, center, center + shape.radius * 0.22);
  base.addColorStop(0, "#7a1747");
  base.addColorStop(1, "#b9ed91");
  target.beginPath();
  target.ellipse(center, center + shape.radius * 0.11, shape.radius * 0.24, shape.radius * 0.11, 0, 0, Math.PI * 2);
  target.fillStyle = base;
  target.fill();

  for (let index = 0; index < 3; index += 1) {
    const x = center + (index - 1) * shape.radius * 0.11;
    target.beginPath();
    target.moveTo(x, center + shape.radius * 0.12);
    target.quadraticCurveTo(x + shape.radius * 0.08, center - shape.radius * 0.1, x, center - shape.radius * 0.38);
    target.strokeStyle = index === 1 ? "#ffe99a" : "#c6e983";
    target.lineWidth = Math.max(1, shape.radius * 0.015);
    target.stroke();
    target.beginPath();
    target.ellipse(x, center - shape.radius * 0.39, shape.radius * 0.045, shape.radius * 0.018, -0.2, 0, Math.PI * 2);
    target.fillStyle = "#f4a348";
    target.fill();
  }

  target.save();
  target.globalCompositeOperation = "lighter";
  target.textAlign = "center";
  for (let y = center - shape.radius * 0.78; y < center + shape.radius * 0.18; y += 12) {
    for (let x = center - shape.radius * 0.52; x < center + shape.radius * 0.52; x += 12) {
      const seed = Math.abs(Math.sin(x * 17.3 + y * 23.1 + shape.phase) * 10000);
      target.fillStyle = `rgba(255, 238, 247, ${0.16 + (seed % 22) / 100})`;
      target.font = "7px Consolas, monospace";
      target.fillText(glyphs[Math.floor(seed) % glyphs.length], x, y);
    }
  }
  target.restore();
  return { ...shape, canvas: layer, size };
}

function createFlowerLayer(shape) {
  if (shape.type === "rose") return drawRoseLayer(shape);
  if (shape.type === "tulip") return drawTulipLayer(shape);
  return drawLilyLayer(shape);
}

function drawPlantBase() {
  const rootX = width * 0.5;
  const rootY = height * 0.99;
  const unit = Math.min(width, height);
  const flower = {
    type: "lily",
    x: rootX,
    y: height * 0.53,
    radius: unit * 0.35,
    rotation: -0.08,
    phase: 0.3,
  };
  drawBranch(
    cacheContext,
    rootX,
    rootY,
    flower.x,
    flower.y + flower.radius * 0.46,
    -width * 0.018,
    5.2
  );
  drawLeaf(cacheContext, rootX, height * 0.87, unit * 0.29, -1.08, 132);
  drawLeaf(cacheContext, rootX, height * 0.77, unit * 0.26, 1.02, 126);
  return [flower];
}

function drawFlowerCode(time) {
  const lines = [
    "const lily = new Lily();",
    "lily.open();",
    "lily.sway({ breeze: true });",
    'return "for you";',
  ];
  const offset = (time * 12) % 150;
  context.save();
  context.font = "10px Consolas, monospace";
  context.textAlign = "left";
  lines.forEach((line, index) => {
    const y = height * 0.25 + index * 19 - offset;
    if (y < 30 || y > height - 24) return;
    context.globalAlpha = 0.22 + (index % 3) * 0.035;
    context.fillStyle = index % 3 === 0 ? "#83ffc2" : index % 3 === 1 ? "#ff8fc9" : "#9deaff";
    context.fillText(line, 22, y);
  });
  context.restore();
}

function rebuildScene() {
  cache.width = Math.round(width * pixelRatio);
  cache.height = Math.round(height * pixelRatio);
  cacheContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  cacheContext.clearRect(0, 0, width, height);
  flowerLayers = [];

  if (isFlower) {
    const shapes = drawPlantBase();
    flowerLayers = shapes.map(createFlowerLayer);
  } else {
    drawHeartArtwork();
  }

  rain = Array.from({ length: Math.ceil(width / 24) }, (_, index) => ({
    x: index * 24 + 3,
    y: -Math.random() * height,
    speed: 15 + Math.random() * 29,
    glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
    alpha: isFlower ? 0.08 + Math.random() * 0.16 : 0.13 + Math.random() * 0.19,
  }));
  motes = Array.from({ length: Math.max(22, Math.round(width / 24)) }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 0.5 + Math.random() * 1.4,
    speed: 3 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
  }));
}

function drawBackground(time) {
  context.fillStyle = "#020404";
  context.fillRect(0, 0, width, height);
  context.font = "11px Consolas, monospace";
  context.textAlign = "center";
  rain.forEach((drop) => {
    const y = ((drop.y + time * drop.speed) % (height + 20) + height + 20) % (height + 20);
    context.globalAlpha = drop.alpha;
    context.fillStyle = isFlower ? "#7effa9" : "#ff5b9c";
    context.fillText(drop.glyph, drop.x, y);
  });
  context.globalAlpha = 1;

  motes.forEach((mote) => {
    const y = ((mote.y - time * mote.speed) % height + height) % height;
    context.globalAlpha = 0.12 + (Math.sin(time * 1.4 + mote.phase) + 1) * 0.16;
    context.fillStyle = isFlower ? "#ffd9ee" : "#ff9dcf";
    context.beginPath();
    context.arc(mote.x + Math.sin(time * 0.55 + mote.phase) * 4, y, mote.size, 0, Math.PI * 2);
    context.fill();
  });
  context.globalAlpha = 1;
}

function heartScale(time) {
  const beat = (time % 1.18) / 1.18;
  if (beat < 0.18) return 1 + 0.075 * Math.sin((beat / 0.18) * Math.PI);
  if (beat < 0.34) return 1 + 0.035 * Math.sin(((beat - 0.18) / 0.16) * Math.PI);
  return 1;
}

function drawHeartSparkles(time, centerX, centerY, radius) {
  const count = 24;
  for (let index = 0; index < count; index += 1) {
    const progress = (time * 0.055 + index / count) % 1;
    const angle = progress * Math.PI * 2;
    const heartX = 16 * Math.sin(angle) ** 3;
    const heartY =
      13 * Math.cos(angle) -
      5 * Math.cos(2 * angle) -
      2 * Math.cos(3 * angle) -
      Math.cos(4 * angle);
    const x = centerX + (heartX / 17) * radius * 1.08;
    const y = centerY - (heartY / 17) * radius * 1.08;
    const shimmer = (Math.sin(time * 4 + index * 2.1) + 1) / 2;
    const sparkleRadius = 0.8 + shimmer * 1.8;
    context.globalAlpha = 0.22 + shimmer * 0.72;
    context.fillStyle = index % 4 === 0 ? "#fff0f8" : "#ff93cf";
    context.shadowColor = "#ff68b6";
    context.shadowBlur = 5 + shimmer * 9;
    context.beginPath();
    context.arc(x, y, sparkleRadius, 0, Math.PI * 2);
    context.fill();
    if (index % 4 === 0 && shimmer > 0.68) {
      context.globalAlpha = shimmer * 0.7;
      context.lineWidth = 0.8;
      context.beginPath();
      context.moveTo(x - 4, y);
      context.lineTo(x + 4, y);
      context.moveTo(x, y - 4);
      context.lineTo(x, y + 4);
      context.strokeStyle = "#fff0f8";
      context.stroke();
    }
  }
  context.globalAlpha = 1;
  context.shadowBlur = 0;
}

function drawHeartMessages(time, centerX, centerY, radius) {
  const messages = [
    { text: "YOU MAKE THE SMALL THINGS SHINE", y: -0.34 },
    { text: "JE T'ADORE  ·  TE QUIERO", y: -0.15 },
    { text: "YOU ARE MY FAVORITE", y: 0.06, featured: true },
    { text: "SO GLAD OUR PATHS CROSSED", y: 0.27 },
    { text: "SEMPRE CON TE  ·  ALWAYS", y: 0.46 },
  ];

  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  messages.forEach((message, index) => {
    let halfWidth = 0;
    for (let x = 0; x <= 1.1; x += 0.01) {
      if (!heartContains(x, message.y)) break;
      halfWidth = x;
    }

    const maxWidth = halfWidth * radius * 1.72;
    if (maxWidth < 16) return;
    const baseSize = message.featured ? radius * 0.12 : radius * 0.073;
    context.font = `${message.featured ? "700" : "600"} ${baseSize}px Consolas, monospace`;
    const measured = context.measureText(message.text);
    const fontSize = Math.min(baseSize, baseSize * (maxWidth / measured.width) * 0.94);
    const shimmer = 0.68 + Math.sin(time * 1.6 + index * 1.25) * 0.18;
    context.globalAlpha = shimmer;
    context.font = `${message.featured ? "700" : "600"} ${fontSize}px Consolas, monospace`;
    context.fillStyle = message.featured ? "#fff3fa" : index % 2 ? "#ffc2df" : "#ff94c6";
    context.shadowColor = "#ff4f9d";
    context.shadowBlur = message.featured ? 12 : 7;
    const drift = Math.sin(time * 0.7 + index * 1.6) * 1.4;
    context.fillText(message.text, centerX, centerY + message.y * radius + drift);
  });
  context.globalAlpha = 1;
  context.shadowBlur = 0;
  context.restore();
}

function drawFlower(time) {
  context.drawImage(cache, 0, 0, width, height);
  const flower = flowerLayers[0];
  if (!flower) return;
  const cycle = (time % 7) / 7;
  const ease = (progress) => progress * progress * (3 - 2 * progress);
  const opening = cycle < 0.3
    ? ease(cycle / 0.3)
    : cycle < 0.68
      ? 1
      : 1 - ease((cycle - 0.68) / 0.32);
  const breathing = 1 + Math.sin(time * 0.72 + flower.phase) * 0.006;
  const sway = Math.sin(time * 0.38 + flower.phase) * 0.009;
  const scale = (0.75 + opening * 0.25) * breathing;
  context.save();
  context.translate(flower.x, flower.y);
  context.rotate(sway);
  context.scale(scale, scale);
  context.drawImage(flower.canvas, -flower.size / 2, -flower.size / 2, flower.size, flower.size);
  context.restore();
  drawFlowerCode(time);
}

function drawArtwork(time) {
  if (isFlower) {
    drawFlower(time);
    return;
  }

  const centerX = width / 2;
  const centerY = height * 0.57;
  const scale = heartScale(time);
  const radius = Math.min(width * 0.37, height * 0.34);
  context.save();
  context.translate(centerX, centerY);
  context.scale(scale, scale);
  context.drawImage(cache, -centerX, -centerY, width, height);
  context.restore();
  drawHeartMessages(time, centerX, centerY, radius * scale);
  drawHeartSparkles(time, centerX, centerY, radius * scale);
}

function draw(timestamp) {
  animationFrame = 0;
  if (usesHeartVideo) return;
  const time = Math.max(0, (timestamp - animationStart) / 1000);
  drawBackground(time);
  drawArtwork(time);
  if (motionEnabled && !document.hidden) animationFrame = requestAnimationFrame(draw);
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  cacheContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  if (usesHeartVideo) {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    return;
  }
  rebuildScene();
  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  if (motionEnabled && !document.hidden) animationFrame = requestAnimationFrame(draw);
  else draw(performance.now());
}

motionButton.setAttribute("aria-pressed", String(motionEnabled));
motionButton.textContent = motionEnabled ? "Pause animation" : "Play animation";

function playHeartAnimation() {
  const playback = heartAnimation.play();
  if (playback) {
    playback.catch((error) => {
      motionEnabled = false;
      motionButton.setAttribute("aria-pressed", "false");
      motionButton.textContent = "Play animation";
      console.error("Could not start the heart animation video.", error);
    });
  }
}

motionButton.addEventListener("click", () => {
  motionEnabled = !motionEnabled;
  motionButton.setAttribute("aria-pressed", String(motionEnabled));
  motionButton.textContent = motionEnabled ? "Pause animation" : "Play animation";

  if (heartAnimation) {
    if (motionEnabled) playHeartAnimation();
    else heartAnimation.pause();
    return;
  }

  if (motionEnabled) {
    animationStart = performance.now();
    if (!document.hidden && !animationFrame) animationFrame = requestAnimationFrame(draw);
    return;
  }

  if (animationFrame) cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  draw(performance.now());
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    if (heartAnimation) heartAnimation.pause();
  } else if (motionEnabled) {
    if (heartAnimation) playHeartAnimation();
    else if (!animationFrame) animationFrame = requestAnimationFrame(draw);
  }
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
if (heartAnimation && motionEnabled && !document.hidden) playHeartAnimation();
