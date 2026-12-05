const BASE_URL = "https://movieboxhd.net";
const HOST = "movieboxhd.net";

let cachedToken = null;
let tokenExpiresAt = 0;

function baseHeaders(extra = {}) {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "X-Client-Info": JSON.stringify({ timezone: "Asia/Jakarta" }),
    "X-Request-Lang": "en",
    "X-No-High-Risk-Restrict": "0",
    Origin: BASE_URL,
    Referer: `${BASE_URL}/`,
    ...extra,
  };
}

async function ensureToken(force = false) {
  if (!force && cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }
  const res = await fetch(`${BASE_URL}/wefeed-h5api-bff/home?host=${HOST}`, {
    method: "GET",
    headers: baseHeaders(),
  });
  const xUser = res.headers.get("x-user");
  if (xUser) {
    try {
      const parsed = JSON.parse(xUser);
      if (parsed.token) {
        cachedToken = parsed.token;
        tokenExpiresAt = Date.now() + 30 * 60 * 1000;
        return cachedToken;
      }
    } catch {}
  }
  const setCookie = res.headers.get("set-cookie") || "";
  const m = setCookie.match(/token=([^;]+)/);
  if (m) {
    cachedToken = m[1];
    tokenExpiresAt = Date.now() + 30 * 60 * 1000;
    return cachedToken;
  }
  throw new Error("Gagal mendapatkan guest token MovieBox.");
}

async function apiFetch(path, options = {}) {
  const token = await ensureToken();
  const headers = baseHeaders({
    Authorization: `Bearer ${token}`,
    Cookie: `token=${token}`,
    ...(options.headers || {}),
  });
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const json = await res.json();
  if (json.code !== 0) {
    throw new Error(json.message || `API Error code ${json.code}`);
  }
  return json.data;
}

async function home() {
  const data = await apiFetch(`/wefeed-h5api-bff/home?host=${HOST}`);
  return {
    status: true,
    creator: "VamxAPI",
    host: HOST,
    platformList: data.platformList || [],
    operatingList: data.operatingList || [],
    homeList: data.homeList || [],
  };
}

async function trending(page = 1, perPage = 18) {
  const data = await apiFetch(
    `/wefeed-h5api-bff/subject/trending?page=${Number(page) || 1}&perPage=${Number(perPage) || 18}`
  );
  return {
    status: true,
    creator: "VamxAPI",
    page: Number(page) || 1,
    pager: data.pager || null,
    items: data.subjectList || [],
  };
}

async function search(keyword, page = 1, perPage = 18, subjectType = 0) {
  if (!keyword) throw new Error("Parameter keyword wajib diisi.");
  const data = await apiFetch("/wefeed-h5api-bff/subject/search", {
    method: "POST",
    body: JSON.stringify({
      keyword: String(keyword).trim(),
      page: Number(page) || 1,
      perPage: Number(perPage) || 18,
      subjectType: Number(subjectType) || 0,
    }),
  });
  return {
    status: true,
    creator: "VamxAPI",
    keyword: String(keyword).trim(),
    pager: data.pager || null,
    items: data.items || [],
  };
}

async function suggest(keyword) {
  if (!keyword) throw new Error("Parameter keyword wajib diisi.");
  const data = await apiFetch("/wefeed-h5api-bff/subject/search-suggest", {
    method: "POST",
    body: JSON.stringify({ keyword: String(keyword).trim(), perPage: 10 }),
  });
  return {
    status: true,
    creator: "VamxAPI",
    keyword: String(keyword).trim(),
    items: data.items || data.suggestList || data,
  };
}

async function filter(options = {}) {
  const payload = {
    page: Number(options.page) || 1,
    perPage: Number(options.perPage) || 18,
    channelId: Number(options.channelId) || 1,
    ...(options.genre ? { genre: options.genre } : {}),
    ...(options.country ? { country: options.country } : {}),
    ...(options.year ? { year: options.year } : {}),
    ...(options.sort ? { sort: options.sort } : {}),
  };
  const data = await apiFetch("/wefeed-h5api-bff/subject/filter", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    status: true,
    creator: "VamxAPI",
    pager: data.pager || null,
    items: data.items || [],
  };
}

async function filterOptions(channelId = 1) {
  const data = await apiFetch(`/wefeed-h5api-bff/filter?channelId=${Number(channelId) || 1}`);
  return {
    status: true,
    creator: "VamxAPI",
    channelId: Number(channelId) || 1,
    items: data.items || data,
  };
}

