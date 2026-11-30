window.addEventListener('error', (e) => {
  const el = document.getElementById('status');
  if (el) el.textContent = 'Error: ' + e.message;
});

const canvas = document.getElementById('earth-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const statusText = document.getElementById('status');
const planetTitle = document.getElementById('planet-title');
const planetFactsEl = document.getElementById('planet-facts');

let width = 0;
let height = 0;
let baseRadius = 100;
let radius = 100;
let centerX = 0;
let centerY = 0;

let currentPlanet = 'earth';
let rotY = 1.3;
let rotX = 0.22;
let zoom = 1.0;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.0;

let autoRotate = true;
let isDragging = false;
let pinchStartDist = null;
let pinchStartZoom = 1.0;
let lastX = 0;
let lastY = 0;

// Loaded texture buffers keyed by planet id (plus 'saturnring')
const textures = {};

const PLANETS = {
  earth: {
    name: 'Earth',
    scale: 1.0,
    glow: 'rgba(70, 165, 255, 0.42)',
    texture: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Blue_Marble_2002.png/1280px-Blue_Marble_2002.png',
    base: [32, 110, 210],
    band: [55, 145, 95],
    hasRings: false,
    facts: {
      diameter: '12,742 km',
      distance: '149.6M km (1 AU)',
      dayLength: '23h 56m',
      moons: '1 (Moon)',
      summary: 'The only known world with liquid surface oceans and active plate tectonics.'
    }
  },
  mercury: {
    name: 'Mercury',
    scale: 0.65,
    glow: 'rgba(180, 180, 185, 0.2)',
    texture: './mercury.png',
    base: [135, 130, 125],
    band: [105, 100, 96],
    hasRings: false,
    facts: {
      diameter: '4,879 km',
      distance: '57.9M km',
      dayLength: '58d 15h',
      moons: '0',
      summary: 'Smallest planet in the Solar System with a heavily cratered silicate surface.'
    }
  },
  venus: {
    name: 'Venus',
    scale: 0.95,
    glow: 'rgba(235, 195, 115, 0.35)',
    texture: './Venus.png',
    base: [218, 180, 110],
    band: [185, 138, 72],
    hasRings: false,
    facts: {
      diameter: '12,104 km',
      distance: '108.2M km',
      dayLength: '243d (retrograde)',
      moons: '0',
      summary: 'Shrouded in thick sulfuric acid clouds with a runaway greenhouse atmosphere.'
    }
  },
  mars: {
    name: 'Mars',
    scale: 0.78,
    glow: 'rgba(225, 105, 65, 0.35)',
    texture: './mars.png',
    base: [198, 92, 58],
    band: [145, 62, 38],
    hasRings: false,
    facts: {
      diameter: '6,779 km',
      distance: '227.9M km',
      dayLength: '24h 37m',
      moons: '2 (Phobos, Deimos)',
      summary: 'The Red Planet—home to iron-oxide plains, polar ice caps, and giant volcanoes.'
    }
  },
  jupiter: {
    name: 'Jupiter',
    scale: 1.28,
    glow: 'rgba(215, 175, 130, 0.32)',
    texture: './jupiter.png',
    base: [206, 174, 136],
    band: [158, 112, 78],
    hasRings: false,
    facts: {
      diameter: '139,820 km',
      distance: '778.5M km',
      dayLength: '9h 55m',
      moons: '95',
      summary: 'Largest planet in the Solar System, marked by zonal cloud bands and the Great Red Spot.'
    }
  },
  saturn: {
    name: 'Saturn',
    scale: 1.15,
    glow: 'rgba(225, 198, 140, 0.3)',
    texture: './saturn.png',
    base: [216, 192, 138],
    band: [176, 152, 102],
    hasRings: true,
    facts: {
      diameter: '116,460 km',
      distance: '1.43B km',
      dayLength: '10h 33m',
      moons: '146',
      summary: 'Famous for its broad icy ring system and low average density.'
    }
  },
  uranus: {
    name: 'Uranus',
    scale: 0.92,
    glow: 'rgba(120, 215, 235, 0.35)',
    texture: './uranus.png',
    base: [132, 212, 226],
    band: [96, 178, 196],
    hasRings: false,
    facts: {
      diameter: '50,724 km',
      distance: '2.87B km',
      dayLength: '17h 14m',
      moons: '28',
      summary: 'An ice giant with a pale cyan methane atmosphere and extreme axial tilt.'
    }
  },
  neptune: {
    name: 'Neptune',
    scale: 0.9,
    glow: 'rgba(65, 115, 235, 0.4)',
    texture: './neptune.png',
    base: [64, 108, 218],
    band: [42, 74, 176],
    hasRings: false,
    facts: {
      diameter: '49,244 km',
      distance: '4.50B km',
      dayLength: '16h 06m',
      moons: '16',
      summary: 'Distant deep-blue ice giant swept by supersonic winds and dark storm systems.'
    }
  }
};

function loadTexture(key, src) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  img.onload = () => {
    const off = document.createElement('canvas');
    off.width = img.width;
    off.height = img.height;
    const offCtx = off.getContext('2d');
    offCtx.drawImage(img, 0, 0);
    textures[key] = {
      w: off.width,
      h: off.height,
      data: offCtx.getImageData(0, 0, off.width, off.height).data
    };
    if (key === currentPlanet && statusText) {
      statusText.textContent = 'Drag to rotate • Scroll/pinch or use +/- to zoom';
    }
  };
}

