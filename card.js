/* ============================================================
   card.js — Recipient's pop-the-balloon experience
   ============================================================ */

(function () {
  'use strict';

  const BALLOON_COLORS   = ['🎈', '🎀', '🌸', '💕', '🎊', '🌺', '💖', '🌷'];
  const BALLOON_BG       = [
    'linear-gradient(145deg, #FADADD, #FFF0F2)',
    'linear-gradient(145deg, #FFD6E7, #FFF5F9)',
    'linear-gradient(145deg, #FFE0EC, #FDEEE9)',
    'linear-gradient(145deg, #FADADD, #FFE8ED)',
    'linear-gradient(145deg, #F9D0D6, #FDEEE9)',
    'linear-gradient(145deg, #FFD1DC, #FFF5F9)',
    'linear-gradient(145deg, #FADADD, #FFF0F2)',
    'linear-gradient(145deg, #FFE0EC, #FDEEE9)',
  ];

  const wrapper      = document.getElementById('cardViewWrapper');
  const confettiCanvas = document.getElementById('confettiCanvas');
  const burstContainer = document.getElementById('burstContainer');
  const ctx          = confettiCanvas.getContext('2d');

  let cardData       = null;
  let poppedCount    = 0;
  let confettiPieces = [];
  let confettiActive = false;
  let animFrame      = null;

  /* ─────────────────────────────────────────
     LOAD DATA
  ───────────────────────────────────────── */
  function loadCardData() {
    // 1. Try URL hash (e.g. card.html#<key>)
    const hash = window.location.hash.slice(1);
    if (hash) {
      try {
        const stored = localStorage.getItem('card_' + hash);
        if (stored) return JSON.parse(stored);
      } catch (e) {}
    }

    // 2. Try URL search param ?id=<key>
    const params = new URLSearchParams(window.location.search);
    const id     = params.get('id');
    if (id) {
      try {
        const stored = localStorage.getItem('card_' + id);
        if (stored) return JSON.parse(stored);
      } catch (e) {}
    }

    return null;
  }

  /* ─────────────────────────────────────────
     RENDER
  ───────────────────────────────────────── */
  function render() {
    cardData = loadCardData();

    if (!cardData) {
      wrapper.innerHTML = `
        <div class="error-state">
          <div style="font-size:4rem;margin-bottom:1rem;">🎈</div>
          <h2>No card found here!</h2>
          <p>The link may have expired or is incorrect.<br>Ask the sender to re-share the link.</p>
          <a href="index.html">💕 Create Your Own Card</a>
        </div>
      `;
      return;
    }

    const total = cardData.balloons.length;

    wrapper.innerHTML = `
      <div class="card-hero">
        <div class="card-hero-badge">🎀 Mother's Day Surprise</div>
        <div class="card-hero-name">For <em>${escHtml(cardData.herName)}</em></div>
        <div class="card-hero-from">— With love from ${escHtml(cardData.fromName)} —</div>
        <div class="card-instruction">🎈 Tap a balloon to pop it!</div>
      </div>

      <div class="pop-progress">
        <span id="poppedCountEl">0</span> of ${total} balloons popped
      </div>
      <div class="pop-progress-bar">
        <div class="pop-progress-fill" id="progressFill"></div>
      </div>

      <div class="balloons-grid" id="balloonsGrid"></div>

      ${cardData.finalMessage ? `
      <div class="final-note-section" id="finalNoteSection">
        <div class="final-note-label">💌 A letter for you</div>
        <div class="final-note-title">My dearest ${escHtml(cardData.herName)},</div>
        <div class="final-note-text">${escHtml(cardData.finalMessage)}</div>
        <div class="final-from">— ${escHtml(cardData.fromName)} 💕</div>
      </div>
      ` : ''}
    `;

    const grid = document.getElementById('balloonsGrid');
    cardData.balloons.forEach((b, i) => {
      const el = makeBalloonEl(b, i);
      grid.appendChild(el);
    });

    // show note only after all popped (if it exists)
    if (!cardData.finalMessage) {
      // nothing
    }
  }

  /* ─────────────────────────────────────────
     BALLOON ELEMENT
  ───────────────────────────────────────── */
  function makeBalloonEl(balloon, index) {
    const emoji = BALLOON_COLORS[index % BALLOON_COLORS.length];
    const bg    = BALLOON_BG[index % BALLOON_BG.length];

    const wrapper = document.createElement('div');
    wrapper.className = 'balloon-wrapper';
    wrapper.dataset.index = index;

    wrapper.innerHTML = `
      <!-- un-popped pod -->
      <div class="balloon-pod" id="pod-${index}" style="background:${bg};">
        <div class="balloon-emoji-big">${emoji}</div>
        <div class="balloon-string"></div>
        <div class="balloon-pod-num">Balloon ${index + 1}</div>
        <div class="tap-hint">Tap ✦</div>
      </div>

      <!-- revealed card -->
      <div class="revealed-card" id="revealed-${index}">
        ${balloon.photo
          ? `<img class="revealed-photo" src="${balloon.photo}" alt="Memory ${index + 1}" loading="lazy" />`
          : `<div class="revealed-photo-placeholder">${emoji}</div>`
        }
        <div class="revealed-body">
          <div class="revealed-balloon-num">${emoji} Balloon ${index + 1}</div>
          <div class="revealed-message">${escHtml(balloon.message) || '💕'}</div>
        </div>
      </div>
    `;

    const pod = wrapper.querySelector(`#pod-${index}`);
    pod.addEventListener('click', () => popBalloon(index, pod, wrapper));

    return wrapper;
  }

  /* ─────────────────────────────────────────
     POP BALLOON
  ───────────────────────────────────────── */
  function popBalloon(index, podEl, wrapperEl) {
    if (podEl.classList.contains('popped')) return;

    const rect = podEl.getBoundingClientRect();
    const cx   = rect.left + rect.width  / 2;
    const cy   = rect.top  + rect.height / 2;

    // mark as popped
    podEl.classList.add('popped');

    // burst particles
    spawnBurst(cx, cy, BALLOON_COLORS[index % BALLOON_COLORS.length]);

    // after pop animation, show revealed card
    setTimeout(() => {
      podEl.style.display = 'none';
      const revealed = wrapperEl.querySelector(`#revealed-${index}`);
      revealed.classList.add('show');

      poppedCount++;
      updateProgress();

      // small confetti burst
      launchConfetti(20);
    }, 380);
  }

  /* ─────────────────────────────────────────
     PROGRESS
  ───────────────────────────────────────── */
  function updateProgress() {
    const total = cardData.balloons.length;
    const pct   = (poppedCount / total) * 100;

    const fill  = document.getElementById('progressFill');
    const label = document.getElementById('poppedCountEl');
    if (fill)  fill.style.width  = pct + '%';
    if (label) label.textContent = poppedCount;

    if (poppedCount === total) {
      // all popped! big confetti
      launchConfetti(120);
      setTimeout(() => launchConfetti(80), 800);

      // show final note
      const note = document.getElementById('finalNoteSection');
      if (note) {
        note.classList.add('show');
        setTimeout(() => note.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
      }

      showCompletionToast();
    }
  }

  function showCompletionToast() {
    let toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = '🎉 You popped all the balloons! Happy Mother\'s Day! 💕';
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 5000);
    });
  }

  /* ─────────────────────────────────────────
     BURST PARTICLES
  ───────────────────────────────────────── */
  function spawnBurst(cx, cy, emoji) {
    const particleEmojis = ['✨', '💥', '🌸', '💕', '⭐', '🎊'];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const el    = document.createElement('div');
      el.className = 'burst-particle';
      const angle  = (i / count) * 2 * Math.PI;
      const dist   = 60 + Math.random() * 80;
      const dx     = Math.cos(angle) * dist;
      const dy     = Math.sin(angle) * dist;
      el.style.cssText = `
        left: ${cx}px;
        top:  ${cy}px;
        --dx: ${dx}px;
        --dy: ${dy}px;
        animation-duration: ${0.6 + Math.random() * 0.4}s;
      `;
      el.textContent = i === 0 ? emoji : particleEmojis[i % particleEmojis.length];
      burstContainer.appendChild(el);
      setTimeout(() => el.remove(), 1200);
    }
  }

  /* ─────────────────────────────────────────
     CONFETTI
  ───────────────────────────────────────── */
  function resizeConfetti() {
    confettiCanvas.width  = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  window.addEventListener('resize', resizeConfetti);
  resizeConfetti();

  const CONFETTI_COLORS = [
    '#FF6B9D','#FF9EC5','#C44569','#F8A5C2',
    '#FFD700','#FF8C94','#A8E6CF','#88D8B0'
  ];

  function launchConfetti(count) {
    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x:      Math.random() * confettiCanvas.width,
        y:      -20,
        vx:     (Math.random() - 0.5) * 4,
        vy:     2 + Math.random() * 4,
        color:  CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size:   6 + Math.random() * 6,
        rot:    Math.random() * 360,
        rotV:   (Math.random() - 0.5) * 8,
        life:   1,
      });
    }
    if (!confettiActive) {
      confettiActive = true;
      animateConfetti();
    }
  }

  function animateConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiPieces = confettiPieces.filter(p => {
      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.rotV;
      p.vy  += 0.08; // gravity
      p.life -= 0.008;

      if (p.y > confettiCanvas.height + 20 || p.life <= 0) return false;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
      return true;
    });

    if (confettiPieces.length > 0) {
      animFrame = requestAnimationFrame(animateConfetti);
    } else {
      confettiActive = false;
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  /* ─────────────────────────────────────────
     HTML ESCAPE
  ───────────────────────────────────────── */
  function escHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ─────────────────────────────────────────
     INIT
  ───────────────────────────────────────── */
  render();

})();
