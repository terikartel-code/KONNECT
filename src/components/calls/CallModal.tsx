import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { Avatar } from '../common/Avatar';
import { VerifiedBadge } from '../common/VerifiedBadge';

const CALL_REACTIONS = ['🔥', '❤️', '😂', '👏'];

export const CallModal: React.FC = () => {
  const {
    state,
    currentUser,
    activeCall,
    acceptCall,
    endCall,
    sendMessage,
  } = useHallPass();

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(activeCall?.callType === 'video');
  const [speakerOn, setSpeakerOn] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mediaStatus, setMediaStatus] = useState<'idle' | 'active' | 'fallback'>('idle');
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [quickMsg, setQuickMsg] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setCamOn(activeCall?.callType === 'video');
    setMicOn(true);
    setElapsedSec(0);
  }, [activeCall?.id]);

  // Simulate outgoing call auto-connect after 2.2s
  useEffect(() => {
    if (!activeCall || activeCall.direction !== 'outgoing' || activeCall.status !== 'ringing') {
      return;
    }
    const timer = setTimeout(() => {
      acceptCall();
    }, 2200);
    return () => clearTimeout(timer);
  }, [activeCall?.id, activeCall?.direction, activeCall?.status]);

  // Call duration timer
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'connected') return;
    const interval = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeCall?.id, activeCall?.status]);

  // Real camera/mic stream when connected
  useEffect(() => {
    let cancelled = false;

    const stopStream = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    if (!activeCall || activeCall.status !== 'connected' || (!micOn && !camOn)) {
      stopStream();
      setMediaStatus('idle');
      return;
    }

    const startMedia = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setMediaStatus('fallback');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: micOn,
          video: camOn,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        stopStream();
        streamRef.current = stream;
        if (videoRef.current && camOn) {
          videoRef.current.srcObject = stream;
        }
        setMediaStatus('active');
      } catch {
        if (!cancelled) {
          setMediaStatus('fallback');
        }
      }
    };

    void startMedia();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [activeCall?.id, activeCall?.status, micOn, camOn]);

  if (!activeCall || !currentUser) return null;

  const peers = activeCall.peerUserIds
    .map((id) => state.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));
  const primaryPeer = peers[0];
  const isGroupCall = peers.length > 1;

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  const triggerEmoji = (emoji: string) => {
    setFloatingEmoji(emoji);
    setTimeout(() => setFloatingEmoji(null), 1100);
  };

  const handleSendInCallMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMsg.trim() || !activeCall.chatId) return;
    sendMessage(activeCall.chatId, quickMsg);
    setQuickMsg('');
  };

  return (
    <div className="fixed inset-0 z-[70] bg-zinc-950/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4">
      <div className="relative w-full h-full sm:h-[84vh] sm:max-w-lg sm:rounded-3xl bg-zinc-900 border border-zinc-800 overflow-hidden flex flex-col justify-between text-white shadow-2xl">
        {/* Top Call Header */}
        <div className="relative z-10 p-5 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
          <div>
            <div className="text-xs font-medium text-zinc-300">
              {activeCall.callType === 'video' ? 'KONNECT Video Call' : 'KONNECT Audio Call'}
            </div>
            <div className="font-display font-bold text-lg flex items-center gap-1.5 mt-0.5">
              <span>
                {isGroupCall
                  ? `${peers.length} Classmates`
                  : primaryPeer?.fullName || 'Campus Call'}
              </span>
              {!isGroupCall && primaryPeer?.isVerified && <VerifiedBadge size="sm" />}
            </div>
          </div>

          <div className="text-right">
            {activeCall.status === 'connected' ? (
              <div className="font-mono-num text-sm font-semibold text-emerald-400">
                {mins}:{secs}
              </div>
            ) : (
              <div className="text-xs text-amber-300 font-medium">
                {activeCall.direction === 'incoming' ? 'Incoming call...' : 'Ringing...'}
              </div>
            )}
            <div className="text-[11px] text-zinc-400 mt-0.5">
              {mediaStatus === 'active'
                ? 'Live device mic/cam active'
                : activeCall.status === 'connected'
                  ? 'Encrypted campus relay'
                  : 'Waiting for response'}
            </div>
          </div>
        </div>

        {/* Center Video / Avatar Stage */}
        <div className="relative flex-1 flex flex-col items-center justify-center p-6 overflow-hidden">
          {/* Peer Stage */}
          <div className="flex flex-col items-center text-center gap-4">
            <div className="relative">
              <div
                className={`rounded-full p-1 ${
                  activeCall.status === 'ringing' ? 'story-ring animate-pulse' : ''
                }`}
              >
                <Avatar user={primaryPeer} size="xl" />
              </div>
            </div>

            <div>
              <div className="font-display font-bold text-xl">
                {isGroupCall
                  ? peers.map((p) => p.fullName.split(' ')[0]).join(', ')
                  : `@${primaryPeer?.username}`}
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                {activeCall.status === 'connected'
                  ? camOn
                    ? 'Video connected'
                    : 'Audio connected'
                  : activeCall.direction === 'incoming'
                    ? 'Inviting you to join on KONNECT'
                    : 'Calling classmate...'}
              </div>
            </div>

            {/* Audio Waveform Visualizer */}
            {activeCall.status === 'connected' && (
              <div className="flex items-center gap-1.5 h-8 mt-2">
                {[5, 11, 18, 9, 22, 14, 8, 19, 12, 6].map((h, i) => (
                  <span
                    key={i}
                    style={{
                      height: micOn && speakerOn ? `${h}px` : '4px',
                    }}
                    className="w-1 rounded-full bg-rose-500/80 transition-all duration-300"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Self-View Video PIP */}
          {activeCall.status === 'connected' && camOn && (
            <div className="absolute bottom-4 right-4 w-28 h-40 rounded-2xl overflow-hidden border border-zinc-700 bg-zinc-800 shadow-xl flex items-center justify-center">
              {mediaStatus === 'active' ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 p-2 text-center">
                  <Avatar user={currentUser} size="sm" />
                  <span className="text-[10px] text-zinc-400">You (Camera ready)</span>
                </div>
              )}
            </div>
          )}

          {/* Floating Call Emoji Burst */}
          {floatingEmoji && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-6xl animate-heart-burst">{floatingEmoji}</span>
            </div>
          )}
        </div>

        {/* In-Call Quick Chat Drawer */}
        {chatDrawerOpen && activeCall.chatId && (
          <div className="mx-4 mb-2 rounded-2xl bg-zinc-950/90 border border-zinc-800 p-3 space-y-2">
            <div className="text-xs font-semibold text-zinc-400">In-Call Chat</div>
            <form onSubmit={handleSendInCallMsg} className="flex items-center gap-2">
              <input
                type="text"
                value={quickMsg}
                onChange={(e) => setQuickMsg(e.target.value)}
                placeholder="Send a quick note to the chat..."
                className="flex-1 h-9 px-3 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none"
              />
              <button
                type="submit"
                className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* Bottom Controls */}
        <div className="p-5 bg-zinc-950/90 border-t border-zinc-800 space-y-4">
          {activeCall.status === 'connected' && (
            <div className="flex items-center justify-center gap-3">
              {CALL_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => triggerEmoji(emoji)}
                  className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-base transition-transform active:scale-125 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {activeCall.direction === 'incoming' && activeCall.status === 'ringing' ? (
            <div className="flex items-center justify-center gap-8">
              <button
                type="button"
                onClick={() => endCall('declined')}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <span className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center">
                  <PhoneOff className="w-6 h-6" />
                </span>
                <span className="text-xs text-zinc-300">Decline</span>
              </button>

              <button
                type="button"
                onClick={acceptCall}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <span className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center">
                  <Phone className="w-6 h-6" />
                </span>
                <span className="text-xs text-zinc-300">Accept</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setMicOn((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  micOn ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-white text-zinc-950'
                }`}
                aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
              >
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setCamOn((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  camOn ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-white text-zinc-950'
                }`}
                aria-label={camOn ? 'Turn off camera' : 'Turn on camera'}
              >
                {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setSpeakerOn((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  speakerOn ? 'bg-zinc-800 hover:bg-zinc-700' : 'bg-white text-zinc-950'
                }`}
                aria-label={speakerOn ? 'Mute speaker' : 'Enable speaker'}
              >
                {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              {activeCall.chatId && (
                <button
                  type="button"
                  onClick={() => setChatDrawerOpen((v) => !v)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    chatDrawerOpen ? 'bg-rose-600' : 'bg-zinc-800 hover:bg-zinc-700'
                  }`}
                  aria-label="In-call chat"
                >
                  <MessageSquare className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => endCall()}
                className="w-14 h-12 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center cursor-pointer"
                aria-label="End call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