// Preload all planet maps + Saturn's ring texture
Object.entries(PLANETS).forEach(([key, info]) => {
  if (info.texture) loadTexture(key, info.texture);
});
loadTexture('saturnring', './saturnring.png');

const stars = Array.from({ length: 160 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: Math.random() * 1.4 + 0.3,
  a: Math.random() * 0.7 + 0.3
}));

function renderFacts(key) {
  if (!planetFactsEl) return;
  const info = PLANETS[key] || PLANETS.earth;
  const f = info.facts;
  if (!f) {
    planetFactsEl.innerHTML = '';
    return;
  }
  planetFactsEl.innerHTML = `
    <div class="fact-line"><span class="fact-label">Diameter:</span> ${f.diameter}</div>
    <div class="fact-line"><span class="fact-label">Avg. Distance:</span> ${f.distance}</div>
    <div class="fact-line"><span class="fact-label">Day Length:</span> ${f.dayLength}</div>
    <div class="fact-line"><span class="fact-label">Known Moons:</span> ${f.moons}</div>
    <p class="fact-summary">${f.summary}</p>
  `;
}

function updateRadius() {
  const p = PLANETS[currentPlanet] || PLANETS.earth;
  baseRadius = Math.min(width, height) * 0.33 * p.scale;
  radius = Math.max(
    24,
    Math.min(Math.floor(baseRadius * zoom), Math.floor(Math.min(width, height) * 0.8))
  );
}

function setZoom(nextZoom) {
  zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
  updateRadius();
}

function selectPlanet(key) {
  if (!PLANETS[key]) return;
  currentPlanet = key;
  if (planetTitle) planetTitle.textContent = PLANETS[key].name;
  document.querySelectorAll('.planet-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.planet === key);
  });
  if (statusText) {
    statusText.textContent = textures[key]
      ? 'Drag to rotate • Scroll/pinch or use +/- to zoom'
      : 'Drag to rotate • Scroll/pinch or use +/- to zoom';
  }
  renderFacts(key);
  updateRadius();
}

function resize() {
  if (!canvas) return;
  width = canvas.width = window.innerWidth || 800;
  height = canvas.height = window.innerHeight || 600;
  centerX = Math.floor(width / 2);
  centerY = Math.floor(height / 2);
  updateRadius();
}

window.addEventListener('resize', resize);
resize();
renderFacts(currentPlanet);

