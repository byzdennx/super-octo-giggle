const hydra = require("../../lib/hydrahd.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  try {
    const data = await hydra.getHome();
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
};
