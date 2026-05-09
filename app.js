/* ============================================================
   app.js — Mother's Day Surprise Card Generator
   ============================================================ */

(function () {
  'use strict';

  /* ── State ── */
  let balloons = [];
  let balloonIdCounter = 0;

  /* ── DOM refs ── */
  const balloonsContainer = document.getElementById('balloonsContainer');
  const addBalloonBtn     = document.getElementById('addBalloonBtn');
  const charCountEl       = document.getElementById('charCount');
  const finalMessageEl    = document.getElementById('finalMessage');
  const previewBtn        = document.getElementById('previewBtn');
  const generateBtn       = document.getElementById('generateBtn');
  const cardForm          = document.getElementById('cardForm');
  const previewModal      = document.getElementById('previewModal');
  const closeModalBtn     = document.getElementById('closeModal');
  const previewContent    = document.getElementById('previewContent');
  const toastEl           = document.getElementById('toast');

  /* ─────────────────────────────────────────
     BALLOON CARD TEMPLATE
  ───────────────────────────────────────── */
  const BALLOON_COLORS = ['🎈', '🎀', '🌸', '💕', '🎊', '🌺', '💖', '🌷'];

  function createBalloonCard(id) {
    const idx     = balloons.length % BALLOON_COLORS.length;
    const emoji   = BALLOON_COLORS[idx];
    const wrapper = document.createElement('div');
    wrapper.className  = 'balloon-card';
    wrapper.dataset.id = id;
    wrapper.innerHTML  = `
      <div class="balloon-header">
        <span class="balloon-label">${emoji} Balloon ${balloons.length + 1}</span>
        <button type="button" class="balloon-remove" data-remove="${id}" aria-label="Remove balloon">✕ Remove</button>
      </div>

      <div class="photo-upload-area" id="uploadArea-${id}">
        <input type="file" accept="image/*" id="photo-${id}" data-balloon="${id}" aria-label="Upload photo for balloon ${balloons.length + 1}" />
        <div class="photo-upload-placeholder" id="placeholder-${id}">
          <span class="upload-icon">📷</span>
          <p>Tap to add a photo</p>
          <span>JPG · PNG · WEBP</span>
        </div>
        <img class="photo-preview-img" id="preview-img-${id}" src="" alt="Preview" />
      </div>

      <label for="msg-${id}" class="form-group" style="display:block;">
        <span style="display:block;font-size:.78rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--rose-deep);margin-bottom:.5rem;">Caption / Message</span>
        <textarea class="balloon-textarea" id="msg-${id}" data-balloon="${id}" placeholder="e.g. I love your cooking, Mom 🍛" rows="3" maxlength="250"></textarea>
      </label>
    `;

    /* Photo preview handler */
    const fileInput   = wrapper.querySelector(`#photo-${id}`);
    const previewImg  = wrapper.querySelector(`#preview-img-${id}`);
    const placeholder = wrapper.querySelector(`#placeholder-${id}`);

    fileInput.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src     = e.target.result;
        previewImg.style.display  = 'block';
        placeholder.style.display = 'none';
        const b = balloons.find(b => b.id === id);
        if (b) b.photo = e.target.result;
      };
      reader.readAsDataURL(file);
    });

    /* Message handler */
    const textarea = wrapper.querySelector(`#msg-${id}`);
    textarea.addEventListener('input', function () {
      const b = balloons.find(b => b.id === id);
      if (b) b.message = this.value;
    });

    /* Remove handler */
    const removeBtn = wrapper.querySelector(`[data-remove="${id}"]`);
    removeBtn.addEventListener('click', () => removeBalloon(id));

    return wrapper;
  }

  function addBalloon() {
    const id = ++balloonIdCounter;
    balloons.push({ id, photo: null, message: '' });
    const el = createBalloonCard(id);
    balloonsContainer.appendChild(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    updateBalloonLabels();
  }

  function removeBalloon(id) {
    if (balloons.length <= 1) {
      showToast('⚠️ Add at least one balloon!');
      return;
    }
    balloons = balloons.filter(b => b.id !== id);
    const el = balloonsContainer.querySelector(`[data-id="${id}"]`);
    if (el) {
      el.style.transition = 'opacity .25s, transform .25s';
      el.style.opacity    = '0';
      el.style.transform  = 'scale(0.95)';
      setTimeout(() => el.remove(), 260);
    }
    updateBalloonLabels();
  }

  function updateBalloonLabels() {
    const cards = balloonsContainer.querySelectorAll('.balloon-card');
    cards.forEach((card, i) => {
      const label = card.querySelector('.balloon-label');
      if (label) {
        const emoji = BALLOON_COLORS[i % BALLOON_COLORS.length];
        label.textContent = `${emoji} Balloon ${i + 1}`;
      }
    });
  }

  /* ─────────────────────────────────────────
     CHAR COUNTER
  ───────────────────────────────────────── */
  finalMessageEl.addEventListener('input', function () {
    charCountEl.textContent = this.value.length;
  });

  /* ─────────────────────────────────────────
     PREVIEW LOGIC
  ───────────────────────────────────────── */
  function buildPreviewHTML() {
    const herName  = (document.getElementById('herName').value  || 'Mom').trim();
    const fromName = (document.getElementById('yourName').value || 'Your child').trim();
    const note     = finalMessageEl.value.trim();

    let balloonsHTML = '';
    balloons.forEach((b, i) => {
      const emoji = BALLOON_COLORS[i % BALLOON_COLORS.length];
      balloonsHTML += `
        <div class="preview-balloon-item" title="${b.message || 'A surprise!'}">
          <span class="balloon-emoji">${emoji}</span>
          <p>${b.message ? b.message.substring(0, 30) + (b.message.length > 30 ? '…' : '') : 'Tap to reveal!'}</p>
        </div>
      `;
    });

    const noteHTML = note ? `
      <p class="preview-note-title">💌 A letter for you</p>
      <div class="preview-note-text">${note.replace(/\n/g, '<br />')}</div>
    ` : '';

    return `
      <div style="text-align:center;font-size:2rem;margin-bottom:1rem;">🌸💕🌸</div>
      <p class="preview-hero-name">For ${herName}</p>
      <p class="preview-from">— With love from ${fromName} —</p>
      <div class="preview-balloons">${balloonsHTML}</div>
      ${noteHTML}
      <p style="text-align:center;font-size:0.82rem;color:var(--rose-mid);margin-top:1.75rem;font-family:'Inter',sans-serif;font-weight:600;">
        🎉 This is how your card will look — click "Create Her Surprise Card" to get the shareable link! 💕
      </p>
    `;
  }

  function openPreview() {
    previewContent.innerHTML = buildPreviewHTML();
    previewModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closePreview() {
    previewModal.hidden = true;
    document.body.style.overflow = '';
  }

  /* ─────────────────────────────────────────
     SAVE CARD & GENERATE SHARE LINK
  ───────────────────────────────────────── */
  function generateUniqueKey() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function saveCardAndGetLink(herName, fromName) {
    const cardData = {
      herName,
      fromName,
      finalMessage: finalMessageEl.value.trim(),
      balloons: balloons.map(b => ({
        photo:   b.photo   || null,
        message: b.message || '',
      })),
      createdAt: Date.now(),
    };

    const key = generateUniqueKey();
    try {
      localStorage.setItem('card_' + key, JSON.stringify(cardData));
    } catch (e) {
      // localStorage full (likely due to large base64 images) — warn user
      showToast('⚠️ Photos are too large. Try smaller images.');
      return null;
    }

    // Build absolute URL to card.html with ?id=key
    const base = window.location.href.replace(/\/[^\/]*$/, '/');
    return `${base}card.html?id=${key}`;
  }

  /* ─────────────────────────────────────────
     SHOW SHARE MODAL
  ───────────────────────────────────────── */
  function showShareModal(link) {
    previewContent.innerHTML = `
      <div style="text-align:center;padding:1rem 0 1.5rem;">
        <div style="font-size:3rem;margin-bottom:1rem;">🎀</div>
        <p style="font-family:'Playfair Display',serif;font-size:1.5rem;color:var(--rose-deep);margin-bottom:0.5rem;font-style:italic;">
          Her surprise is ready!
        </p>
        <p style="font-size:0.88rem;color:var(--brown-mid);margin-bottom:1.75rem;line-height:1.7;">
          Share the link below with her — she taps to open it<br>and pops every balloon to discover your love. 💕
        </p>

        <div id="shareLinkBox" style="
          background:rgba(255,255,255,0.85);
          border:1.5px solid var(--border);
          border-radius:var(--radius-sm);
          padding:0.8rem 1rem;
          font-family:monospace;
          font-size:0.78rem;
          color:var(--brown-dark);
          word-break:break-all;
          margin-bottom:1.25rem;
          text-align:left;
          line-height:1.6;
        ">${link}</div>

        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          <button id="copyLinkBtn" style="
            background:linear-gradient(135deg,var(--rose-deep),var(--rose-mid));
            color:#fff;border:none;border-radius:var(--radius-sm);
            padding:0.9rem 1.5rem;font-family:'Inter',sans-serif;
            font-size:0.95rem;font-weight:600;cursor:pointer;
            transition:transform 0.2s,box-shadow 0.2s;
            box-shadow:0 6px 20px rgba(123,17,19,0.3);
          ">📋 Copy Link</button>

          <button id="openCardBtn" style="
            background:rgba(255,255,255,0.15);
            color:var(--rose-deep);border:1.5px solid var(--border);
            border-radius:var(--radius-sm);
            padding:0.9rem 1.5rem;font-family:'Inter',sans-serif;
            font-size:0.95rem;font-weight:600;cursor:pointer;
            transition:transform 0.2s;
          ">👁️ Preview Card</button>

          <button id="whatsappBtn" style="
            background:linear-gradient(135deg,#25D366,#128C7E);
            color:#fff;border:none;border-radius:var(--radius-sm);
            padding:0.9rem 1.5rem;font-family:'Inter',sans-serif;
            font-size:0.95rem;font-weight:600;cursor:pointer;
            transition:transform 0.2s,box-shadow 0.2s;
            box-shadow:0 6px 20px rgba(37,211,102,0.3);
          ">💬 Share via WhatsApp</button>
        </div>

        <p style="font-size:0.72rem;color:var(--brown-mid);opacity:0.6;margin-top:1.25rem;">
          ✨ Link works on this device · Share with any browser
        </p>
      </div>
    `;

    previewModal.hidden = false;
    document.body.style.overflow = 'hidden';

    /* Copy */
    document.getElementById('copyLinkBtn').addEventListener('click', function () {
      navigator.clipboard.writeText(link).then(() => {
        this.textContent = '✅ Copied!';
        setTimeout(() => { this.textContent = '📋 Copy Link'; }, 2500);
      }).catch(() => {
        /* fallback */
        const ta = document.createElement('textarea');
        ta.value = link; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        this.textContent = '✅ Copied!';
        setTimeout(() => { this.textContent = '📋 Copy Link'; }, 2500);
      });
    });

    /* Open card in new tab */
    document.getElementById('openCardBtn').addEventListener('click', () => {
      window.open(link, '_blank');
    });

    /* WhatsApp share */
    document.getElementById('whatsappBtn').addEventListener('click', () => {
      const herName  = document.getElementById('herName').value.trim() || 'Mom';
      const fromName = document.getElementById('yourName').value.trim() || 'me';
      const text     = encodeURIComponent(
        `🌸 Happy Mother's Day, ${herName}! 💕\n\nI made you a special surprise — pop the balloons to see my messages for you!\n\n${link}\n\n— With love from ${fromName} 🎀`
      );
      window.open(`https://wa.me/?text=${text}`, '_blank');
    });
  }

  /* ─────────────────────────────────────────
     FORM SUBMISSION
  ───────────────────────────────────────── */
  cardForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const herName  = document.getElementById('herName').value.trim();
    const yourName = document.getElementById('yourName').value.trim();

    if (!herName || !yourName) {
      showToast('❤️ Please fill in the names first!');
      document.getElementById('step1').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (balloons.length === 0) {
      showToast('🎈 Add at least one balloon card!');
      document.getElementById('step2').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    generateBtn.disabled = true;
    generateBtn.textContent = '⏳ Saving…';

    setTimeout(() => {
      const link = saveCardAndGetLink(herName, yourName);
      generateBtn.disabled = false;
      generateBtn.textContent = '💕 Create Her Surprise Card';

      if (link) showShareModal(link);
    }, 400);
  });

  /* ─────────────────────────────────────────
     TOAST HELPER
  ───────────────────────────────────────── */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
  }

  /* ─────────────────────────────────────────
     EVENT LISTENERS
  ───────────────────────────────────────── */
  addBalloonBtn.addEventListener('click', addBalloon);
  previewBtn.addEventListener('click', openPreview);
  closeModalBtn.addEventListener('click', closePreview);

  previewModal.addEventListener('click', function (e) {
    if (e.target === this) closePreview();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !previewModal.hidden) closePreview();
  });

  /* ─────────────────────────────────────────
     INIT — start with 2 balloon cards
  ───────────────────────────────────────── */
  addBalloon();
  addBalloon();

  /* Subtle entrance animation for the hero */
  requestAnimationFrame(() => {
    const hero = document.querySelector('.hero');
    hero.style.opacity    = '0';
    hero.style.transform  = 'translateY(24px)';
    hero.style.transition = 'opacity .7s ease, transform .7s ease';
    requestAnimationFrame(() => {
      hero.style.opacity   = '1';
      hero.style.transform = 'translateY(0)';
    });
  });

})();
