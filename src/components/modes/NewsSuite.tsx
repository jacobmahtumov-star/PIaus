import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { NEWS_STYLES, type NewsStory, type NewsStyleId, type NewsTimeframe } from '../../types/plaus';

interface NewsSuiteProps {
  newsStyle: NewsStyleId;
  onSelectStyle: (style: NewsStyleId) => void;
  newsLength: 'flash' | 'brief' | 'deep';
  onChangeLength: (l: 'flash' | 'brief' | 'deep') => void;
  calmMode: boolean;
  onToggleCalm: () => void;
  onSpeakText: (text: string) => Promise<void>;
  onAskCompanion: (prompt: string) => void;
  savedStories: NewsStory[];
  onToggleSaveStory: (story: NewsStory) => void;
}

const REGIONS = ['World', 'Nigeria', 'Africa', 'Europe', 'Americas', 'Asia', 'Middle East'];
const TOPICS = ['Top Stories', 'Economy', 'Technology', 'Health', 'Science', 'Culture', 'Sports'];

export function NewsSuite({
  newsStyle,
  onSelectStyle,
  newsLength,
  onChangeLength,
  calmMode,
  onToggleCalm,
  onSpeakText,
  onAskCompanion,
  savedStories,
  onToggleSaveStory,
}: NewsSuiteProps) {
  const [timeframe, setTimeframe] = useState<NewsTimeframe>('today');
  const [region, setRegion] = useState('World');
  const [topic, setTopic] = useState('Top Stories');
  const [query, setQuery] = useState('');
  const [stories, setStories] = useState<NewsStory[]>([]);
  const [digestIntro, setDigestIntro] = useState('');
  const [timeframeLabel, setTimeframeLabel] = useState('');
  const [fetchedAt, setFetchedAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speakingAll, setSpeakingAll] = useState(false);
  const [factClaim, setFactClaim] = useState('');
  const [factResult, setFactResult] = useState('');
  const [factLoading, setFactLoading] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [hasAutoLoaded, setHasAutoLoaded] = useState(false);
  const [factCopied, setFactCopied] = useState(false);

  const activeStyle = NEWS_STYLES.find((s) => s.id === newsStyle) || NEWS_STYLES[0];

  async function fetchBriefing(opts?: {
    region?: string;
    topic?: string;
    query?: string;
    timeframe?: NewsTimeframe;
    style?: NewsStyleId;
  }) {
    const r = opts?.region ?? region;
    const t = opts?.topic ?? topic;
    const q = opts?.query ?? query;
    const tf = opts?.timeframe ?? timeframe;
    const st = opts?.style ?? newsStyle;

    setLoading(true);
    setError('');
    setShowSaved(false);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          region: r,
          topic: t,
          length: newsLength,
          calmMode,
          timeframe: tf,
          newsStyle: st,
          query: q.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Plaus.Production news desk is briefly busy.');
      setDigestIntro(data.digestIntro || '');
      setStories(data.stories || []);
      setTimeframeLabel(data.timeframeLabel || '');
      setFetchedAt(
        new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(new Date())
      );
    } catch {
      setError('Plaus.Production news desk took too long — tap refresh to retry.');
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }

  // Auto-load the latest verified headlines once when opening News space
  useEffect(() => {
    if (!hasAutoLoaded) {
      setHasAutoLoaded(true);
      fetchBriefing({ region: 'World', topic: 'Top Stories', query: '', timeframe: 'today' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleReadAloud() {
    if (stories.length === 0) return;
    setSpeakingAll(true);
    try {
      const script = [
        digestIntro,
        ...stories
          .slice(0, 5)
          .map(
            (s, i) =>
              `Story ${i + 1}${s.sourceName ? `, via ${s.sourceName}` : ''}: ${s.headline}. ${s.summary}`
          ),
      ].join(' ');
      await onSpeakText(script);
    } finally {
      setSpeakingAll(false);
    }
  }

  async function handleFactCheck() {
    if (!factClaim.trim()) return;
    setFactLoading(true);
    setFactResult('');
    try {
      const res = await fetch('/api/work/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'factcheck', input: factClaim.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Fact-check unavailable.');
      setFactResult(data.text || '');
    } catch (err) {
      setFactResult(err instanceof Error ? err.message : 'Error verifying claim.');
    } finally {
      setFactLoading(false);
    }
  }

  const displayed = showSaved ? savedStories : stories;

  return (
    <div className="space-y-4">
      {/* 6 News Desk Personalities */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#F5F2EC]">News desk</span>
          <span className="text-[#D96B52] truncate">{activeStyle.vibe}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {NEWS_STYLES.map((st) => {
            const active = newsStyle === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onSelectStyle(st.id);
                  fetchBriefing({ style: st.id });
                }}
                title={st.promptHint}
                className={`py-1.5 px-2 min-h-[34px] rounded-xl text-[11px] font-medium border cursor-pointer transition-all active:scale-[0.97] ${
                  active
                    ? 'bg-[#D96B52] text-[#0C0C0E] border-[#D96B52]'
                    : 'bg-white/[0.03] border-white/[0.07] text-[#B4ADA1] hover:text-[#F5F2EC]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#9E978B]">{activeStyle.promptHint}</p>
      </div>

      {/* Timeframe selector: Today / Yesterday / This Week + Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'week', label: 'This Week' },
            ] as const
          ).map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => {
                setTimeframe(tf.id);
                fetchBriefing({ timeframe: tf.id });
              }}
              className={`flex-1 py-1.5 min-h-[34px] rounded-lg text-xs font-medium cursor-pointer transition-all whitespace-nowrap ${
                timeframe === tf.id
                  ? 'bg-[#D96B52] text-[#0C0C0E]'
                  : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => fetchBriefing()}
          disabled={loading}
          aria-label="Refresh latest news"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.1] flex items-center justify-center text-[#F5F2EC] cursor-pointer disabled:opacity-40"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Length dial & Calm toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'flash', label: '30s' },
              { id: 'brief', label: '2 min' },
              { id: 'deep', label: 'Deep' },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => onChangeLength(l.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                newsLength === l.id
                  ? 'bg-white/[0.12] text-[#F5F2EC]'
                  : 'text-[#9E978B] hover:text-[#F5F2EC]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleCalm}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border transition-colors ${
            calmMode
              ? 'bg-[#D96B52]/12 border-[#D96B52]/40 text-[#F5F2EC]'
              : 'border-white/10 text-[#9E978B]'
          }`}
        >
          {calmMode ? 'Calm filter on' : 'Calm filter off'}
        </button>
      </div>

      {/* Regions */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 plaus-scroll">
        {REGIONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => {
              setRegion(r);
              setQuery('');
              fetchBriefing({ region: r, topic, query: '' });
            }}
            className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              region === r && !showSaved
                ? 'bg-[#F5F2EC] text-[#0C0C0E]'
                : 'bg-white/[0.04] text-[#B4ADA1] hover:text-[#F5F2EC]'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Topics */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 plaus-scroll">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTopic(t);
              setQuery('');
              fetchBriefing({ region, topic: t, query: '' });
            }}
            className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              topic === t ? 'text-[#D96B52] bg-[#D96B52]/12' : 'text-[#9E978B] hover:text-[#F5F2EC]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchBriefing({ region, topic, query });
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#7C766C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any country, city, or event…"
            className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#D96B52]/60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 min-h-[40px] rounded-xl text-xs font-medium bg-[#D96B52] text-[#0C0C0E] hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          Go
        </button>
      </form>

      {/* Briefing header meta + Listen aloud + Saved toggle */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <button
          type="button"
          onClick={handleReadAloud}
          disabled={stories.length === 0 || speakingAll}
          className="flex items-center gap-1.5 font-medium text-[#D96B52] hover:opacity-80 disabled:opacity-40 cursor-pointer"
        >
          {speakingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 className="w-3.5 h-3.5" />}
          Listen aloud
        </button>
        <div className="flex items-center gap-3 text-[#9E978B]">
          {fetchedAt && !showSaved && (
            <span className="font-mono tabular-nums">
              {timeframeLabel ? `${timeframeLabel} · ` : ''}
              {fetchedAt}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowSaved((s) => !s)}
            className="hover:text-[#F5F2EC] cursor-pointer"
          >
            {showSaved ? 'Live' : `Saved (${savedStories.length})`}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#D96B52]">{error}</p>}

      {loading && (
        <div className="py-10 flex flex-col items-center gap-2 text-xs text-[#9E978B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#D96B52]" />
          Verifying live credible sources…
        </div>
      )}

      {!loading && digestIntro && !showSaved && (
        <p className="text-xs text-[#C8C1B5] leading-relaxed">{digestIntro}</p>
      )}

      {!loading && displayed.length === 0 && !error && (
        <div className="py-8 text-center space-y-1.5">
          <p className="text-xs text-[#9E978B]">
            {showSaved
              ? 'No saved stories yet — tap the bookmark icon on any dispatch to keep it here.'
              : 'No fresh verified stories matched this filter yet.'}
          </p>
        </div>
      )}

      {!loading && displayed.length > 0 && (
        <div className="divide-y divide-white/[0.08] animate-plaus-in">
          {displayed.map((story) => {
            const isSaved = savedStories.some((s) => s.headline === story.headline);
            const firstSource = story.sources?.[0];
            return (
              <article key={story.id} className="py-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[#9E978B]">
                      {story.sourceName ? `${story.sourceName} · ` : ''}
                      {story.region} · {story.publishedHint}
                    </p>
                    <h4 className="font-display text-base text-[#F5F2EC] leading-snug mt-0.5">
                      {story.headline}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSaveStory(story)}
                    aria-label="Save story"
                    className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#9E978B] hover:text-[#D96B52] cursor-pointer"
                  >
                    {isSaved ? <Check className="w-4 h-4 text-[#D96B52]" /> : <Bookmark className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[#B4ADA1] leading-relaxed">{story.summary}</p>
                <p className="text-xs text-[#F5F2EC]/85 leading-relaxed">
                  <span className="text-[#D96B52]">Why it matters:</span> {story.whyItMatters}
                </p>
                <div className="flex items-center gap-3 pt-1 flex-wrap text-[11px]">
                  <button
                    type="button"
                    onClick={() => onAskCompanion(`Give me full verified context on: ${story.headline}`)}
                    className="font-medium text-[#D96B52] hover:underline cursor-pointer"
                  >
                    Ask Nadia →
                  </button>
                  <button
                    type="button"
                    onClick={() => onSpeakText(`${story.headline}. ${story.summary}`)}
                    className="text-[#9E978B] hover:text-[#F5F2EC] cursor-pointer"
                  >
                    Play
                  </button>
                  {firstSource?.url && /^https?:\/\//i.test(firstSource.url) && (
                    <a
                      href={firstSource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#9E978B] hover:text-[#F5F2EC] inline-flex items-center gap-1"
                    >
                      {firstSource.domain || 'Verified source'} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fact-Check Lens */}
      <div className="pt-4 border-t border-white/[0.07] space-y-2">
        <p className="text-xs font-medium text-[#F5F2EC] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#D96B52]" /> Verify a headline
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={factClaim}
            onChange={(e) => setFactClaim(e.target.value)}
            placeholder="Paste a claim to verify…"
            className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-[#F5F2EC]"
          />
          <button
            type="button"
            disabled={factLoading || !factClaim.trim()}
            onClick={handleFactCheck}
            className="px-3.5 min-h-[38px] rounded-xl text-xs font-medium bg-white/10 text-[#F5F2EC] hover:bg-white/15 disabled:opacity-40 cursor-pointer"
          >
            {factLoading ? 'Checking…' : 'Check'}
          </button>
        </div>
        {factResult && (
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2.5 animate-plaus-in">
            <p className="text-xs text-[#E5DFD5] leading-relaxed whitespace-pre-wrap plaus-selectable">
              {factResult}
            </p>
            <div className="flex items-center gap-3.5 text-[11px]">
              <button
                type="button"
                onClick={() => onSpeakText(factResult)}
                className="text-[#D96B52] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3 h-3" /> Hear verdict
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(factResult).catch(() => {});
                  setFactCopied(true);
                  window.setTimeout(() => setFactCopied(false), 1600);
                }}
                className="text-[#9E978B] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
              >
                {factCopied ? <Check className="w-3 h-3 text-[#D96B52]" /> : <Copy className="w-3 h-3" />}
                {factCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
