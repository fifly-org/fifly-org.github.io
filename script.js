* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background: #030610;
  color: #f0f4f8;
  font-family: system-ui, -apple-system, sans-serif;
  overflow: hidden;
  touch-action: none;
}

#earth-canvas {
  display: block;
  width: 100vw;
  height: 100vh;
  cursor: grab;
}

#earth-canvas:active {
  cursor: grabbing;
}

#hud {
  position: fixed;
  top: 16px;
  left: 16px;
  max-width: 340px;
  z-index: 10;
  background: rgba(10, 18, 36, 0.82);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  padding: 14px 16px;
}

#hud h1 {
  font-size: 1.2rem;
  margin-bottom: 4px;
}

#hud p {
  font-size: 0.82rem;
  color: #a9b8d0;
  margin-bottom: 10px;
}

.planet-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.planet-btn {
  background: rgba(255, 255, 255, 0.08);
  color: #dbe6f7;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  padding: 5px 9px;
  font-size: 0.78rem;
  cursor: pointer;
}

.planet-btn:hover {
  background: rgba(255, 255, 255, 0.18);
}

.planet-btn.active {
  background: #1d6ef2;
  border-color: #4c8ff8;
  color: #fff;
  font-weight: 600;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.controls button {
  background: #1d6ef2;
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 7px 12px;
  font-size: 0.82rem;
  cursor: pointer;
}

.controls button:hover {
  background: #1558c7;
}

#reset-view {
  background: rgba(255, 255, 255, 0.14);
}

#reset-view:hover {
  background: rgba(255, 255, 255, 0.24);
}
