export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  return res.status(200).json({
    name: "Multi-Source Scraper API (MovieBox + HydraHD + Vidrama)",
    author: "VamxAPI / Vamz Spectre",
    description:
      "Backend REST API multi-source: MovieBox HD (movie/series + direct MP4 subtitle), HydraHD (movie/series + 14 embed servers), dan Vidrama.asia (multi-provider short drama: Dramabox, StardustTV, FreeReels, dan 8+ provider lainnya).",
    version: "1.1.0",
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
      // ================= MOVIEBOX =================
      { method: "GET", path: "/api/home", group: "moviebox", query: [], description: "Beranda MovieBox" },
      { method: "GET", path: "/api/trending", group: "moviebox", query: ["page", "perPage"], description: "Trending MovieBox" },
      { method: "GET", path: "/api/search", group: "moviebox", query: ["q", "page", "perPage", "subjectType"], description: "Search MovieBox" },
      { method: "GET", path: "/api/suggest", group: "moviebox", query: ["q"], description: "Suggest MovieBox" },
      { method: "GET", path: "/api/filter", group: "moviebox", query: ["genre", "country", "year", "sort", "channelId", "page", "perPage"], description: "Filter MovieBox" },
      { method: "GET", path: "/api/filter-options", group: "moviebox", query: ["channelId"], description: "Opsi filter MovieBox" },
      { method: "GET", path: "/api/ranking", group: "moviebox", query: ["id", "page", "perPage"], description: "Ranking MovieBox" },
      { method: "GET", path: "/api/everyone-search", group: "moviebox", query: [], description: "Pencarian populer MovieBox" },
      { method: "GET", path: "/api/recommendations", group: "moviebox", query: ["id", "page", "perPage"], description: "Rekomendasi MovieBox" },
      { method: "GET", path: "/api/detail", group: "moviebox", query: ["id"], description: "Detail MovieBox" },
      { method: "GET", path: "/api/play", group: "moviebox", query: ["id", "season", "episode", "detailPath"], description: "Stream MovieBox (MP4/HLS/DASH + subtitle)" },

      // ================= HYDRAHD =================
      { method: "GET", path: "/api/hydra/home", group: "hydrahd", query: [], description: "Beranda HydraHD (featured + cards)" },
      { method: "GET", path: "/api/hydra/search", group: "hydrahd", query: ["q"], description: "Search HydraHD" },
      { method: "GET", path: "/api/hydra/browse", group: "hydrahd", query: ["category", "page"], description: "Browse HydraHD (category: movies|tv-shows|series|popular)" },
      { method: "GET", path: "/api/hydra/detail", group: "hydrahd", query: ["path", "season", "episode"], description: "Detail + 14 embed servers HydraHD" },

      // ================= VIDRAMA =================
      { method: "GET", path: "/api/vidrama/providers", group: "vidrama", query: [], description: "Daftar provider Vidrama.asia" },
      { method: "GET", path: "/api/vidrama/home", group: "vidrama", query: ["provider"], description: "Home Vidrama (provider: all|dramabox|stardusttv|freereels|...)" },
      { method: "GET", path: "/api/vidrama/search", group: "vidrama", query: ["q"], description: "Search lintas provider Vidrama" },
      { method: "GET", path: "/api/vidrama/detail", group: "vidrama", query: ["provider", "id"], description: "Detail drama Vidrama" },
      { method: "GET", path: "/api/vidrama/stream", group: "vidrama", query: ["provider", "id", "episode"], description: "Stream video episode Vidrama" },
    ],
  });
}
