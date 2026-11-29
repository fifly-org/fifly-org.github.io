const canvas = document.getElementById('earth-canvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status');

let width, height, baseRadius, radius, centerX, centerY;
let rotY = 1.3;
let rotX = 0.22;
let zoom = 1.0;
const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.4;

let autoRotate = true;
let isDragging = false;
let pinchStartDist = null;
let pinchStartZoom = 1.0;
let lastX = 0;
let lastY = 0;

let texData = null;
let texW = 0;
let texH = 0;

const stars = Array.from({ length: 200 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: Math.random() * 1.4 + 0.3,
  a: Math.random() * 0.7 + 0.3
}));

function updateRadius() {
  baseRadius = Math.min(width, height) * 0.36;
  radius = Math.max(24, Math.min(Math.floor(baseRadius * zoom), Math.floor(Math.min(width, height) * 0.85)));
}

function setZoom(nextZoom) {
  zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
  updateRadius();
}

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  centerX = Math.floor(width / 2);
  centerY = Math.floor(height / 2);
  updateRadius();
}
window.addEventListener('resize', resize);
resize();

const earthImg = new Image();
earthImg.crossOrigin = 'anonymous';
earthImg.src =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Blue_Marble_2002.png/1280px-Blue_Marble_2002.png';

earthImg.onload = () => {
  const off = document.createElement('canvas');
  texW = off.width = earthImg.width;
  texH = off.height = earthImg.height;
  const offCtx = off.getContext('2d');
  offCtx.drawImage(earthImg, 0, 0);
  texData = offCtx.getImageData(0, 0, texW, texH).data;
  statusText.textContent = 'Drag to rotate • Scroll or pinch to zoom';
};

earthImg.onerror = () => {
  statusText.textContent = 'Map image blocked—upload earth.png to your repo';
};

function renderSphere() {
  const d = radius * 2;
  if (d <= 0) return;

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

      if (texData) {
        const lat = Math.asin(Math.max(-1, Math.min(1, y3)));
        let lon = Math.atan2(x3, -z3) + rotY;
        lon = ((lon % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

        const u = Math.floor((lon / (Math.PI * 2)) * (texW - 1));
        const v = Math.floor(((Math.PI / 2 - lat) / Math.PI) * (texH - 1));
        const tIdx = (v * texW + u) * 4;

        out[idx] = Math.min(255, texData[tIdx] * shade);
        out[idx + 1] = Math.min(255, texData[tIdx + 1] * shade);
        out[idx + 2] = Math.min(255, texData[tIdx + 2] * shade);
        out[idx + 3] = 255;
      } else {
        out[idx] = Math.min(255, 32 * shade);
        out[idx + 1] = Math.min(255, 110 * shade);
        out[idx + 2] = Math.min(255, 210 * shade);
        out[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, centerX - radius, centerY - radius);
}

function draw() {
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
  glow.addColorStop(0, 'rgba(70, 165, 255, 0.42)');
  glow.addColorStop(1, 'rgba(70, 165, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  renderSphere();

  if (autoRotate && !isDragging && pinchStartDist === null) {
    rotY += 0.006;
  }
  requestAnimationFrame(draw);
}

// Mouse wheel zoom
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom(zoom + step);
  },
  { passive: false }
);

// Mouse drag rotate
canvas.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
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

// Touch drag + two-finger pinch zoom (iPad)
function getTouchDistance(t1, t2) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

canvas.addEventListener(
  'touchstart',
  (e) => {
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

canvas.addEventListener(
  'touchmove',
  (e) => {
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
  if (e.touches.length < 2) {
    pinchStartDist = null;
  }
  if (e.touches.length === 0) {
    isDragging = false;
  }
});

// HUD Buttons
const toggleBtn = document.getElementById('toggle-spin');
toggleBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  toggleBtn.textContent = autoRotate ? 'Pause Rotation' : 'Resume Rotation';
});

document.getElementById('zoom-in').addEventListener('click', () => setZoom(zoom + 0.2));
document.getElementById('zoom-out').addEventListener('click', () => setZoom(zoom - 0.2));

document.getElementById('reset-view').addEventListener('click', () => {
  rotY = 1.3;
  rotX = 0.22;
  setZoom(1.0);
});

draw();