function drawSaturnRing(backHalf) {
  if (!ctx) return;
  const ringTex = textures.saturnring;
  const innerR = radius * 1.24;
  const outerR = radius * 2.25;
  const tiltY = 0.36;
  const roll = rotX * 0.45 - 0.25;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(roll);

  if (ringTex) {
    const steps = 44;
    const dr = (outerR - innerR) / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const u = Math.min(ringTex.w - 1, Math.floor(t * ringTex.w));
      const row = Math.floor(ringTex.h * 0.5);
      const idx = (row * ringTex.w + u) * 4;
      const r = ringTex.data[idx];
      const g = ringTex.data[idx + 1];
      const b = ringTex.data[idx + 2];
      const a = (ringTex.data[idx + 3] / 255) * 0.88;
      if (a <= 0.02) continue;

      const rad = innerR + (i + 0.5) * dr;
      ctx.beginPath();
      if (backHalf) {
        ctx.ellipse(0, 0, rad, rad * tiltY, 0, Math.PI, Math.PI * 2);
      } else {
        ctx.ellipse(0, 0, rad, rad * tiltY, 0, 0, Math.PI);
      }
      ctx.strokeStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
      ctx.lineWidth = dr + 0.8;
      ctx.stroke();
    }
  } else {
    const rx = radius * 1.85;
    const ry = radius * 0.42;
    ctx.beginPath();
    if (backHalf) {
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    }
    ctx.strokeStyle = 'rgba(218, 195, 145, 0.52)';
    ctx.lineWidth = Math.max(4, radius * 0.14);
    ctx.stroke();
  }

  ctx.restore();
}

