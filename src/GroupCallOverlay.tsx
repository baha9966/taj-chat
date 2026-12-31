import {
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  PhoneOff,
  ShieldAlert,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { CallMediaType, CallSignalEvent, GroupCallState, UserPublic } from '../types';
import { getRtcConfiguration } from '../webrtc/iceConfig';
import { Avatar } from './Avatar';

export interface ActiveGroupCallSession {
  chatId: string;
  chatTitle: string;
  mediaType: CallMediaType;
  participants: UserPublic[];
}

interface GroupCallOverlayProps {
  session: ActiveGroupCallSession | null;
  groupCallState?: GroupCallState | null;
  currentUserId: string;
  t: TranslationDict;
  sendWsMessage: (type: string, payload: unknown) => boolean;
  registerGroupSignalHandler: (handler: ((ev: CallSignalEvent) => void) | null) => void;
  onClose: () => void;
}

function PeerTile({
  user,
  stream,
  isSelf,
  isMirrored,
  isWaiting,
  t,
}: {
  user: UserPublic;
  stream: MediaStream | null;
  isSelf?: boolean;
  isMirrored?: boolean;
  isWaiting?: boolean;
  t: TranslationDict;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [, setTrackRev] = useState(0);
  const [videoFramesReady, setVideoFramesReady] = useState(false);

  useEffect(() => {
    if (!stream) {
      setVideoFramesReady(false);
      return;
    }
    const bump = () => setTrackRev((n) => n + 1);
    const tracks = stream.getVideoTracks();
    tracks.forEach((tr) => {
      tr.addEventListener('unmute', bump);
      tr.addEventListener('mute', bump);
      tr.addEventListener('ended', bump);
    });
    return () => {
      tracks.forEach((tr) => {
        tr.removeEventListener('unmute', bump);
        tr.removeEventListener('mute', bump);
        tr.removeEventListener('ended', bump);
      });
    };
  }, [stream]);

  const hasVideo = Boolean(
    stream &&
      stream
        .getVideoTracks()
        .some((tr) => tr.readyState === 'live' && tr.enabled && (isSelf ? true : !tr.muted)),
  );

  useEffect(() => {
    if (!hasVideo) {
      setVideoFramesReady(false);
    }
  }, [hasVideo]);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid && stream && hasVideo) {
      if (vid.srcObject !== stream) {
        vid.srcObject = stream;
      }
      if (vid.readyState >= 2 && vid.videoWidth > 0) {
        setVideoFramesReady(true);
      }
      vid.play().catch(() => {});
    }
    if (!isSelf && audioRef.current && stream) {
      if (audioRef.current.srcObject !== stream) {
        audioRef.current.srcObject = stream;
      }
      audioRef.current.play().catch(() => {});
    }
  }, [stream, hasVideo, isSelf]);

  return (
    <div
      className={`relative rounded-3xl overflow-hidden flex items-center justify-center aspect-[4/3] sm:aspect-video min-h-[180px] sm:min-h-[220px] border ${
        isWaiting
          ? 'bg-[#12101B]/80 border-white/8 border-dashed'
          : 'bg-[#161322] border-white/12 shadow-lg'
      }`}
    >
      {!isSelf && <audio ref={audioRef} autoPlay playsInline />}

      {stream && hasVideo && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedData={(e) => {
            if (e.currentTarget.videoWidth > 0) {
              setVideoFramesReady(true);
            }
          }}
          onPlaying={(e) => {
            if (e.currentTarget.videoWidth > 0) {
              setVideoFramesReady(true);
            }
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
            videoFramesReady ? 'opacity-100' : 'opacity-0'
          } ${isMirrored ? '-scale-x-100' : ''}`}
        />
      )}

      {(!stream || !hasVideo || !videoFramesReady) && (
        <div className="relative z-10 flex flex-col items-center gap-2.5 p-4 text-center">
          <div className="relative">
            {isWaiting && (
              <div className="absolute -inset-2 rounded-full bg-teal-500/20 animate-ping" />
            )}
            <div className={isWaiting ? 'opacity-75' : ''}>
              <Avatar
                name={user.displayName}
                imageUrl={user.avatarUrl}
                color={user.avatarColor}
                size="lg"
              />
            </div>
          </div>
          <span className="text-xs text-white/65">
            {isWaiting ? t.callingStatus : isSelf ? t.online : ''}
          </span>
        </div>
      )}

      <div className="relative z-10 mt-auto w-full p-2.5 pt-8 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-center justify-between self-end pointer-events-none">
        <span className="px-2.5 py-1 rounded-xl bg-black/55 backdrop-blur-sm text-xs font-semibold text-white truncate max-w-[85%]">
          {user.displayName}
        </span>
      </div>
    </div>
  );
}

export function GroupCallOverlay({
  session,
  groupCallState,
  currentUserId,
  t,
  sendWsMessage,
  registerGroupSignalHandler,
  onClose,
}: GroupCallOverlayProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [activePeerIds, setActivePeerIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState<'denied' | 'https' | null>(null);
  const [retrySeq, setRetrySeq] = useState(0);

  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Sync active peers immediately when server groupCallState prop updates
  useEffect(() => {
    if (!session || !groupCallState || groupCallState.chatId !== session.chatId) return;
    if (!groupCallState.active) return;
    const remoteIds = groupCallState.participantIds.filter((id) => id !== currentUserId);
    setActivePeerIds(remoteIds);
  }, [session?.chatId, groupCallState, currentUserId]);

  const cleanupAll = useCallback(() => {
    for (const [, pc] of peersRef.current) {
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.close();
      } catch {
        // Ignore
      }
    }
    peersRef.current.clear();
    pendingIceRef.current.clear();

    if (screenTrackRef.current) {
      try {
        screenTrackRef.current.stop();
      } catch {
        // Ignore
      }
      screenTrackRef.current = null;
    }
    if (cameraTrackRef.current) {
      try {
        cameraTrackRef.current.stop();
      } catch {
        // Ignore
      }
      cameraTrackRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStreams({});
    setActivePeerIds([]);
    setIsScreenSharing(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setPermissionBlocked(null);
  }, []);

  const createPeerForUser = useCallback(
    async (chatId: string, peerId: string): Promise<RTCPeerConnection> => {
      const existing = peersRef.current.get(peerId);
      if (
        existing &&
        existing.signalingState !== 'closed' &&
        existing.connectionState !== 'closed' &&
        existing.connectionState !== 'failed'
      ) {
        return existing;
      }
      if (existing) {
        try {
          existing.onicecandidate = null;
          existing.ontrack = null;
          existing.close();
        } catch {
          // Ignore
        }
        peersRef.current.delete(peerId);
      }

      const rtcConfig = await getRtcConfiguration();
      const pc = new RTCPeerConnection(rtcConfig);
      peersRef.current.set(peerId, pc);

      const stream = localStreamRef.current;
      const hasLocalAudio = Boolean(stream && stream.getAudioTracks().length > 0);
      const hasLocalVideo = Boolean(stream && stream.getVideoTracks().length > 0);

      if (stream) {
        for (const tr of stream.getTracks()) {
          pc.addTrack(tr, stream);
        }
      }
      if (!hasLocalAudio) {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
      if (!hasLocalVideo && sessionRef.current?.mediaType === 'video') {
        pc.addTransceiver('video', { direction: 'recvonly' });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendWsMessage('group-call:signal', {
            chatId,
            targetUserId: peerId,
            kind: 'ice',
            data: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        setActivePeerIds((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]));
        setRemoteStreams((prev) => {
          const current = prev[peerId] ? new MediaStream(prev[peerId].getTracks()) : new MediaStream();
          if (ev.streams && ev.streams[0]) {
            ev.streams[0].getTracks().forEach((tr) => {
              if (!current.getTracks().some((e) => e.id === tr.id)) {
                current.addTrack(tr);
              }
            });
          } else if (ev.track && !current.getTracks().some((e) => e.id === ev.track.id)) {
            current.addTrack(ev.track);
          }
          return { ...prev, [peerId]: current };
        });
      };

      return pc;
    },
    [sendWsMessage],
  );

  useEffect(() => {
    if (!session) {
      cleanupAll();
      return;
    }

    let cancelled = false;
    async function acquireMedia(wantVideo: boolean): Promise<MediaStream | null> {
      if (!navigator.mediaDevices?.getUserMedia) {
        return null;
      }
      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      };
      if (wantVideo) {
        try {
          return await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
            video: { facingMode: { ideal: 'user' }, width: { ideal: 960 }, height: { ideal: 540 } },
          });
        } catch (err) {
          const name = err instanceof Error ? err.name : '';
          // If camera is unavailable, busy on this device, or constraints fail, fall back to audio-only
          if (
            name === 'NotFoundError' ||
            name === 'NotReadableError' ||
            name === 'OverconstrainedError' ||
            name === 'AbortError'
          ) {
            try {
              return await navigator.mediaDevices.getUserMedia({
                audio: audioConstraints,
                video: false,
              });
            } catch {
              return null;
            }
          }
          throw err;
        }
      }
      return await navigator.mediaDevices.getUserMedia({
        audio: audioConstraints,
        video: false,
      });
    }

    async function joinRoom() {
      if (!session) return;
      try {
        const stream = await acquireMedia(session.mediaType === 'video');
        if (cancelled) {
          stream?.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (!stream) {
          setPermissionBlocked(window.isSecureContext ? 'denied' : 'https');
          return;
        }
        const vidTrack = stream.getVideoTracks()[0] || null;
        cameraTrackRef.current = vidTrack;
        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsCameraOff(!vidTrack);
        setPermissionBlocked(null);
        sendWsMessage('group-call:join', {
          chatId: session.chatId,
          mediaType: session.mediaType,
        });
      } catch {
        if (!cancelled) {
          setPermissionBlocked(window.isSecureContext ? 'denied' : 'https');
        }
      }
    }

    void joinRoom();

    return () => {
      cancelled = true;
      sendWsMessage('group-call:leave', { chatId: session.chatId });
      cleanupAll();
    };
  }, [session?.chatId, retrySeq, cleanupAll, sendWsMessage]);

  useEffect(() => {
    registerGroupSignalHandler(async (ev) => {
      const current = sessionRef.current;
      if (!current) return;

      if (ev.type === 'group-call:state' && ev.payload.chatId === current.chatId) {
        setActivePeerIds(ev.payload.participantIds.filter((id) => id !== currentUserId));
      } else if (ev.type === 'group-call:peer-joined' && ev.payload.chatId === current.chatId) {
        const peerId = ev.payload.userId;
        if (peerId === currentUserId) return;
        setActivePeerIds((prev) => (prev.includes(peerId) ? prev : [...prev, peerId]));
        const pc = await createPeerForUser(current.chatId, peerId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendWsMessage('group-call:signal', {
          chatId: current.chatId,
          targetUserId: peerId,
          kind: 'offer',
          data: offer,
        });
      } else if (ev.type === 'group-call:peer-left' && ev.payload.chatId === current.chatId) {
        const peerId = ev.payload.userId;
        const pc = peersRef.current.get(peerId);
        if (pc) {
          try {
            pc.onicecandidate = null;
            pc.ontrack = null;
            pc.close();
          } catch {
            // Ignore
          }
          peersRef.current.delete(peerId);
        }
        pendingIceRef.current.delete(peerId);
        setRemoteStreams((prev) => {
          const next = { ...prev };
          delete next[peerId];
          return next;
        });
        setActivePeerIds((prev) => prev.filter((id) => id !== peerId));
      } else if (ev.type === 'group-call:signal' && ev.payload.chatId === current.chatId) {
        const { fromUserId, kind, data } = ev.payload;
        if (fromUserId === currentUserId) return;
        setActivePeerIds((prev) => (prev.includes(fromUserId) ? prev : [...prev, fromUserId]));
        const pc = await createPeerForUser(current.chatId, fromUserId);
        if (kind === 'offer') {
          if (pc.signalingState !== 'stable') {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          await pc.setRemoteDescription(new RTCSessionDescription(data as RTCSessionDescriptionInit));
          const queued = pendingIceRef.current.get(fromUserId) || [];
          pendingIceRef.current.delete(fromUserId);
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendWsMessage('group-call:signal', {
            chatId: current.chatId,
            targetUserId: fromUserId,
            kind: 'answer',
            data: answer,
          });
        } else if (kind === 'answer') {
          await pc.setRemoteDescription(new RTCSessionDescription(data as RTCSessionDescriptionInit));
          const queued = pendingIceRef.current.get(fromUserId) || [];
          pendingIceRef.current.delete(fromUserId);
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
        } else if (kind === 'ice') {
          const cand = data as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          } else {
            const list = pendingIceRef.current.get(fromUserId) || [];
            list.push(cand);
            pendingIceRef.current.set(fromUserId, list);
          }
        }
      }
    });
    return () => registerGroupSignalHandler(null);
  }, [createPeerForUser, currentUserId, registerGroupSignalHandler, sendWsMessage]);

  async function replaceVideoTrackForAllPeers(nextTrack: MediaStreamTrack | null) {
    for (const [peerId, pc] of peersRef.current) {
      const sender =
        pc.getSenders().find((s) => s.track?.kind === 'video') ||
        pc.getTransceivers().find((tr) => tr.receiver.track?.kind === 'video')?.sender;
      if (sender) {
        await sender.replaceTrack(nextTrack).catch(() => {});
      } else if (nextTrack && localStreamRef.current && sessionRef.current) {
        pc.addTrack(nextTrack, localStreamRef.current);
        const offer = await pc.createOffer().catch(() => null);
        if (offer) {
          await pc.setLocalDescription(offer).catch(() => {});
          sendWsMessage('group-call:signal', {
            chatId: sessionRef.current.chatId,
            targetUserId: peerId,
            kind: 'offer',
            data: offer,
          });
        }
      }
    }
  }

  async function stopScreenShare() {
    if (screenTrackRef.current) {
      try {
        screenTrackRef.current.stop();
      } catch {
        // Ignore
      }
      screenTrackRef.current = null;
    }
    setIsScreenSharing(false);
    const camTrack = cameraTrackRef.current;
    await replaceVideoTrackForAllPeers(camTrack && camTrack.readyState === 'live' ? camTrack : null);
    const audioTracks = localStreamRef.current?.getAudioTracks() || [];
    const nextStream = new MediaStream([
      ...audioTracks,
      ...(camTrack && camTrack.readyState === 'live' ? [camTrack] : []),
    ]);
    localStreamRef.current = nextStream;
    setLocalStream(nextStream);
  }

  async function handleToggleScreenShare() {
    if (isScreenSharing) {
      await stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) return;
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;
      screenTrackRef.current = screenTrack;
      screenTrack.onended = () => {
        void stopScreenShare();
      };
      setIsScreenSharing(true);
      await replaceVideoTrackForAllPeers(screenTrack);
      const audioTracks = localStreamRef.current?.getAudioTracks() || [];
      const nextStream = new MediaStream([...audioTracks, screenTrack]);
      localStreamRef.current = nextStream;
      setLocalStream(nextStream);
    } catch {
      // User cancelled screen picker
    }
  }

  function handleToggleMic() {
    const next = !isMuted;
    setIsMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = !next;
    });
  }

  function handleToggleCamera() {
    const next = !isCameraOff;
    setIsCameraOff(next);
    if (cameraTrackRef.current) {
      cameraTrackRef.current.enabled = !next;
    }
  }

  if (!session) return null;

  if (permissionBlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0B0A10]/95 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-[#14121D] border border-white/10 p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <button
              type="button"
              onClick={() => {
                cleanupAll();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white cursor-pointer"
              aria-label={t.closeButton}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 className="text-lg font-bold text-white">{t.callPermissionTitle}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            {session.mediaType === 'video' ? t.callPermissionBodyCamMic : t.callPermissionBodyMic}
          </p>

          {permissionBlocked === 'https' && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200 leading-relaxed">
              {t.callPermissionHttpsHint}
            </div>
          )}

          <div className="rounded-2xl bg-[#0B0A10] border border-white/8 p-4 text-xs text-slate-300 leading-relaxed">
            {t.callPermissionSteps}
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                cleanupAll();
                onClose();
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.closeButton}
            </button>
            <button
              type="button"
              onClick={() => {
                setPermissionBlocked(null);
                setRetrySeq((n) => n + 1);
              }}
              className="flex-1 min-h-[46px] rounded-xl bg-teal-600 hover:bg-teal-500 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.tryAgainButton}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selfUser =
    session.participants.find((p) => p.id === currentUserId) || {
      id: currentUserId,
      username: 'me',
      displayName: 'You',
      bio: '',
      avatarUrl: '',
      avatarColor: '#0F766E',
      createdAt: '',
      lastSeenAt: '',
    };

  const remoteParticipants = activePeerIds.map(
    (pid) =>
      session.participants.find((p) => p.id === pid) || {
        id: pid,
        username: 'user',
        displayName: 'Member',
        bio: '',
        avatarUrl: '',
        avatarColor: '#0369A1',
        createdAt: '',
        lastSeenAt: '',
      },
  );

  const activeIdSet = new Set([currentUserId, ...activePeerIds]);
  const waitingParticipants = session.participants.filter((p) => !activeIdSet.has(p.id));
  const showWaitingInGrid = waitingParticipants.length > 0 && 1 + remoteParticipants.length + waitingParticipants.length <= 12;
  const totalGridTiles =
    1 + remoteParticipants.length + (showWaitingInGrid ? waitingParticipants.length : 0);

  return (
    <div className="fixed inset-0 z-50 bg-[#090D10] text-white flex flex-col justify-between overflow-hidden select-none">
      {/* Header */}
      <div className="px-4 py-4 bg-black/50 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl tc-gradient-bg flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">{session.chatTitle}</h2>
            <p className="text-xs text-emerald-300">
              {t.groupCallTitle} · {1 + remoteParticipants.length} {t.groupCallParticipantsCount}
            </p>
          </div>
        </div>
      </div>

      {/* Participant Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div
          className={`max-w-5xl mx-auto grid gap-3 ${
            totalGridTiles <= 1
              ? 'grid-cols-1 max-w-md'
              : totalGridTiles === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          <PeerTile
            user={selfUser}
            stream={localStream}
            isSelf
            isMirrored={!isScreenSharing}
            t={t}
          />
          {remoteParticipants.map((peer) => (
            <PeerTile
              key={peer.id}
              user={peer}
              stream={remoteStreams[peer.id] || null}
              t={t}
            />
          ))}
          {showWaitingInGrid &&
            waitingParticipants.map((peer) => (
              <PeerTile
                key={`waiting-${peer.id}`}
                user={peer}
                stream={null}
                isWaiting
                t={t}
              />
            ))}
        </div>

        {!showWaitingInGrid && waitingParticipants.length > 0 && (
          <div className="max-w-5xl mx-auto mt-4 flex flex-wrap items-center justify-center gap-2">
            {waitingParticipants.slice(0, 8).map((peer) => (
              <div
                key={`chip-${peer.id}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/6 border border-white/10 text-xs text-white/75"
              >
                <Avatar
                  name={peer.displayName}
                  imageUrl={peer.avatarUrl}
                  color={peer.avatarColor}
                  size="sm"
                />
                <span className="truncate max-w-[120px]">{peer.displayName}</span>
                <span className="text-[10px] text-teal-300">{t.callingStatus}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="px-4 py-5 bg-black/70 border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleToggleMic}
          className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex items-center justify-center cursor-pointer ${
            isMuted ? 'bg-white text-[#0B0A10]' : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
          }`}
          aria-label={isMuted ? t.unmuteMic : t.muteMic}
          title={isMuted ? t.unmuteMic : t.muteMic}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {cameraTrackRef.current && (
          <button
            type="button"
            onClick={handleToggleCamera}
            className={`min-w-[56px] min-h-[56px] px-3 rounded-2xl flex items-center justify-center cursor-pointer ${
              isCameraOff ? 'bg-white text-[#0B0A10]' : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
            }`}
            aria-label={isCameraOff ? t.enableCamera : t.disableCamera}
            title={isCameraOff ? t.enableCamera : t.disableCamera}
          >
            {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>
        )}

        {typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia) && (
          <button
            type="button"
            onClick={() => void handleToggleScreenShare()}
            className={`min-w-[56px] min-h-[56px] px-3.5 rounded-2xl flex items-center gap-2 text-xs font-semibold cursor-pointer ${
              isScreenSharing
                ? 'tc-gradient-bg text-white tc-shadow-glow'
                : 'bg-white/12 hover:bg-white/20 text-white border border-white/10'
            }`}
            aria-label={isScreenSharing ? t.stopScreenShareAction : t.shareScreenAction}
            title={isScreenSharing ? t.stopScreenShareAction : t.shareScreenAction}
          >
            {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <MonitorUp className="w-5 h-5" />}
            <span className="hidden sm:inline">
              {isScreenSharing ? t.stopScreenShareAction : t.shareScreenAction}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            sendWsMessage('group-call:leave', { chatId: session.chatId });
            cleanupAll();
            onClose();
          }}
          className="min-w-[64px] min-h-[56px] px-5 rounded-2xl bg-red-600 hover:bg-red-500 text-white flex items-center gap-2 font-semibold text-sm cursor-pointer"
        >
          <PhoneOff className="w-5 h-5" />
          <span>{t.groupCallLeaveButton}</span>
        </button>
      </div>
    </div>
  );
}
