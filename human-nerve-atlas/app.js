const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const cursor = document.getElementById('cursor');
const indicator = document.getElementById('indicator');
const signalStateEl = document.getElementById('signal-state');
const pathCountEl = document.getElementById('path-count');
const pulseSpeedEl = document.getElementById('pulse-speed');
const activeImpulsesEl = document.getElementById('active-impulses');
const propagationBar = document.getElementById('propagation-bar');
const propagationValue = document.getElementById('propagation-value');
const loadBar = document.getElementById('load-bar');
const loadValue = document.getElementById('load-value');
const statusLine = document.getElementById('status-line');
const coordX = document.getElementById('coord-x');
const coordY = document.getElementById('coord-y');
const coordDepth = document.getElementById('coord-depth');

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

const state = {
  width: 0,
  height: 0,
  dpr: Math.min(window.devicePixelRatio || 1, 2),
  pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2, tx: window.innerWidth / 2, ty: window.innerHeight / 2 },
  parallax: { x: 0, y: 0 },
  pulses: [],
  ambientParticles: [],
  lastTime: performance.now(),
  wave: 0,
  interactionBoost: 0,
  propagation: 0.08,
  load: 0.21,
  mode: 'idle',
  autoTimer: 0,
  nextPathIndex: 0,
};

const anchors = {
  crown: [0.5, 0.07],
  brainLeft: [0.468, 0.11],
  brainCenter: [0.5, 0.108],
  brainRight: [0.532, 0.11],
  templeLeft: [0.438, 0.128],
  templeRight: [0.562, 0.128],
  jawLeft: [0.452, 0.17],
  jawRight: [0.548, 0.17],
  neck: [0.5, 0.22],
  clavicleLeft: [0.43, 0.255],
  clavicleRight: [0.57, 0.255],
  shoulderLeft: [0.34, 0.29],
  shoulderRight: [0.66, 0.29],
  chestLeft: [0.44, 0.31],
  chestRight: [0.56, 0.31],
  solar: [0.5, 0.405],
  ribsLeft: [0.41, 0.38],
  ribsRight: [0.59, 0.38],
  spineHigh: [0.5, 0.3],
  spineMid: [0.5, 0.44],
  lumbar: [0.5, 0.56],
  pelvis: [0.5, 0.62],
  hipLeft: [0.445, 0.63],
  hipRight: [0.555, 0.63],
  elbowLeft: [0.278, 0.43],
  elbowRight: [0.722, 0.43],
  forearmLeft: [0.245, 0.56],
  forearmRight: [0.755, 0.56],
  wristLeft: [0.25, 0.71],
  wristRight: [0.75, 0.71],
  palmLeft: [0.29, 0.78],
  palmRight: [0.71, 0.78],
  handLeftA: [0.232, 0.83],
  handLeftB: [0.278, 0.848],
  handLeftC: [0.326, 0.83],
  handRightA: [0.674, 0.83],
  handRightB: [0.722, 0.848],
  handRightC: [0.768, 0.83],
  thighLeft: [0.456, 0.715],
  thighRight: [0.544, 0.715],
  kneeLeft: [0.442, 0.855],
  kneeRight: [0.558, 0.855],
  shinLeft: [0.424, 0.97],
  shinRight: [0.576, 0.97],
  ankleLeft: [0.406, 1.088],
  ankleRight: [0.594, 1.088],
  footLeftIn: [0.38, 1.16],
  footLeftOut: [0.45, 1.18],
  footRightIn: [0.55, 1.18],
  footRightOut: [0.62, 1.16],
};