function renderSphere() {
  if (!ctx) return;
  const d = radius * 2;
  if (d <= 0) return;

  const pInfo = PLANETS[currentPlanet] || PLANETS.earth;
  const tex = textures[currentPlanet];
  const imgData = ctx.createImageData(d, d);
  const out = imgData.data;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);

  const lx = -0.55;
  const ly = -0.35;
  const lz = 0.76;

  for (let py = 0; py < d; py++) {
    const ny = (py - radius) / radius;
    const ny2 = ny * ny;

    for (let px = 0; px < d; px++) {
      const nx = (px - radius) / radius;
      const r2 = nx * nx + ny2;

      if (r2 > 1) continue;

      const nz = Math.sqrt(1 - r2);
      const idx = (py * d + px) * 4;

      const y3 = -ny * cosX + nz * sinX;
      const z3 = -ny * sinX - nz * cosX;
      const x3 = nx;

      const dot = nx * lx + ny * ly + nz * lz;
      const shade = Math.max(0.22, Math.min(1.15, dot * 0.95 + 0.32));

      const lat = Math.asin(Math.max(-1, Math.min(1, y3)));
      let lon = Math.atan2(x3, -z3) + rotY;
      lon = ((lon % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

      if (tex) {
        const u = Math.floor((lon / (Math.PI * 2)) * (tex.w - 1));
        const v = Math.floor(((Math.PI / 2 - lat) / Math.PI) * (tex.h - 1));
        const tIdx = (v * tex.w + u) * 4;

        out[idx] = Math.min(255, tex.data[tIdx] * shade);
        out[idx + 1] = Math.min(255, tex.data[tIdx + 1] * shade);
        out[idx + 2] = Math.min(255, tex.data[tIdx + 2] * shade);
        out[idx + 3] = 255;
      } else {
        const bands = Math.sin(lat * 11) * 0.5 + 0.5;
        const swirl = Math.sin(lon * 3 + lat * 6) * 0.25 + 0.75;
        const mix = Math.max(0, Math.min(1, bands * swirl));

        const b0 = pInfo.base || [120, 150, 200];
        const b1 = pInfo.band || [80, 100, 140];

        const r = b0[0] * (1 - mix) + b1[0] * mix;
        const g = b0[1] * (1 - mix) + b1[1] * mix;
        const b = b0[2] * (1 - mix) + b1[2] * mix;

        out[idx] = Math.min(255, r * shade);
        out[idx + 1] = Math.min(255, g * shade);
        out[idx + 2] = Math.min(255, b * shade);
        out[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, centerX - radius, centerY - radius);
}

function draw() {
  if (!ctx) return;
  const pInfo = PLANETS[currentPlanet] || PLANETS.earth;

  ctx.fillStyle = '#030610';
  ctx.fillRect(0, 0, width, height);

  for (const s of stars) {
    ctx.fillStyle = `rgba(255,255,255,${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(
    centerX,
    centerY,
    radius * 0.94,
    centerX,
    centerY,
    radius * 1.16
  );
  glow.addColorStop(0, pInfo.glow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  if (pInfo.hasRings) drawSaturnRing(true);
  renderSphere();
  if (pInfo.hasRings) drawSaturnRing(false);

  if (autoRotate && !isDragging && pinchStartDist === null) {
    rotY += 0.006;
  }
  requestAnimationFrame(draw);
}

document.querySelectorAll('.planet-btn').forEach((btn) => {
  btn.addEventListener('click', () => selectPlanet(btn.dataset.planet));
});

window.addEventListener(
  'wheel',
  (e) => {
    if (canvas && e.target === canvas) {
      e.preventDefault();
      setZoom(zoom + (e.deltaY < 0 ? 0.15 : -0.15));
    }
  },
  { passive: false }
);

if (canvas) {
  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
}

window.addEventListener('mouseup', () => {
  isDragging = false;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  rotY -= (e.clientX - lastX) * 0.007;
  rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.clientY - lastY) * 0.007));
  lastX = e.clientX;
  lastY = e.clientY;
});

function getTouchDistance(t1, t2) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

window.addEventListener(
  'touchstart',
  (e) => {
    if (!canvas || e.target !== canvas) return;
    if (e.touches.length === 2) {
      isDragging = false;
      pinchStartDist = getTouchDistance(e.touches[0], e.touches[1]);
      pinchStartZoom = zoom;
    } else if (e.touches.length === 1) {
      isDragging = true;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    }
  },
  { passive: false }
);

window.addEventListener(
  'touchmove',
  (e) => {
    if (!canvas || e.target !== canvas) return;
    e.preventDefault();
    if (e.touches.length === 2 && pinchStartDist) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      setZoom(pinchStartZoom * (dist / pinchStartDist));
    } else if (e.touches.length === 1 && isDragging) {
      rotY -= (e.touches[0].clientX - lastX) * 0.007;
      rotX = Math.max(-1.1, Math.min(1.1, rotX + (e.touches[0].clientY - lastY) * 0.007));
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    }
  },
  { passive: false }
);

window.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) pinchStartDist = null;
  if (e.touches.length === 0) isDragging = false;
});

const toggleBtn = document.getElementById('toggle-spin');
const zoomInBtn = document.getElementById('zoom-in');
const zoomOutBtn = document.getElementById('zoom-out');
const resetBtn = document.getElementById('reset-view');
const toggleFactsBtn = document.getElementById('toggle-facts');

if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    toggleBtn.textContent = autoRotate ? 'Pause Rotation' : 'Resume Rotation';
  });
}

if (toggleFactsBtn && planetFactsEl) {
  toggleFactsBtn.addEventListener('click', () => {
    const hidden = planetFactsEl.classList.toggle('hidden');
    toggleFactsBtn.textContent = hidden ? 'Show Facts' : 'Hide Facts';
  });
}

if (zoomInBtn) {
  zoomInBtn.addEventListener('click', () => setZoom(zoom + 0.25));
}

if (zoomOutBtn) {
  zoomOutBtn.addEventListener('click', () => setZoom(zoom - 0.25));
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    rotY = 1.3;
    rotX = 0.22;
    setZoom(1.0);
  });
}

draw();
