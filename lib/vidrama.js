const https = require("https");

const ORIGIN = "https://vidrama.asia";

function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 4,
        timeout: 15000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/json",
          Referer: `${ORIGIN}/id`,
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            reject(new Error(`Invalid JSON (HTTP ${res.statusCode})`));
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("Request timeout")));
  });
}

function slugify(text = "") {
  return (
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "drama"
  );
}

function normalizeItem(raw, provider) {
  const id = String(
    raw.bookId || raw.shortPlayId || raw.shortPlayCode || raw.id || raw.code || ""
  );
  const title = raw.bookName || raw.shortPlayName || raw.title || raw.name || "";
  const cover =
    raw.coverWap ||
    raw.shortPlayCover ||
    raw.poster ||
    raw.cover ||
    raw.image ||
    raw.coverId ||
    null;
  const episodes =
    raw.chapterCount || raw.totalChapterNum || raw.episodeCount || raw.totalEpisode || null;
  const synopsis = raw.introduction || raw.intro || raw.description || "";
  const tags = Array.isArray(raw.tags)
    ? raw.tags
    : Array.isArray(raw.tagNames)
    ? raw.tagNames
    : [];

  return {
    id,
    provider,
    title,
    cover,
    episodes,
    tags,
    synopsis,
    url: `${ORIGIN}/id/movie/${slugify(title)}--${id}?provider=${provider}`,
  };
}

async function getProviders() {
  const res = await getJson(`${ORIGIN}/api/providers/settings`);
  const list = (res?.providers || []).map((p) => ({
    key: p.providerKey,
    label: p.label,
    href: `${ORIGIN}/id${p.href}`,
    image: p.imageUrl,
    isVipOnly: Boolean(p.isVipOnly),
  }));
  return {
    status: true,
    creator: "Vamz Spectre",
    source: "vidrama.asia",
    total: list.length,
    providers: list,
  };
}

