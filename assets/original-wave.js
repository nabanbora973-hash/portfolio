
/* ==========================================================
   "POWDER" — a bundle of strands that twists, breathes and
   splays into glowing tips.

   Plain 2D canvas. No Three.js, no models, no shaders.
   ~150 lines. Runs on a cheap Android at 60fps.
   ========================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('dust');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { document.documentElement.classList.add('no-js'); return; }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = 1;
  // Where the sculpture lives. On desktop it keeps to the right so the
  // headline stays readable; on phones it uses the full width behind a scrim.
  let SX = 0.10, SW = 0.74;

  function layout() {
    if (W > 760) { SX = 0.34; SW = 0.44; }
    else         { SX = 0.02; SW = 0.78; }
  }

  /* Fewer strands on small / low-power screens. */
  function quality() {
    const small = Math.min(window.innerWidth, window.innerHeight) < 620;
    const cores = navigator.hardwareConcurrency || 4;
    if (small || cores <= 4) return { N: 34, T: 46 };
    return { N: 56, T: 72 };
  }
  let Q = quality();

  function resize() {
    const r = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width  = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    Q = quality();
    layout();
    draw(now);
  }

  /* ---------- geometry ---------- */

  // One point on strand `i` at position `t` along its length.
  function pt(i, N, t, time) {
    const phase = (i / N) * Math.PI * 2;

    // Slower than before: a calm twist instead of a spin.
    const ang = phase + t * 4.3 + time * 0.14;

    // centre line: an S that drifts sideways, very gently
    const cx = W * SX + t * W * SW
             + Math.sin(t * Math.PI) * W * 0.035
             + Math.sin(time * 0.22) * W * 0.016;
    const cy = H * 0.50
             + Math.sin(t * Math.PI * 1.15 - 0.35) * H * 0.085
             + Math.cos(time * 0.26) * H * 0.020;

    // bundle thickness: thin at start, fat in the middle, splaying at the tip
    const bulge = Math.pow(Math.sin(t * Math.PI), 0.72);
    // little per-strand wobble: keeps the tips from lining up into beads
    const jit = ((i * 37) % 100) / 100;                 // 0…1, fixed per strand
    const splay = Math.pow(Math.max(0, (t - 0.58 - jit * 0.06) / 0.42), 2.5);
    const r = (12 + 96 * bulge) * (1 - splay * 0.60) + splay * H * (0.15 + jit * 0.11);

    const depth = Math.cos(ang);            // -1 back … +1 front
    const squash = 0.55 + 0.34 * Math.abs(depth);

    return {
      x: cx + Math.cos(ang) * r * 0.96,
      y: cy + Math.sin(ang) * r * squash,
      d: depth,
      s: splay
    };
  }

  let now = 0;

  function draw(time) {
    now = time;
    const t = reduce ? 0 : time * 0.001;

    ctx.clearRect(0, 0, W, H);

    const N = Q.N, T = Q.T;

    // Pre-compute every point once per frame.
    const P = new Array(N);
    for (let i = 0; i < N; i++) {
      const row = new Array(T);
      let dsum = 0;
      const endT = 0.86 + ((((i * 53) % 100) / 100) * 0.20); // 0.86 … 1.06
      for (let j = 0; j < T; j++) {
        const p = pt(i, N, Math.min(1, (j / (T - 1)) * endT), t);
        row[j] = p;
        dsum += p.d;
      }
      P[i] = { row, d: dsum / T };
    }

    // Back-to-front so strands overlap like a real bundle.
    const order = P.map((_, i) => i).sort((a, b) => P[a].d - P[b].d);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const i of order) {
      const row = P[i].row;
      const depth = P[i].d;

      // Fade + thin out the strands at the back.
      const front = (depth + 1) / 2;               // 0 back … 1 front
      const w = 0.85 + front * 1.15;
      const alpha = 0.20 + front * 0.55;

      // --- soft shadow pass (cheap fake depth) ---
      ctx.beginPath();
      for (let j = 0; j < T; j++) {
        const p = row[j];
        const x = p.x, y = p.y + 1.6 + front * 1.2;
        j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = `rgba(116,84,78,${(alpha * 0.32).toFixed(3)})`;
      ctx.lineWidth = w + 0.6;
      ctx.stroke();

      // --- body pass ---
      ctx.beginPath();
      for (let j = 0; j < T; j++) {
        const p = row[j];
        j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
      }
      // Back strands sit slightly peachy, front strands stay near-white.
      const rr = Math.round(246 + front * 9);
      const gg = Math.round(228 + front * 24);
      const bb = Math.round(216 + front * 33);
      ctx.strokeStyle = `rgba(${rr},${gg},${bb},${alpha.toFixed(3)})`;
      ctx.lineWidth = w;
      ctx.stroke();

      // --- glowing tip ---
      // Two warmth families so the tips aren't all one colour:
      // every third strand burns amber, the rest lean coral/rose.
      const tip = row[T - 1];
      if (tip.s > 0.06) {
        const amber = (i % 3 === 0);
        const mid   = amber ? '255,166,64' : '236,120,96';
        const deep  = amber ? '255,115,38' : '214,88,104';
        const rad = 3.5 + tip.s * 16;
        const g = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, rad);
        g.addColorStop(0,    'rgba(255,232,188,.98)');
        g.addColorStop(0.24, `rgba(${mid},.86)`);
        g.addColorStop(0.50, `rgba(${deep},.42)`);
        g.addColorStop(1,    `rgba(${deep},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, rad, 0, Math.PI * 2);
        ctx.fill();

        // bright core
        ctx.fillStyle = amber ? 'rgba(255,248,232,.96)' : 'rgba(255,240,236,.94)';
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 1.5 + tip.s * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ---------- loop ---------- */
  let raf = 0, running = true;

  function tick(t) {
    if (!running) return;
    draw(t);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (reduce) { draw(0); return; }
    running = true;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : start();
  });

  resize();
  start();
})();
