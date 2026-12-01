  /* ================= 1. Sign out ================= */
  document.getElementById("signOutBtn").addEventListener("click", () => {
    window.location.href = "homepage.html";
  });

  /* ================= 2. 海报图片上传与预览 ================= */
  const posterFileInput = document.getElementById("posterFileInput");
  const posterFileStatus = document.getElementById("posterFileStatus");
  const posterUrlInput = document.getElementById("posterUrlInput");
  const posterPreviewStrip = document.getElementById("posterPreviewStrip");
  const posterPreviewImg = document.getElementById("posterPreviewImg");
  const posterPreviewMeta = document.getElementById("posterPreviewMeta");

  posterFileInput.addEventListener("change", () => {
    const file = posterFileInput.files && posterFileInput.files[0];
    if (!file) {
      posterFileStatus.textContent = "No file chosen";
      posterFileStatus.classList.remove("selected");
      if (!posterUrlInput.value.trim()) posterPreviewStrip.classList.remove("show");
      return;
    }
    posterFileStatus.textContent = file.name;
    posterFileStatus.classList.add("selected");

    const reader = new FileReader();
    reader.onload = (e) => {
      posterPreviewImg.src = e.target.result;
      posterPreviewMeta.textContent = `${file.name} · Ready for IPFS upload`;
      posterPreviewStrip.classList.add("show");
    };
    reader.readAsDataURL(file);
  });

  posterUrlInput.addEventListener("input", () => {
    const url = posterUrlInput.value.trim();
    if (url && !(posterFileInput.files && posterFileInput.files[0])) {
      posterPreviewImg.src = url;
      posterPreviewMeta.textContent = "External poster URL linked";
      posterPreviewStrip.classList.add("show");
    } else if (!url && !(posterFileInput.files && posterFileInput.files[0])) {
      posterPreviewStrip.classList.remove("show");
    }
  });

  /* ================= 3. 动态票档管理 (Ticket types + Add tier) ================= */
  const tiersContainer = document.getElementById("tiersContainer");
  const addTierBtn = document.getElementById("addTierBtn");

  let ticketTiers = [
    { name: "General Admission", price: "40.00", supply: "12" }
  ];

  function renderTicketTiers() {
    const isSingle = ticketTiers.length === 1;
    tiersContainer.innerHTML = ticketTiers.map((tier, idx) => `
      <div class="tier-row-card ${isSingle ? 'single-tier' : ''}">
        <div class="tier-input-wrap">
          <input class="f-input" type="text" value="${tier.name}" placeholder="Tier name"
            oninput="updateTierField(${idx}, 'name', this.value)">
        </div>

        <div class="tier-input-wrap mono">
          <input class="f-input" type="number" step="0.01" min="0" value="${tier.price}" placeholder="0.00"
            oninput="updateTierField(${idx}, 'price', this.value)">
          <span class="tier-unit-suffix">DxDAI</span>
        </div>

        <div class="tier-input-wrap mono">
          <input class="f-input" type="number" step="1" min="1" value="${tier.supply}" placeholder="Qty"
            oninput="updateTierField(${idx}, 'supply', this.value)">
          <span class="tier-unit-suffix">passes</span>
        </div>

        ${isSingle ? "" : `
          <button class="btn-remove-tier" type="button" title="Remove tier" onclick="removeTierRow(${idx})">✕</button>
        `}
      </div>
    `).join("");
  }

  window.updateTierField = function(idx, field, val) {
    if (ticketTiers[idx]) ticketTiers[idx][field] = val;
  };

  window.removeTierRow = function(idx) {
    if (ticketTiers.length <= 1) return;
    ticketTiers.splice(idx, 1);
    renderTicketTiers();
  };

  addTierBtn.addEventListener("click", () => {
    ticketTiers.push({
      name: ticketTiers.length === 1 ? "VIP Pass" : `Tier #${ticketTiers.length + 1}`,
      price: "80.00",
      supply: "10"
    });
    renderTicketTiers();
  });

  renderTicketTiers();

  /* ================= 4. 两步链上部署交易进度弹窗 & 表单提交 ================= */
  const txProgressModal = document.getElementById("txProgressModal");
  const txModalTitle = document.getElementById("txModalTitle");
  const step1Icon = document.getElementById("step1Icon");
  const step1Text = document.getElementById("step1Text");
  const step1Status = document.getElementById("step1Status");
  const step2Icon = document.getElementById("step2Icon");
  const step2Text = document.getElementById("step2Text");
  const step2Status = document.getElementById("step2Status");
  const txModalActionBtn = document.getElementById("txModalActionBtn");

  let txTimers = [];
  let createdSuccess = false;

  function clearTxTimers() {
    txTimers.forEach(t => clearTimeout(t));
    txTimers = [];
  }

  function runCreateEventTx(showName) {
    clearTxTimers();
    createdSuccess = false;

    txModalTitle.textContent = `Create "${showName}"`;
    step1Text.textContent = "Confirm deployment in your wallet";
    step2Text.textContent = "Initialize Vault & Market on-chain";

    step1Icon.innerHTML = `<span class="step-spinner"></span>`;
    step1Text.classList.remove("muted");
    step1Status.textContent = "In progress";
    step1Status.className = "tx-step-status active";

    step2Icon.innerHTML = `<span class="step-pending-dot"></span>`;
    step2Text.classList.add("muted");
    step2Status.textContent = "Pending";
    step2Status.className = "tx-step-status";

    txModalActionBtn.disabled = true;
    txModalActionBtn.classList.remove("ready");
    txModalActionBtn.textContent = "Please wait";

    txProgressModal.classList.add("open");

    txTimers.push(setTimeout(() => {
      step1Icon.innerHTML = `<span class="step-done-check">✓</span>`;
      step1Status.textContent = "Confirmed";
      step1Status.className = "tx-step-status done";

      step2Icon.innerHTML = `<span class="step-spinner"></span>`;
      step2Text.classList.remove("muted");
      step2Status.textContent = "In progress";
      step2Status.className = "tx-step-status active";
    }, 1100));

    txTimers.push(setTimeout(() => {
      step2Icon.innerHTML = `<span class="step-done-check">✓</span>`;
      step2Status.textContent = "Deployed";
      step2Status.className = "tx-step-status done";

      createdSuccess = true;
      txModalActionBtn.disabled = false;
      txModalActionBtn.classList.add("ready");
      txModalActionBtn.textContent = "Done";
    }, 2200));
  }

  txModalActionBtn.addEventListener("click", () => {
    if (txModalActionBtn.disabled) return;
    clearTxTimers();
    txProgressModal.classList.remove("open");
    if (createdSuccess) {
      window.location.href = "organizer_shows.html";
    }
  });

  document.getElementById("createEventForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const showName = document.getElementById("showNameInput").value.trim();
    const venue = document.getElementById("venueInput").value.trim();

    if (!showName) {
      document.getElementById("showNameInput").focus();
      return;
    }
    if (!venue) {
      document.getElementById("venueInput").focus();
      return;
    }

    runCreateEventTx(showName);
  });

  /* ================= 5. 高性能暗黑翡翠拓扑波浪与星尘背景动效 ================= */
  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d", { alpha: true });

  let width, height, dpr;
  let mouse = { x: -1000, y: -1000 };
  let smoothMouse = { x: -1000, y: -1000 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener("mouseleave", () => {
    mouse.x = -1000;
    mouse.y = -1000;
  });

  const stars = Array.from({ length: 65 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    baseX: Math.random() * width,
    baseY: Math.random() * height,
    r: 0.6 + Math.random() * 1.4,
    alpha: 0.16 + Math.random() * 0.42,
    vy: -(0.08 + Math.random() * 0.18),
    phase: Math.random() * Math.PI * 2,
    isMint: Math.random() > 0.35
  }));

  const RIBBON_LINES = 18;
  const RIBBON_SEGS = 64;

  function drawRibbons(t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 0.85;

    const hasMouse = smoothMouse.x > -500;

    for (let i = 0; i < RIBBON_LINES; i++) {
      const norm = (i / (RIBBON_LINES - 1)) - 0.5;
      const centerGlow = 1 - Math.abs(norm) * 2;

      ctx.beginPath();
      for (let s = 0; s <= RIBBON_SEGS; s++) {
        const u = s / RIBBON_SEGS;
        const bx = width * (0.25 + u * 0.85);
        const by = height * (0.95 - u * 0.88);

        const pinch = Math.sin(u * Math.PI * 2 - t * 0.4) * 0.45 + 0.75;
        const wave = Math.sin(u * 4.2 + t * 0.65 + norm * 3.0) * 48
                   + Math.cos(u * 6.5 - t * 0.45 + norm * 4.5) * 20;
        const offset = norm * (height * 0.26) * pinch + wave;

        let px = bx - offset * 0.45;
        let py = by + offset * 0.85;

        if (hasMouse) {
          const dx = px - smoothMouse.x;
          const dy = py - smoothMouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 48400 && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const f = Math.pow(1 - dist / 220, 2) * 24;
            px += (dx / dist) * f;
            py += (dy / dist) * f;
          }
        }

        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      const alpha = 0.024 + centerGlow * 0.075;
      ctx.strokeStyle = `rgba(110, 231, 183, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }

    ctx.restore();
  }

  let time = 0;
  let lastFrameTime = 0;

  function animate(now) {
    requestAnimationFrame(animate);

    if (txProgressModal.classList.contains("open") && now - lastFrameTime < 50) return;
    lastFrameTime = now;

    time += 0.015;
    ctx.clearRect(0, 0, width, height);

    smoothMouse.x += (mouse.x - smoothMouse.x) * 0.08;
    smoothMouse.y += (mouse.y - smoothMouse.y) * 0.08;

    drawRibbons(time);

    const hasMouse = smoothMouse.x > -500;

    stars.forEach(s => {
      s.phase += 0.02;
      s.baseY += s.vy;
      if (s.baseY < -10) {
        s.baseY = height + 10;
        s.y = s.baseY;
      }

      let targetX = s.baseX;
      let targetY = s.baseY;

      if (hasMouse) {
        const dx = s.x - smoothMouse.x;
        const dy = s.y - smoothMouse.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 32400 && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const push = Math.pow(1 - dist / 180, 2) * 35;
          targetX += (dx / dist) * push;
          targetY += (dy / dist) * push;
        }
      }

      s.x += (targetX - s.x) * 0.08;
      s.y += (targetY - s.y) * 0.08;

      const a = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.isMint
        ? `rgba(167, 243, 208, ${a.toFixed(3)})`
        : `rgba(255, 255, 255, ${(a * 0.8).toFixed(3)})`;
      ctx.fill();
    });
  }

  requestAnimationFrame(animate);
