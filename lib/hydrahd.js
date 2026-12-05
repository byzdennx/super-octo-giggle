const axios = require("axios");
const cheerio = require("cheerio");

const BASE_URL = "https://hydrahd.com";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: `${BASE_URL}/`,
};

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: HEADERS,
});

function normalizeUrl(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http")) {
    const u = new URL(pathOrUrl);
    return u.pathname + u.search;
  }
  return pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
}

function parseCards($, container = $.root()) {
  const items = [];
  const seen = new Set();

  container.find("figure.figured").each((_, el) => {
    const a = $(el).find("a.hthis").first();
    const href = a.attr("href");
    if (!href || seen.has(href)) return;
    seen.add(href);

    const spans = a
      .find("span")
      .map((__, s) => $(s).text().trim())
      .get()
      .filter(Boolean);

    const img = $(el).find("img").first();
    const poster = img.attr("data-src") || img.attr("src") || "";
    const title =
      $(el).find(".title").first().text().trim() ||
      (a.attr("title") || "").replace(/\s*online\s*free$/i, "").trim();

    const quality = spans.find((s) => /^(HD|CAM|TS|4K|SD|FHD)$/i.test(s)) || null;
    const rating = spans.find((s) => /^\d+(\.\d+)?$/.test(s) && parseFloat(s) <= 10) || null;
    const year = spans.find((s) => /^(19|20)\d{2}$/.test(s)) || null;

    items.push({
      title,
      type: href.includes("/watchseries/") ? "series" : "movie",
      year,
      rating,
      quality,
      poster: poster.startsWith("/") ? `${BASE_URL}${poster}` : poster,
      url: `${BASE_URL}${href}`,
      path: href,
    });
  });

  return items;
}

async function searchHydra(query) {
  if (!query) throw new Error("Query parameter is required");
  const { data: html } = await client.get("/index.php", {
    params: { menu: "search", query },
  });
  const $ = cheerio.load(html);
  const results = parseCards($);

  return {
    status: true,
    creator: "VamxAPI",
    query,
    total: results.length,
    results,
  };
}

async function getHome() {
  const { data: html } = await client.get("/");
  const $ = cheerio.load(html);

  const featured = [];
  $(".swiper-slide").each((_, el) => {
    const a = $(el).find("a[href*='/movie/'], a[href*='/watchseries/']").first();
    const href = a.attr("href");
    if (!href) return;
    const backdrop = $(el).find("img").first().attr("data-src") || "";
    const logo = $(el).find("img.slidelogo").attr("data-src") || "";
    const title = $(el).find("img").first().attr("alt")?.replace(/\s*backdrop$/i, "") || "";
    const synopsis = $(el).find("p").first().text().trim();
    featured.push({
      title,
      type: href.includes("/watchseries/") ? "series" : "movie",
      synopsis,
      backdrop,
      logo,
      url: `${BASE_URL}${href}`,
      path: href,
    });
  });

  const items = parseCards($);

  return {
    status: true,
    creator: "VamxAPI",
    featured: featured.slice(0, 10),
    totalItems: items.length,
    items,
  };
}

async function browseHydra(category = "movies", page = 1) {
  const p = Math.max(1, Number(page) || 1);
  let path = "/movies";
  if (category === "tv-shows" || category === "series") {
    path = p > 1 ? `/tv-shows/date/${p}` : "/tv-shows";
  } else if (category === "popular") {
    path = p > 1 ? `/movies/popular/${p}` : "/movies/popular/";
  } else {
    path = p > 1 ? `/movies/date/${p}` : "/movies";
  }

  const { data: html } = await client.get(path);
  const $ = cheerio.load(html);
  const items = parseCards($);

  return {
    status: true,
    creator: "VamxAPI",
    category,
    page: p,
    total: items.length,
    items,
  };
}

function parseServers(html) {
  const $ = cheerio.load(html);
  const servers = [];
  $(".iframe-server-button").each((_, el) => {
    const id = $(el).attr("data-id") || "";
    const embedUrl = $(el).attr("data-link") || "";
    const quality = $(el).find(".iframe-server-quality").text().trim() || "HD";
    if (!embedUrl) return;
    let host = "";
    try {
      host = new URL(embedUrl).hostname.replace(/^www\./, "");
    } catch {}
    servers.push({
      id,
      host,
      quality: quality.replace(/[()]/g, "").trim(),
      embedUrl,
    });
  });
  return servers;
}

