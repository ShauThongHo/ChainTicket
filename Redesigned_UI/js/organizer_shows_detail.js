  /* ================= 1. Sign out ================= */
  document.getElementById("signOutBtn").addEventListener("click", () => {
    window.location.href = "homepage.html";
  });

  /* ================= 2. 活动完整数据 ================= */
  const showsDatabase = {
    1: {
      id: 1,
      title: "KPOP CONCERT TICKET",
      category: "Concert",
      theme: "crimson",
      badges: [{ text: "Active", cls: "active" }],
      venue: "SUC",
      ticketPrice: "25.00 DxDAI",
      vaultAddr: "0xdcb5...b229",
      marketAddr: "0xd044...4dc9",
      vaultBalance: "25.00 DxDAI",
      unlockNote: "Withdrawals unlock upon event conclusion: 2/10/2027, 8:59:00 PM.",
      sold: 1,
      total: 50,
      checkedIn: 0,
      revenueAxisMax: 50,
      revenueBars: [
        { label: "Ja", cap: 48, val: 25 },
        { label: "Fb", cap: 76, val: 50 },
        { label: "Mr", cap: 60, val: 25 },
        { label: "Ap", cap: 72, val: 50 },
        { label: "My", cap: 88, val: 45 },
        { label: "Jn", cap: 74, val: 62 },
        { label: "Jl", cap: 56, val: 38 },
        { label: "Au", cap: 52, val: 25 },
        { label: "Sp", cap: 68, val: 50 },
        { label: "Oc", cap: 58, val: 35 },
        { label: "Nv", cap: 74, val: 52 },
        { label: "Dc", cap: 82, val: 36 }
      ],
      ledger: [
        { type: "buy_primary", time: "11/24/2026, 3:05:38 PM", amount: "25.00 DxDAI", tx: "tx 0xfa7f6bad..." },
        { type: "mint", time: "11/24/2026, 3:03:32 PM", amount: "0.00 DxDAI", tx: "tx 0x4757cf62..." }
      ]
    },
    2: {
      id: 2,
      title: "kuanghuanjie",
      category: "Festival",
      theme: "emerald",
      badges: [{ text: "Active", cls: "active" }],
      venue: "WAN XIANG TING",
      ticketPrice: "40.00 DxDAI",
      vaultAddr: "0xf1ee...36bb",
      marketAddr: "0x8112...9a2c",
      vaultBalance: "40.00 DxDAI",
      unlockNote: "Withdrawals unlock upon event conclusion: 11/29/2026, 3:26:00 PM.",
      sold: 1,
      total: 12,
      checkedIn: 1,
      revenueAxisMax: 100,
      revenueBars: [
        { label: "Ja", cap: 45, val: 20 },
        { label: "Fb", cap: 65, val: 40 },
        { label: "Mr", cap: 55, val: 30 },
        { label: "Ap", cap: 80, val: 55 },
        { label: "My", cap: 92, val: 48 },
        { label: "Jn", cap: 78, val: 65 },
        { label: "Jl", cap: 60, val: 40 },
        { label: "Au", cap: 50, val: 32 },
        { label: "Sp", cap: 70, val: 48 },
        { label: "Oc", cap: 62, val: 40 },
        { label: "Nv", cap: 84, val: 60 },
        { label: "Dc", cap: 88, val: 40 }
      ],
      ledger: []
    },
    3: {
      id: 3,
      title: "Test Event 3",
      category: "Club",
      theme: "cyan",
      badges: [{ text: "Ended", cls: "ended" }],
      venue: "115C",
      ticketPrice: "10.00 DxDAI",
      vaultAddr: "0x03bc...2375",
      marketAddr: "0x3895...6f1e",
      vaultBalance: "10.00 DxDAI",
      unlockNote: "Event concluded · Ready to open 7-day holder payout vote.",
      sold: 1,
      total: 12,
      checkedIn: 0,
      revenueAxisMax: 25,
      revenueBars: [
        { label: "Ja", cap: 42, val: 20 },
        { label: "Fb", cap: 68, val: 40 },
        { label: "Mr", cap: 54, val: 24 },
        { label: "Ap", cap: 70, val: 48 },
        { label: "My", cap: 86, val: 40 },
        { label: "Jn", cap: 72, val: 58 },
        { label: "Jl", cap: 52, val: 32 },
        { label: "Au", cap: 48, val: 26 },
        { label: "Sp", cap: 64, val: 42 },
        { label: "Oc", cap: 56, val: 30 },
        { label: "Nv", cap: 76, val: 46 },
        { label: "Dc", cap: 80, val: 34 }
      ],
      ledger: [
        { type: "buy_primary", time: "11/24/2026, 2:27:03 PM", amount: "10.00 DxDAI", tx: "tx 0x4bdc4d43..." },
        { type: "mint", time: "11/24/2026, 1:28:06 PM", amount: "0.00 DxDAI", tx: "tx 0x726a95b4..." }
      ]
    },
    4: {
      id: 4,
      title: "Test 2",
      category: "Concert",
      theme: "amber",
      badges: [
        { text: "Ended", cls: "ended" },
        { text: "7-Day Objection Window", cls: "withdrawn" }
      ],
      venue: "115",
      ticketPrice: "11.00 DxDAI",
      vaultAddr: "0x10f3...8833",
      marketAddr: "0xe687...c9b8",
      vaultBalance: "0.00 DxDAI",
      unlockNote: "Window Deadline: 12/2/2026, 9:35:35 AM",
      sold: 0,
      total: 12,
      checkedIn: 0,
      revenueAxisMax: 25,
      revenueBars: [
        { label: "Ja", cap: 40, val: 0 },
        { label: "Fb", cap: 55, val: 0 },
        { label: "Mr", cap: 48, val: 0 },
        { label: "Ap", cap: 62, val: 0 },
        { label: "My", cap: 75, val: 0 },
        { label: "Jn", cap: 64, val: 0 },
        { label: "Jl", cap: 50, val: 0 },
        { label: "Au", cap: 45, val: 0 },
        { label: "Sp", cap: 58, val: 0 },
        { label: "Oc", cap: 52, val: 0 },
        { label: "Nv", cap: 66, val: 0 },
        { label: "Dc", cap: 70, val: 0 }
      ],
      ledger: []
    },
    5: {
      id: 5,
      title: "Test Event 1",
      category: "Concert",
      theme: "violet",
      badges: [
        { text: "Ended", cls: "ended" },
        { text: "Vault Withdrawn", cls: "withdrawn" }
      ],
      venue: "115C",
      ticketPrice: "10.00 DxDAI",
      vaultAddr: "0x396b...bab7",
      marketAddr: "0x5113...1dc1",
      vaultBalance: "0.00 DxDAI",
      unlockNote: "Vault payout settled and withdrawn to organizer wallet.",
      sold: 1,
      total: 12,
      checkedIn: 0,
      revenueAxisMax: 25,
      revenueBars: [
        { label: "Ja", cap: 44, val: 22 },
        { label: "Fb", cap: 66, val: 42 },
        { label: "Mr", cap: 52, val: 28 },
        { label: "Ap", cap: 72, val: 50 },
        { label: "My", cap: 84, val: 42 },
        { label: "Jn", cap: 70, val: 56 },
        { label: "Jl", cap: 54, val: 34 },
        { label: "Au", cap: 48, val: 28 },
        { label: "Sp", cap: 66, val: 44 },
        { label: "Oc", cap: 56, val: 32 },
        { label: "Nv", cap: 74, val: 48 },
        { label: "Dc", cap: 78, val: 36 }
      ],
      ledger: [
        { type: "withdraw", time: "11/26/2026, 1:53:44 PM", amount: "10.00 DxDAI", tx: "tx 0xbc78309a..." },
        { type: "unfreeze", time: "11/13/2026, 2:02:04 PM", amount: "0.00 DxDAI", tx: "tx 0xf8011b60..." },
        { type: "freeze", time: "11/13/2026, 1:53:22 PM", amount: "0.00 DxDAI", tx: "tx 0x6f03817e..." },
        { type: "buy_primary", time: "11/10/2026, 5:42:03 PM", amount: "10.00 DxDAI", tx: "tx 0x40fee3b2..." },
        { type: "mint", time: "11/10/2026, 5:31:59 PM", amount: "0.00 DxDAI", tx: "tx 0xfc5a9145..." }
      ]
    }
  };

  /* ================= 3. 读取 URL ?id= 参数并渲染整页数据 ================= */
  const params = new URLSearchParams(window.location.search);
  const showId = Number(params.get("id")) || 2;
  const currentShow = showsDatabase[showId] || showsDatabase[2];

  document.getElementById("heroBadgesWrap").innerHTML = currentShow.badges
    .map(b => `<span class="status-pill ${b.cls}">${b.text}</span>`)
    .join("");

  document.getElementById("heroVenueText").textContent = `📍 ${currentShow.venue}`;
  document.getElementById("heroShowTitle").textContent = currentShow.title;

  document.getElementById("contractsHorizontalRow").innerHTML = `
    <a class="contract-chip-link" onclick="navigator.clipboard?.writeText('${currentShow.vaultAddr}'); this.title='Copied!'">
      <span class="lbl">Vault</span>
      <strong>${currentShow.vaultAddr} ↗</strong>
    </a>
    <a class="contract-chip-link" onclick="navigator.clipboard?.writeText('${currentShow.marketAddr}'); this.title='Copied!'">
      <span class="lbl">Market</span>
      <strong>${currentShow.marketAddr} ↗</strong>
    </a>
  `;

  document.getElementById("heroVaultBalance").textContent = currentShow.vaultBalance;
  document.getElementById("heroVaultUnlockSub").textContent = currentShow.unlockNote;

  const showPosterCard = document.getElementById("showPosterCard");
  showPosterCard.dataset.theme = currentShow.theme;
  document.getElementById("posterPassBadge").textContent = `CT · EVENT #0${currentShow.id}`;
  document.getElementById("posterCatBadge").textContent = currentShow.category;
  document.getElementById("posterEventName").textContent = currentShow.title;
  document.getElementById("posterEventSub").textContent = `📍 ${currentShow.venue} · ${currentShow.ticketPrice}`;

  const soldPct = currentShow.total > 0 ? Math.round((currentShow.sold / currentShow.total) * 100) : 0;
  const checkinPct = currentShow.sold > 0 ? Math.round((currentShow.checkedIn / currentShow.sold) * 100) : 0;

  document.getElementById("ringsTotalPasses").textContent = `Total passes ${currentShow.total}`;
  document.getElementById("outerCheckinPctText").textContent = `${checkinPct}%`;
  document.getElementById("innerSoldPctText").textContent = `${soldPct}%`;
  document.getElementById("passesCheckinSummary").innerHTML =
    `<span>Passes: <strong>${currentShow.sold} / ${currentShow.total}</strong> sold</span>` +
    `<span class="passes-checkin-sep">·</span>` +
    `<span>Gate Checked In: <strong>${currentShow.checkedIn} / ${currentShow.sold}</strong></span>`;

  const OUTER_CIRC = 2 * Math.PI * 80;
  const INNER_CIRC = 2 * Math.PI * 54;

  requestAnimationFrame(() => {
    const outerOffset = OUTER_CIRC * (1 - checkinPct / 100);
    const innerOffset = INNER_CIRC * (1 - soldPct / 100);
    document.getElementById("outerCheckinRing").style.strokeDashoffset = outerOffset.toFixed(2);
    document.getElementById("innerSoldRing").style.strokeDashoffset = innerOffset.toFixed(2);
  });

  const maxY = currentShow.revenueAxisMax;
  document.getElementById("yAxisLabels").innerHTML = [1, 0.8, 0.6, 0.4, 0.2]
    .map(ratio => `<span>${Math.round(maxY * ratio)} DxDAI</span>`)
    .join("");

  document.getElementById("barsColumnsRow").innerHTML = currentShow.revenueBars.map(b => {
    const estDxDai = ((b.cap / 100) * (b.val / 100) * maxY).toFixed(2);
    return `
      <div class="bar-col-unit">
        <div class="bar-tooltip">${b.label}: ${estDxDai} DxDAI</div>
        <div class="bar-capsule-track" style="--cap-h: ${b.cap}%;">
          <div class="bar-capsule-fill" style="--fill-h: ${b.val}%;"></div>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("xAxisLabels").innerHTML = currentShow.revenueBars
    .map(b => `<span>${b.label}</span>`)
    .join("");

  document.getElementById("ledgerHeadingText").textContent =
    `Financial Activity Ledger (${currentShow.ledger.length})`;

  const ledgerRowsList = document.getElementById("ledgerRowsList");
  if (currentShow.ledger.length === 0) {
    ledgerRowsList.innerHTML = `
      <div style="padding:14px 4px;font-family:monospace;font-size:0.8rem;color:rgba(255,255,255,0.45);">
        No financial ledger entries recorded for this show yet.
      </div>
    `;
  } else {
    ledgerRowsList.innerHTML = currentShow.ledger.map(tx => `
      <div class="ledger-tx-row">
        <div class="ledger-tx-left">
          <strong>${tx.type}</strong> <span>· ${tx.time}</span>
        </div>
        <div class="ledger-tx-right">
          <span>${tx.amount} ·</span>
          <a class="tx-hash-link" onclick="navigator.clipboard?.writeText('${tx.tx}')">${tx.tx}</a>
        </div>
      </div>
    `).join("");
  }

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

  function animate() {
    requestAnimationFrame(animate);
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
