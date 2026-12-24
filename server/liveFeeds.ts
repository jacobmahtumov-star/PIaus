// Live verified news & weather feeds for Plaus.Production
// Uses fast public feeds with short in-memory caching so requests settle in ~200-400ms.

export interface LiveWeather {
  city: string;
  country?: string;
  tempC: number;
  tempF: number;
  feelsLikeC: number;
  highC?: number;
  lowC?: number;
  condition: string;
  summary: string;
}

export interface LiveFeedStory {
  id: string;
  headline: string;
  sourceName: string;
  summary: string;
  whyItMatters: string;
  topic: string;
  region: string;
  publishedHint: string;
  publishedAtMs: number;
  perspectives?: string;
  sources: Array<{ url: string; title?: string; domain?: string }>;
}

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: 'Clear skies',
  1: 'Mostly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Light fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Steady drizzle',
  55: 'Heavy drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Steady snow',
  75: 'Heavy snow',
  80: 'Passing showers',
  81: 'Rain showers',
  82: 'Heavy showers',
  95: 'Thunderstorms',
  96: 'Thunderstorms with hail',
};

const weatherCache = new Map<string, { data: LiveWeather; expiresAt: number }>();

async function fetchWithTimeout(url: string, timeoutMs = 3500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'PlausProduction-Reader/1.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveWeather(city?: string): Promise<LiveWeather | null> {
  const clean = city?.trim();
  if (!clean) return null;
  const cacheKey = clean.toLowerCase();
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const geoRes = await fetchWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=en&format=json`,
      3000
    );
    if (!geoRes.ok) return null;
    const geoJson = (await geoRes.json()) as {
      results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
    };
    const place = geoJson.results?.[0];
    if (!place) return null;

    const wxRes = await fetchWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`,
      3000
    );
    if (!wxRes.ok) return null;
    const wxJson = (await wxRes.json()) as {
      current?: { temperature_2m?: number; apparent_temperature?: number; weather_code?: number };
      daily?: { temperature_2m_max?: number[]; temperature_2m_min?: number[] };
    };
    const tempC = Math.round(wxJson.current?.temperature_2m ?? 20);
    const tempF = Math.round((tempC * 9) / 5 + 32);
    const feelsLikeC = Math.round(wxJson.current?.apparent_temperature ?? tempC);
    const highC =
      wxJson.daily?.temperature_2m_max?.[0] !== undefined
        ? Math.round(wxJson.daily.temperature_2m_max[0])
        : undefined;
    const lowC =
      wxJson.daily?.temperature_2m_min?.[0] !== undefined
        ? Math.round(wxJson.daily.temperature_2m_min[0])
        : undefined;
    const condition = WEATHER_CODE_LABELS[wxJson.current?.weather_code ?? 0] || 'Fair weather';
    const rangePart = highC !== undefined && lowC !== undefined ? ` High ${highC}°C / low ${lowC}°C.` : '';
    const data: LiveWeather = {
      city: place.name,
      country: place.country,
      tempC,
      tempF,
      feelsLikeC,
      highC,
      lowC,
      condition,
      summary: `${place.name}: ${condition}, ${tempC}°C (${tempF}°F).${rangePart}`,
    };
    weatherCache.set(cacheKey, { data, expiresAt: Date.now() + 10 * 60 * 1000 });
    return data;
  } catch {
    return null;
  }
}

interface FeedSpec {
  url: string;
  sourceName: string;
  domain: string;
  regionTag: string;
  topicTag: string;
}