const pathDefinitions = [
  { id: 'brain-core', points: ['crown', 'brainCenter', 'neck', 'spineHigh', 'spineMid', 'lumbar', 'pelvis'], weight: 1.3, palette: 'core' },
  { id: 'brain-left', points: ['brainCenter', 'brainLeft', 'templeLeft', 'jawLeft', 'neck'], weight: 0.82, palette: 'rose' },
  { id: 'brain-right', points: ['brainCenter', 'brainRight', 'templeRight', 'jawRight', 'neck'], weight: 0.82, palette: 'rose' },
  { id: 'clavicle-left', points: ['neck', 'clavicleLeft', 'shoulderLeft'], weight: 0.8, palette: 'cyan' },
  { id: 'clavicle-right', points: ['neck', 'clavicleRight', 'shoulderRight'], weight: 0.8, palette: 'cyan' },
  { id: 'chest-left', points: ['spineHigh', 'ribsLeft', 'chestLeft', 'clavicleLeft'], weight: 0.62, palette: 'cyan' },
  { id: 'chest-right', points: ['spineHigh', 'ribsRight', 'chestRight', 'clavicleRight'], weight: 0.62, palette: 'cyan' },
  { id: 'arm-left-main', points: ['clavicleLeft', 'shoulderLeft', 'elbowLeft', 'forearmLeft', 'wristLeft', 'palmLeft'], weight: 1.05, palette: 'core' },
  { id: 'arm-right-main', points: ['clavicleRight', 'shoulderRight', 'elbowRight', 'forearmRight', 'wristRight', 'palmRight'], weight: 1.05, palette: 'core' },
  { id: 'arm-left-upper', points: ['shoulderLeft', 'elbowLeft', 'forearmLeft', 'handLeftA'], weight: 0.58, palette: 'cyan' },
  { id: 'arm-left-mid', points: ['shoulderLeft', 'elbowLeft', 'forearmLeft', 'handLeftB'], weight: 0.54, palette: 'cyan' },
  { id: 'arm-left-lower', points: ['clavicleLeft', 'shoulderLeft', 'forearmLeft', 'handLeftC'], weight: 0.52, palette: 'cyan' },
  { id: 'arm-right-upper', points: ['shoulderRight', 'elbowRight', 'forearmRight', 'handRightA'], weight: 0.58, palette: 'cyan' },
  { id: 'arm-right-mid', points: ['shoulderRight', 'elbowRight', 'forearmRight', 'handRightB'], weight: 0.54, palette: 'cyan' },
  { id: 'arm-right-lower', points: ['clavicleRight', 'shoulderRight', 'forearmRight', 'handRightC'], weight: 0.52, palette: 'cyan' },
  { id: 'solar-left', points: ['spineMid', 'solar', 'ribsLeft', 'hipLeft'], weight: 0.58, palette: 'rose' },
  { id: 'solar-right', points: ['spineMid', 'solar', 'ribsRight', 'hipRight'], weight: 0.58, palette: 'rose' },
  { id: 'pelvis-left', points: ['lumbar', 'hipLeft', 'thighLeft', 'kneeLeft', 'shinLeft', 'ankleLeft', 'footLeftOut'], weight: 1.08, palette: 'core' },
  { id: 'pelvis-right', points: ['lumbar', 'hipRight', 'thighRight', 'kneeRight', 'shinRight', 'ankleRight', 'footRightOut'], weight: 1.08, palette: 'core' },
  { id: 'leg-left-inner', points: ['pelvis', 'hipLeft', 'thighLeft', 'kneeLeft', 'shinLeft', 'ankleLeft', 'footLeftIn'], weight: 0.7, palette: 'cyan' },
  { id: 'leg-right-inner', points: ['pelvis', 'hipRight', 'thighRight', 'kneeRight', 'shinRight', 'ankleRight', 'footRightIn'], weight: 0.7, palette: 'cyan' },
  { id: 'leg-left-branch', points: ['hipLeft', 'thighLeft', 'shinLeft', 'footLeftOut'], weight: 0.48, palette: 'cyan' },
  { id: 'leg-right-branch', points: ['hipRight', 'thighRight', 'shinRight', 'footRightOut'], weight: 0.48, palette: 'cyan' },
  { id: 'cross-left', points: ['spineMid', 'ribsLeft', 'shoulderLeft', 'forearmLeft'], weight: 0.42, palette: 'rose' },
  { id: 'cross-right', points: ['spineMid', 'ribsRight', 'shoulderRight', 'forearmRight'], weight: 0.42, palette: 'rose' },
];

