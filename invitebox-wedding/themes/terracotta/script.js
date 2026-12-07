/* ══════════════════════════════════════════════════════════════
   3. SINGLE GLOBAL MARIGOLD PETALS CANVAS
══════════════════════════════════════════════════════════════ */
(function initPetalsCanvas() {
  const canvas = document.getElementById('petals-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const particleRgb = getCssVar('--particle-rgb', '217, 119, 36');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const petals = Array.from({ length: 28 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.5 + Math.random() * 2.5,
    vy: 0.4 + Math.random() * 0.9,
    vx: (Math.random() - 0.5) * 0.5,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
    alpha: 0.25 + Math.random() * 0.45
  }));

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.angle) * 0.25;
      p.angle += p.spin;

      if (p.y > canvas.height + 10) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = `rgba(${particleRgb}, ${p.alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(animate);
  }
  animate();
})();

/* ══════════════════════════════════════════════════════════════
   4. SINGLE-SWIPE SCRATCH CARD (THEME-SYNCED BRUSHED COPPER FOIL)
══════════════════════════════════════════════════════════════ */
let scratchCardInitialized = false;

function initScratchCard() {
  if (scratchCardInitialized) return;
  const canvas = document.getElementById('scratch-canvas');
  const box = document.getElementById('scratch-box');
  if (!canvas || !box) return;
  scratchCardInitialized = true;

  const ctx = canvas.getContext('2d');
  let isDrawing = false;
  let revealed = false;

  const foilStart = getCssVar('--foil-start', '#a86446');
  const foilMid = getCssVar('--foil-mid', '#e6b295');
  const foilEnd = getCssVar('--foil-end', '#b87354');
  const foilText = getCssVar('--foil-text', '#2e130c');

  function setupFoil() {
    if (revealed) return;
    const rect = box.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = rect.width;
    canvas.height = rect.height;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, foilStart);
    grad.addColorStop(0.38, foilMid);
    grad.addColorStop(0.62, foilEnd);
    grad.addColorStop(1, foilStart);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle brushed copper-foil texture streaks
    ctx.strokeStyle = 'rgba(255, 245, 236, 0.16)';
    ctx.lineWidth = 1;
    for (let i = -canvas.height; i < canvas.width + canvas.height; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - canvas.height * 0.4, canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = foilText;
    ctx.font = `700 ${Math.round(canvas.width * 0.052)}px Cinzel, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ SCRATCH TO REVEAL ✦', canvas.width / 2, canvas.height / 2);
  }

  setupFoil();
  window.addEventListener('resize', setupFoil);

  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    return {
      x: pt.clientX - rect.left,
      y: pt.clientY - rect.top
    };
  }

  function scratch(e) {
    if (!isDrawing || revealed) return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, canvas.width * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  function evaluateScratch() {
    if (revealed || !canvas.width || !canvas.height) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    for (let i = 3; i < pixels.length; i += 16) {
      if (pixels[i] < 128) cleared++;
    }
    const ratio = cleared / (pixels.length / 16);
    if (ratio > 0.35) {
      revealed = true;
      box.classList.add('revealed');
      launchScratchConfetti(box);
      canvas.style.transition = 'opacity 0.6s ease';
      canvas.style.opacity = '0';
      setTimeout(() => { canvas.style.display = 'none'; }, 600);
    }
  }

  function launchScratchConfetti(targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    const confettiCanvas = document.createElement('canvas');
    confettiCanvas.style.position = 'fixed';
    confettiCanvas.style.inset = '0';
    confettiCanvas.style.width = '100%';
    confettiCanvas.style.height = '100%';
    confettiCanvas.style.pointerEvents = 'none';
    confettiCanvas.style.zIndex = '60';
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    document.body.appendChild(confettiCanvas);

    const cctx = confettiCanvas.getContext('2d');
    const rawColors = getCssVar('--confetti-colors', '#7a2e2e, #d97724, #f2a65a, #fdfaf6, #c88a6b');
    const colors = rawColors.split(',').map((c) => c.trim()).filter(Boolean);
    const count = 90;

    const pieces = Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 4 + Math.random() * 8.5;
      return {
        x: originX + (Math.random() - 0.5) * rect.width * 0.6,
        y: originY + (Math.random() - 0.5) * rect.height * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.22,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.08 + Math.random() * 0.12,
        isCircle: Math.random() < 0.25,
        alpha: 1
      };
    });

    const startTime = performance.now();
    const duration = 2600;

    function frame(now) {
      const elapsed = now - startTime;
      cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

      const fadeProgress = Math.max(0, (elapsed - 1600) / (duration - 1600));
      let alive = false;

      for (const p of pieces) {
        p.vy += 0.22; // gravity
        p.vx *= 0.985; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotSpeed;
        p.flip += p.flipSpeed;
        p.alpha = Math.max(0, 1 - fadeProgress);

        if (p.alpha > 0.01 && p.y < confettiCanvas.height + 30) {
          alive = true;
          cctx.save();
          cctx.globalAlpha = p.alpha;
          cctx.translate(p.x, p.y);
          cctx.rotate(p.rot);
          cctx.scale(1, Math.cos(p.flip));
          cctx.fillStyle = p.color;
          if (p.isCircle) {
            cctx.beginPath();
            cctx.arc(0, 0, p.w * 0.4, 0, Math.PI * 2);
            cctx.fill();
          } else {
            cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          cctx.restore();
        }
      }

      if (alive && elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        confettiCanvas.remove();
      }
    }

    requestAnimationFrame(frame);
  }

  canvas.addEventListener('mousedown', (e) => { isDrawing = true; scratch(e); });
  canvas.addEventListener('mousemove', scratch);
  window.addEventListener('mouseup', () => { if (isDrawing) { isDrawing = false; evaluateScratch(); } });

  canvas.addEventListener('touchstart', (e) => { isDrawing = true; scratch(e); }, { passive: false });
  canvas.addEventListener('touchmove', scratch, { passive: false });
  canvas.addEventListener('touchend', () => { isDrawing = false; evaluateScratch(); });
}

/* ══════════════════════════════════════════════════════════════
   5. AUTOPLAY + TOUCH & DRAG SWIPE CAROUSELS (EVENTS & GALLERY)
══════════════════════════════════════════════════════════════ */
