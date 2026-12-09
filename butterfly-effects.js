const butterflyCanvases = [...document.querySelectorAll(".butterfly-overlay")];

function animateButterflies(canvas) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser does not support canvas butterflies.");

  const colors = [[255, 143, 196], [144, 226, 218], [255, 212, 139], [190, 166, 255]];
  const orbiters = Array.from({ length: 8 }, (_, index) => ({
    radiusX: 0.25 + (index % 3) * 0.055,
    radiusY: 0.18 + (index % 4) * 0.04,
    speed: (index % 2 ? -1 : 1) * (0.22 + index * 0.018),
    phase: index * 2.399,
    size: 0.62 + (index % 3) * 0.14,
    color: colors[index % colors.length],
  }));
  const forewing = [[0, 0.06], [0.3, 0.42], [0.78, 0.62], [1.02, 0.52], [0.9, 0.2], [0.5, 0]];
  const hindwing = [[0, -0.02], [0.5, -0.04], [0.68, -0.3], [0.5, -0.6], [0.22, -0.66], [0.04, -0.3]];
  let width = 0;
  let height = 0;
  let frameId = 0;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(performance.now());
  }

  function drawButterfly(x, y, angle, scale, color, time) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    const wingSpan = Math.max(12, Math.min(width, height) * 0.045) * scale;
    const flap = 0.5 + 0.5 * Math.sin(time * 2.8 + angle);
    const lift = -0.3 + 1.55 * flap;
    context.font = `${Math.max(7, wingSpan * 0.25)}px Consolas, "Courier New", monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";

    function wingPath(points) {
      context.beginPath();
      points.forEach(([px, py], index) => {
        const x = px * wingSpan;
        const y = -py * wingSpan;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
    }

    [-1, 1].forEach((side) => {
      context.save();
      context.scale(side, 1);
      context.transform(Math.cos(lift), Math.sin(lift), 0, 1, 0, 0);
      [hindwing, forewing].forEach((shape, wingIndex) => {
        wingPath(shape);
        context.save();
        context.clip();
        const gradient = context.createLinearGradient(0, -wingSpan, wingSpan, wingSpan * 0.5);
        gradient.addColorStop(0, `rgba(${color[0]}, ${color[1]}, ${color[2]}, .92)`);
        gradient.addColorStop(0.55, `rgba(${color[0]}, ${color[1]}, ${color[2]}, .52)`);
        gradient.addColorStop(1, "rgba(255, 231, 207, .12)");
        context.fillStyle = gradient;
        context.fillRect(0, -wingSpan, wingSpan * 1.2, wingSpan * 1.6);
        for (let row = -5; row <= 4; row += 1) {
          for (let column = 1; column <= 9; column += 1) {
            const px = column * wingSpan * 0.11;
            const py = row * wingSpan * 0.11;
            context.fillStyle = Math.sin(column * 1.7 + row * 2.1 + time * 1.4) > 0.35
              ? "rgba(255, 244, 221, .84)"
              : `rgba(${color[0]}, ${color[1]}, ${color[2]}, .9)`;
            context.fillText((row + column + wingIndex) % 5 === 0 ? "*" : ".", px, py);
          }
        }
        context.restore();
        context.strokeStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, .95)`;
        context.lineWidth = Math.max(1, wingSpan * 0.035);
        wingPath(shape);
        context.stroke();
      });
      context.restore();
    });

    context.strokeStyle = "rgba(255, 241, 220, .95)";
    context.lineWidth = Math.max(1.3, wingSpan * 0.07);
    context.beginPath();
    context.moveTo(0, -wingSpan * 0.2);
    context.lineTo(0, wingSpan * 0.75);
    context.moveTo(0, -wingSpan * 0.12);
    context.quadraticCurveTo(-wingSpan * 0.23, -wingSpan * 0.62, -wingSpan * 0.48, -wingSpan * 0.68);
    context.moveTo(0, -wingSpan * 0.12);
    context.quadraticCurveTo(wingSpan * 0.23, -wingSpan * 0.62, wingSpan * 0.48, -wingSpan * 0.68);
    context.stroke();

    for (let mote = 0; mote < 5; mote += 1) {
      const drift = time * (0.3 + mote * 0.05) + mote * 1.7 + angle;
      const trailX = -Math.cos(drift) * wingSpan * (1.7 + mote * 0.55);
      const trailY = Math.sin(drift * 0.8) * wingSpan * 0.55;
      context.fillStyle = `rgba(255, 232, 199, ${0.22 + 0.2 * (mote % 3)})`;
      context.fillText(mote % 3 === 0 ? "*" : ".", trailX, trailY);
    }
    context.restore();
  }

  function draw(timestamp) {
    frameId = 0;
    const time = timestamp / 1000;
    context.clearRect(0, 0, width, height);
    orbiters.forEach((butterfly) => {
      const angle = butterfly.phase + time * butterfly.speed;
      const x = width * (0.5 + Math.cos(angle) * butterfly.radiusX);
      const y = height * (0.51 + Math.sin(angle * 0.83) * butterfly.radiusY);
      const heading = Math.atan2(Math.cos(angle * 0.83) * butterfly.radiusY * 0.83, -Math.sin(angle) * butterfly.radiusX);
      drawButterfly(x, y, heading, butterfly.size, butterfly.color, time);
    });

    if (!document.hidden) {
      frameId = window.requestAnimationFrame(draw);
    }
  }

  function refreshMotion() {
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    draw(performance.now());
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", refreshMotion);
  resize();
  return refreshMotion;
}

const butterflyAnimations = butterflyCanvases.map(animateButterflies);
