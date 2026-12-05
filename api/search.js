import mb from "../lib/moviebox.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const q = req.query.q || req.query.keyword;
  if (!q) {
    return res.status(400).json({ status: 400, success: false, error: "Parameter 'q' wajib diisi." });
  }
  try {
    const data = await mb.search(q, req.query.page || 1, req.query.perPage || 18, req.query.subjectType || 0);
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
}
