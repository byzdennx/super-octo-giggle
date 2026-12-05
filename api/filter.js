import mb from "../lib/moviebox.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  try {
    const data = await mb.filter({
      genre: req.query.genre,
      country: req.query.country,
      year: req.query.year,
      sort: req.query.sort,
      channelId: req.query.channelId,
      page: req.query.page,
      perPage: req.query.perPage,
    });
    return res.status(200).json({ status: 200, success: true, data });
  } catch (err) {
    return res.status(502).json({ status: 502, success: false, error: err.message });
  }
}
