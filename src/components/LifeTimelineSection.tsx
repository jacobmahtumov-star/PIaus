import { useMemo } from 'react';
import { BookOpen, Download, Footprints, Heart, MapPin, Sparkles } from 'lucide-react';
import {
  EMOTION_LABELS,
  type EmotionState,
  type GratitudeEntry,
  type MemoirChapter,
  type MemoryFact,
  type MoodCheckIn,
  type RunSessionRecord,
  type SavedPlaceItem,
} from '../types/plaus';

interface LifeTimelineSectionProps {
  moodHistory: MoodCheckIn[];
  runs: RunSessionRecord[];
  savedPlaces: SavedPlaceItem[];
  gratitudeList: GratitudeEntry[];
  memoirChapters: MemoirChapter[];
  memories: MemoryFact[];
}

interface TimelineEntry {
  id: string;
  monthKey: string;
  dateLabel: string;
  sortTs: number;
  kind: 'mood' | 'run' | 'place' | 'gratitude' | 'memoir' | 'memory';
  title: string;
  detail?: string;
}

const KIND_META: Record<TimelineEntry['kind'], { color: string; label: string; icon: typeof Heart }> = {
  mood: { color: '#D98A9E', label: 'Mood', icon: Heart },
  run: { color: '#79B89B', label: 'Run', icon: Footprints },
  place: { color: '#8AB4D8', label: 'Place', icon: MapPin },
  gratitude: { color: '#E8A054', label: 'Gratitude', icon: Sparkles },
  memoir: { color: '#D8B86A', label: 'Chapter', icon: BookOpen },
  memory: { color: '#C99A72', label: 'Memory', icon: BookOpen },
};

function toMonthKey(isoOrDate: string): { key: string; sortTs: number; label: string } {
  const parsed = new Date(isoOrDate);
  const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const key = `${safe.getFullYear()}-${String(safe.getMonth() + 1).padStart(2, '0')}`;
  const label = safe.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { key, sortTs: safe.getTime(), label };
}

