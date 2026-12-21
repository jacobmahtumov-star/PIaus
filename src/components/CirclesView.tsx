import { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  Copy,
  Gamepad2,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Square,
  Users,
  X,
} from 'lucide-react';
import { fileToBase64 } from '../audio/voiceClient';
import type { Circle, CircleGameKind, CircleMessage } from '../types/plaus';

interface CirclesViewProps {
  circles: Circle[];
  userName: string;
  onSendMessage: (
    circleId: string,
    text: string,
    kind: 'text' | 'pulse' | 'voice-spark'
  ) => Promise<void>;
  onSendPulse: (circleId: string) => void;
  onCreateCircle: (
    name: string,
    kind: 'family' | 'friends' | 'open',
    description: string
  ) => Promise<void>;
  onJoinByCode: (code: string) => Promise<boolean>;
  onSchedulePostcardReminder: (title: string, audioUrl: string, time: string) => void;
  onNotify: (msg: string) => void;
}

const GAME_OPTIONS: Array<{ id: CircleGameKind; label: string }> = [
  { id: 'trivia', label: 'Trivia' },
  { id: 'story', label: 'Story chain' },
  { id: 'whoknows', label: 'Who knows me' },
  { id: 'wyr', label: 'Would you rather' },
  { id: 'twotruths', label: '2 truths 1 lie' },
];

