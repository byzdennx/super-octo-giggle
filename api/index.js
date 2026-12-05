export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  return res.status(200).json({
    name: "MovieBox HD API",
    author: "epannxd",
    description:
      "Backend REST API untuk scraping MovieBox HD (home, trending, search, suggest, filter, ranking, detail, dan play direct MP4 + subtitle).",
    version: "1.0.0",
    status: "ok",
    base_url: `https://${req.headers.host}`,
    example_output: {
      success: { status: 200, success: true, data: {} },
      error: { status: 400, success: false, error: "Pesan error deskriptif" },
    },
    status_codes: {
      200: "OK - Berhasil",
      400: "Parameter tidak valid / wajib diisi",
      404: "Endpoint / resource tidak ditemukan",
      500: "Internal server error",
      502: "Error dari server sumber atau timeout upstream",
    },
    endpoints: [
      { method: "GET", path: "/api/home", query: [], description: "Beranda MovieBox (platformList, operatingList, homeList)" },
      { method: "GET", path: "/api/trending", query: ["page", "perPage"], description: "Daftar trending dengan paginasi" },
      { method: "GET", path: "/api/search", query: ["q", "page", "perPage", "subjectType"], description: "Pencarian judul" },
      { method: "GET", path: "/api/suggest", query: ["q"], description: "Saran pencarian (autocomplete)" },
      { method: "GET", path: "/api/filter", query: ["genre", "country", "year", "sort", "channelId", "page", "perPage"], description: "Filter subjek" },
      { method: "GET", path: "/api/filter-options", query: ["channelId"], description: "Opsi filter tersedia" },
      { method: "GET", path: "/api/ranking", query: ["id", "page", "perPage"], description: "Daftar ranking konten" },
      { method: "GET", path: "/api/everyone-search", query: [], description: "Daftar pencarian populer" },
      { method: "GET", path: "/api/recommendations", query: ["subjectId", "page", "perPage"], description: "Rekomendasi berdasarkan subjectId" },
      { method: "GET", path: "/api/detail", query: ["id"], description: "Detail metadata subjek" },
      { method: "GET", path: "/api/play", query: ["id", "season", "episode", "detailPath"], description: "Stream MP4/HLS/DASH + subtitle" },
    ],
  });
}
