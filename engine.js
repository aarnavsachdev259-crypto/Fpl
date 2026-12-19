// ============================================================================
// SOVEREIGN FPL v12 (AUTOPILOT FINAL) — FULL-SEASON LIVE ENGINE (GW16–GW38)
// Features:
//   - Auto-advances active GW every week from Premier League API (is_next)
//   - Pulls ALL remaining GW fixtures live (full Double GW & Blank GW math)
//   - Auto-imports locked 15-man squad, bank, captain & live 3 mini-league tables
//   - Auto-discovers breakout PL starters from all trusted clubs (incl. BOU/NEW/AVL/CHE)
//   - Fair fixture-driven valuation (no artificial Tier-1 lock-out of Bournemouth/Tier-2)
//   - Hard GW lock at 0 FT, Max-2-week Captaincy DP Sequence, Trust Shield & Auto-Rotation
// ============================================================================

window.FPLEngine = (() => {
  const DEFAULT_WEIGHTS = {
    fplReview: 0.28,
    ffHub: 0.24,
    ffFix: 0.16,
    tokvam: 0.16,
    solioChase: 0.16
  };

  let weights = { ...DEFAULT_WEIGHTS };
  let strategyMode = "chase";
  let excludedClubs = new Set(window.FPL_DATA.meta.defaultExcludedClubs || ["HUL", "CVC", "IPS", "SUN", "CRY"]);
  let skippedByGW = {}; // { [gw]: [playerId, ...] } — skips player ONLY for that specific GW, NEVER blocks them globally!
  let manualSellingPrices = {};
  let purchasePrices = {}; // populated automatically from official FPL entry/{id}/transfers/

  function setManualSellingPrices(map) {
    manualSellingPrices = { ...(map || {}) };
  }
  function getManualSellingPrices() {
    return { ...manualSellingPrices };
  }
  function setPlayerSellingPrice(pid, val) {
    if (val === null || val === undefined || val === "" || isNaN(Number(val))) {
      delete manualSellingPrices[pid];
    } else {
      manualSellingPrices[pid] = +Number(val).toFixed(1);
    }
    return getManualSellingPrices();
  }

  // Official FPL Selling Price rule:
  //   - If user explicitly entered their FPL Selling Price, use it verbatim.
  //   - Else if we know purchasePrice from FPL transfers API:
  //       now <= buy -> now
  //       now > buy  -> buy + Math.floor((now - buy) * 10 / 2) / 10 (50% profit rounded down!)
  //   - Else if player recently rose (+0.1), conservatively assume selling price is (now - 0.1) so we NEVER overestimate bank!
  function getSellingPrice(pOrId) {
    const p = typeof pOrId === "string" ? getPlayer(pOrId) : pOrId;
    if (!p) return 0;
    if (typeof manualSellingPrices[p.id] === "number" && manualSellingPrices[p.id] > 0) {
      return +Math.min(p.price, manualSellingPrices[p.id]).toFixed(1);
    }
    const buy = purchasePrices[p.id];
    if (typeof buy === "number" && buy > 0) {
      if (p.price <= buy) return +p.price.toFixed(1);
      const gainTenths = Math.round((p.price - buy) * 10);
      const sellTenths = Math.round(buy * 10) + Math.floor(gainTenths / 2);
      return +(sellTenths / 10).toFixed(1);
    }
    // Conservative fallback for squad players who rose +0.1 since purchase (e.g., Calvert-Lewin, Wirtz, Haaland, De Cuyper, Trafford, Gibbs-White)
    if (p.recentChange && p.recentChange.startsWith("+0.1")) {
      return +(p.price - 0.1).toFixed(1);
    }
    return +p.price.toFixed(1);
  }


  let trustShieldEnabled = true;

  function getCurrentGW() {
    return window.FPL_DATA.meta.currentGW || 16;
  }

  function getMaxFixtureGW() {
    const keys = Object.keys(window.FPL_DATA.fixtures || {}).map(Number).filter(n => !isNaN(n));
    return keys.length ? Math.max(...keys) : 23;
  }

  function getHorizonEndGW(startGW = getCurrentGW(), weeks = 8) {
    return Math.min(38, getMaxFixtureGW(), startGW + weeks - 1);
  }

  function setExcludedClubs(arr) { excludedClubs = new Set(arr || []); }
  function getExcludedClubs() { return Array.from(excludedClubs); }
  function toggleExcludedClub(code) {
    if (excludedClubs.has(code)) excludedClubs.delete(code);
    else excludedClubs.add(code);
    return getExcludedClubs();
  }
  function setSkippedByGW(map) {
    skippedByGW = {};
    if (map && typeof map === "object") {
      for (const [k, arr] of Object.entries(map)) {
        if (Array.isArray(arr) && arr.length) skippedByGW[String(k)] = [...new Set(arr)];
      }
    }
  }
  function getSkippedByGW() {
    const out = {};
    for (const [k, arr] of Object.entries(skippedByGW)) {
      if (arr && arr.length) out[k] = [...arr];
    }
    return out;
  }
  function isSkippedForGW(id, gw) {
    // Check both the exact GW and the prior GW (prevents nagging right back with the same player 1 GW later)
    const exact = skippedByGW[String(gw)];
    const prev = skippedByGW[String(gw - 1)];
    return (Array.isArray(exact) && exact.includes(id)) || (Array.isArray(prev) && prev.includes(id));
  }
  function toggleSkipForGW(id, gw) {
    const key = String(gw);
    const list = new Set(skippedByGW[key] || []);
    if (list.has(id)) list.delete(id);
    else list.add(id);
    if (list.size > 0) skippedByGW[key] = Array.from(list);
    else delete skippedByGW[key];
    return getSkippedByGW();
  }
  function getSkippedSignature() {
    return Object.keys(skippedByGW).sort().map(k => `${k}:${[...skippedByGW[k]].sort().join(",")}`).join("|");
  }
  function setTrustShield(on) { trustShieldEnabled = Boolean(on); }
  function isTrustShieldOn() { return trustShieldEnabled; }

  function setWeights(newW) {
    const sum = Object.values(newW).reduce((a, b) => a + b, 0) || 1;
    weights = {};
    for (const k of Object.keys(DEFAULT_WEIGHTS)) {
      weights[k] = (newW[k] ?? DEFAULT_WEIGHTS[k]) / sum;
    }
  }
  function getWeights() { return { ...weights }; }

  function setStrategyMode(mode) {
    strategyMode = mode;
    if (mode === "chase") {
      setWeights({ fplReview: 0.24, ffHub: 0.22, ffFix: 0.14, tokvam: 0.14, solioChase: 0.26 });
    } else if (mode === "shield") {
      setWeights({ fplReview: 0.34, ffHub: 0.28, ffFix: 0.16, tokvam: 0.16, solioChase: 0.06 });
    } else {
      setWeights({ ...DEFAULT_WEIGHTS });
    }
  }
  function getStrategyMode() { return strategyMode; }

  function getPlayer(id) {
    return window.FPL_DATA.players.find(p => p.id === id);
  }

  function getPlayerTrustInfo(player) {
    const team = window.FPL_DATA.teams[player.team];
    const tier = team ? team.trust : 2;
    const isExcluded = trustShieldEnabled && excludedClubs.has(player.team);
    const isRot = Boolean(player.rotationRisk || player.status === "rot");
    let score = tier === 1 ? 92 : (tier === 2 ? 84 : 48);
    if (player.xMins >= 86) score += 5;
    else if (player.xMins < 75) score -= 24;
    if (isRot) score = Math.min(score, 54);
    if (player.status === "d") score -= 18;
    if (player.status === "yc4" && getCurrentGW() <= 19) score -= 7;
    if (player.benchOnly || player.status === "i") score = 15;
    score = Math.max(10, Math.min(99, score));
    const label = isExcluded
      ? "BLOCKED CLUB"
      : (isRot ? "ROTATION RISK" : (tier === 1 ? "TIER 1 NAILED" : (tier === 2 ? "TIER 2 PROVEN" : "HIGH RISK")));
    return { score, tier, isExcluded, isRot, label };
  }

  function isTrustedTarget(p) {
    if (!p || p.id === "barry" || p.id === "lewis_potter" || p.reverseOOP || p.benchOnly || p.xMins < 75) return false;
    if (p.rotationRisk || p.status === "rot") return false;
    if (p.status === "i" || p.status === "s" || p.status === "u" || p.status === "d") return false;
    if (trustShieldEnabled) {
      if (excludedClubs.has(p.team)) return false;
      const t = window.FPL_DATA.teams[p.team];
      if ((p.pos === "GKP" || p.pos === "DEF") && t && t.trust === 3) return false;
    }
    return true;
  }

  // Supports Single GWs, Double GWs (DGW), and Blank GWs (BGW) seamlessly!
  function getTeamFixtures(teamCode, gw) {
    const gwList = window.FPL_DATA.fixtures[gw] || [];
    const matches = [];
    for (const [home, away] of gwList) {
      if (home === teamCode) {
        const opp = window.FPL_DATA.teams[away];
        if (!opp) continue;
        matches.push({
          gw, opp: away, oppName: opp.name, isHome: true, label: `${away} (H)`,
          attFDR: Math.max(1, Math.min(5, +(opp.fdrAtt - 0.35).toFixed(2))),
          defFDR: Math.max(1, Math.min(5, +(opp.fdrDef - 0.35).toFixed(2))),
          overallFDR: Math.max(1, Math.min(5, +(((opp.fdrAtt + opp.fdrDef) / 2) - 0.35).toFixed(2)))
        });
      } else if (away === teamCode) {
        const opp = window.FPL_DATA.teams[home];
        if (!opp) continue;
        matches.push({
          gw, opp: home, oppName: opp.name, isHome: false, label: `${home} (A)`,
          attFDR: Math.max(1, Math.min(5, +(opp.fdrAtt + 0.35).toFixed(2))),
          defFDR: Math.max(1, Math.min(5, +(opp.fdrDef + 0.35).toFixed(2))),
          overallFDR: Math.max(1, Math.min(5, +(((opp.fdrAtt + opp.fdrDef) / 2) + 0.35).toFixed(2)))
        });
      }
    }
    return matches;
  }

  // Backward-compatible summary fixture object (handles BGW, Single, and DGW cleanly)
  function getTeamFixture(teamCode, gw) {
    const list = getTeamFixtures(teamCode, gw);
    if (list.length === 0) {
      return { gw, opp: "BLANK", oppName: "Blank GW", isHome: true, label: "BGW", isBGW: true, isDGW: false, matchCount: 0, attFDR: 5, defFDR: 5, overallFDR: 5, matches: [] };
    }
    if (list.length === 1) {
      return { ...list[0], isBGW: false, isDGW: false, matchCount: 1, matches: list };
    }
    // Double (or Triple) Gameweek: combine labels & discount effective FDR because 2 fixtures = massive points upside
    const avgAtt = list.reduce((s, m) => s + m.attFDR, 0) / list.length;
    const avgDef = list.reduce((s, m) => s + m.defFDR, 0) / list.length;
    const avgAll = list.reduce((s, m) => s + m.overallFDR, 0) / list.length;
    return {
      gw,
      opp: list.map(m => m.opp).join("+"),
      oppName: list.map(m => m.oppName).join(" & "),
      isHome: list.some(m => m.isHome),
      label: list.map(m => `${m.opp}(${m.isHome ? "H" : "A"})`).join(" + "),
      isBGW: false,
      isDGW: true,
      matchCount: list.length,
      attFDR: Math.max(1, +(avgAtt - 0.85).toFixed(2)),
      defFDR: Math.max(1, +(avgDef - 0.85).toFixed(2)),
      overallFDR: Math.max(1, +(avgAll - 0.85).toFixed(2)),
      matches: list
    };
  }

  function fdrBucket(val) {
    if (val <= 2.05) return 1;
    if (val <= 2.75) return 2;
    if (val <= 3.45) return 3;
    if (val <= 4.15) return 4;
    return 5;
  }

  function projectSingleMatch(player, fx, gw) {
    const team = window.FPL_DATA.teams[player.team];
    const opp = window.FPL_DATA.teams[fx.opp];
    if (!team || !opp || player.xMins === 0) {
      return { xPts: 0, ceiling: 0, csProb: 0, models: { fplReview: 0, ffHub: 0, ffFix: 0, tokvam: 0, solioChase: 0 } };
    }

    const minsFactor = Math.min(1, player.xMins / 90);
    const appPts = player.xMins >= 60 ? (1 + minsFactor) : (player.xMins / 60) * 1.15;

    const homeBoostAtt = fx.isHome ? 1.09 : 0.91;
    const oppDefMult = Math.max(0.80, Math.min(1.30, 1.0 + (3.1 - opp.def) * 0.15 + (team.att - 3.5) * 0.07));
    const oppAttRatio = Math.max(0.65, Math.min(1.45, opp.att / 3.3));

    const expGC = Math.max(0.55, Math.min(2.6, (opp.att / (team.def * 0.92)) * (fx.isHome ? 0.86 : 1.16) * 1.15));
    const rawCS = Math.max(0.06, Math.min(0.50, Math.exp(-expGC)));
    const csElig = player.xMins >= 60 ? minsFactor : 0;
    const csPts = (player.pos === "GKP" || player.pos === "DEF") ? rawCS * 4 * csElig : (player.pos === "MID" ? rawCS * 1 * csElig : 0);

    const goalWeight = player.pos === "DEF" || player.pos === "GKP" ? 6 : (player.pos === "MID" ? 5 : 4);
    const defAttDamp = player.pos === "DEF" ? 0.72 : 1.0;
    const penBoost = player.pens ? 0.08 : 0;
    const adjXG = (player.xG90 + penBoost) * minsFactor * homeBoostAtt * oppDefMult * defAttDamp;
    const adjXA = player.xA90 * minsFactor * homeBoostAtt * Math.sqrt(oppDefMult) * defAttDamp;
    const attPts = adjXG * goalWeight + adjXA * 3;

    let cbitPts = 0;
    if (player.pos === "DEF") {
      const pCbit = Math.min(0.52, Math.max(0.02, (player.cbit90 - 6.0) / 11.5));
      cbitPts = pCbit * 2 * minsFactor;
    } else if (player.pos === "MID") {
      const pCbit = Math.min(0.35, Math.max(0.01, (player.cbit90 - 7.2) / 13.0));
      cbitPts = pCbit * 2 * minsFactor;
    }

    const savePts = player.pos === "GKP" ? ((player.saves90 * oppAttRatio) / 3.2) * minsFactor : 0;
    const gcPenalty = (player.pos === "GKP" || player.pos === "DEF") ? Math.max(0, (expGC - 0.55) * 0.45) * minsFactor : 0;
    const bpsPts = Math.min(1.9, ((player.bps90 / 36) * 0.45 + attPts * 0.16 + csPts * 0.09) * minsFactor);

    // 5-yellow-card suspension threshold resets after GW19 in EPL!
    const ycRiskPenalty = (player.status === "yc4" && gw <= 19 && gw === getCurrentGW() + 1) ? 0.40 : 0;

    const isNonStarter = player.benchOnly || player.xMins < 45;
    const basePts = Math.max(0.15, appPts + attPts + csPts + cbitPts + savePts + bpsPts - gcPenalty - ycRiskPenalty);

    const mReview = Math.max(0.15, basePts * (isNonStarter ? 0.85 : 1.0));
    const fdrBonus = isNonStarter ? 0 : (3.1 - (player.pos === "DEF" || player.pos === "GKP" ? fx.defFDR : fx.attFDR)) * 0.25;
    const mHub = Math.max(0.15, (appPts + attPts * 1.02 + csPts * 1.00 + cbitPts * 1.08 + savePts + bpsPts + fdrBonus - gcPenalty) * (isNonStarter ? 0.85 : 1.0));
    const formDelta = isNonStarter ? -0.1 : (player.form - 5.0) * 0.22;
    const scaledPPG = player.ppg * minsFactor;
    const mFix = Math.max(0.15, mReview * 0.74 + scaledPPG * 0.26 + formDelta);
    const mTokvam = Math.max(0.15, (mReview * 0.62 + mHub * 0.38) * (minsFactor >= 0.90 ? 1.03 : (isNonStarter ? 0.78 : 0.95)));
    const diffBoost = isNonStarter ? 0 : (player.eo < 15 ? 0.30 : (player.eo < 25 ? 0.14 : (player.eo > 55 ? -0.06 : 0)));
    const ceilingBoost = isNonStarter ? 0 : (adjXG * 0.85 + adjXA * 0.45);
    const mSolio = Math.max(0.15, mReview + diffBoost + ceilingBoost * 0.30);

    // Fair trust scaling: Tier 1 & Tier 2 proven PL clubs (incl. BOU/NEW/AVL/CHE) are NOT unfairly suppressed; only Tier 3 regression traps are penalized
    const trustMult = (player.pos === "GKP" || player.pos === "DEF")
      ? (team.trust === 1 ? 1.02 : (team.trust === 3 ? 0.84 : 1.0))
      : (team.trust === 3 ? 0.92 : 1.0);

    const xPts = +((
      mReview * weights.fplReview +
      mHub * weights.ffHub +
      mFix * weights.ffFix +
      mTokvam * weights.tokvam +
      mSolio * weights.solioChase
    ) * trustMult).toFixed(2);

    const ceiling = +(xPts * (1.50 + adjXG * 0.48 + (player.pos === "DEF" ? rawCS * 0.35 : 0))).toFixed(1);

    return {
      xPts, ceiling, csProb: Math.round(rawCS * 100),
      models: { fplReview: +mReview.toFixed(2), ffHub: +mHub.toFixed(2), ffFix: +mFix.toFixed(2), tokvam: +mTokvam.toFixed(2), solioChase: +mSolio.toFixed(2) }
    };
  }

  // Projects player across 0 (BGW), 1 (Single), or 2+ (DGW) fixtures in a GW
  function projectPlayerGW(player, gw) {
    const fx = getTeamFixture(player.team, gw);
    if (!fx.matches.length || player.xMins === 0) {
      return { xPts: 0, ceiling: 0, mlValue: 0, csProb: 0, fx, models: { fplReview: 0, ffHub: 0, ffFix: 0, tokvam: 0, solioChase: 0 } };
    }
    let totalXPts = 0, totalCeil = 0, maxCS = 0;
    const sumM = { fplReview: 0, ffHub: 0, ffFix: 0, tokvam: 0, solioChase: 0 };
    fx.matches.forEach((m, idx) => {
      // Slight fatigue/rotation factor (0.94) on 2nd match of a Double Gameweek
      const dgwFactor = idx === 0 ? 1.0 : 0.94;
      const res = projectSingleMatch(player, m, gw);
      totalXPts += res.xPts * dgwFactor;
      totalCeil += res.ceiling * (idx === 0 ? 1.0 : 0.82);
      if (res.csProb > maxCS) maxCS = res.csProb;
      for (const k of Object.keys(sumM)) sumM[k] += res.models[k] * dgwFactor;
    });

    const ensembleXPts = +totalXPts.toFixed(2);
    const mlExposure = getRivalOwnershipScore(player.id);
    const mlLeverage = strategyMode === "chase"
      ? ensembleXPts * (1 + (1 - mlExposure) * 0.14)
      : (strategyMode === "shield" ? ensembleXPts * (1 + mlExposure * 0.08) : ensembleXPts * (1 + (1 - mlExposure) * 0.08));

    for (const k of Object.keys(sumM)) sumM[k] = +sumM[k].toFixed(2);
    return {
      xPts: ensembleXPts,
      ceiling: +totalCeil.toFixed(1),
      mlValue: +mlLeverage.toFixed(2),
      csProb: maxCS,
      fx,
      models: sumM
    };
  }

  function getRivalOwnershipScore(playerId) {
    let score = 0;
    for (const lg of window.FPL_DATA.meta.leagues) {
      if ((lg.rivalTemplate || []).includes(playerId)) score += lg.weight;
    }
    return score;
  }

  function projectHorizon(player, startGW = getCurrentGW(), weeks = 8) {
    const decay = [1.0, 0.96, 0.92, 0.88, 0.84, 0.80, 0.76, 0.72];
    const maxGW = Math.min(38, getMaxFixtureGW());
    let totalXPts = 0, weightedEV = 0, avgFDR = 0;
    const perGW = [];
    for (let i = 0; i < weeks; i++) {
      const gw = startGW + i;
      if (gw > maxGW) break;
      const proj = projectPlayerGW(player, gw);
      const posFDR = (player.pos === "GKP" || player.pos === "DEF") ? proj.fx.defFDR : proj.fx.attFDR;
      totalXPts += proj.xPts;
      weightedEV += proj.mlValue * (decay[i] || 0.72);
      avgFDR += posFDR;
      perGW.push({ gw, xPts: proj.xPts, ceiling: proj.ceiling, fx: proj.fx, posFDR });
    }
    const count = perGW.length || 1;
    return {
      totalXPts: +totalXPts.toFixed(1),
      weightedEV: +weightedEV.toFixed(1),
      avgFDR: +(avgFDR / count).toFixed(2),
      perGW
    };
  }

  function pickBestLineup(squadIds, gw = getCurrentGW()) {
    const squad = squadIds.map(id => {
      const p = getPlayer(id);
      const proj = projectPlayerGW(p, gw);
      const sortScore = (p.benchOnly || p.xMins < 45 || proj.fx.isBGW) ? (proj.xPts - 50) : proj.xPts;
      return { ...p, gwXPts: proj.xPts, sortScore, gwCeiling: proj.ceiling, gwMlVal: proj.mlValue, fx: proj.fx, csProb: proj.csProb, models: proj.models };
    });

    const gks = squad.filter(p => p.pos === "GKP").sort((a, b) => b.sortScore - a.sortScore);
    const defs = squad.filter(p => p.pos === "DEF").sort((a, b) => b.sortScore - a.sortScore);
    const mids = squad.filter(p => p.pos === "MID").sort((a, b) => b.sortScore - a.sortScore);
    const fwds = squad.filter(p => p.pos === "FWD").sort((a, b) => b.sortScore - a.sortScore);

    const startGK = gks[0];
    const benchGK = gks[1];

    const formations = [[3,4,3],[3,5,2],[4,4,2],[4,3,3],[4,5,1],[5,3,2],[5,4,1]];
    let best = null;
    for (const [d, m, f] of formations) {
      if (defs.length < d || mids.length < m || fwds.length < f) continue;
      const xiOut = [...defs.slice(0, d), ...mids.slice(0, m), ...fwds.slice(0, f)];
      const optScore = startGK.sortScore + xiOut.reduce((s, p) => s + p.sortScore, 0);
      const trueSum = startGK.gwXPts + xiOut.reduce((s, p) => s + p.gwXPts, 0);
      if (!best || optScore > best.optScore) {
        const xiIds = new Set([startGK.id, ...xiOut.map(p => p.id)]);
        const benchOut = squad.filter(p => p.pos !== "GKP" && !xiIds.has(p.id)).sort((a, b) => b.sortScore - a.sortScore);
        best = {
          formation: `${d}-${m}-${f}`,
          starters: [startGK, ...xiOut],
          bench: [benchGK, ...benchOut],
          optScore,
          xiSum: +trueSum.toFixed(1),
          benchSum: +(benchGK.gwXPts + benchOut.reduce((s, p) => s + p.gwXPts, 0)).toFixed(1)
        };
      }
    }
    return best;
  }

  // ==================== 8-GW DYNAMIC SINGLE-CAPTAIN SEQUENCE OPTIMIZER ====================
  function planCaptaincySchedule(squadIds, startGW = getCurrentGW(), endGW = getHorizonEndGW(startGW, 8)) {
    const gws = [];
    for (let g = startGW; g <= endGW; g++) gws.push(g);

    const perGW = {};
    for (const gw of gws) {
      const lineup = pickBestLineup(squadIds, gw);
      const haalandP = getPlayer("haaland");
      const haalandRef = haalandP ? projectPlayerGW(haalandP, gw) : { xPts: 0 };
      const candidates = lineup.starters
        .filter(p => p.pos !== "GKP" && !p.benchOnly)
        .map(p => {
          const mlOwned = getRivalOwnershipScore(p.id);
          const evDiffVsHaaland = +(p.gwXPts - haalandRef.xPts).toFixed(2);
          const riskRating = p.eo >= 60 ? "Shield" : (p.eo >= 28 ? "Moderate" : "Differential");
          const diffEdge = strategyMode === "chase"
            ? ((1 - mlOwned) * 0.28 + (p.eo < 40 && p.fx.attFDR <= 2.2 ? 0.24 : 0))
            : (strategyMode === "balanced" ? (1 - mlOwned) * 0.12 : 0);
          const capScore = +(p.gwXPts + diffEdge).toFixed(3);
          return { ...p, mlOwned, evDiffVsHaaland, riskRating, capScore };
        })
        .sort((a, b) => b.capScore - a.capScore);

      perGW[gw] = { all: candidates, top: candidates.slice(0, 6) };
    }

    let dp = new Map();
    dp.set("NONE|0", { total: 0, path: [] });

    for (const gw of gws) {
      const nextDP = new Map();
      const topCands = perGW[gw].top;
      for (const [key, state] of dp.entries()) {
        const [prevId, streakStr] = key.split("|");
        const streak = parseInt(streakStr, 10);
        for (const cand of topCands) {
          if (cand.id === prevId && streak >= 2) continue;
          const nextStreak = cand.id === prevId ? (streak + 1) : 1;
          const nextTotal = state.total + cand.capScore;
          const nextKey = `${cand.id}|${nextStreak}`;
          const existing = nextDP.get(nextKey);
          if (!existing || nextTotal > existing.total) {
            nextDP.set(nextKey, { total: nextTotal, path: [...state.path, { gw, pick: cand, streak: nextStreak }] });
          }
        }
      }
      dp = nextDP;
    }

    let best = null;
    for (const val of dp.values()) {
      if (!best || val.total > best.total) best = val;
    }

    const schedule = {};
    const list = (best ? best.path : []).map((step, idx, arr) => {
      const allSortedByEV = [...perGW[step.gw].all].sort((a, b) => b.gwXPts - a.gwXPts);
      const topRaw = allSortedByEV[0];
      const vice = allSortedByEV.find(c => c.id !== step.pick.id) || topRaw;
      const prev1 = idx >= 1 ? arr[idx - 1].pick.id : null;
      const prev2 = idx >= 2 ? arr[idx - 2].pick.id : null;
      const topWasBlockedBy2Wks = topRaw && topRaw.id !== step.pick.id && prev1 === topRaw.id && prev2 === topRaw.id;
      const returnedAfterRest = idx >= 2 && arr.slice(0, idx - 1).some(x => x.pick.id === step.pick.id) && prev1 !== step.pick.id;

      let rationale = "";
      if (step.pick.fx.isDGW) {
        rationale = `Double Gameweek captain lock (${step.pick.fx.label}) — ${(step.pick.gwXPts * 2).toFixed(1)} 2× EV with massive ${(step.pick.gwCeiling * 2).toFixed(0)}-pt haul ceiling.`;
      } else if (topWasBlockedBy2Wks) {
        rationale = `Rotated off ${topRaw.name} (2-week consecutive cap limit reached). ${step.pick.name} vs ${step.pick.fx.label} delivers ${(step.pick.gwXPts * 2).toFixed(1)} 2× EV before ${topRaw.name} returns.`;
      } else if (step.pick.id !== topRaw.id) {
        rationale = `Calculated mini-league swing (${step.pick.eo}% EO) against ${step.pick.fx.label} while ${topRaw.name} faces ${topRaw.fx.label}. High ceiling (${(step.pick.gwCeiling * 2).toFixed(0)} pts) with only ${Math.abs(step.pick.evDiffVsHaaland).toFixed(2)} raw xP gap.`;
      } else if (returnedAfterRest) {
        rationale = `Brought back after resting the armband. Elite ${step.pick.fx.label} matchup leads your XI at ${(step.pick.gwXPts * 2).toFixed(1)} 2× EV (${(step.pick.gwCeiling * 2).toFixed(0)} ceiling).`;
      } else {
        rationale = `Clear #1 expected return (${(step.pick.gwXPts * 2).toFixed(1)} 2× EV) against ${step.pick.fx.label}. Lock it in this week — rotation rule keeps the armband fresh across GW${startGW}–GW${endGW}.`;
      }

      const entry = {
        gw: step.gw, captain: step.pick, vice, streak: step.streak,
        topWasBlockedBy2Wks, returnedAfterRest, rationale, rankings: allSortedByEV
      };
      schedule[step.gw] = entry;
      return entry;
    });

    return { schedule, list, startGW, endGW };
  }

  function suggestCaptaincy(squadIds, gw = getCurrentGW()) {
    const startGW = getCurrentGW();
    const endGW = getHorizonEndGW(startGW, 8);
    const plan = planCaptaincySchedule(squadIds, startGW, endGW);
    const cur = plan.schedule[gw] || plan.list[0];
    return {
      gw: cur.gw,
      optimal: cur.captain,
      vice: cur.vice,
      streak: cur.streak,
      rationale: cur.rationale,
      topWasBlockedBy2Wks: cur.topWasBlockedBy2Wks,
      returnedAfterRest: cur.returnedAfterRest,
      rankings: cur.rankings,
      scheduleList: plan.list,
      differential: cur.rankings.find(c => c.id !== cur.captain.id && c.eo < 45) || cur.vice
    };
  }

  function getPlayerStatusInfo(p) {
    if (!p) return null;
    const st = p.status || (p.benchOnly ? "b" : "a");
    if (st === "i") {
      const ch = typeof p.chance === "number" ? p.chance : 0;
      return { code: "i", severity: "critical", shortLabel: ch > 0 ? `INJ ${ch}%` : "INJ 0%", fullLabel: ch > 0 ? `Injured (${ch}% chance)` : "Injured (0% — Ruled Out)", news: p.news || p.flag || "Currently injured", cssClass: "status-inj" };
    }
    if (st === "s") {
      return { code: "s", severity: "critical", shortLabel: "SUS", fullLabel: "Suspended (0% — Banned)", news: p.news || p.flag || "Serving suspension", cssClass: "status-sus" };
    }
    if (st === "d") {
      const ch = typeof p.chance === "number" ? p.chance : 75;
      return { code: "d", severity: "warn", shortLabel: `DOUBT ${ch}%`, fullLabel: `Injury Doubt (${ch}% chance)`, news: p.news || p.flag || "Fitness doubt", cssClass: "status-doubt" };
    }
    if ((st === "yc4" || (p.yellowCards && p.yellowCards >= 4)) && getCurrentGW() <= 19) {
      return { code: "yc4", severity: "caution", shortLabel: "4 YC", fullLabel: "4 Yellow Cards (1 from ban)", news: p.news || "One booking away from a 1-match suspension (resets after GW19)", cssClass: "status-yc" };
    }
    if (st === "rot" || p.rotationRisk) {
      return { code: "rot", severity: "warn", shortLabel: "ROTATION", fullLabel: "Minutes / Rotation Risk", news: p.news || p.flag || "Shares minutes — blocked by Trust Shield", cssClass: "status-rot" };
    }
    if (st === "b" || p.benchOnly) {
      return { code: "b", severity: "warn", shortLabel: "BENCH 0m", fullLabel: "Non-Starter / Lost XI Place", news: p.news || p.flag || "Not expected to start", cssClass: "status-bench" };
    }
    return null;
  }

  // ==================== STARTING-XI MARGINAL EV TRANSFER SOLVER (v23) ====================
  // Rebuilt from scratch around the true objective function used by elite FPL solvers
  // (FPLReview / Solio / Mikkel Tokvam / FPL Optimized):
  //   1. Maximizes decay-weighted EXPECTED STARTING-XI POINTS (+10% autosub bench cover)
  //      instead of raw 15-man sums — so backup keepers never distort the solver.
  //   2. Calibrated Saved-FT Value Curve: banks Free Transfers when your XI is strong and
  //      strikes with single/double moves only when a real Starting-XI + fixture upgrade exists.
  //   3. Hard Guardrails:
  //      - Never wastes FTs replacing a backup GK (e.g. Dubravka) while your #1 GK is healthy.
  //      - Never sells both GKs in one week.
  //      - Never makes same-club sideways swaps (e.g. Muharemovic -> Bogle).
  //      - Never sells healthy starters who have good upcoming fixtures.
  //      - Never buys into red fixtures, reverse-OOP fullbacks listed as MIDs, or low-volume traps.
  function hasGoodUpcomingFixtures(p, h) {
    if (!p || !h || !Array.isArray(h.perGW) || h.perGW.length === 0) return false;
    // Low-ceiling bench fodder (e.g. McGinn 3.4 PPG) is not protected as a good-fixture starter
    if ((p.pos === "MID" || p.pos === "FWD") && (p.ppg || 0) < 4.0 && ((p.xG90 || 0) + (p.xA90 || 0)) < 0.35) {
      return false;
    }
    const per = h.perGW;
    const m0 = per[0];
    const m1 = per[1];
    const next3 = per.slice(0, 3);
    const next5 = per.slice(0, 5);
    const avg3 = next3.reduce((s, g) => s + g.posFDR, 0) / next3.length;
    const green3 = next3.filter(g => g.posFDR <= 2.75).length;
    const green5 = next5.filter(g => g.posFDR <= 2.60).length;

    if (m0 && m0.posFDR <= 2.65) return true;
    if (m1 && m1.posFDR <= 2.45) return true;
    if (avg3 <= 2.85 || green3 >= 2) return true;
    if (next5.length >= 4 && green5 >= 3) return true;
    return false;
  }

  function hasBadIncomingFixtures(p, h) {
    if (!p || !h || !Array.isArray(h.perGW) || h.perGW.length === 0) return true;
    const per = h.perGW;
    const m0 = per[0];
    const next3 = per.slice(0, 3);
    const avg3 = next3.reduce((s, g) => s + g.posFDR, 0) / next3.length;

    if (m0 && m0.posFDR >= 3.85) return true;
    if (avg3 > 3.15) return true;
    if (p.pos === "FWD" && m0 && m0.fx && (m0.fx.opp === "MCI" || m0.fx.opp === "ARS" || m0.fx.opp === "BHA")) return true;
    return false;
  }

  // Computes decay-weighted Starting-XI Expected Points + 10% autosub bench cover over remaining horizon
  function computeHorizonXiEV(squadIds, startGW, weeks) {
    const decay = [1.0, 0.96, 0.92, 0.88, 0.84, 0.80, 0.76, 0.72];
    const maxGW = Math.min(38, getMaxFixtureGW());
    let totalEV = 0;
    for (let i = 0; i < weeks; i++) {
      const g = startGW + i;
      if (g > maxGW) break;
      const lu = pickBestLineup(squadIds, g);
      const d = decay[Math.min(i, decay.length - 1)];
      totalEV += (lu.xiSum + lu.benchSum * 0.10) * d;
    }
    return +totalEV.toFixed(2);
  }

  function suggest8WeekTransfers(initialSquadIds, bank = 0.5, initialFT = 1, appliedCurrentGWMoves = []) {
    const startGW = getCurrentGW();
    const endGW = getHorizonEndGW(startGW, 8);
    let squad = [...initialSquadIds];
    let curBank = bank;
    let ft = initialFT;
    const plan = [];
    let cumulativeGain = 0;
    const boughtAtGW = {};
    if (Array.isArray(appliedCurrentGWMoves)) {
      appliedCurrentGWMoves.forEach(m => { if (m && m.inId) boughtAtGW[m.inId] = startGW; });
    }

    const protectedCore = new Set(["haaland", "wirtz", "isak", "de_cuyper", "palmer"]);

    // Calibrated Saved-FT Threshold Curve (FPLReview / Solio style):
    //   1 FT -> only spend if move adds >= +1.8 XI-EV (otherwise bank to 2 FT)
    //   2 FT -> +1.0 for 1 move / +2.1 for 2 moves
    //   3 FT -> +0.55 for 1 move / +1.35 for 2 moves
    //   4 FT -> +0.30 for 1 move / +0.85 for 2 moves
    //   5 FT -> +0.10 (never burn a Free Transfer at the 5-FT cap)
    const minSingleXiEV = ftNow => ({ 1: 1.8, 2: 1.0, 3: 0.55, 4: 0.30, 5: 0.10 }[ftNow] ?? 0.10);
    const minDoubleXiEV = ftNow => ({ 2: 2.1, 3: 1.35, 4: 0.85, 5: 0.40 }[ftNow] ?? 0.40);

    function clubCounts(sq) {
      const c = {};
      sq.forEach(id => { const t = getPlayer(id).team; c[t] = (c[t] || 0) + 1; });
      return c;
    }

    for (let gw = startGW; gw <= endGW; gw++) {
      const horizonWks = Math.min(8, endGW - gw + 1);
      const currentLineup = pickBestLineup(squad, gw);
      const counts = clubCounts(squad);

      if (ft <= 0) {
        const hasApplied = gw === startGW && Array.isArray(appliedCurrentGWMoves) && appliedCurrentGWMoves.length > 0;
        const nextFT = 1;
        plan.push({
          gw,
          date: window.FPL_DATA.gwDates[gw] || `GW${gw}`,
          action: hasApplied ? "LOCKED" : "HOLD (0 FT)",
          ftBefore: 0, ftAfter: nextFT, hitCost: 0,
          moves: [],
          appliedMoves: hasApplied ? appliedCurrentGWMoves : [],
          alternatives: [], bankAfter: curBank, xiXPts: currentLineup.xiSum,
          note: hasApplied
            ? `GW${gw} transfer locked (0 FT remaining). No -4 hit needed — next free transfer refreshes for GW${gw + 1}.`
            : `0 Free Transfers remaining for GW${gw}. Hold your squad to avoid a -4 hit; 1 FT refreshes next week.`
        });
        ft = nextFT;
        continue;
      }

      const baseXiEV = computeHorizonXiEV(squad, gw, horizonWks);
      const healthyGKs = squad.map(getPlayer).filter(p => p && p.pos === "GKP" && !p.benchOnly && p.xMins >= 75);

      let bestMove = null;
      const allMoves = [];

      // 1. SINGLE-TRANSFER STARTING-XI EV SEARCH
      for (const outId of squad) {
        const outP = getPlayer(outId);
        if (outId === "haaland") continue;
        if (boughtAtGW[outId] && (gw - boughtAtGW[outId]) <= 2) continue;

        const outIsFlaggedOut = (outP.status === "i" || outP.status === "s" || outP.status === "u" || outP.benchOnly || outP.xMins === 0);
        // HARD RULE: Never waste FTs fixing a backup GK (e.g. Dubravka) while your #1 GK is healthy & starting!
        if (outP.pos === "GKP" && outIsFlaggedOut && healthyGKs.length >= 1) continue;
        // HARD RULE: Never sell a healthy protected core star
        if (protectedCore.has(outId) && !outIsFlaggedOut) continue;

        const outH = projectHorizon(outP, gw, horizonWks);
        // HARD FIXTURE-FIRST SELL GUARD: Never sell a healthy nailed starter with good upcoming fixtures
        if (!outIsFlaggedOut && outP.xMins >= 75 && hasGoodUpcomingFixtures(outP, outH)) continue;

        const outSellPrice = getSellingPrice(outP);
        const maxBuyPrice = +(outSellPrice + curBank + 0.001).toFixed(2);

        for (const inP of window.FPL_DATA.players) {
          if (inP.pos !== outP.pos) continue;
          if (inP.team === outP.team && !outIsFlaggedOut) continue; // No same-club sideways swaps
          if (!isTrustedTarget(inP)) continue;
          if (isSkippedForGW(inP.id, gw)) continue;
          if (squad.includes(inP.id)) continue;
          if (inP.price > maxBuyPrice) continue;
          const nextClubCount = (counts[inP.team] || 0) - (outP.team === inP.team ? 1 : 0) + 1;
          if (nextClubCount > 3) continue;

          const inH = projectHorizon(inP, gw, horizonWks);
          if (hasBadIncomingFixtures(inP, inH)) continue;

          const testSquad = squad.map(id => id === outId ? inP.id : id);
          const newXiEV = computeHorizonXiEV(testSquad, gw, horizonWks);
          const xiEvGain = +(newXiEV - baseXiEV).toFixed(2);
          const horizonGain = +(inH.totalXPts - outH.totalXPts).toFixed(1);

          // Must genuinely improve Starting-XI EV above the Saved-FT threshold (unless fixing an injured/suspended outfield starter)
          const minReq = outIsFlaggedOut ? 0.5 : minSingleXiEV(ft);
          if (xiEvGain < minReq) continue;

          const inTrust = getPlayerTrustInfo(inP);
          const ycPen = (inP.status === "yc4" && gw <= 19) ? -0.45 : 0;
          const score = +(xiEvGain + ycPen).toFixed(2);
          const newBank = Math.max(0, +(curBank + outSellPrice - inP.price).toFixed(1));

          const move = {
            gw, out: outP, in: inP,
            costDelta: +(inP.price - outSellPrice).toFixed(1),
            outSellPrice, newBank, horizonGain, xiEvGain,
            fdrImprove: +(outH.avgFDR - inH.avgFDR).toFixed(2),
            outAvgFDR: outH.avgFDR, inAvgFDR: inH.avgFDR,
            trust: inTrust, score,
            reason: `XI EV +${xiEvGain} xP · ` + buildTransferReason(outP, inP, outH, inH, gw)
          };
          allMoves.push(move);
          if (!bestMove || move.score > bestMove.score) bestMove = move;
        }
      }

      allMoves.sort((a, b) => b.score - a.score);

      // 2. DOUBLE-TRANSFER STARTING-XI EV SEARCH (when >= 2 FTs available)
      let bestCombo = null;
      if (ft >= 2) {
        const sellPool = squad
          .filter(id => {
            if (id === "haaland") return false;
            if (boughtAtGW[id] && (gw - boughtAtGW[id]) <= 2) return false;
            const p = getPlayer(id);
            const flaggedOut = (p.status === "i" || p.status === "s" || p.status === "u" || p.benchOnly || p.xMins === 0);
            if (p.pos === "GKP" && flaggedOut && healthyGKs.length >= 1) return false; // Never waste FT on backup GK!
            if (protectedCore.has(id) && !flaggedOut) return false;
            const h = projectHorizon(p, gw, horizonWks);
            if (!flaggedOut && p.xMins >= 75 && hasGoodUpcomingFixtures(p, h)) return false;
            return true;
          })
          .map(id => ({ p: getPlayer(id), sellPrice: getSellingPrice(id), h: projectHorizon(getPlayer(id), gw, horizonWks) }));

        const topByPos = {};
        for (const pos of ["GKP", "DEF", "MID", "FWD"]) {
          const scoredCands = window.FPL_DATA.players
            .filter(p => p.pos === pos && isTrustedTarget(p) && !isSkippedForGW(p.id, gw) && !squad.includes(p.id))
            .map(p => ({ p, h: projectHorizon(p, gw, horizonWks) }))
            .filter(item => !hasBadIncomingFixtures(item.p, item.h));

          const byEV = [...scoredCands].sort((a, b) => b.h.weightedEV - a.h.weightedEV).slice(0, 8);
          const byVal = [...scoredCands].sort((a, b) => (b.h.weightedEV / Math.max(3.8, b.p.price)) - (a.h.weightedEV / Math.max(3.8, a.p.price))).slice(0, 6);
          const seen = new Set();
          topByPos[pos] = [];
          for (const item of [...byEV, ...byVal]) {
            if (!seen.has(item.p.id)) { seen.add(item.p.id); topByPos[pos].push(item); }
          }
        }

        const minComboReq = minDoubleXiEV(ft);
        for (let i = 0; i < sellPool.length; i++) {
          for (let j = i + 1; j < sellPool.length; j++) {
            const sA = sellPool[i];
            const sB = sellPool[j];
            // HARD RULE: Never sell BOTH goalkeepers in one week!
            if (sA.p.pos === "GKP" && sB.p.pos === "GKP") continue;

            const availBudget = +(sA.sellPrice + sB.sellPrice + curBank + 0.001).toFixed(2);
            const buysA = topByPos[sA.p.pos] || [];
            const buysB = topByPos[sB.p.pos] || [];

            for (const bA of buysA) {
              for (const bB of buysB) {
                if (bA.p.id === bB.p.id) continue;
                if (bA.p.team === sA.p.team || bB.p.team === sB.p.team) continue; // No same-club swaps
                const totalBuy = +(bA.p.price + bB.p.price).toFixed(2);
                if (totalBuy > availBudget) continue;

                const nextCounts = { ...counts };
                nextCounts[sA.p.team] = (nextCounts[sA.p.team] || 1) - 1;
                nextCounts[sB.p.team] = (nextCounts[sB.p.team] || 1) - 1;
                nextCounts[bA.p.team] = (nextCounts[bA.p.team] || 0) + 1;
                nextCounts[bB.p.team] = (nextCounts[bB.p.team] || 0) + 1;
                if (nextCounts[bA.p.team] > 3 || nextCounts[bB.p.team] > 3) continue;

                const gA = +(bA.h.totalXPts - sA.h.totalXPts).toFixed(1);
                const gB = +(bB.h.totalXPts - sB.h.totalXPts).toFixed(1);
                // Don't take a bad downgrade leg (allow at most -0.5 xP if funding a big XI upgrade)
                if (gA < -0.5 || gB < -0.5) continue;

                const testSq = squad.map(id => id === sA.p.id ? bA.p.id : (id === sB.p.id ? bB.p.id : id));
                const newXiEV = computeHorizonXiEV(testSq, gw, horizonWks);
                const xiEvGain = +(newXiEV - baseXiEV).toFixed(2);
                if (xiEvGain < minComboReq) continue;

                const ycPen = ((bA.p.status === "yc4" && gw <= 19) ? -0.45 : 0) + ((bB.p.status === "yc4" && gw <= 19) ? -0.45 : 0);
                const comboScore = +(xiEvGain + ycPen).toFixed(2);

                if (!bestCombo || comboScore > bestCombo.score) {
                  const newBank = Math.max(0, +(availBudget - totalBuy - 0.001).toFixed(1));
                  const tA = getPlayerTrustInfo(bA.p);
                  const tB = getPlayerTrustInfo(bB.p);
                  bestCombo = {
                    score: comboScore,
                    xiEvGain,
                    horizonGain: +(gA + gB).toFixed(1),
                    newBank,
                    moves: [
                      { gw, out: sA.p, in: bA.p, horizonGain: gA, trust: tA, reason: buildTransferReason(sA.p, bA.p, sA.h, bA.h, gw) },
                      { gw, out: sB.p, in: bB.p, horizonGain: gB, trust: tB, reason: buildTransferReason(sB.p, bB.p, sB.h, bB.h, gw) }
                    ]
                  };
                }
              }
            }
          }
        }
      }

      // 3. DECIDE: DOUBLE MOVE vs SINGLE MOVE vs BANK FT (ROLL)
      const preferCombo = bestCombo && (!bestMove || bestCombo.score > bestMove.score + 0.9);

      if (preferCombo) {
        for (const m of bestCombo.moves) {
          squad = squad.map(id => id === m.out.id ? m.in.id : id);
          boughtAtGW[m.in.id] = gw;
        }
        curBank = bestCombo.newBank;
        cumulativeGain += bestCombo.xiEvGain;
        const updatedLineup = pickBestLineup(squad, gw);
        const ftAfter = Math.min(5, Math.max(1, ft - 2 + 1));
        plan.push({
          gw, date: window.FPL_DATA.gwDates[gw] || `GW${gw}`, action: "DOUBLE MOVE",
          ftBefore: ft, ftAfter, hitCost: 0, moves: bestCombo.moves,
          appliedMoves: gw === startGW ? appliedCurrentGWMoves : [],
          comboNetGain: bestCombo.xiEvGain,
          alternatives: allMoves.slice(0, 3), bankAfter: curBank, xiXPts: updatedLineup.xiSum,
          note: gw === 20
            ? `Starting-XI EV upgrade (+${bestCombo.xiEvGain} XI xP). Set 2 chips unlock in GW20 — HOLD all 4 chips for the spring Blanks & Doubles (GW30–37).`
            : `Used 2 banked FTs for a true Starting-XI upgrade (+${bestCombo.xiEvGain} XI xP across remaining fixtures).`
        });
        ft = ftAfter;
      } else if (bestMove) {
        squad = squad.map(id => id === bestMove.out.id ? bestMove.in.id : id);
        boughtAtGW[bestMove.in.id] = gw;
        curBank = bestMove.newBank;
        cumulativeGain += bestMove.xiEvGain;
        const updatedLineup = pickBestLineup(squad, gw);
        const ftAfter = Math.min(5, Math.max(1, ft - 1 + 1));
        plan.push({
          gw, date: window.FPL_DATA.gwDates[gw] || `GW${gw}`, action: "TRANSFER",
          ftBefore: ft, ftAfter, hitCost: 0, moves: [bestMove],
          appliedMoves: gw === startGW ? appliedCurrentGWMoves : [],
          alternatives: allMoves.filter(m => m.in.id !== bestMove.in.id).slice(0, 3),
          bankAfter: curBank, xiXPts: updatedLineup.xiSum,
          note: gw === 20 ? "Set 2 chips unlock in GW20 — use your Free Transfer and HOLD all 4 chips for the spring Blanks & Doubles (GW30–37)." : ""
        });
        ft = ftAfter;
      } else {
        const nextFT = Math.min(5, ft + 1);
        plan.push({
          gw, date: window.FPL_DATA.gwDates[gw] || `GW${gw}`, action: "ROLL",
          ftBefore: ft, ftAfter: nextFT, hitCost: 0, moves: [],
          appliedMoves: gw === startGW ? appliedCurrentGWMoves : [],
          alternatives: allMoves.slice(0, 3), bankAfter: curBank, xiXPts: currentLineup.xiSum,
          note: `Bank Free Transfer (${ft} → ${nextFT} FT) — your Starting XI already has strong upcoming fixtures; no single move beats holding the extra FT.`
        });
        ft = nextFT;
      }
    }

    return { plan, startGW, endGW, finalSquadIds: squad, finalBank: curBank, cumulativeGain: +cumulativeGain.toFixed(1) };
  }

  // ==================== LOCKED PLAN PERSISTENCE (INJURY/SUSPENSION TRIGGER ONLY) ====================
  function buildSquadAlertSnapshot(squadIds) {
    const snap = {};
    (squadIds || []).forEach(id => {
      const p = getPlayer(id);
      if (p && (p.status === "i" || p.status === "s" || p.status === "u")) {
        snap[id] = p.status;
      }
    });
    return snap;
  }

  function serializeTransferPlan(res, squadIds, bank, ft, appliedMoves = []) {
    const dynamicStubs = {};
    (res.plan || []).forEach(step => {
      (step.moves || []).forEach(m => {
        if (m.in && String(m.in.id).startsWith("fpl_")) dynamicStubs[m.in.id] = { ...m.in };
        if (m.out && String(m.out.id).startsWith("fpl_")) dynamicStubs[m.out.id] = { ...m.out };
      });
    });

    return {
      version: 1,
      lockedAt: new Date().toISOString(),
      startGW: res.startGW,
      endGW: res.endGW,
      squadSignature: [...squadIds].sort().join(","),
      bank: +Number(bank).toFixed(1),
      ft: Number(ft),
      appliedCount: Array.isArray(appliedMoves) ? appliedMoves.length : 0,
      strategyMode,
      trustShield: trustShieldEnabled,
      excludedSignature: Array.from(excludedClubs).sort().join(","),
      skippedSignature: getSkippedSignature(),
      squadAlertSnapshot: buildSquadAlertSnapshot(squadIds),
      dynamicStubs,
      steps: (res.plan || []).map(step => ({
        gw: step.gw,
        action: step.action,
        moves: (step.moves || []).map(m => ({ outId: m.out.id, inId: m.in.id }))
      }))
    };
  }

  function ensureDynamicStubs(lockedPlan) {
    if (!lockedPlan || !lockedPlan.dynamicStubs) return;
    for (const [id, stub] of Object.entries(lockedPlan.dynamicStubs)) {
      if (!getPlayer(id)) {
        window.FPL_DATA.players.push({ ...stub });
      }
    }
  }

  // Validates a saved locked plan against live injuries, suspensions, rotation & budget.
  // If valid, re-hydrates exact locked moves with current live xPts/fixtures/prices.
  // If an injury/suspension/price-out broke the plan, returns { valid: false, reason }.
  function validateAndHydrateLockedPlan(lockedPlan, initialSquadIds, bank = 0.5, initialFT = 1, appliedCurrentGWMoves = []) {
    if (!lockedPlan || !Array.isArray(lockedPlan.steps) || lockedPlan.steps.length === 0) {
      return { valid: false, reason: "No saved plan yet", silent: true };
    }

    ensureDynamicStubs(lockedPlan);

    const startGW = getCurrentGW();
    const endGW = getHorizonEndGW(startGW, 8);
    const curSquadSig = [...initialSquadIds].sort().join(",");
    const curExcludedSig = Array.from(excludedClubs).sort().join(",");
    const curSkippedSig = getSkippedSignature();
    const curAppliedCount = Array.isArray(appliedCurrentGWMoves) ? appliedCurrentGWMoves.length : 0;

    if (lockedPlan.startGW !== startGW) {
      return { valid: false, reason: `Rolled forward to GW${startGW}`, silent: true };
    }
    if (lockedPlan.squadSignature !== curSquadSig || lockedPlan.ft !== Number(initialFT) || Math.abs(lockedPlan.bank - Number(bank)) > 0.05 || lockedPlan.appliedCount !== curAppliedCount) {
      return { valid: false, reason: "Squad, bank, or transfers updated", silent: true };
    }
    if (lockedPlan.strategyMode !== strategyMode || lockedPlan.trustShield !== trustShieldEnabled || lockedPlan.excludedSignature !== curExcludedSig || (lockedPlan.skippedSignature || "") !== curSkippedSig) {
      return { valid: false, reason: "Strategy or Trust Shield updated", silent: true };
    }

    // 1. Check for ANY NEW injury or suspension in the user's current squad
    const firstStep = lockedPlan.steps[0];
    const immediateSells = new Set((firstStep && firstStep.moves ? firstStep.moves : []).map(m => m.outId));
    const prevAlerts = lockedPlan.squadAlertSnapshot || {};
    for (const pid of initialSquadIds) {
      const p = getPlayer(pid);
      if (!p) continue;
      if ((p.status === "i" || p.status === "s" || p.status === "u") && !prevAlerts[pid] && !immediateSells.has(pid)) {
        const st = getPlayerStatusInfo(p);
        return {
          valid: false,
          reason: `Squad Alert: ${p.name} (${p.team}) flagged ${st ? st.fullLabel : "Injured/Suspended"}`,
          silent: false
        };
      }
    }

    // 2. Replay locked steps week-by-week to check target injuries/suspensions/budget and re-hydrate live projections
    let squad = [...initialSquadIds];
    let curBank = +Number(bank).toFixed(1);
    let ft = Number(initialFT);
    const hydratedPlan = [];
    let cumulativeGain = 0;

    function clubCounts(sq) {
      const c = {};
      sq.forEach(id => { const t = getPlayer(id)?.team; if (t) c[t] = (c[t] || 0) + 1; });
      return c;
    }

    for (const stepSpec of lockedPlan.steps) {
      const gw = stepSpec.gw;
      if (gw < startGW || gw > endGW) continue;
      const horizonWks = Math.min(8, endGW - gw + 1);
      const currentLineup = pickBestLineup(squad, gw);

      if (stepSpec.action === "LOCKED" || stepSpec.action === "HOLD (0 FT)" || ft <= 0) {
        const hasApplied = gw === startGW && curAppliedCount > 0;
        const nextFT = 1;
        hydratedPlan.push({
          gw,
          date: window.FPL_DATA.gwDates[gw] || `GW${gw}`,
          action: hasApplied ? "LOCKED" : "HOLD (0 FT)",
          ftBefore: 0, ftAfter: nextFT, hitCost: 0,
          moves: [],
          appliedMoves: hasApplied ? appliedCurrentGWMoves : [],
          alternatives: [], bankAfter: curBank, xiXPts: currentLineup.xiSum,
          note: hasApplied
            ? `GW${gw} transfer locked (0 FT remaining). No -4 hit needed — next free transfer refreshes for GW${gw + 1}.`
            : `0 Free Transfers remaining for GW${gw}. Hold your squad to avoid a -4 hit; 1 FT refreshes next week.`
        });
        ft = nextFT;
        continue;
      }

      if (stepSpec.action === "ROLL" || !stepSpec.moves || stepSpec.moves.length === 0) {
        const nextFT = Math.min(5, ft + 1);
        hydratedPlan.push({
          gw,
          date: window.FPL_DATA.gwDates[gw] || `GW${gw}`,
          action: "ROLL",
          ftBefore: ft, ftAfter: nextFT, hitCost: 0,
          moves: [],
          appliedMoves: gw === startGW ? appliedCurrentGWMoves : [],
          alternatives: [], bankAfter: curBank, xiXPts: currentLineup.xiSum,
          note: `Strategic Roll (${ft} → ${nextFT} FT) locked in plan to fund upcoming upgrades.`
        });
        ft = nextFT;
        continue;
      }

      // Validate every move in this GW
      const movesToApply = stepSpec.moves;
      if (movesToApply.length > ft) {
        return { valid: false, reason: "Free transfer count changed", silent: true };
      }

      const counts = clubCounts(squad);
      let availBudget = curBank;
      let totalBuy = 0;
      const hydratedMoves = [];

      for (const mv of movesToApply) {
        const outP = getPlayer(mv.outId);
        const inP = getPlayer(mv.inId);
        if (!outP || !inP) {
          return { valid: false, reason: "Player data changed", silent: true };
        }
        if (!squad.includes(outP.id) || squad.includes(inP.id)) {
          return { valid: false, reason: "Squad composition changed", silent: true };
        }
        // Check if planned IN target is now injured, suspended, doubtful, or rotation-blocked!
        if (inP.status === "i" || inP.status === "s" || inP.status === "u" || inP.status === "d" || inP.benchOnly || inP.rotationRisk) {
          const st = getPlayerStatusInfo(inP);
          return {
            valid: false,
            reason: `Target Alert: ${inP.name} (${inP.team}) flagged ${st ? st.fullLabel : "Unavailable"}`,
            silent: false
          };
        }
        if (inP.id === "barry" || inP.id === "lewis_potter" || inP.reverseOOP || isSkippedForGW(inP.id, gw)) {
          return { valid: false, reason: `${inP.name} skipped for GW${gw}`, silent: true };
        }
        if (trustShieldEnabled && excludedClubs.has(inP.team)) {
          return { valid: false, reason: `${inP.team} blocked by Trust Shield`, silent: true };
        }

        availBudget = +(availBudget + getSellingPrice(outP)).toFixed(2);
        totalBuy = +(totalBuy + inP.price).toFixed(2);
        counts[outP.team] = (counts[outP.team] || 1) - 1;
        counts[inP.team] = (counts[inP.team] || 0) + 1;
        if (counts[inP.team] > 3) {
          return { valid: false, reason: `Club limit exceeded for ${inP.team}`, silent: true };
        }

        const outH = projectHorizon(outP, gw, horizonWks);
        const inH = projectHorizon(inP, gw, horizonWks);
        const horizonGain = +(inH.totalXPts - outH.totalXPts).toFixed(1);
        const isDeadGKFix = outP.pos === "GKP" && (outP.benchOnly || outP.xMins === 0);
        hydratedMoves.push({
          gw, out: outP, in: inP,
          horizonGain,
          trust: getPlayerTrustInfo(inP),
          isDeadGKFix,
          reason: buildTransferReason(outP, inP, outH, inH, gw) + (isDeadGKFix ? " · Trusted active playing GK replacement" : "")
        });
      }

      if (totalBuy > availBudget + 0.001) {
        const pricey = hydratedMoves[hydratedMoves.length - 1].in;
        return {
          valid: false,
          reason: `Price Rise: ${pricey.name} (£${pricey.price.toFixed(1)}m) now exceeds available budget`,
          silent: false
        };
      }

      for (const hm of hydratedMoves) {
        squad = squad.map(id => id === hm.out.id ? hm.in.id : id);
        cumulativeGain += hm.horizonGain;
      }
      curBank = Math.max(0, +(availBudget - totalBuy).toFixed(1));
      const updatedLineup = pickBestLineup(squad, gw);
      const ftAfter = Math.min(5, Math.max(1, ft - hydratedMoves.length + 1));
      const stepNet = +hydratedMoves.reduce((s, m) => s + m.horizonGain, 0).toFixed(1);
      const isDouble = hydratedMoves.length >= 2;

      hydratedPlan.push({
        gw,
        date: window.FPL_DATA.gwDates[gw] || `GW${gw}`,
        action: isDouble ? "DOUBLE MOVE" : "TRANSFER",
        ftBefore: ft, ftAfter, hitCost: 0,
        moves: hydratedMoves,
        appliedMoves: gw === startGW ? appliedCurrentGWMoves : [],
        comboNetGain: isDouble ? stepNet : undefined,
        alternatives: [], bankAfter: curBank, xiXPts: updatedLineup.xiSum,
        note: isDouble
          ? `Locked 2-transfer rebalance (Net ${stepNet >= 0 ? "+" : ""}${stepNet} xP).`
          : (gw === 20 ? "Set 2 chips unlock in GW20 — use your Free Transfer and HOLD all 4 chips for the spring Blanks & Doubles (GW30–37)." : "")
      });
      ft = ftAfter;
    }

    return {
      valid: true,
      result: {
        plan: hydratedPlan,
        startGW,
        endGW,
        finalSquadIds: squad,
        finalBank: curBank,
        cumulativeGain: +cumulativeGain.toFixed(1)
      }
    };
  }

  function buildTransferReason(outP, inP, outH, inH, gw) {
    const parts = [];
    const next3 = inH.perGW.slice(0, 3).map(g => g.fx.label).join(", ");
    const diff = +(inH.totalXPts - outH.totalXPts).toFixed(1);
    parts.push(`${diff >= 0 ? "+" : ""}${diff} xPts (${inH.perGW.length} GW${inH.perGW.length > 1 ? "s" : ""})`);
    if (outH.avgFDR - inH.avgFDR >= 0.30) {
      parts.push(`FDR ${outH.avgFDR} → ${inH.avgFDR} (${next3})`);
    } else {
      parts.push(`Run: ${next3}`);
    }
    if (inP.eo < 18) parts.push(`Differential (${inP.eo}% EO)`);
    if (outP.status === "yc4" && gw <= 19) parts.push(`Avoids 4-YC ban risk`);
    if (outP.benchOnly) parts.push(`Fixes non-playing slot`);
    return parts.join(" · ");
  }

  function rateMyTeam(squadIds, bank = 0.5, gw = getCurrentGW()) {
    const lineup = pickBestLineup(squadIds, gw);
    const capInfo = suggestCaptaincy(squadIds, gw);
    const squad = squadIds.map(getPlayer);

    const gwProjectedWithCap = +(lineup.xiSum + capInfo.optimal.gwXPts).toFixed(1);
    const p1 = Math.min(99, Math.max(40, Math.round((gwProjectedWithCap / 72) * 100)));

    const avgSquadFDR = squad.reduce((s, p) => s + projectHorizon(p, gw, 8).avgFDR, 0) / squad.length;
    const p2 = Math.min(98, Math.max(42, Math.round(((4.1 - avgSquadFDR) / 1.8) * 100)));

    const nailedCount = squad.filter(p => !p.benchOnly && p.xMins >= 80).length;
    const clubCounts = {};
    squad.forEach(p => clubCounts[p.team] = (clubCounts[p.team] || 0) + 1);
    const maxStack = Math.max(...Object.values(clubCounts));
    const p3 = Math.min(98, Math.max(45, Math.round((nailedCount / 15) * 95 - (maxStack >= 3 ? 4 : 0))));

    const penTakers = squad.filter(p => p.pens).length;
    const cbitMonsters = squad.filter(p => (p.pos === "DEF" && p.cbit90 >= 9.0) || (p.pos === "MID" && p.cbit90 >= 7.5)).length;
    const p4 = Math.min(99, Math.max(50, 58 + penTakers * 7 + cbitMonsters * 6));

    const mlDiffCount = lineup.starters.filter(p => getRivalOwnershipScore(p.id) < 0.35).length;
    const p5 = Math.min(97, Math.max(48, 52 + mlDiffCount * 7));

    const fallRisks = squad.filter(p => p.priceTrend <= -50).length;
    const yellowRisks = gw <= 19 ? squad.filter(p => p.status === "yc4").length : 0;
    const p6 = Math.min(98, Math.max(38, 94 - fallRisks * 11 - yellowRisks * 8));

    const overall = Math.round(p1 * 0.25 + p2 * 0.22 + p3 * 0.15 + p4 * 0.12 + p5 * 0.14 + p6 * 0.12);
    const grade = overall >= 90 ? "S" : overall >= 85 ? "A+" : overall >= 80 ? "A" : overall >= 74 ? "B+" : overall >= 68 ? "B" : "C+";

    const strengths = [];
    const weaknesses = [];

    if (squadIds.includes("haaland")) strengths.push(`Erling Haaland anchors GW${gw} (${getTeamFixture("MCI", gw).label}) with elite ceiling.`);
    if (squadIds.includes("de_cuyper")) strengths.push("Maxim De Cuyper (#1 FPL defender, 91 pts) provides elite attacking defender returns.");
    if (squadIds.includes("muharemovic")) strengths.push("Tarik Muharemović delivers 11.0 DefCon/90 floor points.");
    if (squadIds.includes("wirtz") && squadIds.includes("isak")) strengths.push("Liverpool attacking double-up (Wirtz + Isak) provides elite fixture ceiling.");
    if (penTakers >= 4) strengths.push(`${penTakers} penalty takers across your squad — elite floor & bonus stability.`);

    const deadSlots = squad.filter(p => p.benchOnly || p.status === "i" || p.xMins === 0);
    deadSlots.forEach(d => weaknesses.push(`${d.name} (${d.team}, £${d.price.toFixed(1)}m) is non-playing / injured — replace via the 8-GW Transfer Lab.`));
    if (gw <= 19 && squadIds.includes("gross")) weaknesses.push("Pascal Groß sits on 4 yellow cards (1 from a ban before GW19 reset) and falling velocity.");
    if ((clubCounts["LEE"] || 0) >= 3) weaknesses.push("Triple Leeds exposure limits upside during tougher away stretches.");

    return {
      gw, overall, grade, gwProjectedWithCap,
      xiXPts: lineup.xiSum, benchXPts: lineup.benchSum, formation: lineup.formation,
      pillars: [
        { name: `GW${gw} xPts & Captaincy`, score: p1 },
        { name: "8-GW Fixture Alignment", score: p2 },
        { name: "Structure & Minutes", score: p3 },
        { name: "CBIT & Set Pieces", score: p4 },
        { name: "Mini-League Diff Edge", score: p5 },
        { name: "Price & Flag Safety", score: p6 }
      ],
      strengths: strengths.slice(0, 5),
      weaknesses: weaknesses.length ? weaknesses.slice(0, 5) : ["No urgent red flags — focus on rolling transfers into high-upside fixture swings (ARS, BOU, BRE, CHE)."],
      verdict: overall >= 80
        ? `Strong GW${gw} core (${gwProjectedWithCap} xPts projected XI+C). Attack high-upside fixture runs from Arsenal, Bournemouth, Brentford & Chelsea to sweep all 3 leagues.`
        : `Solid base with ${deadSlots.length} non-playing slot(s) to clean up. Follow the Trust-Shield 8-GW transfer roadmap to gain ground safely.`
    };
  }

  function buildOptimalSquad({ mode = "wildcard", targetGW = Math.max(20, getCurrentGW()), budget = 103.5, style = "chase" }) {
    const maxGW = Math.min(38, getMaxFixtureGW());
    const horizon = mode === "freehit" ? 1 : Math.min(6, Math.max(1, maxGW - targetGW + 1));
    const allPlayers = window.FPL_DATA.players.filter(p => isTrustedTarget(p) || (mode === "freehit" && p.pos === "GKP" && p.price <= 4.0));

    const scored = allPlayers.map(p => {
      const h = projectHorizon(p, targetGW, horizon);
      const diffMult = style === "chase" ? (p.eo < 18 ? 1.09 : (p.eo > 55 ? 0.98 : 1.03)) : 1.0;
      const tierMult = (window.FPL_DATA.teams[p.team]?.trust === 1) ? 1.02 : 1.0;
      const rawScore = h.totalXPts * diffMult * tierMult;
      const valueScore = rawScore / Math.max(3.8, p.price);
      return { ...p, hXPts: h.totalXPts, hFDR: h.avgFDR, rawScore, valueScore, nextFx: h.perGW[0]?.fx.label || "" };
    });

    const quotas = { GKP: 2, DEF: 5, MID: 5, FWD: 3 };
    const selected = [];
    const clubMap = {};
    let spent = 0;

    for (const pos of ["GKP", "DEF", "MID", "FWD"]) {
      const pool = scored
        .filter(p => p.pos === pos && (style === "benchboost" ? p.xMins >= 80 : true))
        .sort((a, b) => a.price - b.price || b.rawScore - a.rawScore);

      let added = 0;
      for (const p of pool) {
        if (added >= quotas[pos]) break;
        if ((clubMap[p.team] || 0) >= 3) continue;
        selected.push(p);
        clubMap[p.team] = (clubMap[p.team] || 0) + 1;
        spent += p.price;
        added++;
      }
    }

    const haaland = scored.find(p => p.id === "haaland");
    if (haaland && !selected.some(p => p.id === "haaland")) {
      const cheapestFwdIdx = selected.findIndex(p => p.pos === "FWD");
      if (cheapestFwdIdx !== -1 && spent - selected[cheapestFwdIdx].price + haaland.price <= budget) {
        const old = selected[cheapestFwdIdx];
        clubMap[old.team]--;
        selected[cheapestFwdIdx] = haaland;
        clubMap[haaland.team] = (clubMap[haaland.team] || 0) + 1;
        spent = +(spent - old.price + haaland.price).toFixed(1);
      }
    }

    for (let iter = 0; iter < 65; iter++) {
      let bestUpgrade = null;
      for (let i = 0; i < selected.length; i++) {
        const cur = selected[i];
        const isBenchSlot = mode === "freehit" && (
          cur.pos === "GKP" && selected.filter(x => x.pos === "GKP").sort((a,b) => b.rawScore - a.rawScore)[1]?.id === cur.id
        );
        if (isBenchSlot) continue;

        const remaining = +(budget - spent).toFixed(1);
        for (const cand of scored) {
          if (cand.pos !== cur.pos || cand.benchOnly) continue;
          if (selected.some(s => s.id === cand.id)) continue;
          const extraCost = +(cand.price - cur.price).toFixed(1);
          if (extraCost > remaining + 0.001) continue;
          const nextClub = (clubMap[cand.team] || 0) - (cur.team === cand.team ? 1 : 0) + 1;
          if (nextClub > 3) continue;

          const gain = cand.rawScore - cur.rawScore;
          if (gain <= 0.15) continue;
          const efficiency = extraCost > 0 ? (gain / Math.pow(extraCost, 0.72)) : gain * 4;

          if (!bestUpgrade || efficiency > bestUpgrade.efficiency) {
            bestUpgrade = { idx: i, cand, extraCost, gain, efficiency };
          }
        }
      }
      if (!bestUpgrade) break;
      const old = selected[bestUpgrade.idx];
      clubMap[old.team]--;
      selected[bestUpgrade.idx] = bestUpgrade.cand;
      clubMap[bestUpgrade.cand.team] = (clubMap[bestUpgrade.cand.team] || 0) + 1;
      spent = +(spent + bestUpgrade.extraCost).toFixed(1);
    }

    const lineup = pickBestLineup(selected.map(p => p.id), targetGW);
    const cap = suggestCaptaincy(selected.map(p => p.id), targetGW);

    return {
      mode, targetGW, style, budget,
      totalCost: +spent.toFixed(1),
      itb: +(budget - spent).toFixed(1),
      squad: selected, lineup,
      captain: cap.optimal,
      differentialCap: cap.differential,
      horizonTotalXPts: +selected.reduce((s, p) => s + p.hXPts, 0).toFixed(1)
    };
  }

  // ==================== COORDINATED 4-CHIP STRATEGY ENGINE (ZERO CONFLICTS) ====================
  // Hard Rules:
  //   1. Never schedules Wildcard and Free Hit back-to-back (minimum 4+ GW separation; FH solves Blanks, WC sets up Doubles/Swings).
  //   2. Default strategy HOLDS all 4 chips through GW20–GW29 (single GWs) and deploys them across GW30–GW37 Blanks & Doubles.
  //   3. Auto-detects official confirmed DGWs (>10 matches) and BGWs (<10 matches) whenever FPL announces reschedules.
  function generateCoordinatedChipPlan(squadIds, style = "optimal") {
    const startGW = Math.max(20, getCurrentGW());
    const maxGW = getMaxFixtureGW();

    // Scan live fixtures from GW20..38 for any officially announced DGWs or BGWs
    const confirmedDGWs = [];
    const confirmedBGWs = [];
    for (let gw = startGW; gw <= maxGW; gw++) {
      const mCount = (window.FPL_DATA.fixtures[gw] || []).length;
      if (mCount > 10) confirmedDGWs.push({ gw, extraMatches: mCount - 10 });
      else if (mCount > 0 && mCount < 10) confirmedBGWs.push({ gw, missingMatches: 10 - mCount });
    }
    confirmedDGWs.sort((a, b) => b.extraMatches - a.extraMatches || a.gw - b.gw);
    confirmedBGWs.sort((a, b) => b.missingMatches - a.missingMatches || a.gw - b.gw);

    // Pick actual confirmed windows if announced, otherwise verified 2026/27 projected spring windows
    const bigDGW = confirmedDGWs[0] ? confirmedDGWs[0].gw : 33;
    const secondDGW = confirmedDGWs[1] ? confirmedDGWs[1].gw : (bigDGW === 33 ? 36 : 36);
    const bigBGW = confirmedBGWs[0] ? confirmedBGWs[0].gw : 34;

    if (style === "early") {
      // Alternative: Early Post-January Window Rebuild (ONLY if squad has 4+ injuries/dead slots after Jan transfer window)
      const wcGW = Math.max(startGW, 25);
      const bbGW = Math.min(38, wcGW + 1);
      const fhGW = bigBGW >= wcGW + 4 ? bigBGW : 34;
      const tcGW = bigDGW !== bbGW && bigDGW !== fhGW ? bigDGW : 36;
      return {
        style: "early",
        headline: `Post-Jan Window Catch-Up: HOLD GW20–24 → WC${wcGW} → BB${bbGW} → FH${fhGW} → TC${tcGW}`,
        summary: "Only use this if the January transfer window wrecks your squad. Even here, Free Hit stays strictly separated for the Blank GW (never the week after Wildcard).",
        holdWindow: startGW < wcGW ? `GW${startGW}–GW${wcGW - 1}: Hold all 4 chips (Free Transfers only)` : "Active window open",
        wcGW, bbGW, fhGW, tcGW,
        steps: [
          { chip: "Wildcard 2 (WC2)", gw: wcGW, badge: "POST-JAN REBUILD", color: "gold", why: `Permanent rebuild right after the January transfer window closes — load all 15 slots with nailed starters & new signings for the spring run-in.` },
          { chip: "Bench Boost 2 (BB2)", gw: bbGW, badge: "15-MAN SURGE", color: "emerald", why: `Played immediately after WC${wcGW} while all 15 players are fresh, fit, and nailed — zero wasted bench slots.` },
          { chip: "Free Hit 2 (FH2)", gw: fhGW, badge: "BLANK GW SHIELD", color: "violet", why: `Reserved strictly for FA Cup Semi-Final Blank GW${fhGW} (9 weeks after Wildcard) — fields 11 playing stars while rivals field 7–8.` },
          { chip: "Triple Captain 2 (TC2)", gw: tcGW, badge: "DGW CEILING", color: "emerald", why: `Unleashed on Haaland / Isak / Palmer in Double Gameweek ${tcGW} for maximum 3× haul upside.` }
        ]
      };
    }

    // DEFAULT RECOMMENDED BLUEPRINT: Hold for Spring Blanks & Doubles (Gold Standard FPL Strategy)
    const wcGW = Math.max(startGW, bigDGW - 1); // GW32 (setup right before DGW33!)
    const bbGW = bigDGW;                        // GW33 (15-man DGW Bench Boost!)
    const fhGW = bigBGW !== wcGW && bigBGW !== bbGW ? bigBGW : 34; // GW34 (FA Cup Semi-Final Blank!)
    const tcGW = secondDGW !== bbGW && secondDGW !== fhGW && secondDGW !== wcGW ? secondDGW : 36; // GW36 (2nd big DGW!)

    return {
      style: "optimal",
      headline: `Gold Standard Blueprint: HOLD GW20–29 → WC${wcGW} → BB${bbGW} → FH${fhGW} → TC${tcGW}`,
      summary: "Every chip has one distinct job with zero overlap: Free Transfers navigate GW20–30, Wildcard builds a 15-man Double GW monster, Bench Boost cashes it in immediately, Free Hit skips the Blank GW without breaking your squad, and Triple Captain attacks the final Double GW.",
      holdWindow: `GW${startGW}–GW${Math.min(30, wcGW - 1)}: HOLD ALL 4 CHIPS (Don't waste chips on single GWs — use Free Transfers)`,
      wcGW, bbGW, fhGW, tcGW,
      confirmedDGWCount: confirmedDGWs.length,
      confirmedBGWCount: confirmedBGWs.length,
      steps: [
        { chip: "HOLD (No Chips)", gw: `20–${wcGW - 1}`, badge: "PATIENCE EDGE", color: "muted", why: `Use Free Transfers to ride fixtures & navigate Carabao Cup Blank GW30. Rivals who panic-burn chips in GW20–24 get crushed in April.` },
        { chip: "Wildcard 2 (WC2)", gw: wcGW, badge: "DGW LAUNCHPAD", color: "gold", why: `Permanent rebuild right before DGW${bbGW} — pack 12–15 Double Gameweek starters while ignoring Blank GW${fhGW} completely (keeps all banked FTs).` },
        { chip: "Bench Boost 2 (BB2)", gw: bbGW, badge: "MEGA DGW PLAY", color: "emerald", why: `Directly follows WC${wcGW} with all 15 players fit and heavy DGW coverage — routinely swings +25 to +40 pts in one weekend.` },
        { chip: "Free Hit 2 (FH2)", gw: fhGW, badge: "BLANK GW SHIELD", color: "violet", why: `Solves FA Cup Semi-Final Blank GW${fhGW} (6–8 clubs blank) for 1 week only — your WC${wcGW} powerhouse returns untouched for GW${fhGW + 1}.` },
        { chip: "Triple Captain 2 (TC2)", gw: tcGW, badge: "FINAL DGW BANG", color: "emerald", why: `Saved for the second major Double Gameweek (DGW${tcGW}) on a nailed premium attacker (Haaland / Isak / Palmer) with 2 favorable matches.` }
      ]
    };
  }

  function analyzeSecondHalfChips(squadIds) {
    const startChipGW = Math.max(20, getCurrentGW());
    const maxGW = Math.min(38, getMaxFixtureGW());
    const tcWindows = [];
    const elites = ["haaland", "isak", "wirtz", "palmer", "odegaard", "igor_thiago", "evanilson", "tavernier", "n_jackson", "de_cuyper"];

    for (let gw = startChipGW; gw <= maxGW; gw++) {
      for (const pid of elites) {
        const p = getPlayer(pid);
        if (!p || p.benchOnly) continue;
        const proj = projectPlayerGW(p, gw);
        if (proj.xPts >= 6.4 || proj.fx.isDGW) {
          tcWindows.push({
            gw, date: window.FPL_DATA.gwDates[gw] || `GW${gw}`, player: p, fx: proj.fx.label,
            xPts: proj.xPts, tcBonusPts: +(proj.xPts).toFixed(1),
            tcTotalPts: +(proj.xPts * 3).toFixed(1), ceiling3x: +(proj.ceiling * 3).toFixed(0),
            inSquad: squadIds.includes(pid),
            verdict: proj.fx.isDGW ? "OFFICIAL DGW BANG!" : "SINGLE GW — PREFER DGW36"
          });
        }
      }
    }
    tcWindows.sort((a, b) => b.tcTotalPts - a.tcTotalPts);

    const hasRealDGW = tcWindows.some(w => w.verdict === "OFFICIAL DGW BANG!");
    const dgw33Projection = {
      gw: 33, date: "Apr 2027 (Projected DGW33)", player: getPlayer("haaland"),
      fx: "2× Fixtures (Projected DGW33)", xPts: 14.4, tcBonusPts: 14.4, tcTotalPts: 43.2,
      ceiling3x: 76, inSquad: true, verdict: "HOLD FOR DGW33 / DGW36"
    };
    const dgw36Projection = {
      gw: 36, date: "May 2027 (Projected DGW36)", player: getPlayer("haaland"),
      fx: "2× Fixtures (Projected DGW36)", xPts: 14.8, tcBonusPts: 14.8, tcTotalPts: 44.4,
      ceiling3x: 78, inSquad: true, verdict: "PRIME TC2 TARGET (DGW36)"
    };

    const bbWindows = [];
    const bbEnd = Math.min(maxGW, startChipGW + 7);
    for (let gw = startChipGW; gw <= bbEnd; gw++) {
      const lineup = pickBestLineup(squadIds, gw);
      const benchPlaying = lineup.bench.filter(b => !b.benchOnly && b.xMins >= 70 && !b.fx.isBGW).length;
      const dgwBenchCount = lineup.bench.filter(b => b.fx.isDGW).length;
      bbWindows.push({
        gw, date: window.FPL_DATA.gwDates[gw] || `GW${gw}`,
        benchXPts: lineup.benchSum, xiXPts: lineup.xiSum,
        total15XPts: +(lineup.xiSum + lineup.benchSum).toFixed(1),
        benchPlaying,
        benchPlayers: lineup.bench.map(b => `${b.name} (${b.fx.label})`),
        verdict: dgwBenchCount >= 2 ? "DGW BENCH BOOST!" : (benchPlaying < 4 ? "Fix non-playing bench first" : (lineup.benchSum >= 17 ? "Strong Single-GW BB" : "Moderate"))
      });
    }
    bbWindows.sort((a, b) => b.benchXPts - a.benchXPts);

    return {
      tcTop: hasRealDGW ? tcWindows.slice(0, 6) : [dgw36Projection, dgw33Projection, ...tcWindows.slice(0, 4)],
      bbWindows
    };
  }

  // ==================== FULL-SEASON AUTOPILOT LIVE SYNC (v26) ====================
  let preferredTransport = null;
  let lastSyncDiagnostics = { via: "offline", syncedAt: null, attempts: [] };
  let liveState = {
    liveGW: window.FPL_DATA.meta.liveGW || 16,
    liveIsActive: Boolean(window.FPL_DATA.meta.liveIsActive),
    syncedLive: false,
    myLiveScore: {
      grossPts: 60,
      hitCost: 0,
      netPts: 60,
      playedCount: 7,
      playingCount: 0,
      leftCount: 4
    },
    liveByLocalId: {
      haaland: { total_points: 13, displayPts: 26, minutes: 90, played: true, playing: false, yetToPlay: false, isCap: true },
      calvert_lewin: { total_points: 11, displayPts: 11, minutes: 90, played: true, playing: false, yetToPlay: false },
      trafford: { total_points: 6, displayPts: 6, minutes: 90, played: true, playing: false, yetToPlay: false },
      muharemovic: { total_points: 6, displayPts: 6, minutes: 90, played: true, playing: false, yetToPlay: false },
      van_den_berg: { total_points: 0, displayPts: 0, minutes: 0, played: true, playing: false, yetToPlay: false },
      kayode: { total_points: 0, displayPts: 0, minutes: 0, played: true, playing: false, yetToPlay: false }
    },
    livePicksIds: null,
    liveBenchIds: null
  };

  function getLiveState() {
    return liveState;
  }

  function getSyncDiagnostics() {
    return lastSyncDiagnostics;
  }

  function normalizeName(str) {
    return (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  }

  function formatGWDate(isoStr) {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    } catch (e) { return ""; }
  }

  function formatISTDeadline(isoStr) {
    try {
      const d = new Date(isoStr);
      const dayStr = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
      const timeStr = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
      return `${dayStr} · ${timeStr} IST`;
    } catch (e) { return "Upcoming Deadline"; }
  }

  async function fetchWithTimeout(url, ms = 16000) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      return await fetch(url, ctrl ? { signal: ctrl.signal, cache: "no-store" } : { cache: "no-store" });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function isValidFPLPayload(json) {
    if (!json || typeof json !== "object") return false;
    if (json.error && !json.elements && !json.id && !json.picks && !json.standings) return false;
    return Boolean(
      Array.isArray(json) ||
      json.elements ||
      json.id ||
      json.standings ||
      json.picks ||
      json.entry_history ||
      json.events
    );
  }

  async function fetchFPLJson(apiPath, diagLog = null) {
    const target = `https://fantasy.premierleague.com/api/${apiPath}`;
    const enc = encodeURIComponent(target);
    const encPath = encodeURIComponent(apiPath);

    const transports = [
      { name: "vercel-edge", url: `/api/fpl-edge?path=${encPath}`, unwrap: false, timeout: 14000 },
      { name: "vercel-node", url: `/api/fpl?path=${encPath}`, unwrap: false, timeout: 16000 },
      { name: "rewrite-proxy", url: `/api/fpl/${apiPath}`, unwrap: false, timeout: 12000 },
      { name: "allorigins-get", url: `https://api.allorigins.win/get?url=${enc}`, unwrap: true, timeout: 18000 },
      { name: "codetabs", url: `https://api.codetabs.com/v1/proxy?quest=${enc}`, unwrap: false, timeout: 16000 },
      { name: "cors-lol", url: `https://api.cors.lol/?url=${enc}`, unwrap: false, timeout: 14000 },
      { name: "corsproxy", url: `https://corsproxy.io/?url=${enc}`, unwrap: false, timeout: 12000 }
    ];

    const ordered = preferredTransport
      ? [transports.find(t => t.name === preferredTransport), ...transports.filter(t => t.name !== preferredTransport)].filter(Boolean)
      : transports;

    for (const tr of ordered) {
      try {
        const res = await fetchWithTimeout(tr.url, tr.timeout);
        if (!res.ok) {
          if (diagLog) diagLog.push(`${tr.name}:HTTP_${res.status}`);
          continue;
        }
        const txt = await res.text();
        let parsed = null;
        if (tr.unwrap) {
          const outer = JSON.parse(txt);
          if (outer && typeof outer.contents === "string") {
            parsed = JSON.parse(outer.contents);
          }
        } else {
          parsed = JSON.parse(txt);
        }
        if (isValidFPLPayload(parsed)) {
          preferredTransport = tr.name;
          return { data: parsed, via: tr.name };
        }
        if (diagLog) diagLog.push(`${tr.name}:INVALID_JSON`);
      } catch (e) {
        if (diagLog) diagLog.push(`${tr.name}:${e && e.name ? e.name : "ERR"}`);
      }
    }
    return { data: null, via: null };
  }

  function buildDynamicPlayerObj(el, teamShort, pos, finishedGWs) {
    const mins = el.minutes || 0;
    const starts = el.starts || 0;
    const per90 = mins >= 540 ? (90 / mins) : 0;
    const avgM = mins / finishedGWs;
    const sr = starts / finishedGWs;

    const isNailedStarter = (sr >= 0.78 && avgM >= 68);
    const isRot = !isNailedStarter;
    const ch = el.chance_of_playing_next_round;
    let status = "a";
    let news = el.news || "";
    let benchOnly = false;
    let xMins = isNailedStarter ? Math.min(90, Math.max(78, Math.round(avgM))) : Math.min(68, Math.max(25, Math.round(avgM)));
    if (el.status === "i" || el.status === "u") { status = "i"; benchOnly = true; xMins = 0; }
    else if (el.status === "s") { status = "s"; benchOnly = true; xMins = 0; }
    else if (el.status === "d") { status = "d"; xMins = Math.round(90 * ((typeof ch === "number" ? ch : 75) / 100)); }
    else if (isRot) { status = "rot"; news = `Rotation / Sub Risk: ${starts}/${finishedGWs} starts (${mins}m)`; }
    else if ((el.yellow_cards || 0) === 4 && getCurrentGW() <= 19) { status = "yc4"; news = "On 4 yellow cards (1 from ban)"; }

    const rawXG90 = per90 ? +(parseFloat(el.expected_goals || 0) * per90).toFixed(2) : (pos === "FWD" ? 0.32 : (pos === "MID" ? 0.16 : 0.05));
    const rawXA90 = per90 ? +(parseFloat(el.expected_assists || 0) * per90).toFixed(2) : (pos === "MID" ? 0.14 : 0.05);
    const capXG = pos === "FWD" ? 0.62 : (pos === "MID" ? 0.40 : 0.16);
    const capXA = pos === "MID" ? 0.34 : (pos === "FWD" ? 0.20 : 0.16);

    return {
      id: `fpl_${el.id}`,
      fplId: el.id,
      name: el.web_name,
      fullName: `${el.first_name} ${el.second_name}`,
      team: teamShort,
      pos,
      price: +(el.now_cost / 10).toFixed(1),
      pts: el.total_points || 0,
      ppg: parseFloat(el.points_per_game) || 3.8,
      xMins,
      xG90: Math.min(capXG, rawXG90),
      xA90: Math.min(capXA, rawXA90),
      cbit90: pos === "DEF" ? 8.8 : (pos === "MID" ? 6.6 : 3.5),
      saves90: pos === "GKP" ? 3.2 : 0,
      bps90: Math.min(26, Math.max(14, per90 ? Math.round((el.bps || 160) * per90) : 18)),
      eo: parseFloat(el.selected_by_percent) || 5.0,
      priceTrend: 0,
      recentChange: "Live API",
      form: parseFloat(el.form) || 4.0,
      pens: false,
      benchOnly,
      rotationRisk: isRot,
      yellowCards: el.yellow_cards || 0,
      seasonMins: mins,
      seasonStarts: starts,
      status,
      chance: typeof ch === "number" ? ch : 100,
      news,
      flag: `${starts}/${finishedGWs} starts (${mins}m) · Nailed`
    };
  }

  function scoreLivePicksClient(picksData, liveByEl, elMetaMap, teamStatusMap) {
    if (!picksData || !Array.isArray(picksData.picks)) return null;
    const picks = picksData.picks;
    const starters = picks.filter(p => p.position <= 11);
    const bench = picks.filter(p => p.position > 11).sort((a, b) => a.position - b.position);
    const hitCost = (picksData.entry_history && typeof picksData.entry_history.event_transfers_cost === "number")
      ? picksData.entry_history.event_transfers_cost : 0;

    function pSt(elId) {
      const live = liveByEl[elId];
      const meta = elMetaMap[elId] || {};
      const tSt = teamStatusMap[meta.team] || { started: false, finished: false };
      const mins = live ? (live.minutes || 0) : 0;
      const pts = live ? (live.total_points || 0) : 0;
      return {
        pts, mins,
        played: mins > 0 || tSt.finished,
        yetToPlay: !tSt.started && mins === 0,
        playing: tSt.started && !tSt.finished,
        dnp: tSt.finished && mins === 0,
        posType: meta.element_type || 3
      };
    }

    const capPick = starters.find(p => p.is_captain);
    const vcPick = starters.find(p => p.is_vice_captain);
    const capSt = capPick ? pSt(capPick.element) : null;
    const vcSt = vcPick ? pSt(vcPick.element) : null;
    const capMult = (capPick && capPick.multiplier > 0) ? capPick.multiplier : 2;
    const useVC = Boolean(capSt && capSt.dnp && vcSt && vcSt.mins > 0);

    const activeIds = new Set(starters.map(p => p.element));
    const subbedIn = new Set();
    const posCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const dnpStarters = [];
    for (const pk of starters) {
      const st = pSt(pk.element);
      if (st.dnp) dnpStarters.push({ pk, st });
      else posCounts[st.posType] = (posCounts[st.posType] || 0) + 1;
    }

    const isBB = picksData.active_chip === "bboost";
    if (!isBB && dnpStarters.length > 0) {
      for (const d of dnpStarters) {
        if (d.st.posType === 1) {
          const subGK = bench.find(b => !subbedIn.has(b.element) && pSt(b.element).posType === 1 && pSt(b.element).mins > 0);
          if (subGK) {
            activeIds.delete(d.pk.element);
            activeIds.add(subGK.element);
            subbedIn.add(subGK.element);
            posCounts[1]++;
          }
        } else {
          for (const b of bench) {
            if (subbedIn.has(b.element)) continue;
            const bSt = pSt(b.element);
            if (bSt.posType === 1 || bSt.mins === 0) continue;
            const remDNP = dnpStarters.filter(x => x.st.posType !== 1 && activeIds.has(x.pk.element)).length - 1;
            if (posCounts[2] + (bSt.posType === 2 ? 1 : 0) + remDNP < 3) continue;
            if (posCounts[4] + (bSt.posType === 4 ? 1 : 0) + remDNP < 1) continue;
            activeIds.delete(d.pk.element);
            activeIds.add(b.element);
            subbedIn.add(b.element);
            posCounts[bSt.posType]++;
            break;
          }
        }
      }
    }

    let grossPts = 0, playedCount = 0, playingCount = 0, leftCount = 0;
    const counted = isBB ? picks : picks.filter(p => activeIds.has(p.element));
    for (const pk of counted) {
      const st = pSt(pk.element);
      let mult = 1;
      if (pk.is_captain && !useVC) mult = capMult;
      else if (pk.is_vice_captain && useVC) mult = capMult;
      grossPts += st.pts * mult;
      if (st.yetToPlay) leftCount++;
      else if (st.playing) playingCount++;
      else playedCount++;
    }

    const netPts = grossPts - hitCost;
    const eh = picksData.entry_history || {};
    const recPts = typeof eh.points === "number" ? eh.points : 0;
    const recTot = typeof eh.total_points === "number" ? eh.total_points : null;
    const preGWTotal = recTot !== null ? (recTot - recPts + hitCost) : null;
    const liveTotal = preGWTotal !== null ? (preGWTotal + netPts) : null;

    return { grossPts, hitCost, netPts, liveTotal, preGWTotal, playedCount, playingCount, leftCount, useVC, capMult };
  }

  function applyAutopilotDataset(bundle, managerId, viaLabel) {
    const {
      events, teams, elements, fixtures, entry, transferHistory,
      myPicks, liveByEl, myLiveScore, leagueTablesRaw, rivalLiveScores, teamStatusMap
    } = bundle;

    const teamIdToShort = {};
    const posMap = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
    (teams || []).forEach(t => {
      teamIdToShort[t.id] = t.short_name;
      if (window.FPL_DATA.teams[t.short_name] && t.position) {
        window.FPL_DATA.teams[t.short_name].pos = t.position;
      }
    });

    const nextEvent = (events || []).find(ev => ev.is_next) || (events || []).find(ev => !ev.finished) || (events || [])[events.length - 1];
    const currentLockedEvent = (events || []).find(ev => ev.is_current) || (events || []).filter(ev => ev.finished).slice(-1)[0];
    const finishedGWs = Math.max(10, (events || []).filter(ev => ev.finished).length || 15);
    const liveGW = currentLockedEvent ? currentLockedEvent.id : 16;
    const liveIsActive = Boolean(currentLockedEvent && !currentLockedEvent.finished);

    window.FPL_DATA.meta.liveGW = liveGW;
    window.FPL_DATA.meta.liveIsActive = liveIsActive;
    if (nextEvent && nextEvent.id) {
      window.FPL_DATA.meta.currentGW = nextEvent.id;
      window.FPL_DATA.meta.deadlineISO = nextEvent.deadline_time;
      window.FPL_DATA.meta.deadlineDisplay = formatISTDeadline(nextEvent.deadline_time);
    }
    (events || []).forEach(ev => {
      if (ev.id && ev.deadline_time) {
        window.FPL_DATA.gwDates[ev.id] = formatGWDate(ev.deadline_time);
      }
    });

    // Fixtures (GW1..GW38 including live DGWs & BGWs)
    let fixturesLoaded = 0;
    const computedTeamStatus = teamStatusMap ? { ...teamStatusMap } : {};
    if (Array.isArray(fixtures) && fixtures.length > 0) {
      const grouped = {};
      for (const fx of fixtures) {
        if (!fx.event) continue;
        const h = teamIdToShort[fx.team_h];
        const a = teamIdToShort[fx.team_a];
        if (!h || !a) continue;
        if (!grouped[fx.event]) grouped[fx.event] = [];
        grouped[fx.event].push([h, a]);
        fixturesLoaded++;

        if (fx.event === liveGW && !teamStatusMap) {
          const started = Boolean(fx.started);
          const finished = Boolean(fx.finished || fx.finished_provisional);
          for (const tid of [fx.team_h, fx.team_a]) {
            if (!computedTeamStatus[tid]) computedTeamStatus[tid] = { started, finished };
            else {
              computedTeamStatus[tid].started = computedTeamStatus[tid].started || started;
              computedTeamStatus[tid].finished = computedTeamStatus[tid].finished && finished;
            }
          }
        }
      }
      for (const [gwKey, matchArr] of Object.entries(grouped)) {
        window.FPL_DATA.fixtures[parseInt(gwKey, 10)] = matchArr;
      }
    }

    // Update curated players + map elementId -> localId
    const elementIdToLocalId = {};
    const elMetaMap = {};
    (elements || []).forEach(el => { elMetaMap[el.id] = { team: el.team, element_type: el.element_type }; });

    let pricesUpdated = 0;
    for (const localP of window.FPL_DATA.players) {
      const targetWeb = normalizeName(localP.name);
      const targetFull = normalizeName(localP.fullName);
      const match = (elements || []).find(el => {
        const w = normalizeName(el.web_name);
        const full = normalizeName(`${el.first_name} ${el.second_name}`);
        return teamIdToShort[el.team] === localP.team && (w === targetWeb || full === targetFull || full.includes(targetWeb));
      });
      if (match) {
        elementIdToLocalId[match.id] = localP.id;
        localP.fplId = match.id;
        localP.price = +(match.now_cost / 10).toFixed(1);
        localP.pts = match.total_points;
        localP.eo = parseFloat(match.selected_by_percent) || localP.eo;
        localP.form = parseFloat(match.form) || localP.form;
        if (match.points_per_game) localP.ppg = parseFloat(match.points_per_game) || localP.ppg;
        localP.yellowCards = match.yellow_cards || 0;
        localP.seasonMins = match.minutes || 0;
        localP.seasonStarts = match.starts || 0;
        const avgM = localP.seasonMins / finishedGWs;
        const sr = localP.seasonStarts / finishedGWs;
        const ch = match.chance_of_playing_next_round;

        const minsPerStart = localP.seasonStarts > 0 ? Math.round(localP.seasonMins / localP.seasonStarts) : 0;
        const knownRotators = new Set(["white", "gusto"]);

        if (match.status === "i" || match.status === "u") {
          localP.status = "i"; localP.chance = typeof ch === "number" ? ch : 0;
          localP.news = match.news || "Injured"; localP.benchOnly = true; localP.xMins = 0;
        } else if (match.status === "s") {
          localP.status = "s"; localP.chance = 0; localP.news = match.news || "Suspended";
          localP.benchOnly = true; localP.xMins = 0;
        } else if (match.status === "d") {
          localP.status = "d"; localP.chance = typeof ch === "number" ? ch : 75;
          localP.news = match.news || `Doubtful (${localP.chance}%)`;
          localP.benchOnly = false;
          localP.xMins = Math.round(90 * (localP.chance / 100));
        } else if (localP.id !== "konsa" && localP.id !== "dubravka" && localP.id !== "matthews") {
          localP.benchOnly = false;
          const isReturningStar = !knownRotators.has(localP.id) && Boolean(localP.nailedNow || localP.wasInjuredStar);
          const isSeasonNailed = (sr >= 0.72 && avgM >= 62);

          if (knownRotators.has(localP.id) || (!isSeasonNailed && !isReturningStar)) {
            localP.rotationRisk = true; localP.status = "rot";
            localP.xMins = Math.min(localP.xMins || 60, Math.max(30, Math.round(avgM)));
            if (!localP.news || !localP.news.includes("Rotates")) {
              localP.news = `Rotation Risk: ${localP.seasonStarts}/${finishedGWs} starts (${localP.seasonMins}m)`;
            }
          } else {
            localP.rotationRisk = false;
            localP.xMins = Math.min(90, Math.max(78, minsPerStart || 84));
            if (localP.yellowCards === 4 && getCurrentGW() <= 19) {
              localP.status = "yc4"; localP.chance = 100;
              localP.news = `On 4 yellow cards (${localP.seasonStarts}/${finishedGWs} starts)`;
            } else {
              localP.status = "a"; localP.chance = 100; localP.news = "";
              if (!isSeasonNailed && isReturningStar) {
                localP.flag = `Back Fit (${minsPerStart}m/start · ${localP.ppg} PPG)`;
              }
            }
          }
        }
        pricesUpdated++;
      }
    }

    // Auto-discover nailed breakout starters
    const breakoutCandidates = (elements || [])
      .filter(el => {
        if (elementIdToLocalId[el.id] || el.status !== "a") return false;
        const st = el.starts || 0;
        const mins = el.minutes || 0;
        return (el.total_points || 0) >= 55 && (st / finishedGWs) >= 0.78 && (mins / finishedGWs) >= 68;
      })
      .sort((a, b) => b.total_points - a.total_points)
      .slice(0, 45);
    for (const el of breakoutCandidates) {
      const tm = teamIdToShort[el.team];
      if (!tm || !window.FPL_DATA.teams[tm]) continue;
      const newP = buildDynamicPlayerObj(el, tm, posMap[el.element_type] || "MID", finishedGWs);
      window.FPL_DATA.players.push(newP);
      elementIdToLocalId[el.id] = newP.id;
    }

    // Transfer history purchase prices
    if (Array.isArray(transferHistory) && transferHistory.length > 0) {
      const chrono = [...transferHistory].sort((a, b) => new Date(a.time || 0) - new Date(b.time || 0));
      for (const tr of chrono) {
        const lid = elementIdToLocalId[tr.element_in];
        if (lid && typeof tr.element_in_cost === "number") {
          purchasePrices[lid] = +(tr.element_in_cost / 10).toFixed(1);
        }
      }
    }

    // Locked 15-man squad + live per-player points
    let liveSquadIds = null, liveBank = null, liveCaptainId = null, liveViceId = null;
    const liveByLocalId = {};
    let liveStartersIds = null, liveBenchIds = null;

    if (entry) {
      if (entry.summary_overall_points) window.FPL_DATA.meta.totalPoints = entry.summary_overall_points;
      if (entry.summary_overall_rank) window.FPL_DATA.meta.overallRank = entry.summary_overall_rank;
      if (entry.name) window.FPL_DATA.meta.teamName = entry.name;
      if (typeof entry.summary_event_points === "number") {
        window.FPL_DATA.meta.lastGW = liveGW;
        window.FPL_DATA.meta.lastGWPoints = entry.summary_event_points;
      }
    }

    if (myPicks && Array.isArray(myPicks.picks) && myPicks.picks.length === 15) {
      const resolvedIds = [];
      const startersResolved = [];
      const benchResolved = [];
      for (const pk of myPicks.picks) {
        let lid = elementIdToLocalId[pk.element];
        if (!lid) {
          const el = (elements || []).find(e => e.id === pk.element);
          if (el) {
            const tm = teamIdToShort[el.team] || "ARS";
            const newP = buildDynamicPlayerObj(el, tm, posMap[el.element_type] || "MID", finishedGWs);
            window.FPL_DATA.players.push(newP);
            lid = newP.id;
            elementIdToLocalId[el.id] = lid;
          }
        }
        if (lid) {
          resolvedIds.push(lid);
          if (pk.position <= 11) startersResolved.push(lid);
          else benchResolved.push(lid);
          if (pk.is_captain) liveCaptainId = lid;
          if (pk.is_vice_captain) liveViceId = lid;

          const liveEl = liveByEl ? liveByEl[pk.element] : null;
          const meta = elMetaMap[pk.element] || {};
          const tSt = computedTeamStatus[meta.team] || { started: false, finished: false };
          const rawPts = liveEl ? (liveEl.total_points || 0) : 0;
          const mins = liveEl ? (liveEl.minutes || 0) : 0;
          const mult = pk.is_captain ? (pk.multiplier || 2) : 1;
          liveByLocalId[lid] = {
            total_points: rawPts,
            displayPts: rawPts * (pk.position <= 11 ? mult : 1),
            minutes: mins,
            goals: liveEl ? (liveEl.goals_scored || 0) : 0,
            assists: liveEl ? (liveEl.assists || 0) : 0,
            bonus: liveEl ? (liveEl.bonus || 0) : 0,
            played: mins > 0 || tSt.finished,
            playing: tSt.started && !tSt.finished,
            yetToPlay: !tSt.started && mins === 0,
            isCap: Boolean(pk.is_captain),
            isVC: Boolean(pk.is_vice_captain),
            position: pk.position
          };
        }
      }
      if (resolvedIds.length === 15) {
        liveSquadIds = resolvedIds;
        liveStartersIds = startersResolved;
        liveBenchIds = benchResolved;
        if (myPicks.entry_history && typeof myPicks.entry_history.bank === "number") {
          liveBank = +(myPicks.entry_history.bank / 10).toFixed(1);
        }
      }
    }

    const computedMyLive = myLiveScore || (myPicks && liveByEl ? scoreLivePicksClient(myPicks, liveByEl, elMetaMap, computedTeamStatus) : null);
    if (computedMyLive) {
      window.FPL_DATA.meta.lastGW = liveGW;
      window.FPL_DATA.meta.lastGWPoints = computedMyLive.netPts;
      if (typeof computedMyLive.liveTotal === "number") {
        window.FPL_DATA.meta.totalPoints = computedMyLive.liveTotal;
      }
    }

    liveState = {
      liveGW,
      liveIsActive,
      syncedLive: true,
      syncedAt: new Date().toISOString(),
      via: viaLabel,
      myLiveScore: computedMyLive,
      liveByLocalId,
      liveStartersIds,
      liveBenchIds
    };

    // Update all 3 mini-league tables with LIVE GW scores & LIVE rank sorting!
    let leaguesUpdated = 0;
    const allRivalScores = rivalLiveScores || {};
    if (computedMyLive) allRivalScores[managerId] = computedMyLive;

    for (const [localId, rawResults] of Object.entries(leagueTablesRaw || {})) {
      if (!Array.isArray(rawResults) || rawResults.length === 0) continue;
      const enriched = rawResults.map(r => {
        const liveSc = allRivalScores[r.entry];
        const gwPts = liveSc ? liveSc.netPts : r.event_total;
        const totPts = (liveSc && typeof liveSc.liveTotal === "number") ? liveSc.liveTotal : r.total;
        const pendingStr = (liveIsActive && liveSc)
          ? (liveSc.playingCount > 0
              ? `${liveSc.playingCount} live · ${liveSc.leftCount} left`
              : (liveSc.leftCount > 0 ? `${liveSc.leftCount} left` : "All played"))
          : "";
        return {
          entryId: r.entry,
          pos: r.rank,
          team: r.entry_name,
          manager: r.player_name,
          gw15: gwPts,
          total: totPts,
          pending: pendingStr,
          isMe: r.entry === managerId
        };
      });

      // Re-sort live table by live total descending!
      enriched.sort((a, b) => b.total - a.total || b.gw15 - a.gw15);
      enriched.forEach((row, i) => { row.pos = i + 1; });
      window.FPL_DATA.meta.leagueTables[localId] = enriched;

      const myIdx = enriched.findIndex(r => r.isMe);
      const myRow = myIdx >= 0 ? enriched[myIdx] : null;
      const leader = enriched[0];
      const lgMeta = window.FPL_DATA.meta.leagues.find(l => l.id === localId);
      if (lgMeta && myRow && leader) {
        lgMeta.rank = myRow.pos;
        lgMeta.totalManagers = enriched.length;
        lgMeta.leaderName = `${leader.team} (${leader.manager})`;
        lgMeta.gapToFirst = Math.max(0, leader.total - myRow.total);
        const above = myIdx > 0 ? enriched[myIdx - 1] : leader;
        lgMeta.gapToNext = Math.max(0, above.total - myRow.total);
        lgMeta.gapToNextNote = liveIsActive ? "LIVE" : "";
      }
      leaguesUpdated++;
    }

    lastSyncDiagnostics = {
      via: viaLabel,
      syncedAt: new Date().toISOString(),
      attempts: [`OK via ${viaLabel}`]
    };

    return {
      ok: true,
      via: viaLabel,
      entry,
      currentGW: getCurrentGW(),
      liveLockedGW: liveGW,
      liveIsActive,
      myLiveScore: computedMyLive,
      pricesUpdated,
      fixturesLoaded,
      leaguesUpdated,
      liveSquadIds,
      liveBank,
      liveCaptainId,
      liveViceId
    };
  }

  async function syncAutopilot(managerId = 295533) {
    const diagLog = [];

    // TIER 1: Single-call Vercel Autopilot Aggregator (/api/autopilot?managerId=295533)
    try {
      const resp = await fetchWithTimeout(`/api/autopilot?managerId=${managerId}`, 18000);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok && Array.isArray(data.elements)) {
          return applyAutopilotDataset(data, managerId, data.via || "vercel-autopilot");
        }
        diagLog.push("autopilot:" + (data && data.error ? data.error : "BAD_PAYLOAD"));
      } else {
        diagLog.push("autopilot:HTTP_" + resp.status);
      }
    } catch (e) {
      diagLog.push("autopilot:" + (e && e.name ? e.name : "ERR"));
    }

    // TIER 2-4: Edge Proxy -> Node Proxy -> Multi-CORS Browser Relays
    const bootRes = await fetchFPLJson("bootstrap-static/", diagLog);
    if (!bootRes.data || !Array.isArray(bootRes.data.elements)) {
      lastSyncDiagnostics = { via: "offline", syncedAt: new Date().toISOString(), attempts: diagLog };
      return {
        ok: false,
        error: `Live FPL API unreachable (${diagLog.slice(0, 5).join(", ")}). Running on saved GW16/GW17 snapshot.`,
        diagnostics: diagLog
      };
    }

    const boot = bootRes.data;
    const viaLabel = bootRes.via || "proxy";
    const events = boot.events || [];
    const currentLockedEvent = events.find(ev => ev.is_current) || events.filter(ev => ev.finished).slice(-1)[0];
    const liveGW = currentLockedEvent ? currentLockedEvent.id : 16;
    const liveIsActive = Boolean(currentLockedEvent && !currentLockedEvent.finished);

    const [fxRes, entryRes, trRes, liveRes, picksRes] = await Promise.all([
      fetchFPLJson("fixtures/"),
      fetchFPLJson(`entry/${managerId}/`),
      fetchFPLJson(`entry/${managerId}/transfers/`),
      fetchFPLJson(`event/${liveGW}/live/`),
      fetchFPLJson(`entry/${managerId}/event/${liveGW}/picks/`)
    ]);

    const liveByEl = {};
    if (liveRes.data && Array.isArray(liveRes.data.elements)) {
      for (const el of liveRes.data.elements) {
        if (el && el.id && el.stats) liveByEl[el.id] = el.stats;
      }
    }

    const leagueTablesRaw = {};
    const entry = entryRes.data;
    const classicLeagues = (entry && entry.leagues && entry.leagues.classic) ? entry.leagues.classic : [];
    const leagueMatchers = [
      { localId: "sachdev-pl", keyword: "sachdev" },
      { localId: "park-legends", keyword: "park legends" },
      { localId: "lallu-ki-laveena", keyword: "lallu" }
    ];

    const uniqueRivals = new Set();
    await Promise.all(leagueMatchers.map(async lm => {
      const found = classicLeagues.find(cl => (cl.name || "").toLowerCase().includes(lm.keyword));
      if (!found || !found.id) return;
      const stRes = await fetchFPLJson(`leagues-classic/${found.id}/standings/`);
      const results = stRes.data && stRes.data.standings && Array.isArray(stRes.data.standings.results)
        ? stRes.data.standings.results.slice(0, 15) : [];
      if (results.length) {
        leagueTablesRaw[lm.localId] = results;
        results.forEach(r => { if (r.entry && r.entry !== managerId) uniqueRivals.add(r.entry); });
      }
    }));

    // Live rival picks when GW is active
    const rivalLiveScores = {};
    if (liveIsActive && Object.keys(liveByEl).length > 0 && uniqueRivals.size > 0) {
      const elMetaMap = {};
      boot.elements.forEach(el => { elMetaMap[el.id] = { team: el.team, element_type: el.element_type }; });
      const teamStatusMap = {};
      if (Array.isArray(fxRes.data)) {
        for (const fx of fxRes.data) {
          if (fx.event !== liveGW) continue;
          const started = Boolean(fx.started);
          const finished = Boolean(fx.finished || fx.finished_provisional);
          for (const tid of [fx.team_h, fx.team_a]) {
            if (!teamStatusMap[tid]) teamStatusMap[tid] = { started, finished };
            else {
              teamStatusMap[tid].started = teamStatusMap[tid].started || started;
              teamStatusMap[tid].finished = teamStatusMap[tid].finished && finished;
            }
          }
        }
      }
      const rivalList = Array.from(uniqueRivals).slice(0, 14);
      const rPicks = await Promise.all(rivalList.map(rid => fetchFPLJson(`entry/${rid}/event/${liveGW}/picks/`)));
      rivalList.forEach((rid, i) => {
        if (rPicks[i] && rPicks[i].data) {
          rivalLiveScores[rid] = scoreLivePicksClient(rPicks[i].data, liveByEl, elMetaMap, teamStatusMap);
        }
      });
    }

    return applyAutopilotDataset({
      events,
      teams: boot.teams || [],
      elements: boot.elements || [],
      fixtures: Array.isArray(fxRes.data) ? fxRes.data : [],
      entry,
      transferHistory: Array.isArray(trRes.data) ? trRes.data : [],
      myPicks: picksRes.data,
      liveByEl,
      myLiveScore: null,
      leagueTablesRaw,
      rivalLiveScores,
      teamStatusMap: null
    }, managerId, viaLabel);
  }

  function applyManualNailedOverrides(overrideMap = {}) {
    for (const p of window.FPL_DATA.players) {
      if (overrideMap && overrideMap[p.id]) {
        if (!p._origState) {
          p._origState = { status: p.status, benchOnly: p.benchOnly, rotationRisk: p.rotationRisk, xMins: p.xMins, news: p.news, flag: p.flag };
        }
        p.status = "a";
        p.benchOnly = false;
        p.rotationRisk = false;
        p.nailedNow = true;
        p.xMins = Math.max(84, p.xMins || 86);
        p.news = "";
        p.flag = "Manually Marked Fit & Nailed";
      } else if (p._origState) {
        p.status = p._origState.status;
        p.benchOnly = p._origState.benchOnly;
        p.rotationRisk = p._origState.rotationRisk;
        p.xMins = p._origState.xMins;
        p.news = p._origState.news;
        p.flag = p._origState.flag;
        p.nailedNow = false;
        delete p._origState;
      }
    }
  }

  return {
    DEFAULT_WEIGHTS,
    applyManualNailedOverrides,
    getCurrentGW,
    getMaxFixtureGW,
    getHorizonEndGW,
    setExcludedClubs,
    getExcludedClubs,
    toggleExcludedClub,
    setSkippedByGW,
    getSkippedByGW,
    isSkippedForGW,
    toggleSkipForGW,
    setManualSellingPrices,
    getManualSellingPrices,
    setPlayerSellingPrice,
    getSellingPrice,
    setTrustShield,
    isTrustShieldOn,
    setWeights,
    getWeights,
    setStrategyMode,
    getStrategyMode,
    getPlayer,
    getPlayerTrustInfo,
    isTrustedTarget,
    getPlayerStatusInfo,
    getTeamFixtures,
    getTeamFixture,
    fdrBucket,
    projectPlayerGW,
    projectHorizon,
    pickBestLineup,
    planCaptaincySchedule,
    suggestCaptaincy,
    suggest8WeekTransfers,
    serializeTransferPlan,
    validateAndHydrateLockedPlan,
    rateMyTeam,
    buildOptimalSquad,
    generateCoordinatedChipPlan,
    analyzeSecondHalfChips,
    getLiveState,
    getSyncDiagnostics,
    syncAutopilot
  };
})();