async function getProviderHome(provider = "all") {
  const p = String(provider || "all").toLowerCase();

  const fetchers = {
    dramabox: async () => {
      const r = await getJson(`${ORIGIN}/api/dramabox?action=trending&lang=in`);
      return (r?.data?.book || []).map((x) => normalizeItem(x, "dramabox"));
    },
    stardusttv: async () => {
      const r = await getJson(`${ORIGIN}/api/stardusttv?action=home&lang=id`);
      return (r?.data || []).map((x) => normalizeItem(x, "stardusttv"));
    },
    freereels: async () => {
      const r = await getJson(`${ORIGIN}/api/freereels?action=combined&lang=id`);
      return (r?.data?.dataList || []).map((x) => normalizeItem(x, "freereels"));
    },
    dramawavev2: async () => {
      const r = await getJson(`${ORIGIN}/api/dramawavev2?action=home&lang=id`);
      const items = (r?.data || []).flatMap((sec) => sec?.items || []);
      return items.map((x) =>
        normalizeItem({ ...x, id: x.id || x.key, title: x.title || x.name }, "dramawavev2")
      );
    },
    meloshort: async () => {
      const r = await getJson(`${ORIGIN}/api/meloshort?action=list&lang=id`);
      return (r?.dramas || []).map((x) => normalizeItem(x, "meloshort"));
    },
    sodareels: async () => {
      const r = await getJson(`${ORIGIN}/api/sodareels?action=home&lang=id`);
      return (r?.dramas || []).map((x) => normalizeItem(x, "sodareels"));
    },
    vibeshort: async () => {
      const r = await getJson(`${ORIGIN}/api/vibeshort?action=home&lang=id`);
      return (r?.data?.dramas || []).map((x) => normalizeItem(x, "vibeshort"));
    },
    storyreel: async () => {
      const r = await getJson(`${ORIGIN}/api/storyreel?action=foryou&lang=id`);
      return (r?.forYouList || []).map((x) => normalizeItem(x, "storyreel"));
    },
  };

  if (p !== "all") {
    if (!fetchers[p]) {
      throw new Error(
        `Provider "${p}" tidak didukung untuk home. Pilihan: ${Object.keys(fetchers).join(", ")}`
      );
    }
    const results = await fetchers[p]();
    return {
      status: true,
      creator: "Vamz Spectre",
      source: "vidrama.asia",
      provider: p,
      total: results.length,
      results,
    };
  }

  const settled = await Promise.allSettled(Object.values(fetchers).map((fn) => fn()));
  const merged = [];
  const seen = new Set();
  for (const s of settled) {
    if (s.status === "fulfilled") {
      for (const item of s.value) {
        const key = `${item.provider}:${item.id}`;
        if (item.id && !seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
    }
  }

  return {
    status: true,
    creator: "Vamz Spectre",
    source: "vidrama.asia",
    provider: "all",
    total: merged.length,
    results: merged,
  };
}

async function searchAll(query) {
  const q = String(query || "").trim();
  if (!q) return getProviderHome("all");

  const [stardustRes, dramaboxRes, allHomeRes] = await Promise.allSettled([
    getJson(`${ORIGIN}/api/stardusttv?action=search&keyword=${encodeURIComponent(q)}&lang=id`),
    getJson(`${ORIGIN}/api/dramabox?action=search&keyword=${encodeURIComponent(q)}&lang=in`),
    getProviderHome("all"),
  ]);

  const results = [];
  const seen = new Set();
  const push = (item) => {
    const key = `${item.provider}:${item.id}`;
    if (item.id && !seen.has(key)) {
      seen.add(key);
      results.push(item);
    }
  };

  if (stardustRes.status === "fulfilled" && Array.isArray(stardustRes.value?.data)) {
    for (const x of stardustRes.value.data) push(normalizeItem(x, "stardusttv"));
  }
  if (dramaboxRes.status === "fulfilled" && Array.isArray(dramaboxRes.value?.data?.book)) {
    for (const x of dramaboxRes.value.data.book) push(normalizeItem(x, "dramabox"));
  }
  if (allHomeRes.status === "fulfilled") {
    const lower = q.toLowerCase();
    for (const item of allHomeRes.value.results) {
      const hay = `${item.title} ${item.synopsis} ${item.tags.join(" ")}`.toLowerCase();
      if (hay.includes(lower)) push(item);
    }
  }

  return {
    status: true,
    creator: "Vamz Spectre",
    source: "vidrama.asia",
    query: q,
    total: results.length,
    results,
  };
}

async function getDetail(provider = "dramabox", id) {
  const p = String(provider || "dramabox").toLowerCase();
  if (p === "dramabox") {
    const [d, c] = await Promise.all([
      getJson(`${ORIGIN}/api/dramabox?action=detail&id=${encodeURIComponent(id)}&lang=in`),
      getJson(`${ORIGIN}/api/dramabox?action=chapters&id=${encodeURIComponent(id)}&lang=in`),
    ]);
    if (!d?.success || !d?.data) throw new Error(d?.error || "Drama not found");
    return {
      status: true,
      creator: "Vamz Spectre",
      source: "vidrama.asia",
      detail: normalizeItem(d.data, "dramabox"),
      totalChapters: c?.data?.totalChapters || (c?.data?.chapters || []).length,
      chapters: (c?.data?.chapters || []).map((ch) => ({
        episode: ch.episodeNo ?? (ch.chapterIndex ?? 0) + 1,
        chapterId: ch.chapterId,
        name: ch.chapterName,
        isFree: ch.isCharge === 0,
      })),
    };
  }

  const d = await getJson(
    `${ORIGIN}/api/${encodeURIComponent(p)}?action=detail&id=${encodeURIComponent(id)}&lang=id`
  );
  const data = d?.data || d;
  if (!data || d?.success === false) throw new Error(d?.error || "Detail not found");
  return {
    status: true,
    creator: "Vamz Spectre",
    source: "vidrama.asia",
    detail: normalizeItem(data, p),
    raw: data,
  };
}

async function getStream(provider = "dramabox", id, episode = 1) {
  const p = String(provider || "dramabox").toLowerCase();
  const res = await getJson(
    `${ORIGIN}/api/${encodeURIComponent(p)}?action=stream&id=${encodeURIComponent(
      id
    )}&episode=${encodeURIComponent(episode)}&lang=${p === "dramabox" ? "in" : "id"}`
  );
  const data = res?.data || res;
  if (!data || res?.success === false) {
    throw new Error(res?.error || "Stream not found");
  }
  const rawUrl = data.rawVideoUrl || data.videoUrl || data.url || null;
  const videoUrl = rawUrl && rawUrl.startsWith("/") ? `${ORIGIN}${rawUrl}` : rawUrl;

  return {
    status: true,
    creator: "Vamz Spectre",
    source: "vidrama.asia",
    provider: p,
    id: String(id),
    episode: Number(episode),
    videoUrl,
    fallbackUrl: data.fallbackUrl || null,
    qualities: data.videos || [],
  };
}

module.exports = { getProviders, getProviderHome, searchAll, getDetail, getStream };
