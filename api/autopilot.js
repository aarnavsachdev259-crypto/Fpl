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
    const bootstrap = await bootRes.json();
    const currentEvent =
      (bootstrap.events || []).find((e) => e.is_current) ||
      (bootstrap.events || []).find((e) => e.is_next) ||
      { id: 16 };

    const [entryRes, picksRes, liveRes] = await Promise.all([
      fetch(`https://fantasy.premierleague.com/api/entry/${entryId}/`, { headers, signal: AbortSignal.timeout(8000) }),
      fetch(`https://fantasy.premierleague.com/api/entry/${entryId}/event/${currentEvent.id}/picks/`, { headers, signal: AbortSignal.timeout(8000) }),
      fetch(`https://fantasy.premierleague.com/api/event/${currentEvent.id}/live/`, { headers, signal: AbortSignal.timeout(8000) })
    ]);

    const [entry, picks, live] = await Promise.all([entryRes.json(), picksRes.json(), liveRes.json()]);

    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    return res.status(200).json({
      status: "ok",
      route: "/api/autopilot",
      entry: Number(entryId),
      event: currentEvent.id,
      entrySummary: entry,
      picks,
      liveElements: live.elements || []
    });
  } catch (err) {
    return res.status(502).json({
      status: "error",
      route: "/api/autopilot",
      entry: Number(entryId),
      error: err.message
    });
  }
};