export function CirclesView({
  circles,
  userName,
  onSendMessage,
  onSendPulse,
  onCreateCircle,
  onJoinByCode,
  onSchedulePostcardReminder,
  onNotify,
}: CirclesViewProps) {
  const [selectedId, setSelectedId] = useState<string>(circles[0]?.id || 'family-hearth');
  const [draft, setDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [hostingGame, setHostingGame] = useState<CircleGameKind | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<'family' | 'friends' | 'open'>('family');
  const [newDesc, setNewDesc] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinStatus, setJoinStatus] = useState('');

  // Voice Postcard recorder state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [postcardBlob, setPostcardBlob] = useState<Blob | null>(null);
  const [postcardDuration, setPostcardDuration] = useState(0);
  const [postcardCaption, setPostcardCaption] = useState('');
  const [postcardTime, setPostcardTime] = useState('');
  const [sendingPostcard, setSendingPostcard] = useState(false);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const durationRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore close error
        }
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const activeCircle = circles.find((c) => c.id === selectedId) || circles[0];

  function copyInvite(code: string) {
    const shareUrl = `${window.location.origin}/?circle=${encodeURIComponent(code)}`;
    if (navigator.share) {
      navigator
        .share({
          title: `Join ${activeCircle?.name || 'my Circle'} on Plaus`,
          text: `Come stay close on Plaus — invite code ${code}`,
          url: shareUrl,
        })
        .catch(() => {
          navigator.clipboard?.writeText(shareUrl).catch(() => {});
          setCopiedCode(code);
          window.setTimeout(() => setCopiedCode(''), 1800);
        });
      return;
    }
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedCode(code);
    onNotify(`Invite link copied (${code})`);
    window.setTimeout(() => setCopiedCode(''), 1800);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !activeCircle) return;
    await onSendMessage(activeCircle.id, draft.trim(), 'text');
    setDraft('');
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreateCircle(newName.trim(), newKind, newDesc.trim());
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const ok = await onJoinByCode(joinCode.trim());
    setJoinStatus(ok ? 'Joined circle.' : 'Code not found.');
    if (ok) setJoinCode('');
  }

  async function startPostcardRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      durationRef.current = 0;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setPostcardBlob(blob);
        setPostcardDuration(Math.max(1, durationRef.current));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => {
        durationRef.current += 1;
        setRecordSec(durationRef.current);
      }, 1000);
    } catch {
      onNotify('Allow microphone access to record a voice postcard.');
    }
  }

  function stopPostcardRecording() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  async function sendPostcard() {
    if (!postcardBlob || !activeCircle) return;
    setSendingPostcard(true);
    try {
      const audioBase64 = await fileToBase64(postcardBlob);
      const res = await fetch(`/api/circles/${activeCircle.id}/postcards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: userName || 'You',
          caption: postcardCaption.trim() || 'Voice postcard',
          audioBase64,
          mimeType: postcardBlob.type || 'audio/webm',
          durationSec: postcardDuration,
          reminderTime: postcardTime || undefined,
        }),
      });
      if (!res.ok) throw new Error('Could not send voice postcard.');
      setPostcardBlob(null);
      setPostcardCaption('');
      setPostcardTime('');
      onNotify('Sent voice postcard to the room.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to send voice postcard.');
    } finally {
      setSendingPostcard(false);
    }
  }

  function togglePlayPostcard(circleId: string, msg: CircleMessage) {
    const url = `/api/circles/${circleId}/postcards/${msg.id}/audio`;
    if (playingMsgId === msg.id && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingMsgId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingMsgId(msg.id);
    audio.onended = () => setPlayingMsgId(null);
    audio.onerror = () => {
      setPlayingMsgId(null);
      onNotify('Could not play this voice postcard.');
    };
    audio.play().catch(() => setPlayingMsgId(null));
  }

  async function handleHostGame(gameKind: CircleGameKind) {
    if (!activeCircle) return;
    setHostingGame(gameKind);
    try {
      const res = await fetch(`/api/circles/${activeCircle.id}/game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameKind, hostName: userName || 'Jules' }),
      });
      if (!res.ok) throw new Error('Could not start game round.');
      setShowGames(false);
      onNotify('New game round dropped in the room.');
    } catch {
      onNotify('Game host hit a snag. Try again.');
    } finally {
      setHostingGame(null);
    }
  }

  return (
    <div className="h-full flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">
      {/* Left column: Circle Directory */}
      <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.08] p-4 sm:p-5 overflow-y-auto plaus-scroll shrink-0 max-h-[34vh] lg:max-h-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="font-display text-2xl font-normal text-[#F5F2EC]">Circles</h1>
            <p className="text-xs text-[#9E978B] mt-0.5">
              Voice postcards, group games, and warm check-ins.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            aria-label="Create circle"
            className={`min-w-[42px] min-h-[42px] rounded-full border flex items-center justify-center cursor-pointer transition-all active:scale-[0.95] ${
              showCreate
                ? 'bg-[#E8A054] border-[#E8A054] text-[#0C0C0E]'
                : 'bg-white/[0.05] border-white/10 hover:bg-white/[0.12] text-[#F5F2EC]'
            }`}
          >
            <Plus className={`w-4 h-4 transition-transform ${showCreate ? 'rotate-45' : ''}`} />
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="mb-4 p-3.5 rounded-2xl bg-[#141418] border border-white/10 space-y-2.5 animate-plaus-in">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Circle name (e.g. Mom & Kids)"
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
            />
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as 'family' | 'friends' | 'open')}
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
            >
              <option value="family" className="bg-[#141418]">Family</option>
              <option value="friends" className="bg-[#141418]">Friends</option>
              <option value="open" className="bg-[#141418]">Open Table</option>
            </select>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short description"
              className="w-full min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F2EC]"
            />
            <button
              type="submit"
              className="w-full py-2.5 min-h-[42px] rounded-full text-xs font-medium bg-[#E8A054] text-[#0C0C0E] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
            >
              Create room
            </button>
          </form>
        )}

        <div className="space-y-1.5">
          {circles.map((circle) => {
            const active = activeCircle?.id === circle.id;
            const kindLabel =
              circle.kind === 'family' ? 'Family' : circle.kind === 'friends' ? 'Friends' : 'Open Table';
            return (
              <button
                key={circle.id}
                type="button"
                onClick={() => setSelectedId(circle.id)}
                className={`w-full p-3.5 rounded-xl text-left transition-all cursor-pointer border active:scale-[0.99] ${
                  active
                    ? 'bg-white/[0.08] border-white/15'
                    : 'bg-transparent border-transparent hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F5F2EC] truncate">{circle.name}</span>
                  <span className="text-[11px] text-[#9E978B] shrink-0">{kindLabel}</span>
                </div>
                <p className="text-xs text-[#7C766C] mt-1 line-clamp-1">
                  {circle.messages[circle.messages.length - 1]?.text || circle.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Join by invite code */}
        <form onSubmit={handleJoin} className="mt-5 pt-4 border-t border-white/[0.07] space-y-2">
          <p className="text-xs text-[#9E978B]">Have an invite code?</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value);
                setJoinStatus('');
              }}
              placeholder="HOME-24"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-[#F5F2EC] uppercase"
            />
            <button
              type="submit"
              className="px-4 min-h-[40px] rounded-xl text-xs font-medium bg-white/10 border border-white/10 text-[#F5F2EC] hover:bg-white/16 active:scale-[0.97] transition-all cursor-pointer"
            >
              Join
            </button>
          </div>
          {joinStatus && <p className="text-[11px] text-[#E8A054]">{joinStatus}</p>}
        </form>
      </aside>

      {/* Right column: Active Room */}
      <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-0 flex-1 overflow-hidden">
        {activeCircle && (
          <>
            {/* Editorial room header */}
            <div className="relative p-4 sm:p-6 border-b border-white/[0.08] overflow-hidden shrink-0">
              <img
                src="/src/assets/images/plaus_circle_warmth_1797792597798.jpg"
                alt="Warm cups around a candle on oak table"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0C0C0E] via-[#0C0C0E]/88 to-[#0C0C0E]/60 pointer-events-none" />
              <div className="relative z-10 flex items-start justify-between gap-3 flex-wrap">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2 text-xs text-[#B4ADA1]">
                    <span>
                      {activeCircle.kind === 'family'
                        ? 'Family Circle'
                        : activeCircle.kind === 'friends'
                          ? 'Friends Circle'
                          : 'Global Open Table'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" /> {activeCircle.members.length} here
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#F5F2EC] mt-0.5">
                    {activeCircle.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#B4ADA1] mt-1 leading-relaxed line-clamp-2">
                    {activeCircle.prompt || activeCircle.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowGames((g) => !g)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-full text-xs font-medium border active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer ${
                      showGames
                        ? 'bg-[#F5F2EC] border-[#F5F2EC] text-[#0C0C0E]'
                        : 'bg-white/[0.06] border-white/15 text-[#F5F2EC] hover:bg-white/[0.12]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" /> Play game
                  </button>
                  <button
                    type="button"
                    onClick={() => copyInvite(activeCircle.inviteCode)}
                    className="px-3.5 py-2 min-h-[40px] rounded-full text-xs font-mono text-[#F5F2EC] bg-white/[0.06] border border-white/15 hover:bg-white/[0.12] active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode === activeCircle.inviteCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#E8A054]" /> Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" /> {activeCircle.inviteCode}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendPulse(activeCircle.id)}
                    className="px-4 py-2 min-h-[40px] rounded-full text-xs font-medium bg-[#E8A054] text-[#0C0C0E] hover:opacity-90 active:scale-[0.97] transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <BellRing className="w-3.5 h-3.5" /> Pulse
                  </button>
                </div>
              </div>

              {/* Collapsible Group Game Host bar */}
              {showGames && (
                <div className="relative z-10 mt-4 pt-3.5 border-t border-white/10 flex items-center gap-2 flex-wrap animate-plaus-in">
                  <span className="text-[11px] text-[#B4ADA1] mr-1">Drop a round:</span>
                  {GAME_OPTIONS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      disabled={hostingGame !== null}
                      onClick={() => handleHostGame(g.id)}
                      className="px-3 py-1.5 min-h-[34px] rounded-full text-xs bg-[#141418]/90 border border-white/15 text-[#F5F2EC] hover:border-[#E8A054]/60 active:scale-[0.96] transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {hostingGame === g.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      {g.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => copyInvite(activeCircle.inviteCode)}
                    aria-label="Copy room invite link"
                    className="ml-auto text-[11px] text-[#9E978B] hover:text-[#F5F2EC] flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Share link
                  </button>
                </div>
              )}
            </div>

            {/* Message stream */}
            <div className="flex-1 overflow-y-auto plaus-scroll p-4 sm:p-6 space-y-4">
              {activeCircle.messages.map((msg) => {
                const isSelf = msg.author === (userName || 'You');
                const timeLabel = new Intl.DateTimeFormat([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(new Date(msg.timestamp));

                if (msg.kind === 'pulse') {
                  return (
                    <div
                      key={msg.id}
                      className="py-2 text-center text-xs text-[#E8A054] animate-plaus-in"
                    >
                      {msg.author} sent a quiet warmth pulse · {timeLabel}
                    </div>
                  );
                }

                if (msg.kind === 'game') {
                  const revealed = revealedIds[msg.id];
                  const kindName =
                    GAME_OPTIONS.find((g) => g.id === msg.gameKind)?.label || 'Group Game';
                  return (
                    <div
                      key={msg.id}
                      className="max-w-lg mx-auto p-4 sm:p-5 rounded-2xl bg-[#16161C] border border-[#E8A054]/30 space-y-2.5 animate-plaus-in"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#E8A054] font-medium flex items-center gap-1.5">
                          <Gamepad2 className="w-3.5 h-3.5" /> {kindName}
                        </span>
                        <span className="text-[#7C766C]">{timeLabel}</span>
                      </div>
                      <p className="font-display text-base sm:text-lg text-[#F5F2EC] leading-snug">
                        {msg.text}
                      </p>
                      {msg.gameAnswer && (
                        <div>
                          {revealed ? (
                            <p className="text-xs text-[#E8A054] pt-2 border-t border-white/[0.08]">
                              {msg.gameAnswer}
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedIds((prev) => ({ ...prev, [msg.id]: true }))
                              }
                              className="px-3 py-1.5 rounded-full text-xs bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#F5F2EC] cursor-pointer transition-all"
                            >
                              Reveal answer
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                if (msg.kind === 'postcard' && msg.hasAudio) {
                  const isPlaying = playingMsgId === msg.id;
                  const audioUrl = `/api/circles/${activeCircle.id}/postcards/${msg.id}/audio`;
                  return (
                    <div
                      key={msg.id}
                      className={`max-w-sm animate-plaus-in ${isSelf ? 'ml-auto' : ''}`}
                    >
                      <p className={`text-[11px] text-[#7C766C] mb-1 ${isSelf ? 'text-right' : ''}`}>
                        {msg.author} · Voice postcard · {timeLabel}
                      </p>
                      <div className="p-3.5 rounded-2xl bg-[#16161C] border border-[#E8A054]/25 space-y-2.5">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => togglePlayPostcard(activeCircle.id, msg)}
                            aria-label={isPlaying ? 'Pause voice postcard' : 'Play voice postcard'}
                            className="w-10 h-10 rounded-full bg-[#E8A054] text-[#0C0C0E] flex items-center justify-center shrink-0 hover:opacity-90 active:scale-[0.94] transition-all cursor-pointer"
                          >
                            {isPlaying ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-[#F5F2EC] truncate">
                              {msg.text}
                            </p>
                            <p className="text-[11px] text-[#9E978B] font-mono tabular-nums mt-0.5">
                              {msg.durationSec || 5}s
                              {msg.reminderTime ? ` · Suggested for ${msg.reminderTime}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSchedulePostcardReminder(
                              `Voice postcard from ${msg.author}`,
                              audioUrl,
                              msg.reminderTime || '09:00'
                            )
                          }
                          className="w-full py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] text-[11px] text-[#B4ADA1] hover:text-[#F5F2EC] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Clock className="w-3 h-3 text-[#E8A054]" />
                          Schedule for {msg.reminderTime || '09:00'} in Day Rhythm
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`max-w-lg animate-plaus-in ${isSelf ? 'ml-auto text-right' : ''}`}
                  >
                    <p className="text-[11px] text-[#7C766C] mb-1">
                      {msg.author} · {timeLabel}
                    </p>
                    <div
                      className={`inline-block px-4 py-3 rounded-2xl text-sm leading-relaxed text-left ${
                        isSelf
                          ? 'bg-[#E8A054]/18 text-[#F5F2EC] border border-[#E8A054]/30'
                          : 'bg-[#141418] text-[#F5F2EC] border border-white/[0.08]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Voice Postcard preview tray before sending */}
            {postcardBlob && (
              <div className="px-4 sm:px-5 py-3 border-t border-[#E8A054]/25 bg-[#16161C] flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0 animate-plaus-in">
                <span className="text-xs text-[#E8A054] font-mono shrink-0">
                  Postcard · {postcardDuration}s
                </span>
                <input
                  type="text"
                  value={postcardCaption}
                  onChange={(e) => setPostcardCaption(e.target.value)}
                  placeholder="Add a short caption (e.g. Good luck today!)"
                  className="flex-1 min-h-[38px] px-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs text-[#F5F2EC]"
                />
                <input
                  type="time"
                  value={postcardTime}
                  onChange={(e) => setPostcardTime(e.target.value)}
                  aria-label="Optional reminder time"
                  className="min-h-[38px] px-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-mono text-[#F5F2EC]"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPostcardBlob(null)}
                    aria-label="Discard recording"
                    className="min-w-[38px] min-h-[38px] rounded-full bg-white/[0.06] text-[#B4ADA1] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={sendingPostcard}
                    onClick={sendPostcard}
                    className="px-4 min-h-[38px] rounded-full bg-[#E8A054] text-[#0C0C0E] text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {sendingPostcard && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Send
                  </button>
                </div>
              </div>
            )}

            {/* Compose bar with Voice Postcard recorder */}
            <form
              onSubmit={handleSubmit}
              className="p-3.5 sm:p-5 border-t border-white/[0.08] bg-[#0C0C0E] flex items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={recording ? stopPostcardRecording : startPostcardRecording}
                aria-label={recording ? 'Stop recording voice postcard' : 'Record voice postcard'}
                className={`min-w-[46px] min-h-[46px] rounded-full flex items-center justify-center shrink-0 transition-all active:scale-[0.94] cursor-pointer border ${
                  recording
                    ? 'bg-[#D96B52] border-[#D96B52] text-[#0C0C0E] px-3 gap-1.5 w-auto'
                    : 'bg-white/[0.06] border-white/12 text-[#E8A054] hover:bg-white/[0.12]'
                }`}
              >
                {recording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span className="text-xs font-mono">{recordSec}s</span>
                  </>
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  activeCircle.kind === 'open'
                    ? 'Leave one honest sentence for the table…'
                    : `Write or tap mic for a voice postcard…`
                }
                className="flex-1 min-h-[46px] px-4 rounded-full bg-[#141418] border border-white/10 text-sm text-[#F5F2EC] placeholder:text-[#7C766C] focus:outline-none focus:border-[#E8A054]/60"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="min-w-[46px] min-h-[46px] rounded-full bg-[#F5F2EC] text-[#0C0C0E] flex items-center justify-center hover:opacity-90 active:scale-[0.95] transition-all disabled:opacity-35 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
