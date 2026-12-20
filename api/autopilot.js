module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();

  const entryId = String(req.query.entry || "295533").replace(/\D/g, "") || "295533";
  const headers = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://fantasy.premierleague.com/"
  };

  try {
    const bootRes = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", {
      headers,
      signal: AbortSignal.timeout(8000)
    });
    if (!bootRes.ok) {
      return res.status(bootRes.status).json({
        ok: false,
        error: `Upstream FPL bootstrap HTTP ${bootRes.status}`
      });
    }

    const bootstrap = await bootRes.json();
    const currentEvent =
      (bootstrap.events || []).find((e) => e.is_current) ||
      (bootstrap.events || []).find((e) => e.is_next) ||
      { id: 16 };
    const gw = Number(currentEvent.id) || 16;

    const [entryRes, picksRes, liveRes] = await Promise.all([
      fetch(`https://fantasy.premierleague.com/api/entry/${entryId}/`, { headers, signal: AbortSignal.timeout(8000) }),
      fetch(`https://fantasy.premierleague.com/api/entry/${entryId}/event/${gw}/picks/`, { headers, signal: AbortSignal.timeout(8000) }),
      fetch(`https://fantasy.premierleague.com/api/event/${gw}/live/`, { headers, signal: AbortSignal.timeout(8000) })
    ]);

    const entry = entryRes.ok ? await entryRes.json() : {};
    const picksData = picksRes.ok ? await picksRes.json() : {};
    const liveData = liveRes.ok ? await liveRes.json() : {};

    const picks = Array.isArray(picksData.picks) ? picksData.picks : [];
    const liveSquadIds = picks.map((p) => p.element).filter(Boolean);
    const capPick = picks.find((p) => p.is_captain);
    const vcPick = picks.find((p) => p.is_vice_captain);

    const liveElements = Array.isArray(liveData.elements) ? liveData.elements : [];
    const livePointsById = {};
    for (const el of liveElements) {
      if (el && el.id != null && el.stats) {
        livePointsById[el.id] = el.stats.total_points ?? 0;
      }
    }

    const liveBank = typeof entry.last_deadline_bank === "number"
      ? entry.last_deadline_bank / 10
      : undefined;

    const livePoints = picks.reduce((sum, p) => {
      const base = livePointsById[p.element] ?? 0;
      const mult = p.multiplier ?? 1;
      return sum + base * mult;
    }, 0);

    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    return res.status(200).json({
      ok: true,
      status: "ok",
      route: "/api/autopilot",
      entry: Number(entryId),
      event: gw,
      liveLockedGW: gw,
      liveSquadIds,
      liveCaptainId: capPick ? capPick.element : null,
      liveViceCaptainId: vcPick ? vcPick.element : null,
      liveBank,
      livePoints,
      livePointsById,
      entrySummary: entry,
      picks: picksData,
      liveElements
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      status: "error",
      route: "/api/autopilot",
      entry: Number(entryId),
      error: err.message
    });
  }
};
