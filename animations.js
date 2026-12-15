/* ============================================================
   CV. AKB — animations.js
   Lightweight scroll-responsive hero animation.

   Concept: Stylized Indonesian archipelago — animated route arcs
   connecting island nodes, with small ships traveling along
   the routes. Subtle, professional, never distracting.

   Strategy:
     1. If WebGPU is available AND a WebGPURenderer exists on the
        THREE namespace, attempt to use it.
     2. Otherwise fall back to WebGL via THREE.WebGLRenderer.
     3. If WebGL is also unavailable (no THREE or no GL context),
        render a Canvas 2D fallback animation.
     4. If even Canvas 2D is unavailable, do nothing — the hero
        section already has a CSS background image fallback.

   Respects:
     - prefers-reduced-motion
     - canvas visibility (pause when offscreen via IntersectionObserver)
     - small device pixel ratio cap (max 2) for performance
   ============================================================ */

(function (global) {
  'use strict';

  const REDUCED_MOTION = global.matchMedia &&
    global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Public API entry point
  global.AKBAnimations = { init: init };

  function init() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    // Hard opt-out for reduced motion: show static fallback, no JS animation.
    if (REDUCED_MOTION) {
      showStaticFallback(canvas);
      return;
    }

    // Try Three.js path
    if (global.THREE) {
      try {
        if (tryWebGPU(canvas)) return;
        if (tryWebGL(canvas)) return;
      } catch (e) {
        console.warn('[CV.AKB animation] Three.js path failed:', e);
      }
    }
    // Final fallback: Canvas 2D
    try {
      tryCanvas2D(canvas);
    } catch (e) {
      console.warn('[CV.AKB animation] Canvas 2D failed:', e);
      showStaticFallback(canvas);
    }
  }

  /* ---------- shared scene data: Indonesian archipelago nodes ---------- */
  // Normalized 0..1 coordinates. We scale to canvas size at runtime.
  const ISLANDS = [
    { id: 'sumatra',  x: 0.14, y: 0.45, name: 'Sumatra' },
    { id: 'java',     x: 0.32, y: 0.62, name: 'Java' },
    { id: 'kalimantan', x: 0.50, y: 0.40, name: 'Kalimantan' },
    { id: 'sulawesi', x: 0.70, y: 0.32, name: 'Sulawesi' },
    { id: 'bali',     x: 0.45, y: 0.70, name: 'Bali' },
    { id: 'maluku',   x: 0.82, y: 0.50, name: 'Maluku' },
    { id: 'papua',    x: 0.93, y: 0.58, name: 'Papua' }
  ];

  // Pairs of island indices that have a shipping route between them.
  const ROUTES = [
    [0, 1], [1, 2], [2, 3], [1, 4], [3, 5], [5, 6], [4, 5], [2, 4]
  ];

  /* ============================================================
     WebGPU path — uses THREE.WebGPURenderer if available.
     We deliberately keep the scene IDENTICAL to the WebGL path;
     only the renderer differs.
     ============================================================ */
  function tryWebGPU(canvas) {
    if (!navigator.gpu) return false;
    if (!THREE.WebGPURenderer) return false; // older Three.js builds
    // Construct renderer; if it throws, fall back.
    let renderer;
    try {
      renderer = new THREE.WebGPURenderer({ canvas: canvas, antialias: true, alpha: true });
    } catch (e) {
      return false;
    }
    // The WebGPU renderer in Three.js returns a promise from .init()
    let initialised = false;
    Promise.resolve(renderer.init && renderer.init()).then(function () {
      initialised = true;
    }).catch(function () {
      // fall back to WebGL on init failure
      console.info('[CV.AKB animation] WebGPU init failed; falling back to WebGL.');
      try { renderer.dispose && renderer.dispose(); } catch (e) {}
      if (!tryWebGL(canvas)) tryCanvas2D(canvas);
    });
    // Optimistically start the Three.js scene; if WebGPU isn't actually
    // ready yet the first frames will simply not render. We add a timeout
    // to detect this and fall back.
    let fellBack = false;
    setTimeout(function () {
      if (!initialised && !fellBack) {
        fellBack = true;
        try { renderer.dispose && renderer.dispose(); } catch (e) {}
        console.info('[CV.AKB animation] WebGPU init timed out; falling back to WebGL.');
        if (!tryWebGL(canvas)) tryCanvas2D(canvas);
      }
    }, 1500);
    if (fellBack) return false;
    startThreeScene(canvas, renderer, 'webgpu');
    return true;
  }

  /* ============================================================
     WebGL path — uses THREE.WebGLRenderer
     ============================================================ */
  function tryWebGL(canvas) {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power'
      });
    } catch (e) {
      return false;
    }
    if (!renderer || !renderer.getContext) {
      try { renderer && renderer.dispose && renderer.dispose(); } catch (e) {}
      return false;
    }
    try {
      // Verify context is actually alive
      const gl = renderer.getContext();
      if (!gl) return false;
      if (gl.isContextLost && gl.isContextLost()) return false;
    } catch (e) {
      return false;
    }
    startThreeScene(canvas, renderer, 'webgl');
    return true;
  }

  function startThreeScene(canvas, renderer, mode) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 6);

    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);

    const group = new THREE.Group();
    scene.add(group);

    // Map normalized 0..1 coordinates into -3..3 horizontal, -2..2 vertical
    function toScene(p) {
      return {
        x: (p.x - 0.5) * 6,
        y: -(p.y - 0.5) * 4
      };
    }

    // ----- Island nodes (small glowing dots) -----
    const islandMeshes = [];
    const islandGeom = new THREE.CircleGeometry(0.06, 24);
    ISLANDS.forEach(function (isl) {
      const pos = toScene(isl);
      // Outer glow
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xD87355,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide
      });
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), glowMat);
      glow.position.set(pos.x, pos.y, 0);
      group.add(glow);
      // Core
      const mat = new THREE.MeshBasicMaterial({
        color: 0xE89578,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide
      });
      const dot = new THREE.Mesh(islandGeom, mat);
      dot.position.set(pos.x, pos.y, 0.1);
      group.add(dot);
      islandMeshes.push({ dot: dot, glow: glow, base: pos });
    });

    // ----- Route arcs (curved lines between islands) -----
    const routeObjects = [];
    ROUTES.forEach(function (pair) {
      const a = toScene(ISLANDS[pair[0]]);
      const b = toScene(ISLANDS[pair[1]]);
      // Build a quadratic bezier curve with a slight upward bulge
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const nx = -dy / len;
      const ny = dx / len;
      const bulge = Math.min(1.2, len * 0.35);
      const ctrl = { x: mx + nx * bulge, y: my + ny * bulge };
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, a.y, 0.05),
        new THREE.Vector3(ctrl.x, ctrl.y, 0.05),
        new THREE.Vector3(b.x, b.y, 0.05)
      );
      const points = curve.getPoints(48);
      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({
        color: 0x8B865C,
        transparent: true,
        opacity: 0.35
      });
      const line = new THREE.Line(geom, mat);
      group.add(line);
      routeObjects.push({ curve: curve, line: line });
    });

    // ----- Ship sprites traveling along routes -----
    const ships = [];
    const shipGeom = new THREE.CircleGeometry(0.04, 12);
    ROUTES.forEach(function (pair, idx) {
      const a = toScene(ISLANDS[pair[0]]);
      const b = toScene(ISLANDS[pair[1]]);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const nx = -dy / len;
      const ny = dx / len;
      const bulge = Math.min(1.2, len * 0.35);
      const ctrl = { x: mx + nx * bulge, y: my + ny * bulge };
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, a.y, 0.15),
        new THREE.Vector3(ctrl.x, ctrl.y, 0.15),
        new THREE.Vector3(b.x, b.y, 0.15)
      );
      const mat = new THREE.MeshBasicMaterial({
        color: 0xF5F2EC,
        transparent: true,
        opacity: 0.9
      });
      const mesh = new THREE.Mesh(shipGeom, mat);
      group.add(mesh);
      // Trail (small line behind the ship)
      const trailGeom = new THREE.BufferGeometry();
      trailGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3 * 8), 3));
      const trailMat = new THREE.LineBasicMaterial({
        color: 0xD87355,
        transparent: true,
        opacity: 0.5
      });
      const trail = new THREE.Line(trailGeom, trailMat);
      group.add(trail);
      ships.push({
        mesh: mesh,
        curve: curve,
        trail: trail,
        trailPositions: new Float32Array(2 * 3 * 8),
        t: Math.random(),
        speed: 0.04 + Math.random() * 0.05,
        dir: Math.random() < 0.5 ? 1 : -1
      });
    });

    // ----- Background particles (floating motes) -----
    const particleCount = 60;
    const particleGeom = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3]     = (Math.random() - 0.5) * 8;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x8B865C,
      size: 0.025,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true
    });
    const particles = new THREE.Points(particleGeom, particleMat);
    group.add(particles);

    // Subtle initial rotation for visual interest
    group.rotation.x = -0.08;

    // ----- Resize handling -----
    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    global.addEventListener('resize', resize);

    // ----- Visibility: pause when offscreen -----
    let visible = true;
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { visible = e.isIntersecting; });
      }, { threshold: 0.05 });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      visible = !document.hidden && (canvas.getBoundingClientRect().bottom > 0);
    });

    // ----- Animation loop -----
    const clock = new THREE.Clock();
    let raf = null;
    function tick() {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;

      // Pulse islands
      islandMeshes.forEach(function (item, i) {
        const pulse = 0.85 + Math.sin(t * 1.4 + i * 0.7) * 0.15;
        item.dot.scale.setScalar(pulse);
        item.glow.material.opacity = 0.12 + Math.sin(t * 1.4 + i * 0.7) * 0.08;
      });

      // Move ships along their curves
      ships.forEach(function (s) {
        s.t += s.speed * s.dir * dt;
        if (s.t > 1) { s.t = 0; }
        if (s.t < 0) { s.t = 1; }
        const p = s.curve.getPoint(s.t);
        s.mesh.position.copy(p);
        // Update trail (last N positions)
        // Shift trail positions backwards
        for (let i = s.trailPositions.length - 6; i >= 0; i -= 3) {
          s.trailPositions[i + 3] = s.trailPositions[i];
          s.trailPositions[i + 4] = s.trailPositions[i + 1];
          s.trailPositions[i + 5] = s.trailPositions[i + 2];
        }
        s.trailPositions[0] = p.x;
        s.trailPositions[1] = p.y;
        s.trailPositions[2] = p.z;
        s.trail.geometry.attributes.position.needsUpdate = true;
      });

      // Drift particles slowly
      const positions = particles.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += dt * 0.05 * Math.sin(t * 0.3 + i);
        if (positions[i + 1] > 2.5) positions[i + 1] = -2.5;
        if (positions[i + 1] < -2.5) positions[i + 1] = 2.5;
      }
      particles.geometry.attributes.position.needsUpdate = true;

      // Gentle parallax rotation
      group.rotation.y = Math.sin(t * 0.15) * 0.05;
      group.rotation.x = -0.08 + Math.sin(t * 0.1) * 0.02;

      try {
        if (mode === 'webgpu' && renderer.renderAsync) {
          renderer.renderAsync(scene, camera);
        } else {
          renderer.render(scene, camera);
        }
      } catch (e) {
        cancelAnimationFrame(raf);
        console.warn('[CV.AKB animation] Render error, falling back:', e);
        try { renderer.dispose && renderer.dispose(); } catch (x) {}
        tryCanvas2D(canvas);
      }
    }
    tick();
  }

  /* ============================================================
     Canvas 2D fallback — same visual concept, simpler rendering.
     ============================================================ */
  function tryCanvas2D(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    let w = 0, h = 0, dpr = Math.min(global.devicePixelRatio || 1, 2);
    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener('resize', resize);

    // Ship state
    const ships = ROUTES.map(function (pair, i) {
      return {
        from: ISLANDS[pair[0]],
        to: ISLANDS[pair[1]],
        t: Math.random(),
        speed: 0.0015 + Math.random() * 0.0015,
        dir: Math.random() < 0.5 ? 1 : -1
      };
    });

    // Particles
    const particles = [];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.5 + Math.random() * 1.2,
        a: 0.1 + Math.random() * 0.3,
        vy: -0.0002 - Math.random() * 0.0003
      });
    }

    let visible = true;
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { visible = e.isIntersecting; });
      }, { threshold: 0.05 });
      io.observe(canvas);
    }

    function bezier(a, b, t) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const bulge = Math.min(0.18, len * 0.35);
      const ctrl = { x: mx + nx * bulge, y: my + ny * bulge };
      const u = 1 - t;
      return {
        x: u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * ctrl.y + t * t * b.y,
        ctrl: ctrl
      };
    }

    let last = performance.now();
    function draw(now) {
      requestAnimationFrame(draw);
      if (!visible) return;
      const dt = Math.min(now - last, 50);
      last = now;
      ctx.clearRect(0, 0, w, h);

      // Particles
      ctx.fillStyle = 'rgba(139, 134, 92, 0.4)';
      particles.forEach(function (p) {
        p.y += p.vy * dt;
        if (p.y < 0) { p.y = 1; p.x = Math.random(); }
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Routes
      ROUTES.forEach(function (pair) {
        const a = { x: ISLANDS[pair[0]].x * w, y: ISLANDS[pair[1]].y * 0 + ISLANDS[pair[0]].y * h };
        const b = { x: ISLANDS[pair[1]].x * w, y: ISLANDS[pair[1]].y * h };
        const aN = { x: ISLANDS[pair[0]].x, y: ISLANDS[pair[0]].y };
        const bN = { x: ISLANDS[pair[1]].x, y: ISLANDS[pair[1]].y };
        const c = bezier(aN, bN, 0.5);
        const cx = c.ctrl.x * w;
        const cy = c.ctrl.y * h;
        ctx.strokeStyle = 'rgba(139, 134, 92, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(cx, cy, b.x, b.y);
        ctx.stroke();
      });

      // Ships
      ships.forEach(function (s) {
        s.t += s.speed * s.dir * dt;
        if (s.t > 1) s.t = 0;
        if (s.t < 0) s.t = 1;
        const p = bezier(s.from, s.to, s.t);
        const px = p.x * w;
        const py = p.y * h;
        // Glow
        const grad = ctx.createRadialGradient(px, py, 0, px, py, 14);
        grad.addColorStop(0, 'rgba(216, 115, 85, 0.6)');
        grad.addColorStop(1, 'rgba(216, 115, 85, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
        // Core
        ctx.fillStyle = 'rgba(245, 242, 236, 0.95)';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Islands
      ISLANDS.forEach(function (isl, i) {
        const x = isl.x * w;
        const y = isl.y * h;
        const pulse = 4 + Math.sin(now * 0.002 + i) * 1.2;
        // Glow
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 22);
        grad.addColorStop(0, 'rgba(216, 115, 85, 0.45)');
        grad.addColorStop(1, 'rgba(216, 115, 85, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
        // Core
        ctx.fillStyle = '#E89578';
        ctx.beginPath();
        ctx.arc(x, y, pulse, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    requestAnimationFrame(draw);
    return true;
  }

  function showStaticFallback(canvas) {
    // The hero already has a CSS background image; nothing else to do.
    canvas.style.display = 'none';
  }

  // Auto-init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(typeof window !== 'undefined' ? window : this);
