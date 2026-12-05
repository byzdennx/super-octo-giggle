import mb from "../lib/moviebox.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const id = req.query.id || req.query.subjectId;
  if (!id) {
    return res.status(400).json({ status: 400, success: false, error: "Parameter 'id' wajib diisi." });
  }
  try {
    const data = await mb.play(
      id,
      req.query.season || 0,
      req.query.episode || req.query.ep || 0,
      req.query.detailPath || ""
    );
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
}
