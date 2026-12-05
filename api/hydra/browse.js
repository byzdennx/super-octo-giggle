const hydra = require("../../lib/hydrahd.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  try {
    const category = req.query.category || "movies"; // movies | tv-shows | series | popular
    const page = req.query.page || 1;
    const data = await hydra.browseHydra(category, page);
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
};