const nodes = [
  'brainLeft', 'brainCenter', 'brainRight', 'neck', 'solar', 'lumbar', 'pelvis',
  'shoulderLeft', 'shoulderRight', 'elbowLeft', 'elbowRight', 'wristLeft', 'wristRight',
  'hipLeft', 'hipRight', 'kneeLeft', 'kneeRight', 'ankleLeft', 'ankleRight'
];

let paths = [];

function sampleCatmullRom(points, samplesPerSegment = 18) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    for (let step = 0; step < samplesPerSegment; step++) {
      const t = step / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function cumulativeLengths(points) {
  const lengths = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += dist(points[i - 1], points[i]);
    lengths.push(total);
  }
  return { lengths, total };
}

function getPathPoint(path, t) {
  const target = clamp(t, 0, 1) * path.totalLength;
  const lengths = path.lengths;
  let low = 0;
  let high = lengths.length - 1;

  while (low < high) {
    const mid = (low + high) >> 1;
    if (lengths[mid] < target) low = mid + 1;
    else high = mid;
  }

  const index = Math.max(1, low);
  const prevLength = lengths[index - 1];
  const nextLength = lengths[index];
  const localT = nextLength === prevLength ? 0 : (target - prevLength) / (nextLength - prevLength);
  const a = path.sampled[index - 1];
  const b = path.sampled[index];

  return {
    x: lerp(a.x, b.x, localT),
    y: lerp(a.y, b.y, localT),
  };
}

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function buildPaths() {
  const visual = bodyMetrics();
  return pathDefinitions.map((definition, index) => {
    const absolute = definition.points.map((key) => anchorPoint(key, visual));
    const sampled = sampleCatmullRom(absolute, 16);
    const { lengths, total } = cumulativeLengths(sampled);
    return {
      ...definition,
      sampled,
      lengths,
      totalLength: total,
      seed: 0.6 + index * 0.37,
    };
  });
}

function bodyMetrics() {
  const margin = Math.min(state.width, state.height) * 0.04;
  const bodyHeight = Math.min(state.height * 0.86, state.width * 1.48);
  const bodyWidth = bodyHeight * 0.42;
  const left = state.width / 2 - bodyWidth / 2;
  const top = state.height / 2 - bodyHeight / 2;
  return { left, top, width: bodyWidth, height: bodyHeight, centerX: state.width / 2, centerY: state.height / 2 };
}

function anchorPoint(key, metrics = bodyMetrics()) {
  const [ux, uy] = anchors[key];
  return {
    x: metrics.left + ux * metrics.width,
    y: metrics.top + uy * metrics.height,
  };
}

function resetParticles() {
  state.ambientParticles = Array.from({ length: 54 }, () => ({
    x: Math.random() * state.width,
    y: Math.random() * state.height,
    size: randomRange(1.5, 4.2),
    speed: randomRange(6, 22),
    drift: randomRange(-9, 9),
    alpha: randomRange(0.04, 0.14),
  }));
}

function resize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.round(state.width * state.dpr);
  canvas.height = Math.round(state.height * state.dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  paths = buildPaths();
  pathCountEl.textContent = String(paths.length).padStart(2, '0');
  resetParticles();
}

