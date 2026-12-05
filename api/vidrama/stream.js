const vd = require("../../lib/vidrama.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const provider = req.query.provider || "dramabox";
  const id = req.query.id;
  if (!id) {
    return res.status(400).json({ status: 400, success: false, error: "Parameter 'id' wajib diisi." });
  }
  try {
    const episode = req.query.episode || req.query.ep || 1;
    const data = await vd.getStream(provider, id, episode);
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
};
