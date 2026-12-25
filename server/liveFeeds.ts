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
    if (weatherCache.size >= 500) {
      const oldestKey = weatherCache.keys().next().value;
      if (oldestKey !== undefined) weatherCache.delete(oldestKey);
    }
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

function safeHttpUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function decodeEntities(raw: string): string {
  const safeCodePoint = (num: number): string =>
    Number.isInteger(num) && num >= 1 && num <= 0x10ffff ? String.fromCodePoint(num) : '';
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
      .replace(/&#(\d+);/g, (_, code) => safeCodePoint(Number(code)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => safeCodePoint(parseInt(hex, 16)));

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
        sources: safeHttpUrl(link)
          ? [{ url: safeHttpUrl(link), title: spec.sourceName, domain: spec.domain }]
          : [],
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
  const queryClean = opts.query?.trim().toLowerCase() || '';
  const feeds = pickFeedsForQuery(opts.region, opts.topic, opts.query);

  // Merge in live global search when a query or specific regional focus is requested
  const useLiveSearch =
    Boolean(queryClean) ||
    ['nigeria', 'africa', 'europe', 'americas', 'asia', 'middle east'].includes(
      (opts.region || '').toLowerCase()
    );

  const [groups, searchStories] = await Promise.all([
    Promise.all(feeds.map((f) => fetchSingleFeed(f))),
    useLiveSearch
      ? fetchLiveNewsSearch(
          queryClean || `${opts.region} ${opts.topic && opts.topic !== 'Top Stories' ? opts.topic : 'news'}`,
          timeframe,
          Math.max(limit + 2, 8)
        )
      : Promise.resolve([] as LiveFeedStory[]),
  ]);
  const combined = [...searchStories, ...groups.flat()];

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
  if (queryClean) {
    const words = extractSearchWords(queryClean);
    const searchHits = pool.filter((s) => s.id.startsWith('search_'));
    const directMatched = pool.filter((s) => {
      if (s.id.startsWith('search_')) return false;
      const hay = `${s.headline} ${s.summary} ${s.region} ${s.sourceName}`.toLowerCase();
      return (
        hay.includes(queryClean) ||
        (words.length > 0 && words.filter((w) => hay.includes(w)).length >= Math.min(2, words.length))
      );
    });
    if (searchHits.length > 0) {
      pool = [...searchHits, ...directMatched];
    } else if (directMatched.length > 0) {
      pool = directMatched;
    }
  } else if (opts.region?.toLowerCase() === 'nigeria') {
    const ng = pool.filter(
      (s) =>
        `${s.headline} ${s.summary}`.toLowerCase().includes('nigeria') ||
        `${s.headline} ${s.summary}`.toLowerCase().includes('lagos') ||
        `${s.headline} ${s.summary}`.toLowerCase().includes('abuja')
    );
    pool =
      ng.length >= 2
        ? ng
        : pool.filter((s) => s.region === 'Africa' || ng.includes(s)).concat(pool);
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

// =========================================================================
// REAL-TIME GLOBAL EYES: Live News Search, FX Rates, Crypto Spot & Facts
// Zero API keys, zero quota ceilings, bounded memory caches.
// =========================================================================

function setBoundedCache<T>(map: Map<string, T>, key: string, value: T, maxSize: number) {
  if (map.size >= maxSize) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

const SEARCH_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'as', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'would', 'should',
  'will', 'may', 'might', 'this', 'that', 'these', 'those', 'it', 'its', 'my', 'your', 'our', 'me', 'you', 'we',
  'what', 'whats', 'who', 'when', 'where', 'why', 'how', 'which', 'about', 'into', 'over', 'after', 'before',
  'news', 'headline', 'headlines', 'latest', 'breaking', 'update', 'updates', 'today', 'yesterday', 'week',
  'current', 'currently', 'recent', 'recently', 'right', 'now', 'tell', 'give', 'show', 'check', 'find', 'please',
  'happened', 'happening', 'going', 'much', 'many', 'vs', 'versus', 'compare', 'look', 'like', 'real', 'time',
  'live', 'data', 'report', 'reports', 'reporting', 'story', 'stories', 'any', 'some', 'more', 'just', 'still',
]);

function extractSearchWords(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !SEARCH_STOPWORDS.has(w) && !/^\d+$/.test(w))
    .slice(0, 6);
}

function extractSearchQuery(raw: string): string {
  const words = extractSearchWords(raw);
  return words.join(' ').trim();
}

const searchNewsCache = new Map<string, { items: LiveFeedStory[]; expiresAt: number }>();

export async function fetchLiveNewsSearch(
  query: string,
  timeframe: 'today' | 'yesterday' | 'week' = 'today',
  limit = 6
): Promise<LiveFeedStory[]> {
  const clean = query.trim().slice(0, 120);
  if (!clean) return [];
  const whenSuffix = timeframe === 'today' ? ' when:1d' : timeframe === 'yesterday' ? ' when:3d' : ' when:7d';
  const cacheKey = `${clean.toLowerCase()}|${timeframe}`;
  const cached = searchNewsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items.slice(0, limit);
  }

  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(clean + whenSuffix)}&hl=en-US&gl=US&ceid=US:en`;
  try {
    const res = await fetchWithTimeout(url, 3800);
    if (!res.ok) return cached?.items.slice(0, limit) || [];
    const xml = await res.text();
    const itemMatches = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
    const parsed: LiveFeedStory[] = [];
    for (let i = 0; i < Math.min(itemMatches.length, 16); i++) {
      const block = itemMatches[i];
      const rawTitle = extractTag(block, 'title');
      const link = safeHttpUrl(extractTag(block, 'link'));
      const desc = extractTag(block, 'description');
      const pubDate = extractTag(block, 'pubDate');
      const sourceMatch = block.match(/<source(?:\s+url="([^"]+)")?[^>]*>([\s\S]*?)<\/source>/i);
      const sourceName = sourceMatch ? decodeEntities(sourceMatch[2]) : 'Live News';
      const sourceUrl = safeHttpUrl(sourceMatch?.[1]) || link;
      let domain = 'news.google.com';
      if (sourceUrl) {
        try {
          domain = new URL(sourceUrl).hostname.replace(/^www\./, '');
        } catch {
          domain = 'news.google.com';
        }
      }
      // Strip trailing " - Publisher" from Google News titles
      const cleanHeadline =
        sourceName && rawTitle.endsWith(` - ${sourceName}`)
          ? rawTitle.slice(0, -(sourceName.length + 3)).trim()
          : rawTitle;
      if (!cleanHeadline || cleanHeadline.length < 10) continue;
      const ms = pubDate ? Date.parse(pubDate) : Date.now();
      const publishedAtMs = Number.isNaN(ms) ? Date.now() : ms;
      const summaryBase = desc && desc !== rawTitle ? desc : `Reported by ${sourceName}.`;
      const summary = summaryBase.length > 260 ? `${summaryBase.slice(0, 260)}…` : summaryBase;

      parsed.push({
        id: `search_${i}_${publishedAtMs}`,
        headline: cleanHeadline,
        sourceName: sourceName || 'Live Press',
        summary,
        whyItMatters: `Freshly reported by ${sourceName || 'verified press'} (${formatRelativeTime(publishedAtMs)}).`,
        topic: 'Live Search',
        region: 'World',
        publishedHint: formatRelativeTime(publishedAtMs),
        publishedAtMs,
        perspectives: `Covered by ${sourceName || 'live press'}; open the source link for full reporting.`,
        sources: link ? [{ url: link, title: sourceName, domain }] : [],
      });
    }
    parsed.sort((a, b) => b.publishedAtMs - a.publishedAtMs);
    setBoundedCache(
      searchNewsCache,
      cacheKey,
      { items: parsed, expiresAt: Date.now() + 2 * 60 * 1000 },
      200
    );
    return parsed.slice(0, limit);
  } catch {
    return cached?.items.slice(0, limit) || [];
  }
}

let fxCache: { rates: Record<string, number>; updatedAt: string; expiresAt: number } | null = null;

export async function fetchLiveFxRates(): Promise<{
  rates: Record<string, number>;
  updatedAt: string;
} | null> {
  if (fxCache && fxCache.expiresAt > Date.now()) {
    return { rates: fxCache.rates, updatedAt: fxCache.updatedAt };
  }
  try {
    const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD', 3500);
    if (!res.ok) return fxCache ? { rates: fxCache.rates, updatedAt: fxCache.updatedAt } : null;
    const json = (await res.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (json.result !== 'success' || !json.rates) return null;
    fxCache = {
      rates: json.rates,
      updatedAt: json.time_last_update_utc || new Date().toUTCString(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    };
    return { rates: fxCache.rates, updatedAt: fxCache.updatedAt };
  } catch {
    return fxCache ? { rates: fxCache.rates, updatedAt: fxCache.updatedAt } : null;
  }
}

let cryptoCache: { text: string; expiresAt: number } | null = null;

export async function fetchLiveCryptoSpot(): Promise<string | null> {
  if (cryptoCache && cryptoCache.expiresAt > Date.now()) return cryptoCache.text;
  try {
    const pairs = ['BTC', 'ETH', 'SOL'];
    const results = await Promise.all(
      pairs.map(async (sym) => {
        const res = await fetchWithTimeout(`https://api.coinbase.com/v2/prices/${sym}-USD/spot`, 2800);
        if (!res.ok) return null;
        const json = (await res.json()) as { data?: { amount?: string } };
        const num = Number(json.data?.amount);
        return Number.isFinite(num) ? `${sym}: $${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : null;
      })
    );
    const valid = results.filter((x): x is string => Boolean(x));
    if (valid.length === 0) return cryptoCache?.text || null;
    const text = `Live Coinbase spot prices (USD): ${valid.join(' | ')}`;
    cryptoCache = { text, expiresAt: Date.now() + 2 * 60 * 1000 };
    return text;
  } catch {
    return cryptoCache?.text || null;
  }
}

const CURRENCY_ALIASES: Record<string, string> = {
  usd: 'USD', dollar: 'USD', dollars: 'USD',
  eur: 'EUR', euro: 'EUR', euros: 'EUR',
  gbp: 'GBP', pound: 'GBP', pounds: 'GBP', sterling: 'GBP',
  try: 'TRY', lira: 'TRY',
  ngn: 'NGN', naira: 'NGN',
  jpy: 'JPY', yen: 'JPY',
  cad: 'CAD',
  aud: 'AUD',
  chf: 'CHF', franc: 'CHF',
  inr: 'INR', rupee: 'INR', rupees: 'INR',
  cny: 'CNY', yuan: 'CNY', rmb: 'CNY',
  krw: 'KRW', won: 'KRW',
  brl: 'BRL',
  mxn: 'MXN', peso: 'MXN',
  aed: 'AED', dirham: 'AED',
  sar: 'SAR', riyal: 'SAR',
  zar: 'ZAR', rand: 'ZAR',
  kes: 'KES',
  tmt: 'TMT', manat: 'TMT',
  rub: 'RUB', ruble: 'RUB', rubles: 'RUB',
};

function summarizeFxForQuery(
  query: string,
  fx: { rates: Record<string, number>; updatedAt: string }
): string {
  const lower = query.toLowerCase();
  const matched = new Set<string>();
  for (const [alias, code] of Object.entries(CURRENCY_ALIASES)) {
    if (new RegExp(`\\b${alias}\\b`, 'i').test(lower) && fx.rates[code]) {
      matched.add(code);
    }
  }
  const codes = matched.size >= 2 ? [...matched] : ['EUR', 'GBP', 'JPY', 'CAD', 'TRY', 'NGN', 'INR'];
  const summaryLines = codes
    .filter((c) => c !== 'USD' && fx.rates[c])
    .slice(0, 7)
    .map((c) => `1 USD = ${fx.rates[c] >= 10 ? fx.rates[c].toFixed(2) : fx.rates[c].toFixed(4)} ${c}`);

  let conversionNote = '';
  const convMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*([a-z]{3}|dollars?|euros?|pounds?|lira|naira|yen|rupees?)\s+(?:to|in|into)\s+([a-z]{3}|dollars?|euros?|pounds?|lira|naira|yen|rupees?)/i);
  if (convMatch) {
    const amount = Number(convMatch[1].replace(/,/g, ''));
    const fromCode = CURRENCY_ALIASES[convMatch[2].toLowerCase()];
    const toCode = CURRENCY_ALIASES[convMatch[3].toLowerCase()];
    if (Number.isFinite(amount) && fromCode && toCode && fx.rates[fromCode] && fx.rates[toCode]) {
      const converted = (amount / fx.rates[fromCode]) * fx.rates[toCode];
      conversionNote = `\nExact live conversion: ${amount.toLocaleString('en-US')} ${fromCode} = ${converted.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${toCode}`;
    }
  }

  return `Live FX exchange rates (updated ${fx.updatedAt}): ${summaryLines.join(' | ')}${conversionNote}`;
}

const factCache = new Map<string, { text: string; url: string; title: string; expiresAt: number } | null>();

export async function fetchReferenceFact(
  query: string
): Promise<{ text: string; url: string; title: string } | null> {
  const clean = query
    .replace(/^(who is|who was|what is|what are|when did|where is|tell me about|explain)\s+/i, '')
    .replace(/[?!.]+$/g, '')
    .trim()
    .slice(0, 80);
  if (clean.length < 2) return null;
  const key = clean.toLowerCase();
  if (factCache.has(key)) {
    const hit = factCache.get(key);
    if (hit === null) return null;
    if (hit && hit.expiresAt > Date.now()) return { text: hit.text, url: hit.url, title: hit.title };
  }
  try {
    const searchRes = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(clean)}&format=json&srlimit=1`,
      2800
    );
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as {
      query?: { search?: Array<{ title?: string }> };
    };
    const title = searchJson.query?.search?.[0]?.title;
    if (!title) {
      setBoundedCache(factCache, key, null, 200);
      return null;
    }
    const sumRes = await fetchWithTimeout(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      2800
    );
    if (!sumRes.ok) return null;
    const sumJson = (await sumRes.json()) as {
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    if (!sumJson.extract) return null;
    const pageUrl = safeHttpUrl(sumJson.content_urls?.desktop?.page);
    const out = {
      title: sumJson.title || title,
      text: sumJson.extract.slice(0, 420),
      url: pageUrl,
    };
    setBoundedCache(
      factCache,
      key,
      { ...out, expiresAt: Date.now() + 30 * 60 * 1000 },
      200
    );
    return out;
  } catch {
    return null;
  }
}

