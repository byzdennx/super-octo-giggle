const hydra = require("../../lib/hydrahd.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const path = req.query.path || req.query.url;
  if (!path) {
    return res.status(400).json({
      status: 400,
      success: false,
      error: "Parameter 'path' wajib diisi (contoh: /movie/160989-watch-spider-man... atau URL lengkap).",
    });
  }
  try {
    const season = req.query.season || 1;
    const episode = req.query.episode || 1;
    const data = await hydra.getDetail(path, season, episode);
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
};
