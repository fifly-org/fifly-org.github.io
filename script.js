const canvas = document.getElementById('earth-canvas');
const ctx = canvas.getContext('2d');

let width, height, radius, centerX, centerY;
let rotY = 0.4;
let rotX = 0.25;
let autoRotate = true;
let isDragging = false;
let lastX = 0;
let lastY = 0;

// Simplified continent polygons [lon, lat] in degrees
const continents = [
  // North America
  [[-168,65],[-140,70],[-95,72],[-60,60],[-65,45],[-80,25],[-95,18],[-80,8],[-105,20],[-122,37],[-135,58]],
  // South America
  [[-80,10],[-60,10],[-35,-6],[-40,-22],[-55,-35],[-68,-54],[-75,-45],[-72,-18],[-81,-4]],
  // Africa
  [[-17,15],[-5,35],[10,37],[32,31],[43,12],[51,11],[40,-12],[34,-26],[20,-35],[12,-17],[9,4],[-8,5]],
  // Eurasia
  [[-10,36],[0,48],[10,54],[25,60],[40,68],[75,72],[115,73],[155,66],[170,60],[140,42],[122,30],[105,12],[98,16],[88,22],[77,8],[68,24],[52,25],[36,34],[26,38]],
  // Australia
  [[114,-22],[130,-12],[142,-11],[153,-28],[147,-38],[130,-32],[115,-34]],
  // Greenland
  [[-55,60],[-42,60],[-20,70],[-25,82],[-60,81],[-72,76]]
];

// Background stars
const stars = Array.from({ length: 180 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: Math.random() * 1.4 + 0.3,
  a: Math.random() * 0.7 + 0.3
}));

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  radius = Math.min(width, height) * 0.34;
  centerX = width / 2;
  centerY = height / 2;
}
window.addEventListener('resize', resize);
resize();

// Convert [lon, lat] to rotated 3D coordinates
function project(lonDeg, latDeg) {
  const lon = (lonDeg * Math.PI) / 180 + rotY;
  const lat = (latDeg * Math.PI) / 180;

  let x = Math.cos(lat) * Math.sin(lon);
  let y = Math.sin(lat);
  let z = Math.cos(lat) * Math.cos(lon);

  // Tilt X
  const y2 = y * Math.cos(rotX) - z * Math.sin(rotX);
  const z2 = y * Math.sin(rotX) + z * Math.cos(rotX);

  return {
    x: centerX + x * radius,
    y: centerY - y2 * radius,
    z: z2
  };
}

function draw() {
  // Deep space background
  ctx.fillStyle = '#030610';
  ctx.fillRect(0, 0, width, height);

  // Stars
  for (const s of stars) {
    ctx.fillStyle = `rgba(255,255,255,${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Atmosphere outer glow
  const glow = ctx.createRadialGradient(centerX, centerY, radius * 0.92, centerX, centerY, radius * 1.18);
  glow.addColorStop(0, 'rgba(56, 152, 255, 0.35)');
  glow.addColorStop(1, 'rgba(56, 152, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Clip inside Earth sphere
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.clip();

  // Ocean gradient
  const ocean = ctx.createRadialGradient(
    centerX - radius * 0.35,
    centerY - radius * 0.35,
    radius * 0.1,
    centerX,
    centerY,
    radius * 1.1
  );
  ocean.addColorStop(0, '#2a7de1');
  ocean.addColorStop(0.65, '#103c7e');
  ocean.addColorStop(1, '#061530');
  ctx.fillStyle = ocean;
  ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);

  // Latitude & Longitude grid lines
  ctx.strokeStyle = 'rgba(130, 195, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 6) {
      const p = project(lon, lat);
      if (p.z > 0) {
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      } else {
        started = false;
      }
    }
    ctx.stroke();
  }
  for (let lon = -180; lon < 180; lon += 30) {
    ctx.beginPath();
    let started = false;
    for (let lat = -90; lat <= 90; lat += 6) {
      const p = project(lon, lat);
      if (p.z > 0) {
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      } else {
        started = false;
      }
    }
    ctx.stroke();
  }

  // Continents
  for (const poly of continents) {
    // Subdivide edges so polygons curve smoothly around sphere
    const pts = [];
    for (let i = 0; i < poly.length; i++) {
      const [lon1, lat1] = poly[i];
      const [lon2, lat2] = poly[(i + 1) % poly.length];
      for (let t = 0; t < 1; t += 0.25) {
        const p = project(lon1 + (lon2 - lon1) * t, lat1 + (lat2 - lat1) * t);
        // Clamp back-hemisphere vertices to horizon edge
        if (p.z < 0) {
          const dx = p.x - centerX;
          const dy = p.y - centerY;
          const len = Math.hypot(dx, dy) || 1;
          p.x = centerX + (dx / len) * radius;
          p.y = centerY + (dy / len) * radius;
        }
        pts.push(p);
      }
    }

    // Only draw if at least part of the continent faces front
    if (pts.some(p => p.z > 0.05)) {
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = '#38a169';
      ctx.fill();
      ctx.strokeStyle = '#68d391';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Day/Night terminator shadow
  const shadow = ctx.createRadialGradient(
    centerX - radius * 0.4,
    centerY - radius * 0.3,
    radius * 0.2,
    centerX + radius * 0.2,
    centerY + radius * 0.2,
    radius * 1.15
  );
  shadow.addColorStop(0, 'rgba(0,0,0,0)');
  shadow.addColorStop(0.72, 'rgba(0,5,18,0.28)');
  shadow.addColorStop(1, 'rgba(0,3,12,0.78)');
  ctx.fillStyle = shadow;
  ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);

  ctx.restore();

  if (autoRotate && !isDragging) {
    rotY += 0.006;
  }
  requestAnimationFrame(draw);
}

// Mouse drag controls
canvas.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  rotY += (e.clientX - lastX) * 0.008;
  rotX = Math.max(-1.2, Math.min(1.2, rotX + (e.clientY - lastY) * 0.008));
  lastX = e.clientX;
  lastY = e.clientY;
});

// Touch drag controls
canvas.addEventListener('touchstart', (e) => {
  isDragging = true;
  lastX = e.touches[0].clientX;
  lastY = e.touches[0].clientY;
});
window.addEventListener('touchend', () => { isDragging = false; });
window.addEventListener('touchmove', (e) => {
  if (!isDragging) return;
  rotY += (e.touches[0].clientX - lastX) * 0.008;
  rotX = Math.max(-1.2, Math.min(1.2, rotX + (e.touches[0].clientY - lastY) * 0.008));
  lastX = e.touches[0].clientX;
  lastY = e.touches[0].clientY;
});

// Pause/Resume button
const toggleBtn = document.getElementById('toggle-spin');
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    toggleBtn.textContent = autoRotate ? 'Pause Rotation' : 'Resume Rotation';
  });
}

draw();