function monthHeading(key: string): string {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return 'Recent';
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function LifeTimelineSection({
  moodHistory,
  runs,
  savedPlaces,
  gratitudeList,
  memoirChapters,
  memories,
}: LifeTimelineSectionProps) {
  const { grouped, insights, allEntries } = useMemo(() => {
    const entries: TimelineEntry[] = [];

    moodHistory.forEach((m) => {
      const meta = toMonthKey(m.timestamp || m.dateKey);
      entries.push({
        id: `m_${m.id}`,
        monthKey: meta.key,
        dateLabel: meta.label,
        sortTs: meta.sortTs,
        kind: 'mood',
        title: `Felt ${EMOTION_LABELS[m.emotion] || m.emotion}`,
        detail: m.note,
      });
    });

    runs.forEach((r) => {
      const meta = toMonthKey(r.dateLabel);
      entries.push({
        id: `r_${r.id}`,
        monthKey: meta.key,
        dateLabel: r.dateLabel || meta.label,
        sortTs: meta.sortTs,
        kind: 'run',
        title: `${r.distanceKm.toFixed(1)} km${r.routeName ? ` · ${r.routeName}` : ''}`,
        detail: `Pace ${r.paceLabel} · ${Math.round(r.durationSec / 60)} min`,
      });
    });

    gratitudeList.forEach((g) => {
      const meta = toMonthKey(g.createdAt);
      entries.push({
        id: `g_${g.id}`,
        monthKey: meta.key,
        dateLabel: meta.label,
        sortTs: meta.sortTs,
        kind: 'gratitude',
        title: g.text,
      });
    });

    memoirChapters.forEach((ch) => {
      const meta = toMonthKey(ch.createdAt);
      entries.push({
        id: `ch_${ch.id}`,
        monthKey: meta.key,
        dateLabel: ch.periodLabel || meta.label,
        sortTs: meta.sortTs,
        kind: 'memoir',
        title: ch.title,
        detail: ch.highlightLine,
      });
    });

    memories.forEach((mem) => {
      const meta = toMonthKey(mem.createdAt);
      entries.push({
        id: `mem_${mem.id}`,
        monthKey: meta.key,
        dateLabel: meta.label,
        sortTs: meta.sortTs,
        kind: 'memory',
        title: mem.text,
      });
    });

    savedPlaces.forEach((pl, idx) => {
      const now = new Date();
      const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      entries.push({
        id: `pl_${pl.id}`,
        monthKey: key,
        dateLabel: 'Saved spot',
        sortTs: now.getTime() - idx * 1000,
        kind: 'place',
        title: pl.name,
        detail: pl.address || pl.category,
      });
    });

    entries.sort((a, b) => b.sortTs - a.sortTs);

    const map = new Map<string, TimelineEntry[]>();
    for (const e of entries) {
      const arr = map.get(e.monthKey) || [];
      arr.push(e);
      map.set(e.monthKey, arr);
    }

    // Grounded insights derived purely from real user records
    const notes: string[] = [];
    if (moodHistory.length > 0) {
      const counts = new Map<EmotionState, number>();
      moodHistory.forEach((m) => counts.set(m.emotion, (counts.get(m.emotion) || 0) + 1));
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top) {
        notes.push(
          `Your most frequent check-in is ${EMOTION_LABELS[top[0]] || top[0]} (${top[1]} of ${moodHistory.length} moments).`
        );
      }
    }
    if (runs.length > 0) {
      const totalKm = runs.reduce((acc, r) => acc + r.distanceKm, 0);
      notes.push(`You have logged ${totalKm.toFixed(1)} km across ${runs.length} movement sessions.`);
    }
    if (gratitudeList.length > 0) {
      notes.push(`You captured ${gratitudeList.length} moments of gratitude worth returning to.`);
    }
    if (memories.length > 0 || memoirChapters.length > 0) {
      notes.push(
        `${memories.length} kept memories and ${memoirChapters.length} memoir chapter${
          memoirChapters.length === 1 ? '' : 's'
        } are saved in your story.`
      );
    }

    return {
      grouped: [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])),
      insights: notes,
      allEntries: entries,
    };
  }, [moodHistory, runs, savedPlaces, gratitudeList, memoirChapters, memories]);

  function exportKeepsake() {
    const lines: string[] = [
      'PLAUS LIFE TIMELINE KEEPSAKE',
      `Exported ${new Date().toLocaleDateString()}`,
      '',
    ];
    if (insights.length > 0) {
      lines.push('QUIET PATTERNS');
      insights.forEach((i) => lines.push(`- ${i}`));
      lines.push('');
    }
    grouped.forEach(([monthKey, items]) => {
      lines.push(monthHeading(monthKey).toUpperCase());
      items.forEach((item) => {
        lines.push(`  [${item.dateLabel} · ${KIND_META[item.kind].label}] ${item.title}`);
        if (item.detail) lines.push(`    ${item.detail}`);
      });
      lines.push('');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plaus-life-timeline-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-2xl bg-[#141418] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-medium text-[#F5F2EC]">Your month-by-month story</h3>
            <p className="text-xs text-[#9E978B]">
              Every mood, run, place, gratitude, memory & chapter in one quiet thread
            </p>
          </div>
          {allEntries.length > 0 && (
            <button
              type="button"
              onClick={exportKeepsake}
              className="px-3 py-2 min-h-[36px] rounded-xl bg-white/[0.06] border border-white/10 text-xs text-[#F5F2EC] hover:bg-white/[0.1] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export keepsake
            </button>
          )}
        </div>

        {insights.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {insights.map((line, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs text-[#D6D0C4] leading-relaxed"
              >
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      {grouped.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white/[0.02] border border-dashed border-white/10 text-center space-y-1.5">
          <p className="text-sm text-[#F5F2EC]">Your timeline is ready for its first chapter</p>
          <p className="text-xs text-[#9E978B]">
            Log a mood check-in, save a gratitude line, track a run, or keep a memory — everything appears here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([monthKey, items]) => (
            <div key={monthKey} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <h4 className="text-xs uppercase tracking-[0.18em] text-[#E8A054]">
                  {monthHeading(monthKey)}
                </h4>
                <span className="text-[11px] text-[#7C766C]">{items.length} moments</span>
              </div>
              <div className="border-l border-white/10 pl-4 space-y-2.5 ml-1.5">
                {items.map((item) => {
                  const meta = KIND_META[item.kind];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.id}
                      className="relative p-3 rounded-xl bg-[#141418] border border-white/[0.07] space-y-1"
                    >
                      <span
                        className="absolute -left-[22px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-[#0C0C0E]"
                        style={{ backgroundColor: meta.color }}
                      />
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 font-medium" style={{ color: meta.color }}>
                          <Icon className="w-3 h-3" /> {meta.label}
                        </span>
                        <span className="text-[#7C766C]">{item.dateLabel}</span>
                      </div>
                      <p className="text-xs text-[#F5F2EC] leading-relaxed">{item.title}</p>
                      {item.detail && (
                        <p className="text-[11px] text-[#9E978B] leading-relaxed">{item.detail}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
