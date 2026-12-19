// ============================================================================
// SOVEREIGN FPL v12 (AUTOPILOT FINAL) — FULL-SEASON SELF-UPDATING CONTROLLER
// ============================================================================

(() => {
  const STORAGE_KEY = "sovereign_fpl_295533_v26_autopilot";
  let liveSyncActive = false;

  let state = {
    squadIds: [...window.FPL_DATA.mySquadIds],
    captainId: window.FPL_DATA.captainId,
    viceCaptainId: window.FPL_DATA.viceCaptainId,
    bank: window.FPL_DATA.meta.bank,
    ft: window.FPL_DATA.meta.freeTransfers,
    strategyMode: "chase",
    selectedCapGW: 17,
    pitchViewMode: "live",
    fdrView: "overall",
    highlightMyTeams: true,
    targetPos: "ALL",
    priceFilter: "squad",
    selectedLeagueTable: "sachdev-pl",
    trustShield: true,
    excludedClubs: [...window.FPL_DATA.meta.defaultExcludedClubs],
    skippedByGW: {},
    appliedMoves: [],
    lastSyncedLockedGW: 16,
    manualNailedOverrides: {},
    manualSellingPrices: { gross: 6.1 },
    manualLeagueOverrides: null,
    lockedPlan: null,
    planLockSynced: false,
    chipBlueprint: "optimal"
  };

  function curGW() {
    return window.FPLEngine.getCurrentGW();
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.squadIds) && saved.squadIds.length === 15) {
        state = { ...state, ...saved };
      }
    } catch (e) {}
    window.FPLEngine.setStrategyMode(state.strategyMode);
    window.FPLEngine.setTrustShield(state.trustShield);
    window.FPLEngine.setExcludedClubs(state.excludedClubs);
    window.FPLEngine.setSkippedByGW(state.skippedByGW || {});
    window.FPLEngine.setManualSellingPrices(state.manualSellingPrices || {});
    window.FPLEngine.applyManualNailedOverrides(state.manualNailedOverrides || {});
    applySavedLeagueOverrides();
  }

  function applySavedLeagueOverrides() {
    const ov = state.manualLeagueOverrides;
    if (!ov || !Array.isArray(ov.gaps)) return;
    ov.gaps.forEach((g, idx) => {
      const lg = window.FPL_DATA.meta.leagues[idx];
      if (!lg) return;
      if (typeof g.gapToNext === "number") lg.gapToNext = g.gapToNext;
      if (typeof g.gapToFirst === "number") lg.gapToFirst = g.gapToFirst;
      if (typeof g.leaderName === "string" && g.leaderName) lg.leaderName = g.leaderName;
    });
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => t.classList.remove("show"), 3400);
  }

  function switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach(panel => {
      panel.classList.toggle("active", panel.id === `tab-${tabName}`);
    });
  }

  function statusBadgeHTML(p, corner = false) {
    const info = window.FPLEngine.getPlayerStatusInfo(p);
    if (!info) return "";
    const cls = corner ? `status-corner ${info.cssClass}` : `status-inline ${info.cssClass}`;
    return `<span class="${cls}" title="${info.fullLabel}: ${info.news}">${info.shortLabel}</span>`;
  }

  function trustPillHTML(p) {
    const t = window.FPLEngine.getPlayerTrustInfo(p);
    const cls = t.isExcluded || t.isRot || t.tier === 3 ? "t3" : (t.tier === 1 ? "t1" : "t2");
    return `<span class="trust-pill ${cls}" title="${t.label} (${t.score}% Trust)">${t.label} · ${t.score}%</span>`;
  }

  function fxPillClass(fx, fdrVal) {
    if (fx.isBGW) return "fdr-bgw";
    if (fx.isDGW) return "fdr-dgw";
    return `fdr-${window.FPLEngine.fdrBucket(fdrVal)}`;
  }

  function kitSVG(teamCode, isGK = false) {
    const t = window.FPL_DATA.teams[teamCode] || { color: "#444", accent: "#fff" };
    const main = isGK ? (teamCode === "LEE" ? "#16a34a" : (teamCode === "TOT" ? "#ec4899" : "#eab308")) : t.color;
    const acc = isGK ? "#ffffff" : t.accent;
    return `
      <svg class="kit-svg" viewBox="0 0 64 58" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 6L6 16L13 26L19 22V52H45V22L51 26L58 16L46 6H38C36.5 10.5 27.5 10.5 26 6H18Z" fill="${main}" stroke="${acc}" stroke-width="2.4"/>
        <path d="M25 6C26.5 11.5 37.5 11.5 39 6" stroke="${acc}" stroke-width="2.4"/>
        <line x1="32" y1="14" x2="32" y2="50" stroke="${acc}" stroke-opacity="0.22" stroke-width="4"/>
      </svg>
    `;
  }

  function pitchLinesSVG() {
    return `
      <svg class="pitch-lines-svg" viewBox="0 0 600 440" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="14" width="568" height="412" rx="6" stroke="#f4dfaa" stroke-width="1.2"/>
        <line x1="16" y1="220" x2="584" y2="220" stroke="#f4dfaa" stroke-width="1.2"/>
        <circle cx="300" cy="220" r="56" stroke="#f4dfaa" stroke-width="1.2"/>
        <circle cx="300" cy="220" r="3" fill="#f4dfaa"/>
        <rect x="175" y="14" width="250" height="72" stroke="#f4dfaa" stroke-width="1.2"/>
        <rect x="235" y="14" width="130" height="28" stroke="#f4dfaa" stroke-width="1.2"/>
        <rect x="175" y="354" width="250" height="72" stroke="#f4dfaa" stroke-width="1.2"/>
      </svg>
    `;
  }

  function updateCountdown() {
    const el = document.getElementById("deadlineCountdown");
    if (!el) return;
    const target = new Date(window.FPL_DATA.meta.deadlineISO).getTime();
    const diff = target - Date.now();
    if (diff <= 0) { el.textContent = `GW${curGW()} LIVE`; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    el.textContent = `(${d}d ${h}h ${m}m)`;
  }

  function executeTransfer(outId, inId) {
    const gw = curGW();
    if (state.ft <= 0) {
      showToast(`0 Free Transfers left for GW${gw} — Undo or wait for GW${gw + 1} to avoid a -4 hit`);
      return false;
    }
    const outP = window.FPLEngine.getPlayer(outId);
    const inP = window.FPLEngine.getPlayer(inId);
    if (!outP || !inP || !state.squadIds.includes(outId) || state.squadIds.includes(inId)) return false;

    const sellPrice = window.FPLEngine.getSellingPrice(outP);
    if (inP.price > +(sellPrice + state.bank + 0.001).toFixed(2)) {
      showToast(`Over budget: ${outP.name} sells for £${sellPrice.toFixed(1)}m + £${state.bank.toFixed(1)}m ITB < £${inP.price.toFixed(1)}m`);
      return false;
    }

    const prevSnapshot = {
      gw, outId, inId,
      outName: outP.name, outTeam: outP.team, outPrice: sellPrice,
      inName: inP.name, inTeam: inP.team, inPrice: inP.price,
      prevBank: state.bank,
      prevFT: state.ft,
      prevCap: state.captainId,
      prevVC: state.viceCaptainId
    };

    state.squadIds = state.squadIds.map(id => id === outId ? inId : id);
    state.bank = Math.max(0, +(state.bank + sellPrice - inP.price).toFixed(1));
    state.ft = Math.max(0, state.ft - 1);
    if (state.captainId === outId) state.captainId = inId;
    if (state.viceCaptainId === outId) state.viceCaptainId = inId;
    state.appliedMoves = [...(state.appliedMoves || []), prevSnapshot];
    saveState();
    renderAll(false);
    showToast(`GW${gw} Transfer Locked: ${outP.name} → ${inP.name} (${state.ft} FT left · £${state.bank.toFixed(1)}m ITB)`);
    return true;
  }

  function undoLastTransfer() {
    if (!state.appliedMoves || state.appliedMoves.length === 0) return;
    const last = state.appliedMoves[state.appliedMoves.length - 1];
    state.squadIds = state.squadIds.map(id => id === last.inId ? last.outId : id);
    state.bank = last.prevBank;
    state.ft = last.prevFT;
    state.captainId = last.prevCap;
    state.viceCaptainId = last.prevVC;
    state.appliedMoves = state.appliedMoves.slice(0, -1);
    saveState();
    renderAll(false);
    showToast(`Undid Transfer: Restored ${last.outName} (${state.ft} FT · £${state.bank.toFixed(1)}m ITB)`);
  }

  function syncDynamicGWLabels() {
    const startGW = curGW();
    const endGW = window.FPLEngine.getHorizonEndGW(startGW, 8);
    const rangeStr = `GW${startGW}–GW${endGW}`;

    document.getElementById("hdrTeamPill").textContent = `${window.FPL_DATA.meta.teamName} · #${window.FPL_DATA.meta.managerId} · ${window.FPL_DATA.meta.totalPoints} pts`;
    document.getElementById("hdrDeadlineLabel").innerHTML = `GW${startGW} Lock: <strong style="color:var(--gold-bright)">${window.FPL_DATA.meta.deadlineDisplay}</strong>`;
    document.getElementById("navTabFixtures").textContent = `${rangeStr} Matrix`;
    document.getElementById("pitchTitleGW").textContent = `GW${startGW}`;
    document.getElementById("pitchProjGW").textContent = `GW${startGW}`;
    document.getElementById("transferRangeLabel").textContent = rangeStr;
    document.getElementById("watchlistRangeLabel").textContent = rangeStr;
    document.getElementById("matrixRangeLabel").textContent = rangeStr;
    document.getElementById("ensembleGWLabel").textContent = `GW${startGW}`;

    // Keep selectedCapGW inside active window
    if (state.selectedCapGW < startGW || state.selectedCapGW > endGW) {
      state.selectedCapGW = startGW;
    }

    // Dynamically populate Captaincy GW selector buttons for GW[startGW..endGW]
    const capSel = document.getElementById("capGwSelector");
    const capBtns = [];
    for (let g = startGW; g <= endGW; g++) {
      capBtns.push(`<button class="pill-btn ${g === state.selectedCapGW ? "active" : ""}" data-gw="${g}">GW${g}</button>`);
    }
    capSel.innerHTML = capBtns.join("");
    capSel.querySelectorAll(".pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.selectedCapGW = parseInt(btn.dataset.gw, 10);
        capSel.querySelectorAll(".pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        renderCaptaincy();
      });
    });

    // Populate Wildcard 2 & Free Hit 2 dropdowns across GW20..38, defaulted to the Coordinated Blueprint (e.g. WC32 & FH34 — NEVER GW20 & GW21!)
    const chipStart = Math.max(20, startGW);
    const bp = window.FPLEngine.generateCoordinatedChipPlan(state.squadIds, state.chipBlueprint || "optimal");
    const wcSel = document.getElementById("wcTargetGW");
    const fhSel = document.getElementById("fhTargetGW");
    const prevWC = parseInt(wcSel.value, 10);
    const prevFH = parseInt(fhSel.value, 10);
    const defaultWC = (prevWC >= chipStart && prevWC <= 38) ? prevWC : bp.wcGW;
    const defaultFH = (prevFH >= chipStart && prevFH <= 38) ? prevFH : bp.fhGW;

    const wcOpts = [], fhOpts = [];
    for (let g = chipStart; g <= 38; g++) {
      const wcTag = g === bp.wcGW ? " ★" : "";
      const fhTag = g === bp.fhGW ? " ★" : "";
      wcOpts.push(`<option value="${g}" ${g === defaultWC ? "selected" : ""}>GW${g}${wcTag}</option>`);
      fhOpts.push(`<option value="${g}" ${g === defaultFH ? "selected" : ""}>GW${g}${fhTag}</option>`);
    }
    wcSel.innerHTML = wcOpts.join("");
    fhSel.innerHTML = fhOpts.join("");
  }

  let lastAutoUnlockReason = "";

  function getStableTransferPlan(forceRecalc = false, allowLockSave = true) {
    if (!forceRecalc && state.lockedPlan) {
      const check = window.FPLEngine.validateAndHydrateLockedPlan(
        state.lockedPlan,
        state.squadIds,
        state.bank,
        state.ft,
        state.appliedMoves
      );
      if (check.valid) {
        return { ...check.result, isLocked: true };
      }
      if (!check.silent && check.reason) {
        lastAutoUnlockReason = check.reason;
      }
    }

    const fresh = window.FPLEngine.suggest8WeekTransfers(
      state.squadIds,
      state.bank,
      state.ft,
      state.appliedMoves
    );

    if (allowLockSave) {
      state.lockedPlan = window.FPLEngine.serializeTransferPlan(
        fresh,
        state.squadIds,
        state.bank,
        state.ft,
        state.appliedMoves
      );
      saveState();
    }
    return { ...fresh, isLocked: allowLockSave };
  }

  function renderHeader() {
    syncDynamicGWLabels();
    const gw = curGW();
    const squadVal = state.squadIds.reduce((s, id) => s + (window.FPLEngine.getPlayer(id)?.price || 0), 0);
    const liveSt = window.FPLEngine.getLiveState();
    const lastGW = (liveSt && liveSt.liveGW) || window.FPL_DATA.meta.lastGW || Math.max(1, gw - 1);
    const lastGWPts = (liveSt && liveSt.myLiveScore && typeof liveSt.myLiveScore.netPts === "number")
      ? liveSt.myLiveScore.netPts
      : (typeof window.FPL_DATA.meta.lastGWPoints === "number" ? window.FPL_DATA.meta.lastGWPoints : 60);
    document.getElementById("hdrLastGWLabel").textContent = (liveSt && liveSt.liveIsActive) ? `GW${lastGW} LIVE` : `GW${lastGW} Points`;
    document.getElementById("hdrLastGWPts").textContent = `${lastGWPts} pts`;
    document.getElementById("hdrSquadVal").textContent = `£${squadVal.toFixed(1)}m`;
    document.getElementById("inputBank").value = state.bank.toFixed(1);
    document.getElementById("inputFT").value = state.ft;
    const primaryLeague = window.FPL_DATA.meta.leagues[0];
    document.getElementById("hdrGap").textContent = `-${primaryLeague.gapToFirst} / -${primaryLeague.gapToNext}${primaryLeague.gapToNextNote ? "*" : ""}`;

    const rmt = window.FPLEngine.rateMyTeam(state.squadIds, state.bank, gw);
    const plan = getStableTransferPlan(false, state.planLockSynced);
    const cap = window.FPLEngine.suggestCaptaincy(state.squadIds, gw);

    document.getElementById("badgeRMT").textContent = `${rmt.grade} · ${rmt.overall}`;
    document.getElementById("badgeTransfers").textContent = `+${plan.cumulativeGain} xP`;
    document.getElementById("badgeCaptain").textContent = cap.optimal.name;
  }

  function renderPitch() {
    const planGW = curGW();
    const liveSt = window.FPLEngine.getLiveState();
    const canShowLive = Boolean(liveSt && liveSt.liveIsActive);
    const showingLive = canShowLive && state.pitchViewMode !== "next";
    const displayGW = showingLive ? liveSt.liveGW : planGW;

    const bannerSlot = document.getElementById("liveBannerSlot");
    if (bannerSlot) {
      if (canShowLive) {
        const sc = liveSt.myLiveScore || { netPts: 60, playedCount: 7, playingCount: 0, leftCount: 4 };
        const syncNote = liveSyncActive
          ? `Autopilot Live (${liveSt.via || "API"} · auto-refresh 60s)`
          : "Tap Sync #295533 for live player-by-player scores";
        bannerSlot.innerHTML = `
          <div class="live-gw-banner">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:10px;">
              <span class="mono" style="font-size:12px; font-weight:700; color:var(--emerald-text);"><span class="live-dot"></span>GW${liveSt.liveGW} LIVE</span>
              <span class="mono" style="font-size:17px; font-weight:800; color:var(--gold-bright);">${sc.netPts} pts</span>
              <span style="font-size:11.5px; color:var(--ink-2);">${sc.playedCount} played${sc.playingCount ? ` · ${sc.playingCount} playing` : ""} · ${sc.leftCount} left</span>
              <span style="font-size:10.5px; color:var(--ink-3);">(${syncNote})</span>
            </div>
            <div class="pill-group" id="pitchModeToggle">
              <button class="pill-btn ${showingLive ? "active" : ""}" data-pmode="live">GW${liveSt.liveGW} Live</button>
              <button class="pill-btn ${!showingLive ? "active" : ""}" data-pmode="next">GW${planGW} Plan</button>
            </div>
          </div>
        `;
        bannerSlot.querySelectorAll("[data-pmode]").forEach(btn => {
          btn.addEventListener("click", () => {
            state.pitchViewMode = btn.dataset.pmode;
            saveState();
            renderPitch();
          });
        });
      } else {
        bannerSlot.innerHTML = "";
      }
    }

    document.getElementById("pitchTitleGW").textContent = showingLive ? `GW${displayGW} Live` : `GW${displayGW}`;
    document.getElementById("pitchProjGW").textContent = `GW${displayGW}`;

    const container = document.getElementById("pitchContainer");
    const lineup = window.FPLEngine.pickBestLineup(state.squadIds, displayGW);

    // If showingLive and we have the exact locked GW16 starters/bench from FPL picks, preserve exact locked XI order
    let starters = lineup.starters;
    let bench = lineup.bench;
    if (showingLive && liveSt.liveStartersIds && liveSt.liveStartersIds.length === 11 && liveSt.liveBenchIds && liveSt.liveBenchIds.length === 4) {
      const allMap = new Map([...lineup.starters, ...lineup.bench].map(p => [p.id, p]));
      const lockedSt = liveSt.liveStartersIds.map(id => allMap.get(id)).filter(Boolean);
      const lockedBn = liveSt.liveBenchIds.map(id => allMap.get(id)).filter(Boolean);
      if (lockedSt.length === 11 && lockedBn.length === 4) {
        starters = lockedSt;
        bench = lockedBn;
      }
    }

    const gks = starters.filter(p => p.pos === "GKP");
    const defs = starters.filter(p => p.pos === "DEF");
    const mids = starters.filter(p => p.pos === "MID");
    const fwds = starters.filter(p => p.pos === "FWD");

    function cardHTML(p) {
      const isCap = p.id === state.captainId;
      const isVC = p.id === state.viceCaptainId;
      const posFDR = (p.pos === "GKP" || p.pos === "DEF") ? p.fx.defFDR : p.fx.attFDR;
      const lp = showingLive && liveSt.liveByLocalId ? liveSt.liveByLocalId[p.id] : null;

      let bottomTag = `<span class="p-fx ${fxPillClass(p.fx, posFDR)}">${p.fx.label}</span>`;
      let metaLine = `£${p.price.toFixed(1)} · ${p.gwXPts.toFixed(1)} xP`;
      if (showingLive && lp && (lp.played || lp.playing)) {
        const ptsCls = lp.displayPts >= 10 ? "haul" : (lp.displayPts >= 5 ? "solid" : "blank");
        const liveSuffix = lp.playing ? " LIVE" : "";
        bottomTag = `<span class="p-live-pts ${ptsCls}">${lp.displayPts} pts${liveSuffix}</span>`;
        metaLine = `${lp.minutes}' · ${p.fx.label}`;
      }

      return `
        <div class="player-card ${isCap ? "is-captain" : ""}" data-pid="${p.id}">
          ${isCap ? '<span class="cap-badge">C</span>' : (isVC ? '<span class="cap-badge vc">V</span>' : "")}
          ${statusBadgeHTML(p, true)}
          ${kitSVG(p.team, p.pos === "GKP")}
          <div class="p-name">${p.name}</div>
          <div class="p-meta">${metaLine}</div>
          ${bottomTag}
        </div>
      `;
    }

    container.innerHTML = `
      ${pitchLinesSVG()}
      <div class="pitch-row">${gks.map(cardHTML).join("")}</div>
      <div class="pitch-row">${defs.map(cardHTML).join("")}</div>
      <div class="pitch-row">${mids.map(cardHTML).join("")}</div>
      <div class="pitch-row">${fwds.map(cardHTML).join("")}</div>
      <div class="pitch-bench">
        <div class="bench-label">Substitutes &middot; ${showingLive ? `GW${displayGW} Locked Bench` : `Optimal ${lineup.formation} Selected for GW${displayGW}`}</div>
        <div class="pitch-row" style="margin-bottom:0">${bench.map(cardHTML).join("")}</div>
      </div>
      <div class="status-legend">
        <strong style="color:var(--gold-bright)">Status:</strong>
        <span><span class="status-inline status-inj" style="margin-left:0">INJ 0%</span> Out</span>
        <span><span class="status-inline status-doubt" style="margin-left:0">DOUBT 75%</span> Knock</span>
        <span><span class="status-inline status-yc" style="margin-left:0">4 YC</span> 1 From Ban</span>
        <span><span class="status-inline status-rot" style="margin-left:0">ROTATION</span> Mins Risk</span>
        <span><span class="status-inline status-bench" style="margin-left:0">BENCH 0m</span> Lost XI</span>
      </div>
    `;

    const capPlayer = starters.find(p => p.id === state.captainId) || starters[0];
    const totalWithCap = +(lineup.xiSum + (capPlayer ? capPlayer.gwXPts : 0)).toFixed(1);
    document.getElementById("pitchProjTotal").textContent = showingLive && liveSt.myLiveScore
      ? `${liveSt.myLiveScore.netPts} LIVE pts (Est ${totalWithCap} xP)`
      : `${totalWithCap} xPts`;
    document.getElementById("pitchBenchTotal").textContent = `${lineup.benchSum} xPts`;

    container.querySelectorAll(".player-card").forEach(el => {
      el.addEventListener("click", () => openPlayerModal(el.dataset.pid));
    });
  }

  function renderMiniLeagues() {
    const el = document.getElementById("miniLeaguesContainer");
    const remGWs = Math.max(1, 39 - curGW());
    const activeId = state.selectedLeagueTable || "sachdev-pl";
    const tables = window.FPL_DATA.meta.leagueTables || {};
    const standings = tables[activeId] || [];
    const activeLeague = window.FPL_DATA.meta.leagues.find(l => l.id === activeId) || window.FPL_DATA.meta.leagues[0];
    const hasPending = standings.some(r => r.pending);
    const myTotal = window.FPL_DATA.meta.totalPoints || 833;
    const liveSt = window.FPLEngine.getLiveState();
    const lastGWLabel = liveSyncActive && liveSt && liveSt.liveIsActive
      ? `GW${liveSt.liveGW} LIVE`
      : (liveSyncActive && liveSt ? `GW${liveSt.liveGW}` : `GW15`);

    const switcherHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div class="pill-group" id="leagueTableSwitcher">
          <button class="pill-btn ${activeId === "sachdev-pl" ? "active" : ""}" data-lid="sachdev-pl">#1 Sachdev PL</button>
          <button class="pill-btn ${activeId === "park-legends" ? "active" : ""}" data-lid="park-legends">#2 Park Legends</button>
          <button class="pill-btn ${activeId === "lallu-ki-laveena" ? "active" : ""}" data-lid="lallu-ki-laveena">#3 Lallu ki laveena</button>
        </div>
        ${liveSyncActive
          ? `<span style="font-size:10.5px; color:var(--emerald-text); font-weight:600;"><span class="live-dot" style="width:6px;height:6px;margin-right:4px;"></span>Live Autopilot (${liveSt && liveSt.via ? liveSt.via : "API"})</span>`
          : '<span style="font-size:10.5px; color:var(--amber-text);">Saved GW15 Final · Tap Sync #295533 for Live</span>'}
      </div>
    `;

    const tableHTML = `
      <div class="card-subtle" style="margin-bottom:14px; padding:12px 14px; border-color:var(--gold-border);">
        ${switcherHTML}
        <table class="royal-table" style="font-size:12px;">
          <thead>
            <tr><th style="padding:6px;">#</th><th style="padding:6px;">Team (${activeLeague.name})</th><th style="padding:6px;">${lastGWLabel}</th><th style="padding:6px;">Total</th><th style="padding:6px;">vs ${window.FPL_DATA.meta.teamName}</th></tr>
          </thead>
          <tbody>
            ${standings.map(r => {
              const myEntry = standings.find(x => x.isMe);
              const refTotal = myEntry ? myEntry.total : myTotal;
              const diff = r.total - refTotal;
              const gapStr = r.isMe ? "YOU" : (diff > 0 ? `-${diff}${r.pending ? "*" : ""}` : `+${Math.abs(diff)}`);
              const gapColor = r.isMe ? "var(--gold-bright)" : (diff > 0 ? "var(--crimson-text)" : "var(--emerald-text)");
              return `
                <tr style="${r.isMe ? "background:rgba(139,92,246,0.16);" : ""}">
                  <td class="mono" style="padding:6px; color:var(--gold-primary)">${r.pos}</td>
                  <td style="padding:6px;">
                    <strong>${r.team}</strong>
                    <div style="font-size:10.5px; color:var(--ink-3)">${r.manager}${r.pending ? ` · <span style="color:var(--amber-text)">${r.pending}</span>` : ""}</div>
                  </td>
                  <td class="mono" style="padding:6px;">${r.gw15}</td>
                  <td class="mono" style="padding:6px; font-weight:700;">${r.total}</td>
                  <td class="mono" style="padding:6px; color:${gapColor}; font-weight:700;">${gapStr}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;

    const maxGap = Math.max(...window.FPL_DATA.meta.leagues.map(l => l.gapToFirst || 0));

    el.innerHTML = tableHTML + window.FPL_DATA.meta.leagues.map(lg => {
      const perGWFirst = (lg.gapToFirst / remGWs).toFixed(2);
      return `
        <div class="league-card ${lg.priority === 1 ? "priority-1" : ""}" style="cursor:pointer;" data-card-lid="${lg.id}">
          <div class="league-top">
            <div>
              <strong style="font-size:14px; color:${lg.priority === 1 ? "var(--gold-bright)" : "var(--ink-1)"}">${lg.name}</strong>
              <div style="font-size:11px; color:var(--ink-3)">Weight ${Math.round(lg.weight * 100)}% &middot; #${lg.rank} of ${lg.totalManagers} &middot; Leader: ${lg.leaderName}</div>
            </div>
            <span class="priority-badge">PRIORITY #${lg.priority}</span>
          </div>
          <div class="league-stats">
            <div class="league-stat-box"><span>Behind Next</span><strong style="color:var(--crimson-text)">-${lg.gapToNext}${lg.gapToNextNote ? "*" : ""} pts</strong></div>
            <div class="league-stat-box"><span>Behind #1</span><strong style="color:var(--gold-bright)">-${lg.gapToFirst} pts</strong></div>
            <div class="league-stat-box"><span>To Win #1</span><strong style="color:var(--emerald-text)">+${perGWFirst} / GW</strong></div>
          </div>
        </div>
      `;
    }).join("") + `
      <div style="font-size:12px; color:var(--ink-2); padding:10px 13px; border-radius:10px; background:var(--emerald-bg); border:1px solid var(--emerald-border); line-height:1.5;">
        <strong style="color:var(--emerald-text)">Autopilot Sweep Math (${remGWs} GWs left):</strong> Averaging <strong>+${(maxGap / remGWs).toFixed(2)} pts/GW</strong> sweeps all three leagues outright. Standings &amp; gaps refresh automatically after every Gameweek.
      </div>
    `;

    el.querySelectorAll("[data-lid], [data-card-lid]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.selectedLeagueTable = btn.dataset.lid || btn.dataset.cardLid;
        renderMiniLeagues();
      });
    });
  }

  function renderRMT() {
    const gw = curGW();
    const rmt = window.FPLEngine.rateMyTeam(state.squadIds, state.bank, gw);
    const circ = 2 * Math.PI * 50;
    const offset = circ * (1 - rmt.overall / 100);

    document.getElementById("rmtContent").innerHTML = `
      <div class="rmt-hero">
        <div class="gauge-wrap">
          <svg width="122" height="122" viewBox="0 0 122 122">
            <circle cx="61" cy="61" r="50" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="9"/>
            <circle cx="61" cy="61" r="50" fill="none" stroke="url(#goldGrad)" stroke-width="9"
              stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" transform="rotate(-90 61 61)"/>
            <defs><linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#9c7a30"/><stop offset="100%" stop-color="#f4dfaa"/></linearGradient></defs>
          </svg>
          <div class="gauge-center">
            <div class="gauge-score">${rmt.overall}</div>
            <div class="gauge-grade">GRADE ${rmt.grade}</div>
          </div>
        </div>
        <div style="flex:1; min-width:210px;">
          <div style="font-size:13px; color:var(--ink-1); line-height:1.5; margin-bottom:10px;">${rmt.verdict}</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <span class="id-pill">GW${gw} XI+C: ${rmt.gwProjectedWithCap} xP</span>
            <span class="id-pill">Best XI: ${rmt.formation}</span>
            <span class="id-pill emerald">Bench: ${rmt.benchXPts} xP</span>
          </div>
        </div>
      </div>

      <div class="pillar-grid">
        ${rmt.pillars.map(p => `
          <div class="pillar-item">
            <div class="pillar-row"><span>${p.name}</span><strong class="mono" style="color:var(--gold-bright)">${p.score}/100</strong></div>
            <div class="bar-track"><div class="bar-fill ${p.score >= 82 ? "emerald" : (p.score < 68 ? "crimson" : "")}" style="width:${p.score}%"></div></div>
          </div>
        `).join("")}
      </div>

      <div class="grid-2-eq">
        <div>
          <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.1em; color:var(--emerald-text); font-weight:700; margin-bottom:8px;">Core Strengths</div>
          <ul class="bullet-list">${rmt.strengths.map(s => `<li>${s}</li>`).join("")}</ul>
        </div>
        <div>
          <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.1em; color:var(--crimson-text); font-weight:700; margin-bottom:8px;">Priority Upgrades</div>
          <ul class="bullet-list warn">${rmt.weaknesses.map(w => `<li>${w}</li>`).join("")}</ul>
        </div>
      </div>
    `;
  }

  function renderTrustShieldBar() {
    const bar = document.getElementById("trustShieldBar");
    const isOn = window.FPLEngine.isTrustShieldOn();
    const excluded = new Set(window.FPLEngine.getExcludedClubs());
    const toggleableClubs = ["HUL", "CVC", "IPS", "SUN", "CRY", "MUN", "FUL", "NFO"];

    bar.innerHTML = `
      <div class="trust-shield-bar ${isOn ? "" : "off"}">
        <div style="display:flex; align-items:center; gap:10px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${isOn ? "#6ee7b7" : "#fcd34d"}" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          <div>
            <div style="font-size:12.5px; font-weight:700; color:${isOn ? "var(--emerald-text)" : "var(--amber-text)"}">
              Trust Shield ${isOn ? "ACTIVE" : "PAUSED"} &mdash; Nailed Starters &amp; Proven PL Clubs (Incl. BOU / NEW / AVL / CHE)
            </div>
            <div style="font-size:11px; color:var(--ink-3)">Blocks leaky promoted defenses (Hull/Coventry/Ipswich/Sunderland/Palace) &amp; auto-blocks rotation traps via live FPL starts</div>
          </div>
        </div>
        <div class="club-chip-row">
          ${toggleableClubs.map(c => `
            <button class="club-chip ${excluded.has(c) ? "blocked" : ""}" data-toggle-club="${c}" title="${excluded.has(c) ? `Click to allow ${c}` : `Click to block ${c}`}">
              ${c}
            </button>
          `).join("")}
          <button class="btn-ghost" id="btnToggleTrustShield" style="padding:4px 10px; font-size:11px;">${isOn ? "Pause Shield" : "Enable Shield"}</button>
        </div>
        ${(state.skippedByGW && Object.keys(state.skippedByGW).length > 0) ? `
          <div style="width:100%; display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding-top:8px; border-top:1px solid var(--hairline);">
            <span style="font-size:11px; color:var(--ink-3);">Skipped for specific GW only (click to restore):</span>
            ${Object.entries(state.skippedByGW).flatMap(([gwKey, pids]) => (pids || []).map(pid => {
              const bp = window.FPLEngine.getPlayer(pid);
              return `<button class="club-chip blocked" data-unskip-gw="${gwKey}" data-unskip-player="${pid}">GW${gwKey}: ${bp ? bp.name : pid} &times;</button>`;
            })).join("")}
          </div>
        ` : ""}
      </div>
    `;

    bar.querySelectorAll("[data-unskip-player]").forEach(btn => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.unskipPlayer;
        const gwKey = btn.dataset.unskipGw;
        state.skippedByGW = window.FPLEngine.toggleSkipForGW(pid, gwKey);
        state.lockedPlan = null;
        saveState();
        getStableTransferPlan(true, true);
        renderAll(false);
        showToast(`Restored player for GW${gwKey} & recalculated plan`);
      });
    });

    bar.querySelectorAll("[data-toggle-club]").forEach(btn => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.toggleClub;
        state.excludedClubs = window.FPLEngine.toggleExcludedClub(code);
        saveState();
        renderAll(false);
        const nowBlocked = state.excludedClubs.includes(code);
        showToast(nowBlocked ? `Blocked ${code} from recommendations` : `Unblocked ${code}`);
      });
    });

    document.getElementById("btnToggleTrustShield").addEventListener("click", () => {
      state.trustShield = !state.trustShield;
      window.FPLEngine.setTrustShield(state.trustShield);
      saveState();
      renderAll(false);
      showToast(state.trustShield ? "Trust Shield Enabled" : "Trust Shield Paused");
    });
  }

  function renderTransfers() {
    renderTrustShieldBar();
    const gwNow = curGW();
    const res = getStableTransferPlan(false, state.planLockSynced);
    const totalMoves = res.plan.reduce((s, p) => s + p.moves.length, 0) + (state.appliedMoves ? state.appliedMoves.length : 0);
    const totalRolls = res.plan.filter(p => p.action === "ROLL").length;
    const hasApplied = state.appliedMoves && state.appliedMoves.length > 0;

    document.getElementById("transferSummaryBanner").innerHTML = `
      <div class="grid-3">
        <div class="metric-chip"><label>8-GW Remaining Net Gain</label><div class="val emerald">+${res.cumulativeGain} xPts</div></div>
        <div class="metric-chip"><label>Planned Actions (GW${res.startGW}–${res.endGW})</label><div class="val gold">${totalMoves} Trusted Moves &middot; ${totalRolls} Rolls</div></div>
        <div class="metric-chip"><label>Projected Bank After GW${res.endGW}</label><div class="val">£${res.finalBank.toFixed(1)}m ITB</div></div>
      </div>
      <div style="margin-top:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:9px 14px; border-radius:10px; background:rgba(217,182,98,0.08); border:1px solid var(--gold-border);">
        <div style="font-size:12px; color:var(--gold-bright); font-weight:600;">
          PLAN LOCKED &mdash; Staying on this exact 8-GW roadmap across reloads. Auto-updates ONLY if a suspension, injury, or price-out occurs.
        </div>
        ${lastAutoUnlockReason ? `<span class="id-pill" style="background:rgba(245,158,11,0.18); border-color:rgba(245,158,11,0.5); color:var(--amber-text);">Auto-Updated: ${lastAutoUnlockReason}</span>` : `<span class="id-pill emerald">LOCKED${state.lockedPlan && state.lockedPlan.lockedAt ? " · " + new Date(state.lockedPlan.lockedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : ""}</span>`}
      </div>
      ${hasApplied ? `
        <div style="margin-top:10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:10px 14px; border-radius:10px; background:var(--emerald-bg); border:1px solid var(--emerald-border);">
          <div style="font-size:12.5px; color:var(--emerald-text); font-weight:600;">
            GW${gwNow} Locked (${state.appliedMoves.length} applied &middot; ${state.ft} FT left &middot; £${state.bank.toFixed(1)}m ITB):
            ${state.appliedMoves.map(m => `<span class="mono" style="margin-left:6px; color:var(--ink-1)">${m.outName} &rarr; ${m.inName}</span>`).join(", ")}
          </div>
          <button class="btn-ghost" id="btnUndoTransfer" style="padding:5px 12px; font-size:11.5px; border-color:var(--emerald-border); color:var(--emerald-text);">Undo Last Transfer</button>
        </div>
      ` : ""}
    `;

    document.getElementById("transferRoadmap").innerHTML = res.plan.map(step => {
      const isRoll = step.action === "ROLL";
      const isLocked = step.action === "LOCKED" || step.action === "HOLD (0 FT)";
      const isChipGW = step.gw === 20;

      const appliedHTML = (step.appliedMoves && step.appliedMoves.length > 0)
        ? step.appliedMoves.map(m => `
            <div class="swap-row">
              <span class="id-pill emerald">APPLIED</span>
              <span class="swap-tag out" style="opacity:0.8">OUT: ${m.outName} (${m.outTeam}, £${m.outPrice.toFixed(1)}m)</span>
              <span style="color:var(--emerald-text); font-weight:700">&rarr;</span>
              <span class="swap-tag in">IN: ${m.inName} (${m.inTeam}, £${m.inPrice.toFixed(1)}m)</span>
            </div>
          `).join("")
        : "";

      const movesHTML = step.moves.map(m => `
        <div class="swap-row">
          <span class="swap-tag out">OUT: ${m.out.name} (${m.out.team}, Sell £${window.FPLEngine.getSellingPrice(m.out).toFixed(1)}m)${statusBadgeHTML(m.out)}</span>
          <span style="color:var(--gold-primary); font-weight:700">&rarr;</span>
          <span class="swap-tag in">IN: ${m.in.name} (${m.in.team}, £${m.in.price.toFixed(1)}m)${statusBadgeHTML(m.in)}</span>
          ${trustPillHTML(m.in)}
          <span class="id-pill">${m.horizonGain >= 0 ? "+" : ""}${m.horizonGain} xP</span>
          ${step.gw === gwNow && state.ft > 0 ? `<button class="btn-gold" style="padding:5px 10px; font-size:11px;" data-apply-out="${m.out.id}" data-apply-in="${m.in.id}">Apply GW${gwNow} Move</button>` : ""}
          <button class="btn-ghost" style="padding:4px 8px; font-size:10.5px; color:var(--crimson-text); border-color:var(--crimson-border);" data-skip-gw="${step.gw}" data-skip-player="${m.in.id}" title="Skip ${m.in.name} for GW${step.gw}–GW${step.gw + 1} (keeps them eligible later & in WC/FH)">&times; Skip GW${step.gw}</button>
        </div>
        <div style="font-size:12px; color:var(--ink-2); margin-bottom:6px;">${m.reason}</div>
      `).join("");

      return `
        <div class="transfer-step ${isRoll ? "is-roll" : ""} ${(isChipGW || isLocked) ? "is-chip" : ""}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div>
              <strong style="font-family:var(--font-serif); color:var(--gold-bright); font-size:17px; letter-spacing:0.04em;">GAMEWEEK ${step.gw}</strong>
              <span style="font-size:11.5px; color:var(--ink-3); margin-left:8px;">${step.date}</span>
              ${isChipGW ? '<span class="id-pill emerald" style="margin-left:8px;">ALL 4 CHIPS RESTORED</span>' : ""}
              ${typeof step.comboNetGain === "number" ? `<span class="id-pill emerald" style="margin-left:8px;">NET +${step.comboNetGain} xP</span>` : ""}
            </div>
            <div style="display:flex; gap:8px; align-items:center; font-size:11.5px;">
              <span class="id-pill ${isLocked ? "emerald" : ""}">${step.action}</span>
              <span class="mono" style="color:var(--ink-2)">FT ${step.ftBefore}&rarr;${step.ftAfter} &middot; £${step.bankAfter.toFixed(1)}m &middot; XI ${step.xiXPts} xP</span>
            </div>
          </div>
          ${appliedHTML}
          ${isRoll ? `<div style="font-size:12.5px; color:#c4b5fd; margin-top:8px;">${step.note}</div>` : movesHTML}
          ${step.note && !isRoll ? `<div style="font-size:12px; color:var(--emerald-text); margin-top:6px;">${step.note}</div>` : ""}
        </div>
      `;
    }).join("");

    const undoBtn = document.getElementById("btnUndoTransfer");
    if (undoBtn) undoBtn.addEventListener("click", undoLastTransfer);

    document.querySelectorAll("[data-skip-player]").forEach(btn => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.skipPlayer;
        const gwKey = btn.dataset.skipGw;
        const bp = window.FPLEngine.getPlayer(pid);
        state.skippedByGW = window.FPLEngine.toggleSkipForGW(pid, gwKey);
        state.lockedPlan = null;
        lastAutoUnlockReason = "";
        saveState();
        getStableTransferPlan(true, true);
        renderAll(false);
        showToast(`Skipped ${bp ? bp.name : pid} for GW${gwKey} only (still available in future GWs)`);
      });
    });

    document.querySelectorAll("[data-apply-out]").forEach(btn => {
      btn.addEventListener("click", () => {
        executeTransfer(btn.dataset.applyOut, btn.dataset.applyIn);
      });
    });

    renderTargetsTable();
  }

  function renderTargetsTable() {
    const startGW = curGW();
    const pos = state.targetPos;
    const rows = window.FPL_DATA.players
      .filter(p => !state.squadIds.includes(p.id) && (window.FPLEngine.isTrustedTarget(p) || p.status === "i" || p.status === "d") && (pos === "ALL" || p.pos === pos))
      .map(p => ({ ...p, h: window.FPLEngine.projectHorizon(p, startGW, 8) }))
      .sort((a, b) => b.h.weightedEV - a.h.weightedEV)
      .slice(0, 20);

    document.getElementById("targetsTable").innerHTML = `
      <thead>
        <tr>
          <th>Player</th><th>Pos</th><th>Price</th><th>Trust Tier</th><th>8-GW xP</th><th>Avg FDR</th><th>Next 4 (GW${startGW}–${Math.min(38, startGW + 3)})</th><th>Note</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(p => {
          const next4 = p.h.perGW.slice(0, 4).map(g => `<span class="p-fx ${fxPillClass(g.fx, g.posFDR)}" style="margin-right:4px;">${g.fx.label}</span>`).join("");
          return `
            <tr>
              <td><strong>${p.name}</strong> <span style="color:var(--ink-3); font-size:11px;">${p.team}</span>${statusBadgeHTML(p)}</td>
              <td class="mono">${p.pos}</td>
              <td class="mono" style="color:var(--gold-bright)">£${p.price.toFixed(1)}m</td>
              <td>${trustPillHTML(p)}</td>
              <td class="mono" style="color:var(--emerald-text); font-weight:700">${p.h.totalXPts}</td>
              <td class="mono"><span class="p-fx fdr-${window.FPLEngine.fdrBucket(p.h.avgFDR)}">${p.h.avgFDR}</span></td>
              <td>${next4}</td>
              <td style="font-size:11.5px; color:var(--ink-2)">${p.flag || "Trusted 8-GW value"}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    `;
  }

  function renderCaptaincy() {
    const gwNow = curGW();
    const gw = state.selectedCapGW;
    const cap = window.FPLEngine.suggestCaptaincy(state.squadIds, gw);
    const pick = cap.optimal;
    const vice = cap.vice;
    const streakLabel = pick.fx.isDGW
      ? `DOUBLE GW LOCK · STREAK ${cap.streak}/2`
      : (cap.returnedAfterRest ? `RETURNED · STREAK ${cap.streak}/2` : (cap.topWasBlockedBy2Wks ? `ROTATED (2-WK CAP RULE) · STREAK 1/2` : `STREAK ${cap.streak}/2`));

    document.getElementById("captainCards").innerHTML = `
      <div class="captain-hero-card">
        <div style="display:flex; align-items:center; gap:16px; flex:1; min-width:260px;">
          <div style="transform:scale(1.25); flex-shrink:0;">${kitSVG(pick.team, pick.pos === "GKP")}</div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <span class="id-pill">GW${gw} ROYAL CAPTAIN PICK</span>
              <span class="id-pill emerald">${streakLabel}</span>
              <span class="id-pill">${pick.riskRating.toUpperCase()} (${pick.eo}% EO)</span>
            </div>
            <div style="font-family:var(--font-serif); font-size:28px; font-weight:700; color:var(--gold-bright); line-height:1.05;">
              ${pick.fullName} <span style="font-family:var(--font-sans); font-size:14px; color:var(--ink-2); font-weight:500;">(${pick.team} &middot; ${pick.fx.label})</span>
            </div>
            <p style="font-size:12.5px; color:var(--ink-2); margin-top:7px; max-width:640px; line-height:1.5;">${cap.rationale}</p>
            <div style="font-size:12px; color:var(--ink-3); margin-top:6px;">
              Vice-Captain: <strong style="color:var(--ink-1)">${vice.name}</strong> (${vice.team} vs ${vice.fx.label} &middot; ${(vice.gwXPts * 2).toFixed(1)} 2× EV)
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; min-width:210px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div class="metric-chip" style="min-width:0;"><label>2× Cap EV</label><div class="val emerald">${(pick.gwXPts * 2).toFixed(1)} pts</div></div>
            <div class="metric-chip" style="min-width:0;"><label>2× Ceiling</label><div class="val gold">${(pick.gwCeiling * 2).toFixed(0)} pts</div></div>
          </div>
          ${gw === gwNow ? `<button class="btn-gold" style="width:100%" data-set-cap="${pick.id}" data-set-vc="${vice.id}">Lock ${pick.name} (C) &amp; ${vice.name} (V)</button>` : `<div class="id-pill" style="justify-content:center;">Scheduled for GW${gw}</div>`}
        </div>
      </div>
    `;

    document.getElementById("captainStrip").innerHTML = cap.scheduleList.map(item => `
      <div class="cap-gw-tile ${item.gw === gw ? "active" : ""}" data-strip-gw="${item.gw}">
        <div class="mono" style="font-size:10px; color:var(--ink-3);">GW${item.gw}</div>
        <div style="font-size:12.5px; font-weight:700; color:${item.gw === gw ? "var(--gold-bright)" : "var(--ink-1)"}; margin:3px 0 2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.captain.name}</div>
        <div class="mono" style="font-size:10px; color:${item.captain.fx.isDGW ? "var(--gold-bright)" : "var(--emerald-text)"};">${item.captain.fx.label}</div>
        <div class="mono" style="font-size:9.5px; color:var(--ink-3); margin-top:3px;">${(item.captain.gwXPts * 2).toFixed(1)} xP &middot; ${item.streak}/2</div>
      </div>
    `).join("");

    document.querySelectorAll("[data-strip-gw]").forEach(tile => {
      tile.addEventListener("click", () => {
        state.selectedCapGW = parseInt(tile.dataset.stripGw, 10);
        document.querySelectorAll("#capGwSelector .pill-btn").forEach(b => {
          b.classList.toggle("active", parseInt(b.dataset.gw, 10) === state.selectedCapGW);
        });
        renderCaptaincy();
      });
    });

    document.querySelectorAll("[data-set-cap]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.captainId = btn.dataset.setCap;
        if (btn.dataset.setVc) state.viceCaptainId = btn.dataset.setVc;
        saveState();
        renderPitch();
        renderHeader();
        showToast(`GW${gwNow} Armband locked: ${window.FPLEngine.getPlayer(state.captainId).name} (C)`);
      });
    });

    document.getElementById("captainTable").innerHTML = `
      <thead><tr><th>Rank</th><th>Starter</th><th>GW${gw}</th><th>1× xP</th><th>2× EV</th><th>2× Ceil</th><th>EO%</th><th>Profile</th><th>vs Haaland</th></tr></thead>
      <tbody>
        ${cap.rankings.map((p, i) => `
          <tr style="${p.id === pick.id ? "background:rgba(217,182,98,0.1);" : ""}">
            <td class="mono" style="color:var(--gold-primary)">#${i + 1}</td>
            <td><strong>${p.name}</strong> <span style="color:var(--ink-3); font-size:11px;">${p.team} · ${p.pos}</span>${p.id === pick.id ? '<span class="id-pill" style="margin-left:6px; font-size:9px;">PICKED</span>' : ""}${statusBadgeHTML(p)}</td>
            <td><span class="p-fx ${fxPillClass(p.fx, p.pos === "DEF" || p.pos === "GKP" ? p.fx.defFDR : p.fx.attFDR)}">${p.fx.label}</span></td>
            <td class="mono">${p.gwXPts.toFixed(2)}</td>
            <td class="mono" style="color:var(--emerald-text); font-weight:700">${(p.gwXPts * 2).toFixed(1)}</td>
            <td class="mono" style="color:var(--gold-bright)">${(p.gwCeiling * 2).toFixed(0)}</td>
            <td class="mono">${p.eo}%</td>
            <td style="font-size:11.5px;">${p.riskRating}</td>
            <td class="mono" style="color:${p.evDiffVsHaaland >= 0 ? "var(--emerald-text)" : "var(--crimson-text)"}">${p.evDiffVsHaaland >= 0 ? "+" : ""}${p.evDiffVsHaaland}</td>
          </tr>
        `).join("")}
      </tbody>
    `;
  }

  function renderFixtureMatrix() {
    const startGW = curGW();
    const endGW = window.FPLEngine.getHorizonEndGW(startGW, 8);
    const myTeams = new Set(state.squadIds.map(id => window.FPLEngine.getPlayer(id).team));
    const gws = [];
    for (let g = startGW; g <= endGW; g++) gws.push(g);

    const rows = Object.values(window.FPL_DATA.teams).map(t => {
      const cells = gws.map(gw => {
        const fx = window.FPLEngine.getTeamFixture(t.short, gw);
        const val = state.fdrView === "att" ? fx.attFDR : (state.fdrView === "def" ? fx.defFDR : fx.overallFDR);
        return { fx, val };
      });
      const avg = +(cells.reduce((s, c) => s + c.val, 0) / cells.length).toFixed(2);
      return { team: t, cells, avg, inMySquad: myTeams.has(t.short) };
    }).sort((a, b) => a.avg - b.avg);

    document.getElementById("fixtureMatrixTable").innerHTML = `
      <thead>
        <tr>
          <th>Club (PL Pos · Trust)</th>
          ${gws.map(g => `<th>GW${g}<br><span style="font-size:9px; color:var(--ink-3)">${window.FPL_DATA.gwDates[g] || ""}</span></th>`).join("")}
          <th>Avg FDR</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => `
          <tr style="${state.highlightMyTeams && r.inMySquad ? "background:rgba(217,182,98,0.07);" : ""}">
            <td>
              <strong>${r.team.name}</strong>
              <span class="mono" style="font-size:10.5px; color:var(--ink-3)">#${r.team.pos}</span>
              <span class="trust-pill t${r.team.trust}" style="margin-left:4px;">T${r.team.trust}</span>
              ${r.inMySquad ? '<span class="id-pill" style="margin-left:4px; font-size:9px;">OWNED</span>' : ""}
            </td>
            ${r.cells.map(c => `<td><span class="p-fx ${fxPillClass(c.fx, c.val)}">${c.fx.label}</span></td>`).join("")}
            <td class="mono"><span class="p-fx fdr-${window.FPLEngine.fdrBucket(r.avg)}">${r.avg}</span></td>
          </tr>
        `).join("")}
      </tbody>
    `;
  }

  function renderChipSquadHTML(res) {
    const posOrder = ["GKP", "DEF", "MID", "FWD"];
    const grouped = posOrder.map(pos => {
      const list = res.squad.filter(p => p.pos === pos).sort((a, b) => b.hXPts - a.hXPts);
      return `
        <div style="margin-bottom:8px;">
          <span style="font-family:var(--font-mono); font-size:10px; color:var(--gold-primary); font-weight:700; letter-spacing:0.08em;">${pos} </span>
          ${list.map(p => `<span class="id-pill" style="margin:2px 3px;">${p.name} (${p.team} £${p.price.toFixed(1)} · ${p.nextFx})</span>`).join("")}
        </div>
      `;
    }).join("");

    return `
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
        <span class="id-pill">Cost £${res.totalCost}m (£${res.itb}m ITB)</span>
        <span class="id-pill emerald">GW${res.targetGW} XI: ${res.lineup.xiSum} xP</span>
        <span class="id-pill">C: ${res.captain.name} (${res.captain.fx.label})</span>
      </div>
      ${grouped}
      <div style="font-size:11.5px; color:var(--ink-2); margin-top:8px;">
        Differential Captain: <strong style="color:#c4b5fd">${res.differentialCap.name} (${res.differentialCap.fx.label})</strong> &middot; Formation: <strong class="mono">${res.lineup.formation}</strong>
      </div>
    `;
  }

  function renderChipsTab() {
    const bp = window.FPLEngine.generateCoordinatedChipPlan(state.squadIds, state.chipBlueprint || "optimal");
    document.getElementById("chipTargetWC").textContent = `Target: GW${bp.wcGW}`;
    document.getElementById("chipTargetBB").textContent = `Target: DGW${bp.bbGW}`;
    document.getElementById("chipTargetFH").textContent = `Target: BGW${bp.fhGW}`;
    document.getElementById("chipTargetTC").textContent = `Target: DGW${bp.tcGW}`;

    // Render Coordinated 4-Chip Master Plan
    document.getElementById("chipMasterPlan").innerHTML = `
      <div class="card-subtle" style="border-color:var(--gold-border-strong); background:linear-gradient(135deg, rgba(217,182,98,0.09), rgba(16,185,129,0.06));">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
          <div>
            <div style="font-family:var(--font-serif); font-size:20px; font-weight:700; color:var(--gold-bright);">${bp.headline}</div>
            <p style="font-size:12.5px; color:var(--ink-2); margin-top:4px; line-height:1.5;">${bp.summary}</p>
          </div>
          <span class="id-pill emerald">${bp.holdWindow}</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px; margin-top:12px;">
          ${bp.steps.map(s => `
            <div style="background:rgba(10,9,18,0.72); border:1px solid var(--hairline-strong); border-radius:11px; padding:12px 13px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
                <strong style="font-size:13px; color:var(--gold-bright)">${s.chip}</strong>
                <span class="id-pill" style="font-size:9.5px;">GW${s.gw}</span>
              </div>
              <div class="mono" style="font-size:10px; color:var(--emerald-text); font-weight:700; margin-bottom:5px;">${s.badge}</div>
              <div style="font-size:11.5px; color:var(--ink-2); line-height:1.45;">${s.why}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    const budget = +(state.squadIds.reduce((s, id) => s + (window.FPLEngine.getPlayer(id)?.price || 0), 0) + state.bank).toFixed(1);
    const wcGW = parseInt(document.getElementById("wcTargetGW").value, 10) || bp.wcGW;
    const wcStyle = document.getElementById("wcStyle").value;
    const fhGW = parseInt(document.getElementById("fhTargetGW").value, 10) || bp.fhGW;

    // Conflict Guard: explicitly warn if user manually picks WC and FH within 3 GWs of each other!
    const conflictEl = document.getElementById("chipConflictBanner");
    if (Math.abs(wcGW - fhGW) <= 3) {
      conflictEl.innerHTML = `
        <div class="status-banner status-doubt" style="margin-bottom:0;">
          <strong class="mono">CHIP CONFLICT</strong>
          <div>Previewing <strong>Wildcard (GW${wcGW})</strong> and <strong>Free Hit (GW${fhGW})</strong> back-to-back wastes your Wildcard structure. Recommended spacing: <strong>WC GW${bp.wcGW}</strong> + <strong>FH GW${bp.fhGW}</strong>.</div>
        </div>
      `;
    } else {
      conflictEl.innerHTML = "";
    }

    const maxLoadedGW = window.FPLEngine.getMaxFixtureGW();
    if (wcGW <= maxLoadedGW) {
      document.getElementById("wcOutput").innerHTML = renderChipSquadHTML(window.FPLEngine.buildOptimalSquad({ mode: "wildcard", targetGW: wcGW, budget, style: wcStyle }));
    } else {
      document.getElementById("wcOutput").innerHTML = `<div style="font-size:12.5px; color:var(--ink-2); padding:10px 0;">Syncing live GW${wcGW} fixtures from official FPL API... Click <strong>Sync #295533</strong> or wait 2 seconds for full-season GW24–GW38 fixtures to populate.</div>`;
    }

    if (fhGW <= maxLoadedGW) {
      document.getElementById("fhOutput").innerHTML = renderChipSquadHTML(window.FPLEngine.buildOptimalSquad({ mode: "freehit", targetGW: fhGW, budget, style: "chase" }));
    } else {
      document.getElementById("fhOutput").innerHTML = `<div style="font-size:12.5px; color:var(--ink-2); padding:10px 0;">Syncing live GW${fhGW} fixtures from official FPL API... Click <strong>Sync #295533</strong> or wait 2 seconds for full-season GW24–GW38 fixtures to populate.</div>`;
    }

    const chipData = window.FPLEngine.analyzeSecondHalfChips(state.squadIds);
    document.getElementById("tcTable").innerHTML = `
      <thead><tr><th>GW</th><th>Player</th><th>Fixture</th><th>3× EV</th><th>3× Ceil</th><th>Verdict</th></tr></thead>
      <tbody>
        ${chipData.tcTop.map((r, i) => `
          <tr style="${i === 0 ? "background:rgba(217,182,98,0.08);" : ""}">
            <td class="mono" style="color:var(--gold-bright); font-weight:700;">GW${r.gw}</td>
            <td><strong>${r.player.name}</strong> <span style="color:var(--ink-3); font-size:11px;">${r.player.team}</span></td>
            <td class="mono" style="font-size:11.5px;">${r.fx}</td>
            <td class="mono" style="color:var(--emerald-text); font-weight:700;">${r.tcTotalPts}</td>
            <td class="mono" style="color:var(--gold-bright);">${r.ceiling3x}</td>
            <td><span class="id-pill" style="font-size:9.5px;">${r.verdict}</span></td>
          </tr>
        `).join("")}
      </tbody>
    `;

    document.getElementById("bbTable").innerHTML = `
      <thead><tr><th>GW</th><th>Bench xP</th><th>15-Man xP</th><th>Active Bench</th><th>Matchups</th></tr></thead>
      <tbody>
        <tr style="background:rgba(217,182,98,0.09);">
          <td class="mono" style="color:var(--gold-bright); font-weight:700;">DGW${bp.bbGW}</td>
          <td class="mono" style="color:var(--emerald-text); font-weight:700;">+28–38</td>
          <td class="mono">115+</td>
          <td class="mono">4/4 (WC${bp.wcGW})</td>
          <td style="font-size:11px; color:var(--gold-bright)"><strong>Gold Standard:</strong> Wildcard GW${bp.wcGW} &rarr; Bench Boost DGW${bp.bbGW} (15 DGW players)</td>
        </tr>
        ${chipData.bbWindows.slice(0, 4).map(b => `
          <tr>
            <td class="mono" style="color:var(--ink-2); font-weight:700;">GW${b.gw}</td>
            <td class="mono" style="color:var(--ink-1);">+${b.benchXPts}</td>
            <td class="mono">${b.total15XPts}</td>
            <td class="mono">${b.benchPlaying}/4 <span style="font-size:10.5px; color:var(--ink-3)">(Single GW — Hold)</span></td>
            <td style="font-size:11px; color:var(--ink-3)">${b.benchPlayers.join(", ")}</td>
          </tr>
        `).join("")}
      </tbody>
    `;

    document.getElementById("chipCalendarGrid").innerHTML = window.FPL_DATA.chipSchedule.map(c => `
      <div class="league-card" style="margin-bottom:0;">
        <div class="league-top"><strong style="color:var(--gold-bright)">GW${c.gw} &middot; ${c.title}</strong><span class="priority-badge">${c.tag}</span></div>
        <div style="font-size:11px; color:var(--ink-3); margin-bottom:5px;">${c.date}</div>
        <p style="font-size:12px; color:var(--ink-2); line-height:1.45;">${c.desc}</p>
      </div>
    `).join("");
  }

  function renderPrices() {
    let list = [];
    if (state.priceFilter === "squad") {
      list = state.squadIds.map(id => window.FPLEngine.getPlayer(id)).filter(Boolean).sort((a, b) => a.priceTrend - b.priceTrend);
    } else if (state.priceFilter === "risers") {
      list = [...window.FPL_DATA.players].sort((a, b) => b.priceTrend - a.priceTrend).slice(0, 14);
    } else {
      list = [...window.FPL_DATA.players].sort((a, b) => a.priceTrend - b.priceTrend).slice(0, 14);
    }

    document.getElementById("pricePredictionTable").innerHTML = `
      <thead><tr><th>Player</th><th>Price</th><th>Target Progress</th><th>Status</th><th>Last Move</th></tr></thead>
      <tbody>
        ${list.map(p => {
          const isRise = p.priceTrend >= 0;
          const pct = Math.abs(p.priceTrend);
          const status = p.priceTrend >= 85 ? "RISE TONIGHT" : (p.priceTrend <= -75 ? "FALL ALERT" : (isRise ? "Rising" : "Cooling"));
          const color = p.priceTrend >= 85 ? "var(--emerald-text)" : (p.priceTrend <= -75 ? "var(--crimson-text)" : "var(--ink-2)");
          return `
            <tr>
              <td><strong>${p.name}</strong> <span style="font-size:11px; color:var(--ink-3)">${p.team} · ${p.pos}</span>${statusBadgeHTML(p)}</td>
              <td class="mono" style="color:var(--gold-bright)">£${p.price.toFixed(1)}m</td>
              <td style="min-width:136px;">
                <div style="font-size:10.5px; margin-bottom:3px;" class="mono"><span style="color:${color}">${isRise ? "+" : ""}${p.priceTrend}%</span></div>
                <div class="bar-track"><div class="bar-fill ${isRise ? "emerald" : "crimson"}" style="width:${pct}%"></div></div>
              </td>
              <td class="mono" style="font-size:11px; color:${color}; font-weight:700;">${status}</td>
              <td style="font-size:11.5px; color:var(--ink-3)">${p.recentChange}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    `;

    document.getElementById("recentPriceTable").innerHTML = `
      <thead><tr><th>Player</th><th>Date</th><th>Change</th><th>New Price</th></tr></thead>
      <tbody>
        ${window.FPL_DATA.recentPriceChanges.map(r => `
          <tr style="${r.inMyTeam ? "background:rgba(217,182,98,0.08);" : ""}">
            <td><strong>${r.name}</strong> <span style="font-size:11px; color:var(--ink-3)">${r.team}</span> ${r.inMyTeam ? '<span class="id-pill" style="font-size:9px;">YOUR XI</span>' : ""}</td>
            <td style="font-size:11.5px; color:var(--ink-3)">${r.date}</td>
            <td class="mono" style="font-weight:700; color:${r.dir === "up" ? "var(--emerald-text)" : "var(--crimson-text)"}">${r.dir === "up" ? "+£0.1m" : "-£0.1m"}</td>
            <td class="mono" style="color:var(--gold-bright)">£${r.newPrice.toFixed(1)}m</td>
          </tr>
        `).join("")}
      </tbody>
    `;
  }

  function renderEnsemble() {
    const w = window.FPLEngine.getWeights();
    const defs = [
      { key: "fplReview", name: "FPLReview (Massive Data / Odds)", desc: "Implied goal/CS odds & strict expected minutes discipline" },
      { key: "ffHub", name: "FFHub AI (Opta xG/xA + DefCon)", desc: "Opta chance quality, 2026/27 DefCon/CBIT points & FDR" },
      { key: "ffFix", name: "FFFix (Form & Momentum)", desc: "Recent scoring form, PPG trajectory & market velocity" },
      { key: "tokvam", name: "Mikkel Tokvam (Horizon EV)", desc: "Multi-GW time-decay stability & nailed-starter floor" },
      { key: "solioChase", name: "Solio Mini-League Sweep", desc: "EO-adjusted differential ceiling tuned for your 3-league sweep" }
    ];

    document.getElementById("ensembleSliders").innerHTML = defs.map(d => `
      <div class="card-subtle" style="margin-bottom:12px; padding:12px 14px;">
        <div class="slider-row">
          <strong style="font-size:12.5px; color:var(--gold-bright)">${d.name}</strong>
          <input type="range" min="0" max="100" value="${Math.round(w[d.key] * 100)}" data-wkey="${d.key}" />
          <span class="mono" style="text-align:right; color:var(--emerald-text); font-weight:700">${Math.round(w[d.key] * 100)}%</span>
        </div>
        <div style="font-size:11px; color:var(--ink-3)">${d.desc}</div>
      </div>
    `).join("");

    document.querySelectorAll("[data-wkey]").forEach(inp => {
      inp.addEventListener("input", () => {
        const nextW = {};
        document.querySelectorAll("[data-wkey]").forEach(el => { nextW[el.dataset.wkey] = parseInt(el.value, 10) / 100; });
        window.FPLEngine.setWeights(nextW);
        renderAll(false);
      });
    });

    renderEnsembleTable();
  }

  function renderEnsembleTable() {
    const lineup = window.FPLEngine.pickBestLineup(state.squadIds, curGW());
    const tbl = document.getElementById("ensembleCompareTable");
    if (!tbl) return;
    tbl.innerHTML = `
      <thead><tr><th>Starter</th><th>Review</th><th>FFHub</th><th>FFFix</th><th>Tokvam</th><th>Solio</th><th>Ensemble</th></tr></thead>
      <tbody>
        ${lineup.starters.map(p => `
          <tr>
            <td><strong>${p.name}</strong> <span style="font-size:11px; color:var(--ink-3)">${p.fx.label}</span></td>
            <td class="mono">${p.models.fplReview}</td>
            <td class="mono">${p.models.ffHub}</td>
            <td class="mono">${p.models.ffFix}</td>
            <td class="mono">${p.models.tokvam}</td>
            <td class="mono" style="color:#c4b5fd">${p.models.solioChase}</td>
            <td class="mono" style="color:var(--gold-bright); font-weight:700">${p.gwXPts}</td>
          </tr>
        `).join("")}
      </tbody>
    `;
  }

  function openPlayerModal(pid) {
    const gwNow = curGW();
    const p = window.FPLEngine.getPlayer(pid);
    const h = window.FPLEngine.projectHorizon(p, gwNow, 8);
    const curProj = window.FPLEngine.projectPlayerGW(p, gwNow);
    const st = window.FPLEngine.getPlayerStatusInfo(p);
    const body = document.getElementById("playerModalBody");

    const statusHTML = st
      ? `<div class="status-banner ${st.cssClass}"><strong class="mono">${st.shortLabel}</strong><div><strong>${st.fullLabel}</strong><div style="font-size:12px; opacity:0.9">${st.news}</div></div></div>`
      : `<div style="padding:9px 13px; border-radius:10px; background:var(--emerald-bg); border:1px solid var(--emerald-border); color:var(--emerald-text); font-size:12px; margin-bottom:14px;">Available (100% Fit)${p.flag ? ` &middot; ${p.flag}` : ""}</div>`;

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:12px;">
          ${kitSVG(p.team, p.pos === "GKP")}
          <div>
            <h3 style="font-family:var(--font-serif); color:var(--gold-bright); font-size:23px; line-height:1.1;">${p.fullName}</h3>
            <div style="font-size:12px; color:var(--ink-2); margin-top:3px;">${window.FPL_DATA.teams[p.team].name} &middot; ${p.pos} &middot; £${p.price.toFixed(1)}m &middot; ${p.pts} pts &middot; ${p.eo}% EO${p.seasonStarts ? ` &middot; ${p.seasonStarts} starts (${p.seasonMins}m)` : ""} ${trustPillHTML(p)}</div>
          </div>
        </div>
        <button class="btn-ghost" onclick="document.getElementById('playerModal').classList.remove('open')">Close</button>
      </div>

      ${statusHTML}

      <div class="grid-3" style="margin-bottom:16px;">
        <div class="metric-chip"><label>GW${gwNow} Ensemble xP</label><div class="val gold">${curProj.xPts}</div></div>
        <div class="metric-chip"><label>8-GW Total xP</label><div class="val emerald">${h.totalXPts}</div></div>
        <div class="metric-chip"><label>8-GW Avg FDR</label><div class="val">${h.avgFDR}</div></div>
      </div>

      <div style="font-size:10.5px; text-transform:uppercase; color:var(--gold-primary); letter-spacing:0.1em; font-weight:700; margin-bottom:8px;">Upcoming 8-GW Schedule &amp; Projected xPts</div>
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:16px;">
        ${h.perGW.map(g => `
          <div style="background:rgba(255,255,255,0.025); border:1px solid var(--hairline); border-radius:9px; padding:8px; text-align:center;">
            <div style="font-size:10px; color:var(--ink-3)">GW${g.gw}</div>
            <div class="p-fx ${fxPillClass(g.fx, g.posFDR)}" style="margin:4px 0;">${g.fx.label}</div>
            <div class="mono" style="font-size:11.5px; color:var(--gold-bright)">${g.xPts} xP</div>
          </div>
        `).join("")}
      </div>

      <div class="card-subtle" style="margin-bottom:12px; padding:11px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div>
          <div style="font-size:11px; color:var(--gold-bright); font-weight:700; text-transform:uppercase; letter-spacing:0.08em;">Your Exact FPL Selling Price</div>
          <div style="font-size:11px; color:var(--ink-3);">Market £${p.price.toFixed(1)}m &middot; Only your selling price goes into your bank when sold</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <input id="modalSellPriceInput" class="inline-input" style="width:74px; margin-top:0;" type="number" step="0.1" min="3.5" max="${p.price.toFixed(1)}" value="${window.FPLEngine.getSellingPrice(p).toFixed(1)}" />
          <button class="btn-ghost" id="modalSaveSellPrice" style="padding:6px 10px; font-size:11.5px;">Save</button>
        </div>
      </div>

      <div class="card-subtle" style="margin-bottom:14px; padding:12px 14px;">
        <div style="font-size:11px; color:var(--gold-bright); font-weight:700; text-transform:uppercase; letter-spacing:0.08em; margin-bottom:8px;">Record a GW${gwNow} Transfer (Max Budget: £${(window.FPLEngine.getSellingPrice(p) + state.bank).toFixed(1)}m)</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <select id="modalSwapSelect" class="inline-input" style="flex:1; min-width:200px; width:auto; margin-top:0; padding:7px 10px;">
            ${window.FPL_DATA.players
              .filter(c => c.pos === p.pos && !state.squadIds.includes(c.id))
              .sort((a, b) => b.pts - a.pts)
              .map(c => {
                const maxAfford = +(window.FPLEngine.getSellingPrice(p) + state.bank + 0.001).toFixed(2);
                const cantAfford = c.price > maxAfford;
                return `<option value="${c.id}" ${cantAfford ? "disabled" : ""}>${c.name} (${c.team}, £${c.price.toFixed(1)}m)${cantAfford ? " — Over Budget" : ""}</option>`;
              }).join("")}
          </select>
          <button class="btn-gold" id="modalDoSwap">Confirm Transfer</button>
        </div>
      </div>

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn-gold" id="modalMakeCap">Set as GW${gwNow} Captain</button>
        <button class="btn-ghost" id="modalMakeVC">Set as Vice-Captain</button>
        ${(st || p.benchOnly || p.rotationRisk || (state.manualNailedOverrides && state.manualNailedOverrides[pid]))
          ? `<button class="btn-ghost" id="modalToggleNailed" style="border-color:var(--emerald-border); color:var(--emerald-text);">${(state.manualNailedOverrides && state.manualNailedOverrides[pid]) ? "Restore Auto Flag" : "Clear Flag · Mark Nailed"}</button>`
          : ""}
      </div>
    `;

    document.getElementById("modalMakeCap").onclick = () => {
      state.captainId = pid; saveState(); renderPitch(); renderHeader();
      document.getElementById("playerModal").classList.remove("open");
      showToast(`${p.name} set as GW${gwNow} Captain`);
    };
    document.getElementById("modalMakeVC").onclick = () => {
      state.viceCaptainId = pid; saveState(); renderPitch();
      document.getElementById("playerModal").classList.remove("open");
      showToast(`${p.name} set as Vice-Captain`);
    };
    const saveSellBtn = document.getElementById("modalSaveSellPrice");
    if (saveSellBtn) {
      saveSellBtn.onclick = () => {
        const val = parseFloat(document.getElementById("modalSellPriceInput").value);
        if (!isNaN(val) && val > 0) {
          state.manualSellingPrices = window.FPLEngine.setPlayerSellingPrice(pid, val);
          state.lockedPlan = null;
          saveState();
          getStableTransferPlan(true, true);
          renderAll(false);
          openPlayerModal(pid);
          showToast(`${p.name} selling price locked at £${val.toFixed(1)}m — transfer budget recalculated`);
        }
      };
    }
    const swapBtn = document.getElementById("modalDoSwap");
    if (swapBtn) {
      swapBtn.onclick = () => {
        const inId = document.getElementById("modalSwapSelect").value;
        if (executeTransfer(pid, inId)) {
          document.getElementById("playerModal").classList.remove("open");
        }
      };
    }

    const nailedBtn = document.getElementById("modalToggleNailed");
    if (nailedBtn) {
      nailedBtn.onclick = () => {
        state.manualNailedOverrides = state.manualNailedOverrides || {};
        if (state.manualNailedOverrides[pid]) {
          delete state.manualNailedOverrides[pid];
          showToast(`Restored automatic FPL status for ${p.name}`);
        } else {
          state.manualNailedOverrides[pid] = true;
          showToast(`${p.name} marked Fit & Nailed — now eligible in Transfers & XI`);
        }
        window.FPLEngine.applyManualNailedOverrides(state.manualNailedOverrides);
        saveState();
        renderAll(false);
        document.getElementById("playerModal").classList.remove("open");
      };
    }
    document.getElementById("playerModal").classList.add("open");
  }

  function applyAutopilotResult(res, forceSquadImport = false) {
    if (!res || !res.ok) return;
    liveSyncActive = true;
    const isNewWeekRollover = res.liveLockedGW && res.liveLockedGW > (state.lastSyncedLockedGW || 15);
    const hasLocalPreDeadlineMoves = state.appliedMoves && state.appliedMoves.length > 0;

    if (res.liveSquadIds && res.liveSquadIds.length === 15) {
      if (forceSquadImport || isNewWeekRollover || !hasLocalPreDeadlineMoves) {
        state.squadIds = res.liveSquadIds;
        if (typeof res.liveBank === "number") state.bank = res.liveBank;
        if (res.liveCaptainId) state.captainId = res.liveCaptainId;
        if (res.liveViceId) state.viceCaptainId = res.liveViceId;
        if (isNewWeekRollover) {
          state.ft = Math.min(5, Math.max(1, (state.ft || 0) + 1));
          state.appliedMoves = [];
        } else if (forceSquadImport) {
          state.appliedMoves = [];
        }
        state.lastSyncedLockedGW = res.liveLockedGW;
        saveState();
      }
    }
    window.FPLEngine.applyManualNailedOverrides(state.manualNailedOverrides || {});
    if (!state.planLockSynced || !state.lockedPlan) {
      state.planLockSynced = true;
      getStableTransferPlan(true, true);
    } else {
      const check = window.FPLEngine.validateAndHydrateLockedPlan(
        state.lockedPlan,
        state.squadIds,
        state.bank,
        state.ft,
        state.appliedMoves
      );
      if (!check.valid) {
        if (!check.silent && check.reason) {
          lastAutoUnlockReason = check.reason;
          showToast(`Plan Auto-Updated — ${check.reason}`);
        }
        getStableTransferPlan(true, true);
      }
    }
    state.selectedCapGW = curGW();
    renderAll(false);
    updateCountdown();
  }

  function renderAll(rebuildSliders = true) {
    renderHeader();
    renderPitch();
    renderMiniLeagues();
    renderRMT();
    renderTransfers();
    renderCaptaincy();
    renderFixtureMatrix();
    renderChipsTab();
    renderPrices();
    if (rebuildSliders) renderEnsemble();
    else {
      renderEnsembleTable();
      const w = window.FPLEngine.getWeights();
      document.querySelectorAll("[data-wkey]").forEach(el => {
        el.nextElementSibling.textContent = `${Math.round(w[el.dataset.wkey] * 100)}%`;
      });
    }
  }

  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

    document.getElementById("btnRunRMT").addEventListener("click", () => {
      switchTab("overview"); renderRMT();
      document.getElementById("rmtPanel").scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("6-Pillar Royal RMT Diagnostic updated");
    });

    document.getElementById("btnRunTransfers").addEventListener("click", () => {
      switchTab("transfers"); renderTransfers();
      showToast("Trust-Shield 8-GW Transfer Plan ready");
    });

    document.getElementById("btnRunCaptain").addEventListener("click", () => {
      switchTab("captaincy"); renderCaptaincy();
      showToast("Captaincy sequence analysis ready");
    });

    document.getElementById("btnOpenChips").addEventListener("click", () => {
      switchTab("chips"); renderChipsTab();
      showToast("GW20+ Second-Half Chip War Room opened");
    });

    document.getElementById("inputBank").addEventListener("change", e => {
      state.bank = Math.max(0, parseFloat(e.target.value) || 0); saveState(); renderAll(false);
    });
    document.getElementById("inputFT").addEventListener("change", e => {
      state.ft = Math.max(0, Math.min(5, parseInt(e.target.value, 10) || 0)); saveState(); renderAll(false);
    });

    document.querySelectorAll("#strategyToggle .pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#strategyToggle .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.strategyMode = btn.dataset.mode;
        window.FPLEngine.setStrategyMode(state.strategyMode);
        saveState(); renderAll(true);
        showToast(`Strategy set to: ${btn.textContent}`);
      });
    });

    document.getElementById("btnResetSquad").addEventListener("click", () => {
      state.squadIds = [...window.FPL_DATA.mySquadIds];
      state.captainId = window.FPL_DATA.captainId;
      state.viceCaptainId = window.FPL_DATA.viceCaptainId;
      state.bank = window.FPL_DATA.meta.bank;
      state.ft = window.FPL_DATA.meta.freeTransfers;
      state.appliedMoves = [];
      state.skippedByGW = {};
      window.FPLEngine.setSkippedByGW({});
      state.lockedPlan = null;
      saveState(); renderAll(false);
      showToast("Local edits reset cleanly");
    });

    document.getElementById("btnRecalcTransfers").addEventListener("click", async () => {
      const btn = document.getElementById("btnRecalcTransfers");
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Recalculating...";
      lastAutoUnlockReason = "";
      state.lockedPlan = null;
      state.planLockSynced = true;
      try {
        const res = await window.FPLEngine.syncAutopilot(295533);
        if (res && res.ok) {
          window.FPLEngine.applyManualNailedOverrides(state.manualNailedOverrides || {});
        }
        getStableTransferPlan(true, true);
        renderAll(false);
        showToast("Fresh 8-GW Transfer Plan synced, recalculated & locked!");
      } catch (e) {
        console.error(e);
        showToast("Recalculate error — see console");
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    });

    document.querySelectorAll("#targetPosFilter .pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#targetPosFilter .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.targetPos = btn.dataset.pos;
        renderTargetsTable();
      });
    });

    document.querySelectorAll("#fdrViewMode .pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#fdrViewMode .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.fdrView = btn.dataset.fdr;
        renderFixtureMatrix();
      });
    });

    document.getElementById("btnToggleMyTeams").addEventListener("click", () => {
      state.highlightMyTeams = !state.highlightMyTeams;
      renderFixtureMatrix();
    });

    document.querySelectorAll("#chipBlueprintToggle .pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#chipBlueprintToggle .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.chipBlueprint = btn.dataset.bp;
        const bp = window.FPLEngine.generateCoordinatedChipPlan(state.squadIds, state.chipBlueprint);
        document.getElementById("wcTargetGW").value = bp.wcGW;
        document.getElementById("fhTargetGW").value = bp.fhGW;
        saveState();
        renderChipsTab();
        showToast(`Chip Blueprint switched: WC GW${bp.wcGW} · BB GW${bp.bbGW} · FH GW${bp.fhGW} · TC GW${bp.tcGW}`);
      });
    });

    document.getElementById("btnBuildWC").addEventListener("click", () => { renderChipsTab(); showToast("Wildcard 2 sandbox draft updated"); });
    document.getElementById("btnBuildFH").addEventListener("click", () => { renderChipsTab(); showToast("Trust-Shield Free Hit 2 squad built"); });

    document.querySelectorAll("#priceFilter .pill-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#priceFilter .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.priceFilter = btn.dataset.pf;
        renderPrices();
      });
    });

    document.getElementById("btnResetWeights").addEventListener("click", () => {
      window.FPLEngine.setStrategyMode("chase"); renderAll(true);
      showToast("Ensemble reset to Triple-League Sweep weights");
    });

    document.getElementById("btnSyncLive").addEventListener("click", async () => {
      const modal = document.getElementById("syncModal");
      const status = document.getElementById("syncStatusText");
      const lgs = window.FPL_DATA.meta.leagues || [];
      if (lgs[0]) { document.getElementById("editGap1").value = lgs[0].gapToNext; document.getElementById("editFirst1").value = lgs[0].gapToFirst; }
      if (lgs[1]) { document.getElementById("editGap2").value = lgs[1].gapToNext; document.getElementById("editFirst2").value = lgs[1].gapToFirst; }
      if (lgs[2]) { document.getElementById("editGap3").value = lgs[2].gapToNext; document.getElementById("editFirst3").value = lgs[2].gapToFirst; }
      modal.classList.add("open");
      status.textContent = "Running Full-Season Autopilot Sync (GW rollover, fixtures, prices, injuries, locked XI & all 3 mini-leagues)...";
      const diagEl = document.getElementById("syncDiagBox");
      if (diagEl) diagEl.textContent = "Testing: /api/autopilot -> /api/fpl-edge -> /api/fpl -> CORS relays...";
      const res = await window.FPLEngine.syncAutopilot(295533);
      const diag = window.FPLEngine.getSyncDiagnostics();
      if (res.ok) {
        state.manualLeagueOverrides = null;
        applyAutopilotResult(res, true);
        const liveScoreNote = res.myLiveScore ? ` · <strong>GW${res.liveLockedGW} Live: ${res.myLiveScore.netPts} pts (${res.myLiveScore.leftCount} left)</strong>` : "";
        status.innerHTML = `<strong style="color:var(--emerald-text)">Autopilot Live (Next: GW${res.currentGW})${liveScoreNote}.</strong> Updated <strong>${res.pricesUpdated} players</strong>, <strong>${res.fixturesLoaded} fixtures</strong>, and <strong>${res.leaguesUpdated}/3 live mini-leagues</strong>.`;
        if (diagEl) diagEl.innerHTML = `<span style="color:var(--emerald-text)">CONNECTED via ${res.via} · ${new Date().toLocaleTimeString()}</span>`;
        showToast(`Autopilot Live via ${res.via}: ${res.myLiveScore ? res.myLiveScore.netPts + " pts" : "GW" + res.currentGW}`);
      } else {
        status.textContent = res.error;
        if (diagEl) diagEl.innerHTML = `<span style="color:var(--crimson-text)">FAILED: ${(diag.attempts || []).join(" | ")}</span>`;
      }
    });

    document.getElementById("btnSaveGaps").addEventListener("click", () => {
      const g1 = parseInt(document.getElementById("editGap1").value, 10);
      const g2 = parseInt(document.getElementById("editGap2").value, 10);
      const g3 = parseInt(document.getElementById("editGap3").value, 10);
      const f1 = parseInt(document.getElementById("editFirst1").value, 10);
      const f2 = parseInt(document.getElementById("editFirst2").value, 10);
      const f3 = parseInt(document.getElementById("editFirst3").value, 10);
      const gaps = [
        { gapToNext: Number.isFinite(g1) ? g1 : 41, gapToFirst: Number.isFinite(f1) ? f1 : 88 },
        { gapToNext: Number.isFinite(g2) ? g2 : 33, gapToFirst: Number.isFinite(f2) ? f2 : 88 },
        { gapToNext: Number.isFinite(g3) ? g3 : 33, gapToFirst: Number.isFinite(f3) ? f3 : 33 }
      ];
      state.manualLeagueOverrides = { gaps };
      saveState();
      applySavedLeagueOverrides();
      document.getElementById("syncModal").classList.remove("open");
      renderHeader(); renderMiniLeagues();
      showToast("Mini-League gaps saved (persists across reloads)");
    });

    ["playerModal", "syncModal"].forEach(id => {
      document.getElementById(id).addEventListener("click", e => { if (e.target.id === id) e.target.classList.remove("open"); });
    });
  }

  // Boot & Silent Full-Season Autopilot Sync on load!
  loadState();
  bindEvents();
  renderAll(true);
  updateCountdown();
  setInterval(updateCountdown, 30000);

  async function runBackgroundAutopilot(silent = false) {
    const res = await window.FPLEngine.syncAutopilot(295533);
    if (res && res.ok) {
      applyAutopilotResult(res, false);
      if (!silent && !lastAutoUnlockReason) {
        const ptsTxt = res.myLiveScore ? ` · GW${res.liveLockedGW} Live: ${res.myLiveScore.netPts} pts` : "";
        showToast(`Autopilot Live (${res.via})${ptsTxt} · ${res.leaguesUpdated}/3 Leagues`);
      }
    } else if (!state.lockedPlan) {
      state.planLockSynced = true;
      getStableTransferPlan(true, true);
      renderTransfers();
    }
  }

  runBackgroundAutopilot(false);
  // Auto-poll every 60 seconds while a Gameweek is LIVE so points & mini-leagues update automatically!
  setInterval(() => {
    const ls = window.FPLEngine.getLiveState();
    if (ls && ls.liveIsActive && document.visibilityState === "visible") {
      runBackgroundAutopilot(true);
    }
  }, 60000);
})();
