const cam = { yaw: 0, pitch: 0, vy: 0, vp: 0, dragging: false, lx: 0, ly: 0 };
const pan = { x: 0, y: 0, tx: 0, ty: 0 };
const zoom = { cur: 0.84, target: 0.84 };
const touchPoint = { x: 0, y: 0, active: 0, targetActive: 0 };

const pointers = new Map();
let pinchDist0 = 0;
let pinchZoom0 = 0.84;
let pinchMid0 = { x: 0, y: 0 };
let pan0 = { x: 0, y: 0 };
let lastTap = 0;
let paused = false;
let hidden = false;
let t = 0;
let last = performance.now();
let rafId = null;

function resetView() {
  cam.yaw = 0;
  cam.pitch = 0;
  cam.vy = 0;
  cam.vp = 0;
  pan.tx = 0;
  pan.ty = 0;
  zoom.target = 0.84;
}

function updateTouchCoords(clientX, clientY) {
  const asp = innerWidth / innerHeight;
  touchPoint.x = ((clientX / innerWidth) * 2 - 1) * asp;
  touchPoint.y = -((clientY / innerHeight) * 2 - 1);
}

function initControls(canvas, onResume) {
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    updateTouchCoords(e.clientX, e.clientY);
    touchPoint.targetActive = 1.0;

    if (pointers.size === 1) {
      const now = performance.now();
      if (now - lastTap < 280) {
        if (zoom.target > 1.4) {
          resetView();
        } else {
          zoom.target = 2.15;
          pan.tx = 0;
          pan.ty = -0.15;
        }
        lastTap = 0;
        return;
      }
      lastTap = now;
      cam.dragging = true;
      cam.lx = e.clientX;
      cam.ly = e.clientY;
      cam.vy = 0;
      cam.vp = 0;
    } else if (pointers.size === 2) {
      cam.dragging = false;
      const [p1, p2] = [...pointers.values()];
      pinchDist0 = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      pinchZoom0 = zoom.target;
      pinchMid0 = { x: (p1.x + p2.x) * 0.5, y: (p1.y + p2.y) * 0.5 };
      pan0 = { x: pan.tx, y: pan.ty };
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    updateTouchCoords(e.clientX, e.clientY);
    touchPoint.targetActive = 1.0;

    if (pointers.size === 1 && cam.dragging) {
      const dx = e.clientX - cam.lx;
      const dy = e.clientY - cam.ly;
      const scale = 3.2 / Math.min(innerWidth, innerHeight);
      cam.vy = dx * scale;
      cam.vp = dy * scale * 0.75;
      cam.yaw += cam.vy;
      cam.pitch = clamp(cam.pitch + cam.vp, -1.15, 1.15);
      cam.lx = e.clientX;
      cam.ly = e.clientY;
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      zoom.target = clamp(pinchZoom0 * (dist / pinchDist0), 0.45, 4.20);
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      const panScale = 2.2 / (Math.min(innerWidth, innerHeight) * zoom.cur);
      pan.tx = clamp(pan0.x + (midX - pinchMid0.x) * panScale, -1.5, 1.5);
      pan.ty = clamp(pan0.y - (midY - pinchMid0.y) * panScale, -1.5, 1.5);
    }
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const [rem] = [...pointers.values()];
      cam.dragging = true;
      cam.lx = rem.x;
      cam.ly = rem.y;
    } else if (pointers.size === 0) {
      cam.dragging = false;
      touchPoint.targetActive = 0.0;
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  addEventListener('wheel', e => {
    e.preventDefault();
    zoom.target = clamp(zoom.target * Math.exp(-e.deltaY * 0.0014), 0.45, 4.20);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.key === ' ') {
      paused = !paused;
      e.preventDefault();
    } else if (e.key === 'r' || e.key === 'R') {
      resetView();
    }
  });

  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      last = performance.now();
      onResume();
    }
  });
}