async function ranking(id = "", page = 1, perPage = 20) {
  const data = await apiFetch(
    `/wefeed-h5api-bff/ranking-list/content?id=${encodeURIComponent(String(id))}&page=${Number(page) || 1}&perPage=${Number(perPage) || 20}`
  );
  return {
    status: true,
    creator: "VamxAPI",
    page: Number(page) || 1,
    pager: data.pager || null,
    items: data.subjectList || data.items || data,
  };
}

async function everyoneSearch() {
  const data = await apiFetch("/wefeed-h5api-bff/subject/everyone-search");
  return {
    status: true,
    creator: "VamxAPI",
    items: data.everyoneSearch || data.items || data,
  };
}

async function recommendations(subjectId, page = 1, perPage = 12) {
  if (!subjectId) throw new Error("Parameter subjectId wajib diisi.");
  const data = await apiFetch(
    `/wefeed-h5api-bff/subject/detail-rec?subjectId=${encodeURIComponent(String(subjectId).trim())}&page=${Number(page) || 1}&perPage=${Number(perPage) || 12}`
  );
  return {
    status: true,
    creator: "VamxAPI",
    subjectId: String(subjectId).trim(),
    items: data.items || data.subjectList || [],
  };
}

async function detail(subjectId) {
  if (!subjectId) throw new Error("Parameter subjectId wajib diisi.");
  const id = String(subjectId).trim();
  const data = await apiFetch(`/wefeed-h5api-bff/detail?subjectId=${encodeURIComponent(id)}`);
  const subject = data.subject || {};
  return {
    status: true,
    creator: "VamxAPI",
    subjectId: subject.subjectId || id,
    title: subject.title || null,
    detailPath: subject.detailPath || null,
    subjectType: subject.subjectType ?? null,
    releaseDate: subject.releaseDate || null,
    duration: subject.duration ?? null,
    genre: subject.genre || null,
    countryName: subject.countryName || null,
    imdbRatingValue: subject.imdbRatingValue || null,
    description: subject.description || "",
    cover: subject.cover?.url || null,
    trailer: subject.trailer?.videoAddress?.url || null,
    seasons: data.resource?.seasons || [],
    stars: data.stars || [],
  };
}

async function play(subjectId, season = 0, episode = 0, detailPath = "") {
  if (!subjectId) throw new Error("Parameter subjectId wajib diisi.");
  const id = String(subjectId).trim();
  let slug = detailPath;
  let se = Number(season) || 0;
  let ep = Number(episode) || 0;

  if (!slug) {
    const info = await detail(id);
    slug = info.detailPath || "";
    if (info.subjectType === 2 && se === 0 && ep === 0) {
      se = 1;
      ep = 1;
    }
  }

  const referer = slug ? `${BASE_URL}/movies/${slug}` : `${BASE_URL}/`;
  const data = await apiFetch(
    `/wefeed-h5api-bff/subject/play?subjectId=${encodeURIComponent(id)}&se=${se}&ep=${ep}&detailPath=${encodeURIComponent(slug)}&streamSignType=1`,
    { headers: { Referer: referer } }
  );

  const streams = data.streams || [];
  let captions = [];
  if (streams.length > 0 && streams[0].id) {
    try {
      const capData = await apiFetch(
        `/wefeed-h5api-bff/subject/caption?format=${encodeURIComponent(streams[0].format || "MP4")}&id=${encodeURIComponent(streams[0].id)}&subjectId=${encodeURIComponent(id)}`,
        { headers: { Referer: referer } }
      );
      captions = capData.captions || [];
    } catch {}
  }

  return {
    status: true,
    creator: "VamxAPI",
    subjectId: id,
    season: se,
    episode: ep,
    detailPath: slug,
    hasResource: data.hasResource ?? streams.length > 0,
    streams: streams.map((s) => ({
      id: s.id,
      format: s.format,
      resolution: s.resolutions,
      size: s.size,
      duration: s.duration,
      codec: s.codecName,
      url: s.url,
    })),
    hls: data.hls || [],
    dash: data.dash || [],
    captions: captions.map((c) => ({
      id: c.id,
      lang: c.lan,
      langName: c.lanName,
      url: c.url,
    })),
  };
}

module.exports = {
  home,
  trending,
  search,
  suggest,
  filter,
  filterOptions,
  ranking,
  everyoneSearch,
  recommendations,
  detail,
  play,
};
