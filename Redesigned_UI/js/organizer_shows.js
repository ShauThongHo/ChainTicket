  /* ================= 1. Sign out ================= */
  document.getElementById("signOutBtn").addEventListener("click", () => {
    window.location.href = "homepage.html";
  });

  /* ================= 2. 两步链上交易进度弹窗控制器 ================= */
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

  function runTwoStepTxModal({ title, step1Label, step2Label, step2DoneLabel = "Confirmed", onComplete }) {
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

  /* ================= 3. 活动数据 ================= */
  const organizerShowsData = [
    {
      id: 1,
      title: "KPOP CONCERT TICKET",
      status: "active",
      statusLabel: "Active",
      subBadge: null,
      checkinLabel: "0% checked in",
      vaultAmount: 25.00,
      canCancel: true,
      showHolderVoteBtn: true,
      canOpenVote: false,
      hasArbitrationBox: false
    },
    {
      id: 2,
      title: "kuanghuanjie",
      status: "active",
      statusLabel: "Active",
      subBadge: null,
      checkinLabel: "100% checked in",
      vaultAmount: 40.00,
      canCancel: true,
      showHolderVoteBtn: true,
      canOpenVote: false,
      hasArbitrationBox: false
    },
    {
      id: 3,
      title: "Test Event 3",
      status: "ended",
      statusLabel: "Ended",
      subBadge: null,
      checkinLabel: "0% checked in",
      vaultAmount: 10.00,
      canCancel: false,
      showHolderVoteBtn: true,
      canOpenVote: true,
      hasArbitrationBox: false
    },
    {
      id: 4,
      title: "Test 2",
      status: "ended",
      statusLabel: "Ended",
      subBadge: { text: "7-Day Objection Window", cls: "window" },
      checkinLabel: "0% checked in",
      vaultAmount: 0.00,
      canCancel: false,
      showHolderVoteBtn: false,
      canOpenVote: false,
      hasArbitrationBox: true,
      selectedFileName: "",
      evidenceCid: "",
      escalated: false
    },
    {
      id: 5,
      title: "Test Event 1",
      status: "ended",
      statusLabel: "Ended",
      subBadge: { text: "Vault Withdrawn", cls: "withdrawn" },
      checkinLabel: "0% checked in",
      vaultAmount: 0.00,
      canCancel: false,
      showHolderVoteBtn: false,
      canOpenVote: false,
      hasArbitrationBox: false
    }
  ];

  const showsRowsList = document.getElementById("showsRowsList");
  const showsCountMeta = document.getElementById("showsCountMeta");
  const metricVaultLocked = document.getElementById("metricVaultLocked");
  const metricActiveShows = document.getElementById("metricActiveShows");

  function updateTopMetrics() {
    const lockedSum = organizerShowsData.reduce((acc, s) => acc + s.vaultAmount, 0);
    const activeCount = organizerShowsData.filter(s => s.status === "active").length;
    metricVaultLocked.textContent = `${lockedSum.toFixed(2)} DxDAI`;
    metricActiveShows.textContent = String(activeCount);
  }

  function renderShowsList() {
    showsCountMeta.textContent = `${organizerShowsData.length} of ${organizerShowsData.length} Events`;

    showsRowsList.innerHTML = organizerShowsData.map(item => {
      const statusCls =
        item.status === "active" ? "active" :
        item.status === "cancelled" ? "cancelled" : "ended";

      const subBadgeHtml = item.subBadge
        ? `<span class="s-badge ${item.subBadge.cls}">${item.subBadge.text}</span>`
        : "";

      const holderVoteBtnHtml = item.showHolderVoteBtn
        ? `<button class="btn-holder-vote" type="button"
             ${item.canOpenVote ? "" : "disabled"}
             onclick="event.stopPropagation(); handleOpenHolderVote(${item.id})">
             Open Holder Vote
           </button>`
        : "";

      // 图3元素：直接放在 Test 2 同一个格子的下方
      const canEscalate = !item.escalated && Boolean(item.selectedFileName || (item.evidenceCid && item.evidenceCid.trim()));
      const arbitrationHtml = item.hasArbitrationBox
        ? `
          <div class="arbitration-inline-box" onclick="event.stopPropagation()">
            <p class="arbitration-hint-text">
              Ticket holders may file objections for 7 days. At 1/3 opposition, dispute triggers Admin arbitration.
            </p>
            <div class="arbitration-controls-grid">
              <label class="file-picker-box">
                <input type="file" onchange="handleEvidenceFileChange(${item.id}, this)">
                <span class="file-picker-btn">Choose File</span>
                <span class="file-picker-name ${item.selectedFileName ? 'has-file' : ''}" id="fileLabel-${item.id}">
                  ${item.selectedFileName || "No file chosen"}
                </span>
              </label>

              <input class="cid-input-box" type="text"
                value="${item.evidenceCid || ""}"
                placeholder="or paste ipfs://... evidence CID"
                oninput="handleEvidenceCidInput(${item.id}, this.value)">

              <button class="btn-escalate-admin" id="escalateBtn-${item.id}" type="button"
                ${canEscalate ? "" : "disabled"}
                onclick="handleEscalateToAdmin(${item.id})">
                ${item.escalated ? "Escalated ✓" : "Escalate to Admin"}
              </button>
            </div>
          </div>
        `
        : "";

      return `
        <div class="show-row-item" onclick="window.location.href='organizer_shows_detail.html?id=${item.id}'">
          <div class="show-row-main-bar">
            <div class="show-row-left">
              <div class="show-badges-line">
                <span class="s-badge ${statusCls}">${item.statusLabel}</span>
                ${subBadgeHtml}
                <span class="s-badge checkin">${item.checkinLabel}</span>
              </div>
              <div class="show-title-text">${item.title}</div>
            </div>

            <div class="show-row-actions">
              <button class="btn-cancel-refund" type="button"
                ${item.canCancel ? "" : "disabled"}
                onclick="event.stopPropagation(); handleCancelAndRefund(${item.id})">
                Cancel &amp; Refund
              </button>
              ${holderVoteBtnHtml}
            </div>
          </div>

          ${arbitrationHtml}
        </div>
      `;
    }).join("");
  }

  window.handleEvidenceFileChange = function(showId, inputEl) {
    const item = organizerShowsData.find(s => s.id === showId);
    if (!item) return;
    const file = inputEl.files && inputEl.files[0];
    item.selectedFileName = file ? file.name : "";
    const labelEl = document.getElementById(`fileLabel-${showId}`);
    if (labelEl) {
      labelEl.textContent = item.selectedFileName || "No file chosen";
      labelEl.classList.toggle("has-file", Boolean(item.selectedFileName));
    }
    const btn = document.getElementById(`escalateBtn-${showId}`);
    if (btn && !item.escalated) {
      btn.disabled = !(item.selectedFileName || (item.evidenceCid && item.evidenceCid.trim()));
    }
  };

  window.handleEvidenceCidInput = function(showId, val) {
    const item = organizerShowsData.find(s => s.id === showId);
    if (!item) return;
    item.evidenceCid = val;
    const btn = document.getElementById(`escalateBtn-${showId}`);
    if (btn && !item.escalated) {
      btn.disabled = !(item.selectedFileName || val.trim());
    }
  };

  window.handleEscalateToAdmin = function(showId) {
    const item = organizerShowsData.find(s => s.id === showId);
    if (!item || item.escalated) return;

    runTwoStepTxModal({
      title: `Escalate to Admin · ${item.title}`,
      step1Label: "Sign arbitration evidence payload in wallet",
      step2Label: "Pin evidence CID & freeze vault payout",
      step2DoneLabel: "Escalated",
      onComplete: () => {
        item.escalated = true;
        item.subBadge = { text: "Admin Arbitration", cls: "disputed" };
        renderShowsList();
      }
    });
  };

  window.handleCancelAndRefund = function(showId) {
    const item = organizerShowsData.find(s => s.id === showId);
    if (!item || !item.canCancel) return;

    runTwoStepTxModal({
      title: `Cancel & Refund · ${item.title}`,
      step1Label: "Confirm show cancellation in your wallet",
      step2Label: "Unlock attendee refunds in vault",
      step2DoneLabel: "Refunds Enabled",
      onComplete: () => {
        item.status = "cancelled";
        item.statusLabel = "Cancelled";
        item.vaultAmount = 0;
        item.canCancel = false;
        item.canOpenVote = false;
        updateTopMetrics();
        renderShowsList();
      }
    });
  };

  window.handleOpenHolderVote = function(showId) {
    const item = organizerShowsData.find(s => s.id === showId);
    if (!item || !item.canOpenVote) return;

    runTwoStepTxModal({
      title: `Open Holder Vote · ${item.title}`,
      step1Label: "Confirm payout proposal in your wallet",
      step2Label: "Start 7-day objection window on-chain",
      step2DoneLabel: "Opened",
      onComplete: () => {
        item.subBadge = { text: "7-Day Objection Window", cls: "window" };
        item.showHolderVoteBtn = false;
        item.canOpenVote = false;
        item.hasArbitrationBox = true;
        item.selectedFileName = "";
        item.evidenceCid = "";
        item.escalated = false;
        renderShowsList();
      }
    });
  };

  updateTopMetrics();
  renderShowsList();

  /* ================= 4. 高性能暗黑翡翠拓扑波浪与星尘背景动效 ================= */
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