async function getDetail(pathOrUrl, season = 1, episode = 1) {
  const path = normalizeUrl(pathOrUrl);
  const isSeries = path.includes("/watchseries/");
  const targetPath =
    isSeries && !/\/season\/\d+\/episode\/\d+/.test(path)
      ? `${path.replace(/\/$/, "")}/season/${season}/episode/${episode}`
      : path;

  const { data: html } = await client.get(targetPath);
  const $ = cheerio.load(html);

  let title = ($("h1").first().text() || $("title").text().split(" - ")[0])
    .replace(/\s+/g, " ")
    .replace(/(Episode\s+\d+)([A-Z])/i, "$1 - $2")
    .trim();
  const poster = $('meta[property="og:image"]').attr("content") || "";
  let genres = $('a[href*="/genre/"], a[href*="genre"]')
    .map((_, a) => $(a).text().trim())
    .get()
    .filter(Boolean);

  let synopsis = "";
  $("p").each((_, el) => {
    const t = $(el).text().trim();
    if (
      t.length > 50 &&
      !t.startsWith("Info:") &&
      !t.startsWith("Disclaimer:") &&
      !synopsis
    ) {
      synopsis = t;
    }
  });

  const yearMatch = $("title").text().match(/\b(19|20)\d{2}\b/);
  let year = yearMatch ? yearMatch[0] : null;

  const imdbMatch = html.match(/"i"\s*:\s*"(tt\d+)"/);
  const tmdbMatch = html.match(/"t"\s*:\s*"(\d+)"/);
  const imdbId = imdbMatch ? imdbMatch[1] : null;
  const tmdbId = tmdbMatch ? tmdbMatch[1] : null;

  const episodes = [];
  const extractEpisodes = ($doc) => {
    $doc(".dynamic-ep-link").each((_, el) => {
      const s = Number($doc(el).attr("data-season") || 1);
      const e = Number($doc(el).attr("data-episode") || 1);
      const slug = $doc(el).attr("data-slug") || "";
      const epTitle = $doc(el).find(".tv_episode_name").text().replace(/\s+/g, " ").trim();
      episodes.push({
        season: s,
        episode: e,
        title: epTitle || `Season ${s} Episode ${e}`,
        path: slug ? `/watchseries/${slug}-online-free/season/${s}/episode/${e}` : null,
      });
    });
  };

  if (isSeries) {
    extractEpisodes($);
    if (episodes.length === 0) {
      const baseSeriesPath = targetPath.replace(/\/season\/\d+\/episode\/\d+.*$/, "");
      if (baseSeriesPath !== targetPath) {
        const { data: baseHtml } = await client.get(baseSeriesPath);
        const $base = cheerio.load(baseHtml);
        extractEpisodes($base);
        if (genres.length === 0) {
          genres = $base('a[href*="/genre/"], a[href*="genre"]')
            .map((_, a) => $base(a).text().trim())
            .get()
            .filter(Boolean);
        }
        if (!year) {
          const ym = $base("title").text().match(/\b(19|20)\d{2}\b/);
          if (ym) year = ym[0];
        }
      }
    }
  }

  let servers = [];
  if (imdbId && tmdbId) {
    const ajaxEndpoint = isSeries ? "/ajax/tv_0.php" : "/ajax/mov_0.php";
    const params = isSeries
      ? { i: imdbId, t: tmdbId, s: String(season), e: String(episode) }
      : { i: imdbId, t: tmdbId };

    const { data: playerHtml } = await client.get(ajaxEndpoint, {
      params,
      headers: { Referer: `${BASE_URL}${targetPath}` },
    });
    servers = parseServers(playerHtml);
  }

  return {
    status: true,
    creator: "VamxAPI",
    type: isSeries ? "series" : "movie",
    title,
    year,
    genres: [...new Set(genres)],
    synopsis,
    poster,
    imdbId,
    tmdbId,
    url: `${BASE_URL}${targetPath}`,
    ...(isSeries
      ? {
          currentSeason: Number(season),
          currentEpisode: Number(episode),
          totalEpisodes: episodes.length,
          episodes,
        }
      : {}),
    totalServers: servers.length,
    servers,
  };
}

module.exports = { searchHydra, getHome, browseHydra, getDetail };