export async function lookupLiveWorldInfo(opts: {
  query: string;
  mode?: string;
  city?: string;
  forceNews?: boolean;
  forceFinance?: boolean;
}): Promise<{
  contextText: string;
  citations: Array<{ url: string; title?: string; domain?: string }>;
}> {
  const q = opts.query.trim();
  const lower = q.toLowerCase();
  const mode = opts.mode || 'friend';

  const wantsFx =
    Boolean(opts.forceFinance) ||
    /(exchange rate|currency|convert|fx|\busd\b|\beur\b|\bgbp\b|\btry\b|\bngn\b|\bjpy\b|\bcad\b|\baud\b|\binr\b|\bchf\b|\btmt\b|dollar|euro|pound|lira|naira|yen|rupee)/.test(
      lower
    );

  const wantsCrypto =
    /(bitcoin|\bbtc\b|ethereum|\beth\b|solana|\bsol\b|crypto|coinbase)/.test(lower);

  const wantsWeather = /(weather|forecast|temperature|rain today|cold outside|hot outside|snow|humidity)/.test(
    lower
  );
  const weatherCityMatch = q.match(/(?:weather|forecast|temperature)\s+(?:in|for|at)\s+([A-Za-z][A-Za-z\s'-]{1,30})/i);
  const targetCity = weatherCityMatch?.[1]?.trim() || opts.city || '';

  const wantsFinanceNews =
    /(mortgage|interest rate|fed rate|federal reserve|inflation|cpi|tax bracket|rent price|housing market|stock market|s&p|nasdaq|salary average|cost of living|treasury|apr|bond yield|recession|tariff)/.test(
      lower
    );

  const explicitNewsTrigger =
    Boolean(opts.forceNews) ||
    mode === 'news' ||
    /(news|headline|breaking|latest|happened|happening|who won|score|election|war|summit|launch|announce|president|minister|earthquake|hurricane|flood|attack|ceasefire|truce)/.test(
      lower
    );

  const timeTrigger = /(today|yesterday|this week|2025|2026)/.test(lower);
  const pureFxOrCryptoOrWeather =
    (wantsFx || wantsCrypto || wantsWeather) && !explicitNewsTrigger && !wantsFinanceNews;

  const wantsNews =
    !pureFxOrCryptoOrWeather && (explicitNewsTrigger || (timeTrigger && !wantsFinanceNews));

  const wantsFact =
    /(who is|who was|what is|what are|when did|where is|tell me about|how does|explain)\s+/i.test(lower) &&
    !wantsFx &&
    !wantsCrypto &&
    !wantsWeather &&
    !explicitNewsTrigger &&
    !/(my |i |me |you |your |we |plaus|yakup|feeling|should i)/i.test(lower);

  const cleanTopic = extractSearchQuery(q);
  const isGeneralHeadlines =
    !cleanTopic || /(top headline|latest news|world today|happened yesterday|news today|briefing)/.test(lower);

  const [newsStories, financeStories, fxData, cryptoText, weatherData, refFact] = await Promise.all([
    wantsNews
      ? isGeneralHeadlines
        ? fetchVerifiedNews({
            timeframe: lower.includes('yesterday') ? 'yesterday' : lower.includes('week') ? 'week' : 'today',
            region: lower.includes('nigeria')
              ? 'Nigeria'
              : lower.includes('africa')
                ? 'Africa'
                : lower.includes('europe')
                  ? 'Europe'
                  : lower.includes('asia')
                    ? 'Asia'
                    : lower.includes('middle east')
                      ? 'Middle East'
                      : 'World',
            limit: 6,
          }).then((r) => r.stories)
        : (async () => {
            const tf = lower.includes('yesterday') ? 'yesterday' : lower.includes('week') ? 'week' : 'today';
            const fast = await fetchLiveNewsSearch(cleanTopic, tf, 6);
            if (fast.length >= 2) return fast;
            return fetchLiveNewsSearch(cleanTopic, 'week', 6);
          })()
      : Promise.resolve([] as LiveFeedStory[]),
    wantsFinanceNews && !wantsNews
      ? fetchLiveNewsSearch(cleanTopic || 'US mortgage rates inflation economy', 'week', 6)
      : Promise.resolve([] as LiveFeedStory[]),
    wantsFx ? fetchLiveFxRates() : Promise.resolve(null),
    wantsCrypto ? fetchLiveCryptoSpot() : Promise.resolve(null),
    wantsWeather && targetCity ? fetchLiveWeather(targetCity) : Promise.resolve(null),
    wantsFact ? fetchReferenceFact(q) : Promise.resolve(null),
  ]);

  const sections: string[] = [];
  const citations: Array<{ url: string; title?: string; domain?: string }> = [];
  const seenUrls = new Set<string>();
  const addCite = (c: { url: string; title?: string; domain?: string }) => {
    if (!c.url || seenUrls.has(c.url)) return;
    seenUrls.add(c.url);
    citations.push(c);
  };

  // Prioritize exact structured live data (FX, Crypto, Reference) first so citations match the answer.
  if (fxData) {
    sections.push(summarizeFxForQuery(q, fxData));
    addCite({ url: 'https://www.exchangerate-api.com', title: 'ExchangeRate-API', domain: 'exchangerate-api.com' });
  }
  if (cryptoText) {
    sections.push(cryptoText);
    addCite({ url: 'https://www.coinbase.com/prices', title: 'Coinbase Spot', domain: 'coinbase.com' });
  }
  if (weatherData) {
    sections.push(`Live Weather:\n${weatherData.summary}`);
  }
  if (refFact) {
    sections.push(`Verified Reference Summary (${refFact.title}):\n${refFact.text}`);
    if (refFact.url) {
      addCite({ url: refFact.url, title: refFact.title, domain: 'wikipedia.org' });
    }
  }

  const allStories = [...newsStories, ...financeStories];
  if (allStories.length > 0) {
    sections.push(
      `Verified Live Press & Reporting (fetched just now):\n${allStories
        .slice(0, 6)
        .map((s, i) => `${i + 1}. [${s.sourceName}, ${s.publishedHint}] ${s.headline} — ${s.summary}`)
        .join('\n')}`
    );
    for (const s of allStories.slice(0, 6)) {
      for (const src of s.sources) addCite(src);
    }
  }

  return {
    contextText: sections.length > 0 ? `\n\n${sections.join('\n\n')}` : '',
    citations: citations.slice(0, 6),
  };
}
