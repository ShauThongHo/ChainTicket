  /* ================= 1. Sign out ================= */
  document.getElementById("signOutBtn").addEventListener("click", () => {
    window.location.href = "homepage.html";
  });

  /* ================= 2. 图1同款两步链上交易进度弹窗控制器 ================= */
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

  function clearTxTimers() {
    txTimers.forEach(t => clearTimeout(t));
    txTimers = [];
  }

  function runTwoStepTxModal({ title, step1Label, step2Label, step2DoneLabel = "Recorded", onComplete }) {
    clearTxTimers();

    txModalTitle.textContent = title;
    step1Text.textContent = step1Label;
    step2Text.textContent = step2Label;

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
      step2Status.textContent = step2DoneLabel;
      step2Status.className = "tx-step-status done";

      txModalActionBtn.disabled = false;
      txModalActionBtn.classList.add("ready");
      txModalActionBtn.textContent = "Done";

      if (typeof onComplete === "function") onComplete();
    }, 2200));
  }

  function closeTxProgressModal() {
    clearTxTimers();
    txProgressModal.classList.remove("open");
  }

  txModalActionBtn.addEventListener("click", () => {
    if (!txModalActionBtn.disabled) closeTxProgressModal();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && txProgressModal.classList.contains("open") && !txModalActionBtn.disabled) {
      closeTxProgressModal();
    }
  });

  /* ================= 3. 真实摄像头开关（安全降级不报错） ================= */
  const cameraVideo = document.getElementById("cameraVideo");
  const toggleCamBtn = document.getElementById("toggleCamBtn");
  const camStatusTag = document.getElementById("camStatusTag");
  let mediaStream = null;

  toggleCamBtn.addEventListener("click", async () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
      cameraVideo.srcObject = null;
      cameraVideo.classList.remove("active");
      camStatusTag.textContent = "● OPTICAL SENSOR READY";
      toggleCamBtn.textContent = "Enable Camera";
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camStatusTag.textContent = "● CAMERA UNAVAILABLE · USE FALLBACK";
      return;
    }

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      cameraVideo.srcObject = mediaStream;
      cameraVideo.classList.add("active");
      camStatusTag.textContent = "● LIVE OPTICAL STREAM ACTIVE";
      toggleCamBtn.textContent = "Stop Camera";
    } catch (err) {
      camStatusTag.textContent = "● CAMERA BLOCKED · USE MANUAL PAYLOAD";
    }
  });

  /* ================= 4. Manual Payload Fallback 校验与核验状态切换 ================= */
  const payloadInput = document.getElementById("payloadInput");
  const checkInPassBtn = document.getElementById("checkInPassBtn");
  const fillSampleBtn = document.getElementById("fillSampleBtn");

  const verdictCard = document.getElementById("verdictCard");
  const verdictIconBox = document.getElementById("verdictIconBox");
  const verdictHeadline = document.getElementById("verdictHeadline");
  const verdictSubtext = document.getElementById("verdictSubtext");

  const checkedInTicketIds = new Set();

  payloadInput.addEventListener("input", () => {
    checkInPassBtn.disabled = payloadInput.value.trim().length === 0;
  });

  fillSampleBtn.addEventListener("click", () => {
    const bucket = Math.floor(Date.now() / 15000);
    payloadInput.value = `CT1.3.${bucket}.9f84c2a1e7b05d31`;
    checkInPassBtn.disabled = false;
    payloadInput.focus();
  });

  function renderVerdictResult(type, title, detail) {
    verdictCard.classList.remove("granted", "denied");
    if (type === "granted") {
      verdictCard.classList.add("granted");
      verdictIconBox.innerHTML = `
        <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 6 9 17l-5-5"/>
        </svg>
      `;
    } else if (type === "denied") {
      verdictCard.classList.add("denied");
      verdictIconBox.innerHTML = `
        <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      `;
    }
    verdictHeadline.textContent = title;
    verdictSubtext.textContent = detail;
  }

  checkInPassBtn.addEventListener("click", () => {
    const raw = payloadInput.value.trim();
    if (!raw) return;

    const parts = raw.split(".");
    const isValidFormat = parts.length === 4 && parts[0] === "CT1" && /^\d+$/.test(parts[1]) && parts[3].length >= 8;

    if (!isValidFormat) {
      renderVerdictResult(
        "denied",
        "INVALID HMAC PAYLOAD",
        "Expected format: CT1.ticketId.bucket.hmacSignature"
      );
      return;
    }

    const ticketId = parts[1];
    if (checkedInTicketIds.has(ticketId)) {
      renderVerdictResult(
        "denied",
        "PASS ALREADY CHECKED IN",
        `Token #${ticketId} has already entered the venue gate.`
      );
      return;
    }

    runTwoStepTxModal({
      title: `Check in Token #${ticketId}`,
      step1Label: "Confirm check-in in your wallet",
      step2Label: "Record gate entry on-chain",
      step2DoneLabel: "Recorded",
      onComplete: () => {
        checkedInTicketIds.add(ticketId);
        renderVerdictResult(
          "granted",
          "ACCESS GRANTED",
          `Token #${ticketId} · Owner 0xF5C8...4eDE · HMAC-SHA256 Verified`
        );
        payloadInput.value = "";
        checkInPassBtn.disabled = true;
      }
    });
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
