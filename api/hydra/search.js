const hydra = require("../../lib/hydrahd.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const q = req.query.q;
  if (!q) {
    return res.status(400).json({ status: 400, success: false, error: "Parameter 'q' wajib diisi." });
  }
  try {
    const data = await hydra.searchHydra(q);
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
};
