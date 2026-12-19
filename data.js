// ============================================================================
// SOVEREIGN FPL v8 — VERIFIED 2026/27 OFFICIAL DATA & TRUST ENGINE
// Manager: Aarnav Sachdev (A10 · ID #295533) | Verified: Dec 14, 2026
// ============================================================================

window.FPL_DATA = {
  meta: {
    managerId: 295533,
    managerName: "Aarnav Sachdev",
    teamName: "A10",
    currentGW: 17,
    liveGW: 16,
    liveIsActive: true,
    deadlineISO: "2026-12-26T11:00:00Z", // Sat 26 Dec 2026, 16:30 IST
    deadlineDisplay: "Sat 26 Dec · 16:30 IST",
    freeTransfers: 1, // GW16 locked (Konsa -> Van den Berg done); 1 FT ready for GW17
    bank: 0.3, // £0.5m + £4.7m (Konsa) - £4.9m (Van den Berg) = £0.3m ITB
    overallRank: 412800,
    totalPoints: 833,
    gw15Points: 60,
    lastGW: 16,
    lastGWPoints: 60,
    defaultExcludedClubs: ["HUL", "CVC", "IPS", "SUN", "CRY"], // Untrusted / leaky defenses excluded by default
    chipsUsedFirstHalf: {
      BB: { used: true, gw: 2 },
      TC: { used: true, gw: 3 },
      WC: { used: true, gw: 4 },
      FH: { used: true, gw: 6 }
    },
    chipsResetGW: 20, // First-half chips expire at GW19 deadline (Fri 1 Jan 2027); fresh set unlocks GW20
    leagueTables: {
      "sachdev-pl": [
        { pos: 1, team: "jpg", manager: "Aarush Sachdev", gw15: 75, total: 921, pending: "" },
        { pos: 2, team: "Ameya's Gladiators", manager: "Amey Sachdev", gw15: 53, total: 892, pending: "" },
        { pos: 3, team: "Om3222", manager: "Om Sachdev", gw15: 87, total: 874, pending: "" },
        { pos: 4, team: "A10", manager: "Aarnav Sachdev", gw15: 60, total: 833, pending: "", isMe: true }
      ],
      "park-legends": [
        { pos: 1, team: "jpg", manager: "Aarush Sachdev", gw15: 75, total: 921, pending: "" },
        { pos: 2, team: "GREY GOLD", manager: "Aditya Chaugule", gw15: 52, total: 906, pending: "" },
        { pos: 3, team: "Ameya's Gladiators", manager: "Amey Sachdev", gw15: 53, total: 892, pending: "" },
        { pos: 4, team: "Om3222", manager: "Om Sachdev", gw15: 87, total: 874, pending: "" },
        { pos: 5, team: "manchester manas", manager: "Manas Batheja", gw15: 63, total: 866, pending: "" },
        { pos: 6, team: "A10", manager: "Aarnav Sachdev", gw15: 60, total: 833, pending: "", isMe: true },
        { pos: 7, team: "C.Ronaldo", manager: "Vihaan Patel", gw15: 64, total: 785, pending: "" },
        { pos: 8, team: "hansh", manager: "Hansh Bharwada", gw15: 51, total: 750, pending: "" }
      ],
      "lallu-ki-laveena": [
        { pos: 1, team: "manchester manas", manager: "Manas Batheja", gw15: 63, total: 866, pending: "" },
        { pos: 2, team: "A10", manager: "Aarnav Sachdev", gw15: 60, total: 833, pending: "", isMe: true },
        { pos: 3, team: "Aarav10", manager: "Aarav Shadija", gw15: 86, total: 816, pending: "" }
      ]
    },
    leagues: [
      {
        id: "sachdev-pl",
        name: "Sachdev Premier League",
        priority: 1,
        weight: 0.55,
        rank: 4,
        totalManagers: 4,
        gapToNext: 41,
        gapToNextNote: "",
        gapToFirst: 88,
        leaderName: "jpg (Aarush Sachdev)",
        rivalTemplate: ["haaland", "gabriel", "de_cuyper", "wirtz", "van_hecke", "barn_new", "tavernier", "raya"]
      },
      {
        id: "park-legends",
        name: "Park Legends",
        priority: 2,
        weight: 0.30,
        rank: 6,
        totalManagers: 8,
        gapToNext: 33,
        gapToFirst: 88,
        leaderName: "jpg (Aarush Sachdev)",
        rivalTemplate: ["haaland", "gabriel", "verbruggen", "palmer", "b_fernandes", "evanilson", "van_hecke"]
      },
      {
        id: "lallu-ki-laveena",
        name: "Lallu ki laveena",
        priority: 3,
        weight: 0.15,
        rank: 2,
        totalManagers: 3,
        gapToNext: 33,
        gapToFirst: 33,
        leaderName: "manchester manas (Manas Batheja)",
        rivalTemplate: ["haaland", "isak", "de_cuyper", "gross", "gabriel", "igor_thiago"]
      }
    ]  },

  // Verified 2026/27 Premier League Clubs (Dec 14, 2026) with Defensive Trust Tiers
  // trust: 1 = Elite Trusted PL Defense/Club | 2 = Solid Proven PL Club | 3 = Untrusted / High-xGA Regression Risk
  teams: {
    ARS: { name: "Arsenal", short: "ARS", pos: 1, pts: 34, gf: 25, ga: 12, att: 4.5, def: 4.9, fdrAtt: 5.0, fdrDef: 4.5, trust: 1, color: "#EF0107", accent: "#FFFFFF" },
    MCI: { name: "Man City", short: "MCI", pos: 2, pts: 28, gf: 30, ga: 20, att: 5.0, def: 3.4, fdrAtt: 3.5, fdrDef: 5.0, trust: 1, color: "#6CABDD", accent: "#1C2C5B" },
    BHA: { name: "Brighton", short: "BHA", pos: 3, pts: 27, gf: 28, ga: 11, att: 4.4, def: 4.9, fdrAtt: 4.8, fdrDef: 4.4, trust: 1, color: "#0057B8", accent: "#FFFFFF" },
    LIV: { name: "Liverpool", short: "LIV", pos: 4, pts: 26, gf: 21, ga: 15, att: 4.3, def: 4.2, fdrAtt: 4.2, fdrDef: 4.3, trust: 1, color: "#C8102E", accent: "#F6EB61" },
    BRE: { name: "Brentford", short: "BRE", pos: 5, pts: 25, gf: 28, ga: 13, att: 4.3, def: 4.4, fdrAtt: 4.2, fdrDef: 4.1, trust: 1, color: "#E30613", accent: "#FFFFFF" },
    LEE: { name: "Leeds", short: "LEE", pos: 6, pts: 24, gf: 19, ga: 12, att: 3.4, def: 4.5, fdrAtt: 4.1, fdrDef: 3.2, trust: 1, color: "#FFCD00", accent: "#1D428A" },
    CHE: { name: "Chelsea", short: "CHE", pos: 7, pts: 23, gf: 30, ga: 27, att: 4.7, def: 2.3, fdrAtt: 2.4, fdrDef: 4.6, trust: 2, color: "#034694", accent: "#FFFFFF" },
    AVL: { name: "Aston Villa", short: "AVL", pos: 8, pts: 22, gf: 27, ga: 23, att: 4.4, def: 2.8, fdrAtt: 2.8, fdrDef: 4.3, trust: 2, color: "#670E36", accent: "#95BFE5" },
    NEW: { name: "Newcastle", short: "NEW", pos: 9, pts: 22, gf: 21, ga: 20, att: 3.7, def: 3.2, fdrAtt: 3.2, fdrDef: 3.6, trust: 2, color: "#241F20", accent: "#FFFFFF" },
    BOU: { name: "Bournemouth", short: "BOU", pos: 10, pts: 22, gf: 21, ga: 21, att: 3.6, def: 3.0, fdrAtt: 3.0, fdrDef: 3.5, trust: 2, color: "#DA291C", accent: "#000000" },
    HUL: { name: "Hull City", short: "HUL", pos: 11, pts: 21, gf: 19, ga: 14, att: 3.1, def: 2.4, fdrAtt: 2.6, fdrDef: 2.8, trust: 3, color: "#F5A12D", accent: "#000000" }, // 1.56 npxGA/m, #20 PPDA
    TOT: { name: "Spurs", short: "TOT", pos: 12, pts: 20, gf: 16, ga: 13, att: 3.2, def: 3.8, fdrAtt: 3.6, fdrDef: 3.1, trust: 1, color: "#132257", accent: "#FFFFFF" },
    EVE: { name: "Everton", short: "EVE", pos: 13, pts: 18, gf: 17, ga: 21, att: 2.9, def: 2.9, fdrAtt: 2.8, fdrDef: 2.8, trust: 2, color: "#003399", accent: "#FFFFFF" },
    NFO: { name: "Nott'm Forest", short: "NFO", pos: 14, pts: 15, gf: 15, ga: 20, att: 2.6, def: 3.0, fdrAtt: 2.8, fdrDef: 2.4, trust: 2, color: "#DD0000", accent: "#FFFFFF" },
    CVC: { name: "Coventry", short: "CVC", pos: 15, pts: 15, gf: 16, ga: 33, att: 2.5, def: 1.3, fdrAtt: 1.2, fdrDef: 2.3, trust: 3, color: "#68B5E8", accent: "#122640" },
    FUL: { name: "Fulham", short: "FUL", pos: 16, pts: 13, gf: 15, ga: 20, att: 2.5, def: 2.8, fdrAtt: 2.6, fdrDef: 2.3, trust: 2, color: "#111111", accent: "#FFFFFF" },
    SUN: { name: "Sunderland", short: "SUN", pos: 17, pts: 13, gf: 12, ga: 23, att: 2.0, def: 2.4, fdrAtt: 2.2, fdrDef: 1.9, trust: 3, color: "#EB172B", accent: "#FFFFFF" },
    IPS: { name: "Ipswich", short: "IPS", pos: 18, pts: 12, gf: 18, ga: 31, att: 2.6, def: 1.5, fdrAtt: 1.4, fdrDef: 2.4, trust: 3, color: "#3A64A3", accent: "#FFFFFF" },
    MUN: { name: "Man Utd", short: "MUN", pos: 19, pts: 11, gf: 19, ga: 32, att: 2.9, def: 1.5, fdrAtt: 1.5, fdrDef: 2.7, trust: 2, color: "#DA291C", accent: "#FBE122" },
    CRY: { name: "Crystal Palace", short: "CRY", pos: 20, pts: 11, gf: 20, ga: 36, att: 2.9, def: 1.1, fdrAtt: 1.1, fdrDef: 2.7, trust: 3, color: "#1B458F", accent: "#C4122E" }
  },

  // 100% Verified 2026/27 Premier League Fixtures: GW16 through GW23 (8 Gameweeks)
  fixtures: {
    16: [
      ["BRE","NEW"],["BOU","CVC"],["LEE","FUL"],["MCI","HUL"],["LIV","TOT"],
      ["SUN","CRY"],["BHA","IPS"],["NFO","EVE"],["ARS","MUN"],["CHE","AVL"]
    ],
    17: [
      ["AVL","LEE"],["TOT","BOU"],["IPS","BRE"],["FUL","BHA"],["EVE","SUN"],
      ["HUL","LIV"],["NEW","MCI"],["CVC","CHE"],["MUN","NFO"],["CRY","ARS"]
    ],
    18: [
      ["TOT","BHA"],["HUL","LEE"],["EVE","MCI"],["MUN","SUN"],["NEW","NFO"],
      ["CVC","BRE"],["CRY","BOU"],["FUL","ARS"],["IPS","CHE"],["AVL","LIV"]
    ],
    19: [
      ["LEE","EVE"],["BHA","MUN"],["ARS","IPS"],["BRE","CRY"],["LIV","CVC"],
      ["NFO","FUL"],["SUN","HUL"],["BOU","AVL"],["CHE","NEW"],["MCI","TOT"]
    ],
    20: [
      ["NFO","HUL"],["ARS","BRE"],["BHA","BOU"],["EVE","AVL"],["SUN","LIV"],
      ["IPS","CVC"],["FUL","TOT"],["CRY","CHE"],["LEE","MCI"],["MUN","NEW"]
    ],
    21: [
      ["CVC","EVE"],["LIV","CRY"],["NEW","FUL"],["HUL","ARS"],["MCI","NFO"],
      ["CHE","SUN"],["AVL","MUN"],["BOU","IPS"],["TOT","LEE"],["BRE","BHA"]
    ],
    22: [
      ["IPS","HUL"],["FUL","AVL"],["ARS","NEW"],["BHA","MCI"],["CRY","TOT"],
      ["SUN","CVC"],["EVE","BRE"],["NFO","BOU"],["MUN","LIV"],["LEE","CHE"]
    ],
    23: [
      ["LIV","EVE"],["AVL","IPS"],["NEW","BHA"],["CHE","NFO"],["BOU","FUL"],
      ["CVC","LEE"],["HUL","CRY"],["TOT","SUN"],["MCI","ARS"],["BRE","MUN"]
    ]
  },

  gwDates: {
    16: "19–21 Dec",
    17: "26–27 Dec",
    18: "29–30 Dec",
    19: "1–3 Jan",
    20: "5–7 Jan",
    21: "16–18 Jan",
    22: "23–25 Jan",
    23: "30 Jan–1 Feb"
  },

  // Initial 15-man squad IDs (matching screenshot exactly: 11 starters + 4 bench)
  mySquadIds: [
    "trafford",
    "muharemovic", "jacquet", "de_cuyper",
    "wirtz", "gibbs_white", "palmer", "gross",
    "haaland", "calvert_lewin", "isak",
    "dubravka", "van_den_berg", "kayode", "mcginn"
  ],
  captainId: "haaland",
  viceCaptainId: "calvert_lewin",

  // 100% Verified Official 2026/27 FPL Player Database (Dec 14, 2026 official player list)
  players: [
    // ==================== GOALKEEPERS ====================
    { id: "trafford", name: "Trafford", fullName: "James Trafford", team: "LEE", pos: "GKP", price: 5.2, pts: 77, ppg: 4.7, xMins: 90, xG90: 0.00, xA90: 0.01, cbit90: 0, saves90: 3.4, bps90: 19.5, eo: 10.3, priceTrend: 42, recentChange: "+0.1 (Dec 5)", form: 4.4, pens: false, flag: "" },
    { id: "dubravka", name: "Dubravka", fullName: "Martin Dúbravka", team: "TOT", pos: "GKP", price: 3.8, pts: 0, ppg: 0.0, xMins: 0, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 0.0, bps90: 0.0, eo: 13.2, priceTrend: -45, recentChange: "-0.1 (Dec 5)", form: 0.0, pens: false, benchOnly: true, status: "b", chance: 0, news: "Spurs backup GK (0 mins played)", flag: "Backup GK (0 mins)" },
    { id: "verbruggen", name: "Verbruggen", fullName: "Bart Verbruggen", team: "BHA", pos: "GKP", price: 4.9, pts: 84, ppg: 5.7, xMins: 90, xG90: 0.00, xA90: 0.02, cbit90: 0, saves90: 3.1, bps90: 22.1, eo: 26.6, priceTrend: 64, recentChange: "+0.1 (Dec 12)", form: 5.8, pens: false, flag: "Tier-1 Defense (#1 Fewest GA)" },
    { id: "kelleher", name: "Kelleher", fullName: "Caoimhin Kelleher", team: "BRE", pos: "GKP", price: 5.0, pts: 67, ppg: 4.8, xMins: 90, xG90: 0.00, xA90: 0.01, cbit90: 0, saves90: 3.3, bps90: 19.8, eo: 5.9, priceTrend: 54, recentChange: "Steady", form: 5.0, pens: false, flag: "Tier-1 Defense (13 GA · 0 Set-Piece GA)" },
    { id: "kinsky", name: "Kinsky", fullName: "Antonín Kinský", team: "TOT", pos: "GKP", price: 4.5, pts: 59, ppg: 4.4, xMins: 90, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 3.4, bps90: 18.8, eo: 17.4, priceTrend: 28, recentChange: "Steady", form: 4.6, pens: false, flag: "Trusted £4.5m Starter (Spurs 13 GA)" },
    { id: "raya", name: "Raya", fullName: "David Raya", team: "ARS", pos: "GKP", price: 6.2, pts: 70, ppg: 4.9, xMins: 90, xG90: 0.00, xA90: 0.01, cbit90: 0, saves90: 2.7, bps90: 19.8, eo: 42.7, priceTrend: 32, recentChange: "Steady", form: 4.4, pens: false, flag: "Tier-1 Arsenal #1 (12.9 xGA)" },
    { id: "alisson", name: "A.Becker", fullName: "Alisson Becker", team: "LIV", pos: "GKP", price: 5.5, pts: 63, ppg: 4.6, xMins: 90, xG90: 0.00, xA90: 0.01, cbit90: 0, saves90: 2.9, bps90: 19.4, eo: 11.4, priceTrend: 34, recentChange: "Steady", form: 4.8, pens: false, flag: "Tier-1 Liverpool #1" },
    { id: "petrovic", name: "Petrović", fullName: "Đorđe Petrović", team: "BOU", pos: "GKP", price: 4.5, pts: 46, ppg: 4.1, xMins: 90, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 3.5, bps90: 18.2, eo: 6.2, priceTrend: 18, recentChange: "Steady", form: 4.2, pens: false, flag: "£4.5m PL Starter" },
    { id: "leno", name: "Leno", fullName: "Bernd Leno", team: "FUL", pos: "GKP", price: 4.5, pts: 47, ppg: 4.0, xMins: 90, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 3.6, bps90: 18.5, eo: 5.1, priceTrend: 12, recentChange: "Steady", form: 4.0, pens: false, flag: "£4.5m Save Points GK" },
    { id: "sels", name: "Sels", fullName: "Matz Sels", team: "NFO", pos: "GKP", price: 4.9, pts: 56, ppg: 3.9, xMins: 90, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 3.2, bps90: 18.0, eo: 6.5, priceTrend: -28, recentChange: "-0.1 (Dec 5)", form: 3.8, pens: false, flag: "" },
    { id: "suzuki", name: "Suzuki", fullName: "Zion Suzuki", team: "AVL", pos: "GKP", price: 5.1, pts: 42, ppg: 3.7, xMins: 90, xG90: 0.00, xA90: 0.01, cbit90: 0, saves90: 3.0, bps90: 17.5, eo: 4.8, priceTrend: 12, recentChange: "Steady", form: 4.0, pens: false, flag: "" },
    { id: "tzolakis", name: "Tzolakis", fullName: "Konstantinos Tzolakis", team: "HUL", pos: "GKP", price: 4.7, pts: 74, ppg: 5.3, xMins: 90, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 4.1, bps90: 23.0, eo: 14.3, priceTrend: 49, recentChange: "Steady", form: 6.2, pens: false, flag: "Untrusted Hull Defense (1.56 npxGA)" },
    { id: "matthews", name: "Matthews", fullName: "Remi Matthews", team: "CRY", pos: "GKP", price: 3.9, pts: 0, ppg: 0.0, xMins: 0, xG90: 0.00, xA90: 0.00, cbit90: 0, saves90: 0, bps90: 0, eo: 3.1, priceTrend: -35, recentChange: "-0.1 (Dec 13)", form: 0.0, pens: false, benchOnly: true, status: "b", chance: 0, news: "Non-playing £3.9m bench enabler", flag: "£3.9m Enabler" },

    // ==================== DEFENDERS ====================
    { id: "muharemovic", name: "Muharemović", fullName: "Tarik Muharemović", team: "LEE", pos: "DEF", price: 5.3, pts: 79, ppg: 5.1, xMins: 90, xG90: 0.06, xA90: 0.03, cbit90: 11.0, saves90: 0, bps90: 18.2, eo: 12.2, priceTrend: 35, recentChange: "Steady", form: 5.0, pens: false, flag: "CBIT Monster (11.0/90)" },
    { id: "jacquet", name: "Jacquet", fullName: "Jérémy Jacquet", team: "LIV", pos: "DEF", price: 5.2, pts: 67, ppg: 4.6, xMins: 86, xG90: 0.09, xA90: 0.06, cbit90: 9.4, saves90: 0, bps90: 18.9, eo: 7.7, priceTrend: 34, recentChange: "Steady", form: 4.4, pens: false, flag: "Tier-1 Liverpool CB" },
    { id: "de_cuyper", name: "De Cuyper", fullName: "Maxim De Cuyper", team: "BHA", pos: "DEF", price: 5.7, pts: 91, ppg: 6.4, xMins: 84, xG90: 0.25, xA90: 0.22, cbit90: 4.5, saves90: 0, bps90: 24.1, eo: 53.1, priceTrend: 58, recentChange: "+0.1 (Dec 6)", form: 4.8, pens: false, flag: "#1 FPL Defender (91 pts)" },
    { id: "konsa", name: "Konsa", fullName: "Ezri Konsa", team: "ARS", pos: "DEF", price: 4.7, pts: 48, ppg: 3.7, xMins: 12, xG90: 0.05, xA90: 0.03, cbit90: 7.8, saves90: 0, bps90: 16.4, eo: 21.8, priceTrend: -88, recentChange: "-0.1 (Dec 12)", form: 1.5, pens: false, benchOnly: true, status: "b", chance: 25, news: "Lost Arsenal starting XI place — Bench Only / Priority Sell", flag: "Lost ARS XI Spot · Priority Sell" },
    { id: "kayode", name: "Kayode", fullName: "Michael Kayode", team: "BRE", pos: "DEF", price: 4.5, pts: 59, ppg: 4.1, xMins: 86, xG90: 0.07, xA90: 0.14, cbit90: 8.6, saves90: 0, bps90: 18.1, eo: 6.3, priceTrend: 48, recentChange: "Steady", form: 4.5, pens: false, flag: "Tier-1 BRE · GW17-19 Swing" },
    { id: "white", name: "White", fullName: "Ben White", team: "ARS", pos: "DEF", price: 5.2, pts: 50, ppg: 4.8, xMins: 56, xG90: 0.08, xA90: 0.14, cbit90: 8.2, saves90: 0, bps90: 19.4, eo: 3.2, priceTrend: 20, recentChange: "Steady", form: 4.2, pens: false, rotationRisk: true, status: "rot", news: "Rotates with Jurriën Timber at Arsenal RB — blocked by Trust Shield", flag: "Rotation Risk (White/Timber RB)" },
    { id: "van_den_berg", name: "Van den Berg", fullName: "Sepp van den Berg", team: "BRE", pos: "DEF", price: 4.9, pts: 39, ppg: 4.6, xMins: 90, xG90: 0.08, xA90: 0.04, cbit90: 9.6, saves90: 0, bps90: 18.4, eo: 2.8, priceTrend: 42, recentChange: "Steady", form: 5.2, pens: false, nailedNow: true, flag: "Nailed Last 8 PL Starts · 4 CS in 7 · GW17-19 IPS/CVC/CRY" },
    { id: "calafiori", name: "Calafiori", fullName: "Riccardo Calafiori", team: "ARS", pos: "DEF", price: 5.6, pts: 65, ppg: 4.7, xMins: 84, xG90: 0.12, xA90: 0.10, cbit90: 7.6, saves90: 0, bps90: 18.8, eo: 42.0, priceTrend: -32, recentChange: "-0.1 (Dec 10)", form: 4.4, pens: false, flag: "Tier-1 ARS Attacking Fullback" },
    { id: "gabriel", name: "Gabriel", fullName: "Gabriel Magalhães", team: "ARS", pos: "DEF", price: 8.3, pts: 86, ppg: 5.7, xMins: 90, xG90: 0.18, xA90: 0.04, cbit90: 10.2, saves90: 0, bps90: 21.5, eo: 29.3, priceTrend: 72, recentChange: "+0.1 (Dec 13)", form: 5.0, pens: false, flag: "Tier-1 ARS Set-Piece King" },
    { id: "vuskovic", name: "Vušković", fullName: "Luka Vušković", team: "BHA", pos: "DEF", price: 5.5, pts: 89, ppg: 6.1, xMins: 88, xG90: 0.12, xA90: 0.04, cbit90: 9.6, saves90: 0, bps90: 20.5, eo: 13.2, priceTrend: 66, recentChange: "+0.1 (Dec 12)", form: 5.4, pens: false, flag: "#2 FPL DEF (89 pts · 11 GA)" },
    { id: "araujo", name: "Araujo", fullName: "Ronald Araújo", team: "LIV", pos: "DEF", price: 5.5, pts: 63, ppg: 4.8, xMins: 88, xG90: 0.11, xA90: 0.05, cbit90: 9.4, saves90: 0, bps90: 19.5, eo: 5.4, priceTrend: 44, recentChange: "Steady", form: 5.0, pens: false, flag: "Tier-1 Liverpool CB Differential" },
    { id: "van_hecke", name: "van Hecke", fullName: "Jan Paul van Hecke", team: "TOT", pos: "DEF", price: 5.3, pts: 72, ppg: 5.1, xMins: 90, xG90: 0.12, xA90: 0.06, cbit90: 8.9, saves90: 0, bps90: 18.5, eo: 24.5, priceTrend: 38, recentChange: "Steady", form: 4.4, pens: false, flag: "Tier-1 Spurs Defense (13 GA)" },
    { id: "hill", name: "Hill", fullName: "James Hill", team: "BOU", pos: "DEF", price: 5.9, pts: 77, ppg: 5.1, xMins: 90, xG90: 0.05, xA90: 0.08, cbit90: 12.3, saves90: 0, bps90: 17.8, eo: 10.1, priceTrend: 61, recentChange: "+0.1 (Dec 14)", form: 6.4, pens: false, flag: "12.3 DefCon/90 · Rose to £5.9m" },
    { id: "silva_bou", name: "A.Silva", fullName: "António Silva", team: "BOU", pos: "DEF", price: 5.2, pts: 64, ppg: 4.4, xMins: 90, xG90: 0.08, xA90: 0.03, cbit90: 11.2, saves90: 0, bps90: 18.1, eo: 6.3, priceTrend: 46, recentChange: "Steady", form: 5.0, pens: false, status: "yc4", yellowCards: 4, news: "1,350/1,350 mins played, but on 4 yellow cards (1 from ban)", flag: "Nailed 15/15 Starts · 4 Yellow Cards" },
    { id: "hall", name: "Hall", fullName: "Lewis Hall", team: "NEW", pos: "DEF", price: 5.2, pts: 71, ppg: 4.7, xMins: 90, xG90: 0.07, xA90: 0.15, cbit90: 9.5, saves90: 0, bps90: 19.4, eo: 17.5, priceTrend: 44, recentChange: "+0.1 (Dec 6)", form: 5.0, pens: false, flag: "100% Nailed (Top-10 PL Mins · 2 YC)" },
    { id: "branthwaite", name: "Branthwaite", fullName: "Jarrad Branthwaite", team: "EVE", pos: "DEF", price: 5.5, pts: 59, ppg: 4.6, xMins: 90, xG90: 0.08, xA90: 0.03, cbit90: 11.2, saves90: 0, bps90: 18.4, eo: 7.2, priceTrend: 36, recentChange: "Steady", form: 4.8, pens: false, flag: "11.2 DefCon/90 Floor" },
    { id: "bogle", name: "Bogle", fullName: "Jayden Bogle", team: "LEE", pos: "DEF", price: 4.9, pts: 75, ppg: 5.3, xMins: 84, xG90: 0.19, xA90: 0.10, cbit90: 4.2, saves90: 0, bps90: 19.5, eo: 11.7, priceTrend: 45, recentChange: "Steady", form: 4.0, pens: false, flag: "Tier-1 LEE Attacking Fullback" },
    { id: "van_dijk", name: "Van Dijk", fullName: "Virgil van Dijk", team: "LIV", pos: "DEF", price: 6.5, pts: 68, ppg: 4.4, xMins: 90, xG90: 0.11, xA90: 0.03, cbit90: 9.2, saves90: 0, bps90: 20.1, eo: 15.9, priceTrend: 22, recentChange: "Steady", form: 4.2, pens: false, flag: "Tier-1 Liverpool Captain" },
    { id: "gvardiol", name: "Gvardiol", fullName: "Joško Gvardiol", team: "MCI", pos: "DEF", price: 5.5, pts: 61, ppg: 4.3, xMins: 76, xG90: 0.14, xA90: 0.08, cbit90: 7.8, saves90: 0, bps90: 18.8, eo: 17.8, priceTrend: 26, recentChange: "Steady", form: 4.2, pens: false, flag: "MCI Attacking DEF (Monitor Pep Roulette)" },
    { id: "tete", name: "Tete", fullName: "Kenny Tete", team: "FUL", pos: "DEF", price: 4.4, pts: 42, ppg: 4.1, xMins: 86, xG90: 0.04, xA90: 0.09, cbit90: 13.2, saves90: 0, bps90: 17.4, eo: 2.5, priceTrend: 22, recentChange: "Steady", form: 4.4, pens: false, flag: "#1 DefCon/90 in PL (13.2)" },
    { id: "ajer", name: "Ajer", fullName: "Kristoffer Ajer", team: "BRE", pos: "DEF", price: 4.7, pts: 66, ppg: 4.7, xMins: 68, xG90: 0.09, xA90: 0.04, cbit90: 9.8, saves90: 0, bps90: 17.5, eo: 6.3, priceTrend: 62, recentChange: "+0.1 (Dec 13)", form: 5.2, pens: false, status: "d", chance: 75, news: "Knock — 75% chance of playing GW16", flag: "Knock (75%) · Monitor Fitness" },
    { id: "saliba", name: "Saliba", fullName: "William Saliba", team: "ARS", pos: "DEF", price: 5.9, pts: 10, ppg: 4.8, xMins: 88, xG90: 0.07, xA90: 0.02, cbit90: 8.8, saves90: 0, bps90: 19.8, eo: 8.4, priceTrend: 35, recentChange: "Returned GW15", form: 4.8, pens: false, nailedNow: true, flag: "Returned to ARS XI Dec 13 (Replaced Konsa)" },
    { id: "murillo", name: "Murillo", fullName: "Murillo", team: "NFO", pos: "DEF", price: 5.5, pts: 58, ppg: 4.1, xMins: 90, xG90: 0.07, xA90: 0.04, cbit90: 10.4, saves90: 0, bps90: 17.8, eo: 2.2, priceTrend: 38, recentChange: "Steady", form: 4.4, pens: false, flag: "High CBIT Differential" },
    { id: "gusto", name: "Gusto", fullName: "Malo Gusto", team: "CHE", pos: "DEF", price: 4.7, pts: 49, ppg: 3.9, xMins: 64, xG90: 0.06, xA90: 0.16, cbit90: 6.8, saves90: 0, bps90: 17.4, eo: 6.1, priceTrend: -48, recentChange: "-0.1 (Dec 11)", form: 3.5, pens: false, rotationRisk: true, status: "rot", news: "Chelsea RB rotation risk (Reece James)", flag: "Rotation Risk · Chelsea RB" },
    { id: "ajayi", name: "Ajayi", fullName: "Semi Ajayi", team: "HUL", pos: "DEF", price: 4.2, pts: 63, ppg: 4.5, xMins: 90, xG90: 0.08, xA90: 0.01, cbit90: 9.2, saves90: 0, bps90: 16.5, eo: 11.8, priceTrend: 33, recentChange: "Steady", form: 5.4, pens: false, flag: "Untrusted Hull Defense (Excluded)" },

    // ==================== MIDFIELDERS ====================
    { id: "wirtz", name: "Wirtz", fullName: "Florian Wirtz", team: "LIV", pos: "MID", price: 8.0, pts: 81, ppg: 5.6, xMins: 88, xG90: 0.28, xA90: 0.30, cbit90: 7.6, saves90: 0, bps90: 27.5, eo: 33.1, priceTrend: 74, recentChange: "+0.1 (Dec 7)", form: 9.2, pens: false, flag: "Liverpool Talisman (9.2 Form)" },
    { id: "gibbs_white", name: "Gibbs-White", fullName: "Morgan Gibbs-White", team: "NFO", pos: "MID", price: 8.0, pts: 69, ppg: 5.0, xMins: 88, xG90: 0.37, xA90: 0.25, cbit90: 5.0, saves90: 0, bps90: 22.8, eo: 13.9, priceTrend: 66, recentChange: "+0.1 (Dec 8)", form: 6.2, pens: true, flag: "Pens · 3.16 xGI last 5" },
    { id: "palmer", name: "Palmer", fullName: "Cole Palmer", team: "CHE", pos: "MID", price: 9.5, pts: 64, ppg: 4.5, xMins: 89, xG90: 0.36, xA90: 0.29, cbit90: 3.6, saves90: 0, bps90: 23.4, eo: 17.9, priceTrend: 48, recentChange: "-0.1 (Dec 6)", form: 5.0, pens: true, flag: "Pens · GW17-21 Goldmine" },
    { id: "gross", name: "Groß", fullName: "Pascal Groß", team: "BHA", pos: "MID", price: 6.3, pts: 84, ppg: 5.9, xMins: 86, xG90: 0.27, xA90: 0.27, cbit90: 6.7, saves90: 0, bps90: 24.0, eo: 48.1, priceTrend: -76, recentChange: "-0.1 (Dec 12)", form: 4.4, pens: true, status: "yc4", chance: 100, yellowCards: 4, news: "On 4 yellow cards — 1 booking away from a 1-match suspension", flag: "4 Yellow Cards (1 from ban)" },
    { id: "mcginn", name: "McGinn", fullName: "John McGinn", team: "AVL", pos: "MID", price: 5.4, pts: 47, ppg: 3.4, xMins: 82, xG90: 0.14, xA90: 0.15, cbit90: 7.4, saves90: 0, bps90: 16.5, eo: 4.1, priceTrend: -68, recentChange: "-0.1 (Dec 7)", form: 3.7, pens: false, flag: "Low Ceiling · Sell Candidate" },
    { id: "odegaard", name: "Ødegaard", fullName: "Martin Ødegaard", team: "ARS", pos: "MID", price: 6.6, pts: 65, ppg: 4.8, xMins: 88, xG90: 0.25, xA90: 0.35, cbit90: 6.1, saves90: 0, bps90: 26.2, eo: 14.9, priceTrend: 62, recentChange: "Steady", form: 5.2, pens: true, flag: "Tier-1 ARS Bargain (£6.6m · Pens)" },
    { id: "madueke", name: "Madueke", fullName: "Noni Madueke", team: "ARS", pos: "MID", price: 6.2, pts: 61, ppg: 4.8, xMins: 82, xG90: 0.34, xA90: 0.22, cbit90: 4.5, saves90: 0, bps90: 21.8, eo: 6.8, priceTrend: 58, recentChange: "Steady", form: 5.4, pens: false, flag: "Tier-1 ARS Differential (£6.2m)" },
    { id: "rice", name: "Rice", fullName: "Declan Rice", team: "ARS", pos: "MID", price: 7.4, pts: 70, ppg: 4.7, xMins: 90, xG90: 0.16, xA90: 0.24, cbit90: 9.8, saves90: 0, bps90: 23.0, eo: 11.8, priceTrend: 41, recentChange: "Steady", form: 4.8, pens: false, flag: "Tier-1 ARS Set Pieces + CBIT" },
    { id: "enzo", name: "Enzo", fullName: "Enzo Fernández", team: "MCI", pos: "MID", price: 6.8, pts: 48, ppg: 4.4, xMins: 82, xG90: 0.24, xA90: 0.22, cbit90: 6.9, saves90: 0, bps90: 22.4, eo: 4.0, priceTrend: 38, recentChange: "Steady", form: 5.0, pens: false, flag: "MCI Midfield Differential" },
    { id: "cherki", name: "Cherki", fullName: "Rayan Cherki", team: "MCI", pos: "MID", price: 7.5, pts: 71, ppg: 5.1, xMins: 80, xG90: 0.32, xA90: 0.31, cbit90: 4.4, saves90: 0, bps90: 24.1, eo: 21.6, priceTrend: 42, recentChange: "-0.1 (Dec 7)", form: 4.8, pens: false, flag: "Tier-1 MCI Attack Double-Up" },
    { id: "semenyo", name: "Semenyo", fullName: "Antoine Semenyo", team: "MCI", pos: "MID", price: 8.1, pts: 66, ppg: 4.6, xMins: 80, xG90: 0.36, xA90: 0.20, cbit90: 6.1, saves90: 0, bps90: 21.8, eo: 5.1, priceTrend: 28, recentChange: "Steady", form: 4.5, pens: false, flag: "Explosive MCI Differential" },
    { id: "barn_new", name: "Barnes", fullName: "Harvey Barnes", team: "NEW", pos: "MID", price: 6.5, pts: 77, ppg: 5.5, xMins: 82, xG90: 0.34, xA90: 0.14, cbit90: 5.6, saves90: 0, bps90: 21.8, eo: 24.5, priceTrend: 84, recentChange: "+0.1 (Dec 13)", form: 7.0, pens: false, flag: "In-Form (7.0 Form)" },
    { id: "o_dango", name: "O.Dango", fullName: "Dango Ouattara", team: "BRE", pos: "MID", price: 6.3, pts: 66, ppg: 5.1, xMins: 84, xG90: 0.33, xA90: 0.21, cbit90: 6.2, saves90: 0, bps90: 21.4, eo: 7.6, priceTrend: 78, recentChange: "+0.1 (Dec 13)", form: 6.5, pens: false, flag: "Tier-1 BRE Explosive Differential" },
    { id: "lewis_potter", name: "Lewis-Potter", fullName: "Keane Lewis-Potter", team: "BRE", pos: "MID", price: 5.6, pts: 64, ppg: 5.0, xMins: 84, xG90: 0.08, xA90: 0.11, cbit90: 8.4, saves90: 0, bps90: 21.1, eo: 6.4, priceTrend: 64, recentChange: "+0.1 (Dec 9)", form: 5.9, pens: false, reverseOOP: true, flag: "Reverse OOP (Plays LB · Low Goal Threat as MID)" },
    { id: "b_fernandes", name: "B.Fernandes", fullName: "Bruno Fernandes", team: "MUN", pos: "MID", price: 11.7, pts: 72, ppg: 5.2, xMins: 90, xG90: 0.38, xA90: 0.27, cbit90: 6.8, saves90: 0, bps90: 25.5, eo: 21.4, priceTrend: 82, recentChange: "+0.1 (Dec 13)", form: 6.6, pens: true, flag: "GW17-18 NFO(H)/SUN(H)" },
    { id: "tavernier", name: "Tavernier", fullName: "Marcus Tavernier", team: "BOU", pos: "MID", price: 6.9, pts: 79, ppg: 5.6, xMins: 86, xG90: 0.38, xA90: 0.23, cbit90: 7.5, saves90: 0, bps90: 26.8, eo: 36.5, priceTrend: -64, recentChange: "-0.1 (Dec 13)", form: 4.8, pens: true, status: "yc4", chance: 100, yellowCards: 4, news: "On 4 yellow cards — 1 booking away from a 1-match ban", flag: "4 Yellows · GW16 CVC(H)" },
    { id: "rogers", name: "Rogers", fullName: "Morgan Rogers", team: "CHE", pos: "MID", price: 8.0, pts: 66, ppg: 4.6, xMins: 84, xG90: 0.29, xA90: 0.19, cbit90: 6.7, saves90: 0, bps90: 22.0, eo: 43.7, priceTrend: -25, recentChange: "-0.1 (Dec 6)", form: 4.2, pens: false, flag: "" },
    { id: "neto", name: "Pedro Neto", fullName: "Pedro Neto", team: "CHE", pos: "MID", price: 6.5, pts: 71, ppg: 4.8, xMins: 82, xG90: 0.23, xA90: 0.25, cbit90: 6.7, saves90: 0, bps90: 23.2, eo: 4.2, priceTrend: 54, recentChange: "Steady", form: 6.0, pens: false, flag: "£6.5m CHE Differential (71 pts)" },
    { id: "szoboszlai", name: "Szoboszlai", fullName: "Dominik Szoboszlai", team: "LIV", pos: "MID", price: 6.9, pts: 64, ppg: 4.6, xMins: 84, xG90: 0.22, xA90: 0.24, cbit90: 7.2, saves90: 0, bps90: 21.2, eo: 17.7, priceTrend: 55, recentChange: "+0.1 (Dec 6)", form: 6.0, pens: false, flag: "Tier-1 LIV Midfield" },
    { id: "cunha", name: "Cunha", fullName: "Matheus Cunha", team: "MUN", pos: "MID", price: 7.8, pts: 65, ppg: 4.4, xMins: 84, xG90: 0.34, xA90: 0.25, cbit90: 5.8, saves90: 0, bps90: 24.4, eo: 5.7, priceTrend: 76, recentChange: "+0.1 (Dec 12)", form: 5.8, pens: false, flag: "GW17-18 Target" },
    { id: "dewsbury_hall", name: "Dewsbury-Hall", fullName: "Kiernan Dewsbury-Hall", team: "EVE", pos: "MID", price: 6.7, pts: 69, ppg: 4.9, xMins: 88, xG90: 0.23, xA90: 0.14, cbit90: 8.2, saves90: 0, bps90: 25.0, eo: 6.9, priceTrend: 39, recentChange: "Steady", form: 4.8, pens: false, flag: "BPS Magnet" },
    { id: "saka", name: "Saka", wasInjuredStar: true, fullName: "Bukayo Saka", team: "ARS", pos: "MID", price: 9.4, pts: 58, ppg: 5.6, xMins: 0, xG90: 0.40, xA90: 0.34, cbit90: 5.2, saves90: 0, bps90: 26.8, eo: 14.9, priceTrend: -55, recentChange: "Injured", form: 2.0, pens: true, benchOnly: true, status: "i", chance: 25, news: "Muscle injury — 25% chance, monitor for GW20 return", flag: "Injured (25%) · Monitor GW20" },
    { id: "belloumi", name: "Belloumi", fullName: "Mohamed Belloumi", team: "HUL", pos: "MID", price: 5.1, pts: 67, ppg: 5.2, xMins: 78, xG90: 0.29, xA90: 0.17, cbit90: 8.7, saves90: 0, bps90: 22.8, eo: 8.0, priceTrend: 31, recentChange: "-0.1 (Dec 6)", form: 4.8, pens: false, flag: "Hull (Excluded by Trust Shield)" },
    { id: "rudoni", name: "Rudoni", fullName: "Jack Rudoni", team: "CVC", pos: "MID", price: 5.1, pts: 69, ppg: 5.5, xMins: 88, xG90: 0.28, xA90: 0.21, cbit90: 8.0, saves90: 0, bps90: 23.8, eo: 4.7, priceTrend: 42, recentChange: "+0.1 (Dec 6)", form: 5.1, pens: false, flag: "Coventry (Excluded by Trust Shield)" },

    // ==================== FORWARDS ====================
    { id: "haaland", name: "Haaland", fullName: "Erling Haaland", team: "MCI", pos: "FWD", price: 15.8, pts: 102, ppg: 6.8, xMins: 90, xG90: 0.78, xA90: 0.09, cbit90: 3.9, saves90: 0, bps90: 30.2, eo: 77.0, priceTrend: 64, recentChange: "+0.1 (Dec 7)", form: 6.8, pens: true, flag: "Essential · 7.95 PPG vs Promoted" },
    { id: "calvert_lewin", name: "Calvert-Lewin", fullName: "Dominic Calvert-Lewin", team: "LEE", pos: "FWD", price: 6.4, pts: 72, ppg: 5.0, xMins: 85, xG90: 0.52, xA90: 0.07, cbit90: 3.5, saves90: 0, bps90: 19.6, eo: 26.4, priceTrend: 78, recentChange: "+0.1 (Dec 14)", form: 6.6, pens: true, flag: "Rose to £6.4m · GW16 FUL(H)" },
    { id: "isak", name: "Isak", fullName: "Alexander Isak", team: "LIV", pos: "FWD", price: 9.3, pts: 74, ppg: 5.5, xMins: 82, xG90: 0.63, xA90: 0.08, cbit90: 2.4, saves90: 0, bps90: 23.4, eo: 27.5, priceTrend: -62, recentChange: "-0.1 (Dec 14)", form: 4.4, pens: true, flag: "Dropped to £9.3m · Hold for GW17-21" },
    { id: "igor_thiago", name: "Igor Thiago", fullName: "Igor Thiago", team: "BRE", pos: "FWD", price: 7.7, pts: 74, ppg: 5.2, xMins: 88, xG90: 0.61, xA90: 0.11, cbit90: 4.1, saves90: 0, bps90: 24.5, eo: 6.1, priceTrend: 58, recentChange: "Steady", form: 5.8, pens: true, flag: "Tier-1 BRE #9 · GW17-19 Run" },
    { id: "evanilson", name: "Evanilson", fullName: "Evanilson", team: "BOU", pos: "FWD", price: 6.7, pts: 78, ppg: 5.6, xMins: 86, xG90: 0.48, xA90: 0.14, cbit90: 5.8, saves90: 0, bps90: 25.1, eo: 30.6, priceTrend: -54, recentChange: "-0.1 (Dec 13)", form: 5.2, pens: false, flag: "GW16 CVC(H) Bounceback" },
    { id: "barry", name: "T.Barry", fullName: "Thierno Barry", team: "EVE", pos: "FWD", price: 5.7, pts: 72, ppg: 5.1, xMins: 86, xG90: 0.68, xA90: 0.05, cbit90: 3.3, saves90: 0, bps90: 20.1, eo: 11.0, priceTrend: 58, recentChange: "Steady", form: 4.8, pens: false, flag: "£5.7m Bargain · #2 xG in PL" },
    { id: "n_jackson", name: "N.Jackson", fullName: "Nicolas Jackson", team: "AVL", pos: "FWD", price: 7.1, pts: 68, ppg: 4.7, xMins: 85, xG90: 0.56, xA90: 0.14, cbit90: 3.6, saves90: 0, bps90: 22.8, eo: 33.5, priceTrend: 48, recentChange: "-0.1 (Dec 7)", form: 5.4, pens: false, flag: "Aston Villa #9 (£7.1m)" },
    { id: "havertz", name: "Havertz", fullName: "Kai Havertz", team: "ARS", pos: "FWD", price: 7.4, pts: 60, ppg: 4.5, xMins: 82, xG90: 0.48, xA90: 0.16, cbit90: 4.8, saves90: 0, bps90: 21.4, eo: 5.8, priceTrend: 42, recentChange: "Steady", form: 4.6, pens: false, flag: "Tier-1 ARS #9 (£7.4m)" },
    { id: "gyokeres", name: "Gyökeres", fullName: "Viktor Gyökeres", team: "ARS", pos: "FWD", price: 6.9, pts: 58, ppg: 4.6, xMins: 74, xG90: 0.46, xA90: 0.12, cbit90: 3.9, saves90: 0, bps90: 19.9, eo: 12.6, priceTrend: -22, recentChange: "-0.1 (Dec 6)", form: 4.5, pens: false, flag: "Tier-1 ARS Differential" },
    { id: "joao_pedro", name: "João Pedro", wasInjuredStar: true, fullName: "João Pedro", team: "CHE", pos: "FWD", price: 7.5, pts: 70, ppg: 7.8, xMins: 0, xG90: 0.50, xA90: 0.18, cbit90: 4.0, saves90: 0, bps90: 22.5, eo: 23.5, priceTrend: -60, recentChange: "Injured", form: 0.0, pens: false, benchOnly: true, status: "i", chance: 0, news: "Injured — 0% chance of playing GW16", flag: "Injured (0%) · Ruled Out" },
    { id: "mateta", name: "Mateta", fullName: "Jean-Philippe Mateta", team: "CRY", pos: "FWD", price: 6.4, pts: 64, ppg: 4.8, xMins: 85, xG90: 0.49, xA90: 0.08, cbit90: 3.2, saves90: 0, bps90: 19.8, eo: 8.2, priceTrend: 74, recentChange: "+0.1 (Dec 13)", form: 6.2, pens: true, flag: "Palace (Excluded by Trust Shield)" },
    { id: "mcburnie", name: "McBurnie", fullName: "Oli McBurnie", team: "HUL", pos: "FWD", price: 5.6, pts: 69, ppg: 5.3, xMins: 82, xG90: 0.36, xA90: 0.06, cbit90: 4.1, saves90: 0, bps90: 21.8, eo: 3.5, priceTrend: 52, recentChange: "+0.1 (GW13)", form: 6.2, pens: true, flag: "Hull (Excluded by Trust Shield)" }
  ],

  // Verified Official Dec 12–14, 2026 Price Changes Log
  recentPriceChanges: [
    { name: "Calvert-Lewin", team: "LEE", pos: "FWD", oldPrice: 6.3, newPrice: 6.4, dir: "up", date: "14 Dec", eo: 26.4, inMyTeam: true },
    { name: "Hill", team: "BOU", pos: "DEF", oldPrice: 5.8, newPrice: 5.9, dir: "up", date: "14 Dec", eo: 10.1 },
    { name: "Isak", team: "LIV", pos: "FWD", oldPrice: 9.4, newPrice: 9.3, dir: "down", date: "14 Dec", eo: 27.5, inMyTeam: true },
    { name: "Schade", team: "BRE", pos: "MID", oldPrice: 5.9, newPrice: 5.8, dir: "down", date: "14 Dec", eo: 7.6 },
    { name: "Gabriel", team: "ARS", pos: "DEF", oldPrice: 8.2, newPrice: 8.3, dir: "up", date: "13 Dec", eo: 29.2 },
    { name: "Barnes", team: "NEW", pos: "MID", oldPrice: 6.4, newPrice: 6.5, dir: "up", date: "13 Dec", eo: 24.5 },
    { name: "B.Fernandes", team: "MUN", pos: "MID", oldPrice: 11.6, newPrice: 11.7, dir: "up", date: "13 Dec", eo: 21.4 },
    { name: "O.Dango", team: "BRE", pos: "MID", oldPrice: 6.2, newPrice: 6.3, dir: "up", date: "13 Dec", eo: 7.6 },
    { name: "Ajer", team: "BRE", pos: "DEF", oldPrice: 4.6, newPrice: 4.7, dir: "up", date: "13 Dec", eo: 6.3 },
    { name: "Mateta", team: "CRY", pos: "FWD", oldPrice: 6.3, newPrice: 6.4, dir: "up", date: "13 Dec", eo: 8.2 },
    { name: "Tavernier", team: "BOU", pos: "MID", oldPrice: 7.0, newPrice: 6.9, dir: "down", date: "13 Dec", eo: 36.5 },
    { name: "Evanilson", team: "BOU", pos: "FWD", oldPrice: 6.8, newPrice: 6.7, dir: "down", date: "13 Dec", eo: 30.6 },
    { name: "Vušković", team: "BHA", pos: "DEF", oldPrice: 5.4, newPrice: 5.5, dir: "up", date: "12 Dec", eo: 13.2 },
    { name: "Verbruggen", team: "BHA", pos: "GKP", oldPrice: 4.8, newPrice: 4.9, dir: "up", date: "12 Dec", eo: 26.6 },
    { name: "Konsa", team: "ARS", pos: "DEF", oldPrice: 4.8, newPrice: 4.7, dir: "down", date: "12 Dec", eo: 21.8, inMyTeam: true },
    { name: "Groß", team: "BHA", pos: "MID", oldPrice: 6.4, newPrice: 6.3, dir: "down", date: "12 Dec", eo: 48.1, inMyTeam: true }
  ],

  // Verified 2026/27 Second-Half Chip Calendar (GW19–GW38)
  chipSchedule: [
    { gw: 19, date: "Sat 2 Jan 2027 · 19:00 IST", tag: "RESET DEADLINE", title: "First-Half Chips Expire · Set 2 Unlocks", desc: "Your Set 1 chips are already used (BB2, TC3, WC4, FH6). Immediately after the GW19 deadline (13:30 GMT / 19:00 IST), all 4 fresh chips unlock for GW20–GW38." },
    { gw: 20, date: "Jan – Feb 2027 (GW20–29)", tag: "HOLD CHIPS", title: "Save All 4 Chips Through Single GWs", desc: "Do NOT burn Wildcard or Free Hit in GW20–21 just because they unlocked. Use regular Free Transfers unless an injury crisis hits — keeping all 4 chips for the spring Blanks & Doubles is where 60–90 pts are won." },
    { gw: 30, date: "Mar 2027", tag: "BGW 30", title: "Carabao Cup Final Blank Gameweek", desc: "Carabao Cup finalists & their opponents blank. Navigate with saved Free Transfers (dead-ending your squad) so you save Free Hit 2 for the much larger FA Cup Semi-Final blank in GW34." },
    { gw: 32, date: "Apr 2027", tag: "WC2 TARGET", title: "Prime Wildcard 2 Window (Pre-DGW33)", desc: "Rebuild permanently into 12–15 players who double in DGW33 and/or DGW36. You keep all your banked Free Transfers when playing Wildcard." },
    { gw: 33, date: "Apr 2027", tag: "BB2 · DGW 33", title: "Projected First Major Double Gameweek", desc: "Immediately after WC32, activate Bench Boost 2 with 15 starting players (heavy DGW coverage). Highest-ceiling chip play in FPL (+25–40 pts)." },
    { gw: 34, date: "Apr 2027", tag: "FH2 · BGW 34", title: "FA Cup Semi-Finals Blank Gameweek", desc: "Projected biggest Blank GW (6–8 teams blank). Deploy Free Hit 2 here so your WC32 squad ignores the blank completely and returns automatically for GW35." },
    { gw: 36, date: "May 2027", tag: "TC2 · DGW 36–37", title: "Final Major Double Gameweek", desc: "Unleash Triple Captain 2 on a nailed premium attacker (Haaland / Isak / Palmer) with two strong fixtures to close out all 3 mini-leagues." }
  ]
};