const FEED_CATALOG: FeedSpec[] = [
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', sourceName: 'BBC News', domain: 'bbc.com', regionTag: 'World', topicTag: 'Top Stories' },
  { url: 'https://feeds.npr.org/1001/rss.xml', sourceName: 'NPR', domain: 'npr.org', regionTag: 'Americas', topicTag: 'Top Stories' },
  { url: 'https://www.theguardian.com/world/rss', sourceName: 'The Guardian', domain: 'theguardian.com', regionTag: 'World', topicTag: 'Top Stories' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', sourceName: 'Al Jazeera', domain: 'aljazeera.com', regionTag: 'Middle East', topicTag: 'Top Stories' },
  { url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml', sourceName: 'BBC Africa', domain: 'bbc.com', regionTag: 'Africa', topicTag: 'Top Stories' },
  { url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml', sourceName: 'BBC Europe', domain: 'bbc.com', regionTag: 'Europe', topicTag: 'Top Stories' },
  { url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml', sourceName: 'BBC Asia', domain: 'bbc.com', regionTag: 'Asia', topicTag: 'Top Stories' },
  { url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml', sourceName: 'BBC Middle East', domain: 'bbc.com', regionTag: 'Middle East', topicTag: 'Top Stories' },
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', sourceName: 'BBC Technology', domain: 'bbc.com', regionTag: 'World', topicTag: 'Technology' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', sourceName: 'BBC Business', domain: 'bbc.com', regionTag: 'World', topicTag: 'Economy' },
  { url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114', sourceName: 'CNBC', domain: 'cnbc.com', regionTag: 'Americas', topicTag: 'Economy' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', sourceName: 'BBC Science', domain: 'bbc.com', regionTag: 'World', topicTag: 'Science' },
  { url: 'https://feeds.bbci.co.uk/news/health/rss.xml', sourceName: 'BBC Health', domain: 'bbc.com', regionTag: 'World', topicTag: 'Health' },
  { url: 'https://www.theguardian.com/culture/rss', sourceName: 'The Guardian', domain: 'theguardian.com', regionTag: 'World', topicTag: 'Culture' },
  { url: 'https://feeds.bbci.co.uk/sport/rss.xml', sourceName: 'BBC Sport', domain: 'bbc.com', regionTag: 'World', topicTag: 'Sports' },
];

const feedCache = new Map<string, { items: LiveFeedStory[]; expiresAt: number }>();

function decodeEntities(raw: string): string {
  const unescapeOnce = (s: string) =>
    s
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
      .replace(/&rdquo;|&ldquo;/g, '"')
      .replace(/&mdash;|&ndash;/g, '—')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

  const unescaped = unescapeOnce(unescapeOnce(raw));
  return unescaped
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeEntities(match[1]) : '';
}

function formatRelativeTime(publishedAtMs: number): string {
  if (!publishedAtMs || Number.isNaN(publishedAtMs)) return 'Today';
  const diffMs = Date.now() - publishedAtMs;
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(publishedAtMs)
  );
}

function pickFeedsForQuery(region?: string, topic?: string, query?: string): FeedSpec[] {
  const q = (query || '').toLowerCase();
  const r = (region || 'World').toLowerCase();
  const t = (topic || 'Top Stories').toLowerCase();

  const chosen: FeedSpec[] = [];
  const add = (spec: FeedSpec) => {
    if (!chosen.some((c) => c.url === spec.url)) chosen.push(spec);
  };

  if (r.includes('nigeria') || r.includes('africa') || q.includes('nigeria') || q.includes('lagos') || q.includes('africa')) {
    FEED_CATALOG.filter((f) => f.regionTag === 'Africa').forEach(add);
  } else if (r.includes('europe')) {
    FEED_CATALOG.filter((f) => f.regionTag === 'Europe').forEach(add);
  } else if (r.includes('americas')) {
    FEED_CATALOG.filter((f) => f.regionTag === 'Americas').forEach(add);
  } else if (r.includes('asia')) {
    FEED_CATALOG.filter((f) => f.regionTag === 'Asia').forEach(add);
  } else if (r.includes('middle east')) {
    FEED_CATALOG.filter((f) => f.regionTag === 'Middle East').forEach(add);
  }

  if (t.includes('tech')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Technology').forEach(add);
  } else if (t.includes('econom') || t.includes('business')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Economy').forEach(add);
  } else if (t.includes('science')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Science').forEach(add);
  } else if (t.includes('health')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Health').forEach(add);
  } else if (t.includes('culture')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Culture').forEach(add);
  } else if (t.includes('sport')) {
    FEED_CATALOG.filter((f) => f.topicTag === 'Sports').forEach(add);
  }

  if (chosen.length < 3 || r === 'world' || q.length > 0) {
    FEED_CATALOG.slice(0, 4).forEach(add);
  }

  return chosen.slice(0, 5);
}

async function fetchSingleFeed(spec: FeedSpec): Promise<LiveFeedStory[]> {
  const cached = feedCache.get(spec.url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  try {
    const res = await fetchWithTimeout(spec.url, 3200);
    if (!res.ok) return cached?.items || [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
    const parsed: LiveFeedStory[] = [];
    for (let i = 0; i < Math.min(itemMatches.length, 24); i++) {
      const block = itemMatches[i];
      const title = extractTag(block, 'title');
      const link = extractTag(block, 'link');
      const desc = extractTag(block, 'description');
      const pubDate = extractTag(block, 'pubDate');
      if (!title || title.length < 10) continue;
      const ms = pubDate ? Date.parse(pubDate) : Date.now();
      const publishedAtMs = Number.isNaN(ms) ? Date.now() : ms;
      const cleanSummary = desc
        ? desc.slice(0, 260) + (desc.length > 260 ? '…' : '')
        : `Reported live by ${spec.sourceName}.`;
      parsed.push({
        id: `live_${spec.domain}_${publishedAtMs}_${i}`,
        headline: title,
        sourceName: spec.sourceName,
        summary: cleanSummary,
        whyItMatters: `Verified ${spec.topicTag.toLowerCase()} reporting from ${spec.sourceName}.`,
        topic: spec.topicTag,
        region: spec.regionTag,
        publishedHint: formatRelativeTime(publishedAtMs),
        publishedAtMs,
        perspectives: `Covered by ${spec.sourceName}; open the source article for full reporting.`,
        sources: link ? [{ url: link, title: spec.sourceName, domain: spec.domain }] : [],
      });
    }
    feedCache.set(spec.url, { items: parsed, expiresAt: Date.now() + 3 * 60 * 1000 });
    return parsed;
  } catch {
    return cached?.items || [];
  }
}

export async function fetchVerifiedNews(opts: {
  region?: string;
  topic?: string;
  timeframe?: 'today' | 'yesterday' | 'week';
  query?: string;
  limit?: number;
}): Promise<{
  stories: LiveFeedStory[];
  timeframeLabel: string;
  fetchedAt: string;
}> {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const dateFmt = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const timeframe = opts.timeframe || 'today';
  const limit = opts.limit || 6;

  const feeds = pickFeedsForQuery(opts.region, opts.topic, opts.query);
  const groups = await Promise.all(feeds.map((f) => fetchSingleFeed(f)));
  const combined = groups.flat();

  // Deduplicate by normalized headline prefix
  const seen = new Set<string>();
  const unique: LiveFeedStory[] = [];
  for (const s of combined) {
    const key = s.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(s);
  }

  // Sort newest first
  unique.sort((a, b) => b.publishedAtMs - a.publishedAtMs);

  let pool = unique;
  const queryClean = opts.query?.trim().toLowerCase() || '';
  if (queryClean) {
    const words = queryClean.split(/\s+/).filter((w) => w.length > 2);
    const matched = pool.filter((s) => {
      const hay = `${s.headline} ${s.summary} ${s.region} ${s.sourceName}`.toLowerCase();
      return hay.includes(queryClean) || words.some((w) => hay.includes(w));
    });
    if (matched.length > 0) pool = matched;
  } else if (opts.region?.toLowerCase() === 'nigeria') {
    const ng = pool.filter((s) =>
      `${s.headline} ${s.summary}`.toLowerCase().includes('nigeria') ||
      `${s.headline} ${s.summary}`.toLowerCase().includes('lagos') ||
      `${s.headline} ${s.summary}`.toLowerCase().includes('abuja')
    );
    pool = ng.length >= 2 ? ng : pool.filter((s) => s.region === 'Africa' || ng.includes(s)).concat(pool);
  }

  const nowMs = Date.now();
  const h24 = 24 * 60 * 60 * 1000;
  let windowed: LiveFeedStory[];
  if (timeframe === 'today') {
    const fresh = pool.filter((s) => nowMs - s.publishedAtMs <= h24 * 1.4);
    windowed = fresh.length >= 3 ? fresh : pool;
  } else if (timeframe === 'yesterday') {
    const yest = pool.filter((s) => {
      const age = nowMs - s.publishedAtMs;
      return age >= h24 * 0.5 && age <= h24 * 2.5;
    });
    windowed = yest.length >= 3 ? yest : pool.slice(Math.min(4, Math.max(0, pool.length - limit)));
  } else {
    windowed = pool.filter((s) => nowMs - s.publishedAtMs <= h24 * 8);
    if (windowed.length < 3) windowed = pool;
  }

  // Balance across outlets so the briefing feels rich and multi-source
  const picked: LiveFeedStory[] = [];
  const usedIds = new Set<string>();
  const sourceCounts = new Map<string, number>();

  for (const s of windowed) {
    if (picked.length >= limit) break;
    const count = sourceCounts.get(s.sourceName) || 0;
    if (count < 2) {
      picked.push(s);
      usedIds.add(s.id);
      sourceCounts.set(s.sourceName, count + 1);
    }
  }
  for (const s of windowed) {
    if (picked.length >= limit) break;
    if (!usedIds.has(s.id)) {
      picked.push(s);
      usedIds.add(s.id);
    }
  }

  const timeframeLabel =
    timeframe === 'yesterday'
      ? dateFmt.format(yesterday)
      : timeframe === 'week'
        ? 'Past 7 days'
        : dateFmt.format(now);

  return {
    stories: picked,
    timeframeLabel,
    fetchedAt: now.toISOString(),
  };
}