function drawPolyline(points, lineWidth, strokeStyle, alpha = 1) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = strokeStyle;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawGradientStroke(points, width, colors, blur, alpha = 1) {
  const gradient = ctx.createLinearGradient(points[0].x, points[0].y, points[points.length - 1].x, points[points.length - 1].y);
  colors.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = gradient;
  ctx.globalAlpha = alpha;
  ctx.shadowBlur = blur;
  ctx.shadowColor = colors[colors.length - 1][1];
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawBodySilhouette(metrics, t) {
  const { centerX, top, width, height } = metrics;
  const headRadius = width * 0.102;
  const shoulderY = top + height * 0.205;
  const waistY = top + height * 0.49;
  const pelvisY = top + height * 0.59;
  const kneeY = top + height * 0.82;
  const ankleY = top + height * 1.02;
  const pulse = Math.sin(t * 1.6) * 0.6 + 0.4;

  ctx.save();
  ctx.translate(state.parallax.x * 0.8, state.parallax.y * 0.8);
  ctx.globalCompositeOperation = 'screen';

  const outer = ctx.createLinearGradient(centerX, top, centerX, top + height * 1.12);
  outer.addColorStop(0, 'rgba(126, 202, 255, 0.02)');
  outer.addColorStop(0.45, `rgba(119, 217, 255, ${0.035 + pulse * 0.01})`);
  outer.addColorStop(1, 'rgba(255, 204, 112, 0.025)');

  ctx.strokeStyle = outer;
  ctx.fillStyle = 'rgba(14, 27, 41, 0.16)';
  ctx.shadowBlur = 36;
  ctx.shadowColor = 'rgba(119, 217, 255, 0.22)';
  ctx.lineWidth = Math.max(2, width * 0.012);

  ctx.beginPath();
  ctx.ellipse(centerX, top + headRadius * 1.2, headRadius * 0.95, headRadius * 1.14, 0, 0, TAU);
  ctx.moveTo(centerX, shoulderY - height * 0.02);
  ctx.bezierCurveTo(centerX - width * 0.07, shoulderY - height * 0.02, centerX - width * 0.22, shoulderY + height * 0.01, centerX - width * 0.25, shoulderY + height * 0.08);
  ctx.bezierCurveTo(centerX - width * 0.34, shoulderY + height * 0.16, centerX - width * 0.28, waistY + height * 0.03, centerX - width * 0.16, waistY + height * 0.05);
  ctx.bezierCurveTo(centerX - width * 0.09, pelvisY - height * 0.02, centerX - width * 0.1, pelvisY + height * 0.02, centerX - width * 0.12, kneeY - height * 0.02);
  ctx.bezierCurveTo(centerX - width * 0.13, kneeY + height * 0.09, centerX - width * 0.145, ankleY - height * 0.02, centerX - width * 0.1, ankleY + height * 0.06);
  ctx.bezierCurveTo(centerX - width * 0.05, ankleY + height * 0.085, centerX + width * 0.05, ankleY + height * 0.085, centerX + width * 0.1, ankleY + height * 0.06);
  ctx.bezierCurveTo(centerX + width * 0.145, ankleY - height * 0.02, centerX + width * 0.13, kneeY + height * 0.09, centerX + width * 0.12, kneeY - height * 0.02);
  ctx.bezierCurveTo(centerX + width * 0.1, pelvisY + height * 0.02, centerX + width * 0.09, pelvisY - height * 0.02, centerX + width * 0.16, waistY + height * 0.05);
  ctx.bezierCurveTo(centerX + width * 0.28, waistY + height * 0.03, centerX + width * 0.34, shoulderY + height * 0.16, centerX + width * 0.25, shoulderY + height * 0.08);
  ctx.bezierCurveTo(centerX + width * 0.22, shoulderY + height * 0.01, centerX + width * 0.07, shoulderY - height * 0.02, centerX, shoulderY - height * 0.02);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(190, 224, 255, 0.06)';
  ctx.lineWidth = Math.max(1.4, width * 0.006);
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(centerX, top + headRadius * 2.2);
  ctx.lineTo(centerX, pelvisY + height * 0.02);
  ctx.stroke();

  ctx.restore();
}

function drawBackground(t) {
  const bg = ctx.createRadialGradient(
    state.width * 0.5 + state.parallax.x * 4,
    state.height * 0.26 + state.parallax.y * 4,
    40,
    state.width * 0.5,
    state.height * 0.52,
    Math.max(state.width, state.height) * 0.64,
  );
  bg.addColorStop(0, 'rgba(12, 34, 56, 0.72)');
  bg.addColorStop(0.4, 'rgba(5, 10, 24, 0.74)');
  bg.addColorStop(1, 'rgba(3, 5, 11, 1)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, state.width, state.height);

  const field = ctx.createLinearGradient(0, 0, 0, state.height);
  field.addColorStop(0, 'rgba(119, 217, 255, 0.02)');
  field.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  field.addColorStop(1, 'rgba(255, 204, 112, 0.025)');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, state.width, state.height);

  state.ambientParticles.forEach(p => {
    p.y -= p.speed * 0.016;
    p.x += Math.sin(t * 0.4 + p.drift) * 0.1;
    if (p.y < -8) {
      p.y = state.height + 8;
      p.x = Math.random() * state.width;
    }

    ctx.beginPath();
    ctx.fillStyle = `rgba(164, 228, 255, ${p.alpha})`;
    ctx.shadowBlur = 18;
    ctx.shadowColor = 'rgba(119, 217, 255, 0.3)';
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function paletteFor(name) {
  switch (name) {
    case 'core':
      return {
        glow: [[0, 'rgba(106, 211, 255, 0.08)'], [1, 'rgba(96, 228, 255, 0.24)']],
        line: [[0, 'rgba(109, 214, 255, 0.68)'], [1, 'rgba(194, 244, 255, 0.96)']],
        pulse: 'rgba(255, 203, 102, 0.95)',
      };
    case 'rose':
      return {
        glow: [[0, 'rgba(255, 143, 178, 0.05)'], [1, 'rgba(255, 143, 178, 0.18)']],
        line: [[0, 'rgba(245, 174, 198, 0.45)'], [1, 'rgba(255, 178, 206, 0.72)']],
        pulse: 'rgba(255, 171, 194, 0.94)',
      };
    default:
      return {
        glow: [[0, 'rgba(119, 217, 255, 0.05)'], [1, 'rgba(119, 217, 255, 0.16)']],
        line: [[0, 'rgba(119, 217, 255, 0.34)'], [1, 'rgba(168, 240, 255, 0.54)']],
        pulse: 'rgba(255, 215, 124, 0.92)',
      };
  }
}

function drawNerveField(t) {
  ctx.save();
  ctx.translate(state.parallax.x, state.parallax.y);
  ctx.globalCompositeOperation = 'screen';

  for (const path of paths) {
    const palette = paletteFor(path.palette);
    const shimmer = 0.72 + Math.sin(t * 1.7 + path.seed) * 0.11 + state.interactionBoost * 0.14;
    drawGradientStroke(path.sampled, path.weight * 18, palette.glow, 26, 0.28 * shimmer);
    drawGradientStroke(path.sampled, path.weight * 7.2, palette.line, 9, 0.75 * shimmer);
    drawGradientStroke(path.sampled, path.weight * 2.4, [[0, 'rgba(221, 251, 255, 0.55)'], [1, 'rgba(255, 255, 255, 0.96)']], 0, 0.7 * shimmer);
  }

  const metrics = bodyMetrics();
  for (const key of nodes) {
    const point = anchorPoint(key, metrics);
    const radius = key.includes('brain') ? 8 : key.includes('neck') ? 7 : key.includes('wrist') || key.includes('ankle') ? 5.2 : 6;
    const rose = key.includes('brain') || key === 'solar' || key === 'pelvis';

    ctx.beginPath();
    ctx.fillStyle = rose ? 'rgba(255, 143, 178, 0.86)' : 'rgba(170, 240, 255, 0.84)';
    ctx.shadowBlur = rose ? 24 : 20;
    ctx.shadowColor = rose ? 'rgba(255, 143, 178, 0.6)' : 'rgba(119, 217, 255, 0.6)';
    ctx.arc(point.x, point.y, radius + Math.sin(t * 2.1 + radius) * 0.6, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
  ctx.shadowBlur = 0;
}

function drawPulses(t) {
  ctx.save();
  ctx.translate(state.parallax.x, state.parallax.y);
  ctx.globalCompositeOperation = 'screen';

  for (const pulse of state.pulses) {
    const path = pulse.path;
    const point = getPathPoint(path, pulse.progress);
    const behind = getPathPoint(path, Math.max(0, pulse.progress - 0.035));
    const ahead = getPathPoint(path, Math.min(1, pulse.progress + 0.03));

    const beam = ctx.createLinearGradient(behind.x, behind.y, ahead.x, ahead.y);
    beam.addColorStop(0, 'rgba(255, 164, 80, 0)');
    beam.addColorStop(0.5, pulse.color);
    beam.addColorStop(1, 'rgba(255, 244, 200, 0.95)');

    ctx.strokeStyle = beam;
    ctx.lineWidth = 2 + pulse.size * 3.2;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 24;
    ctx.shadowColor = pulse.color;
    ctx.beginPath();
    ctx.moveTo(behind.x, behind.y);
    ctx.lineTo(point.x, point.y);
    ctx.lineTo(ahead.x, ahead.y);
    ctx.stroke();

    const orb = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, 18 + pulse.size * 12);
    orb.addColorStop(0, 'rgba(255,255,255,0.98)');
    orb.addColorStop(0.3, pulse.color);
    orb.addColorStop(1, 'rgba(255, 193, 115, 0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 18 + pulse.size * 12, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
  ctx.shadowBlur = 0;
}

function spawnPulse(path, options = {}) {
  const palette = paletteFor(path.palette);
  state.pulses.push({
    path,
    progress: options.start ?? 0,
    speed: options.speed ?? randomRange(0.26, 0.42),
    size: options.size ?? randomRange(0.55, 1.1),
    color: options.color ?? palette.pulse,
  });
}

function triggerWave() {
  const ordered = [
    'brain-core', 'brain-left', 'brain-right',
    'clavicle-left', 'clavicle-right', 'arm-left-main', 'arm-right-main',
    'solar-left', 'solar-right', 'pelvis-left', 'pelvis-right',
    'leg-left-inner', 'leg-right-inner', 'leg-left-branch', 'leg-right-branch',
    'arm-left-upper', 'arm-left-mid', 'arm-left-lower',
    'arm-right-upper', 'arm-right-mid', 'arm-right-lower',
    'cross-left', 'cross-right'
  ];

  ordered.forEach((id, index) => {
    const path = paths.find(item => item.id === id);
    if (!path) return;
    setTimeout(() => spawnPulse(path, {
      speed: id.includes('leg') ? 0.23 : id.includes('brain') ? 0.34 : 0.3,
      size: id.includes('core') ? 1.18 : 0.86,
      color: id.includes('brain') ? 'rgba(255, 173, 200, 0.94)' : 'rgba(255, 201, 112, 0.95)',
    }), index * 42);
  });

  state.mode = 'burst';
  state.interactionBoost = 1;
  statusLine.textContent = 'Whole-body impulse initiated · descending across peripheral branches.';
  document.body.classList.add('active');
  setTimeout(() => document.body.classList.remove('active'), 240);
}

function ambientFlow(dt) {
  state.autoTimer += dt;
  if (state.autoTimer > 0.34) {
    state.autoTimer = 0;
    const path = paths[state.nextPathIndex % paths.length];
    state.nextPathIndex += 1;
    spawnPulse(path, { speed: randomRange(0.18, 0.29), size: randomRange(0.42, 0.78) });
  }
}

function updateMetrics() {
  const active = state.pulses.length;
  const burst = state.mode === 'burst';
  state.propagation = clamp(0.08 + active * 0.038 + (burst ? 0.14 : 0), 0.08, 1);
  state.load = clamp(0.16 + active * 0.028 + Math.sin(state.wave * 0.8) * 0.03, 0.12, 0.98);

  if (active < 5 && state.mode !== 'idle') {
    state.mode = 'settling';
  }
  if (active === 0) {
    state.mode = 'idle';
    statusLine.textContent = 'Click anywhere to send a full-body nerve impulse.';
  }

  signalStateEl.textContent = state.mode === 'burst' ? 'FIRING' : state.mode === 'settling' ? 'SETTLING' : 'IDLE';
  activeImpulsesEl.textContent = String(active).padStart(2, '0');
  pulseSpeedEl.textContent = `${(0.92 + active * 0.04).toFixed(2)}x`;
  propagationBar.style.width = `${Math.round(state.propagation * 100)}%`;
  propagationValue.textContent = `${String(Math.round(state.propagation * 100)).padStart(2, '0')}%`;
  loadBar.style.width = `${Math.round(state.load * 100)}%`;
  loadValue.textContent = `${String(Math.round(state.load * 100)).padStart(2, '0')}%`;
  indicator.style.background = state.mode === 'burst' ? '#ffbf66' : state.mode === 'settling' ? '#ff8fb2' : '#61f8c3';
  indicator.style.boxShadow = state.mode === 'burst'
    ? '0 0 14px rgba(255, 191, 102, 0.95)'
    : state.mode === 'settling'
      ? '0 0 14px rgba(255, 143, 178, 0.85)'
      : '0 0 14px rgba(97, 248, 195, 0.85)';
}

function update(dt) {
  state.wave += dt;
  state.pointer.x = lerp(state.pointer.x, state.pointer.tx, 0.14);
  state.pointer.y = lerp(state.pointer.y, state.pointer.ty, 0.14);
  state.parallax.x = lerp(state.parallax.x, (state.pointer.x - state.width / 2) * 0.02, 0.08);
  state.parallax.y = lerp(state.parallax.y, (state.pointer.y - state.height / 2) * 0.02, 0.08);
  state.interactionBoost = lerp(state.interactionBoost, 0, 0.035);

  ambientFlow(dt);

  state.pulses = state.pulses.filter(pulse => {
    pulse.progress += pulse.speed * dt;
    return pulse.progress < 1.08;
  });

  updateMetrics();

  coordX.textContent = `X ${((state.pointer.x / state.width) * 2 - 1).toFixed(3)}`;
  coordY.textContent = `Y ${((state.pointer.y / state.height) * 2 - 1).toFixed(3)}`;
  coordDepth.textContent = `FIELD ${(1 + state.interactionBoost * 0.2).toFixed(3)}`;
}

function render() {
  const t = state.wave;
  ctx.clearRect(0, 0, state.width, state.height);
  drawBackground(t);
  const metrics = bodyMetrics();
  drawBodySilhouette(metrics, t);
  drawNerveField(t);
  drawPulses(t);
}

function frame(now) {
  const dt = Math.min((now - state.lastTime) / 1000, 0.033);
  state.lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('pointermove', event => {
  state.pointer.tx = event.clientX;
  state.pointer.ty = event.clientY;
  cursor.style.left = `${event.clientX}px`;
  cursor.style.top = `${event.clientY}px`;
});

window.addEventListener('pointerdown', event => {
  state.pointer.tx = event.clientX;
  state.pointer.ty = event.clientY;
  triggerWave();
});

resize();
pathCountEl.textContent = String(paths.length).padStart(2, '0');
state.pointer.tx = state.pointer.x = state.width / 2;
state.pointer.ty = state.pointer.y = state.height / 2;
cursor.style.left = `${state.width / 2}px`;
cursor.style.top = `${state.height / 2}px`;
requestAnimationFrame(frame);
