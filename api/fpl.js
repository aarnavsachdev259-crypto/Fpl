module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    let raw = req.query.path || req.query.endpoint || req.query.url || "bootstrap-static/";
    if (Array.isArray(raw)) raw = raw.join("/");
    raw = String(raw)
      .trim()
      .replace(/^https?:\/\/fantasy\.premierleague\.com\/api\/?/i, "")
      .replace(/^\/+/, "");

    const [pathPart, qsPart] = raw.split("?");
    const cleanPath = pathPart.endsWith("/") ? pathPart : `${pathPart}/`;
    const target = `https://fantasy.premierleague.com/api/${cleanPath}${qsPart ? `?${qsPart}` : ""}`;

    const upstream = await fetch(target, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-GB,en;q=0.9",
        "Referer": "https://fantasy.premierleague.com/"
      },
      signal: AbortSignal.timeout(8000)
    });

    const text = await upstream.text();
    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(502).json({
      error: "Upstream FPL fetch failed",
      detail: err.message
    });
  }
};
