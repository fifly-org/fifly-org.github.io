window.addEventListener('error', (e) => {
  const el = document.getElementById('status');
  if (el) el.textContent = 'Error: ' + e.message;
});
// Mouse wheel zoom
window.addEventListener(
  'wheel',
  (e) => {
    if (e.target === canvas) {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.15 : -0.15;
      setZoom(zoom + step);
    }
  },
  { passive: false }
);

// Touch drag + two-finger pinch zoom (iPad)
function getTouchDistance(t1, t2) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

window.addEventListener(
  'touchstart',
  (e) => {
    if (e.target !== canvas) return;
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
    if (e.target !== canvas) return;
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
const zoomInBtn = document.getElementById('zoom-in');
const zoomOutBtn = document.getElementById('zoom-out');
const resetBtn = document.getElementById('reset-view');

if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    toggleBtn.textContent = autoRotate ? 'Pause Rotation' : 'Resume Rotation';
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
