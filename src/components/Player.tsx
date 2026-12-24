import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Capsule, ActiveTab, PerspectiveType, InteractivePoint } from '../types/echoform';
import { Play, Pause, ArrowLeft, Volume2, VolumeX, MapPin, Info, Loader2, Film, AlertCircle } from 'lucide-react';

interface PlayerProps {
  capsule: Capsule;
  setActiveTab: (tab: ActiveTab) => void;
}

const FALLBACK_VIDEO_URL = 'https://vjs.zencdn.net/v/oceans.mp4';

const PERSPECTIVE_TRANSFORM: Record<PerspectiveType, string> = {
  primary: 'scale(1) translate(0%, 0%)',
  secondary: 'scale(1.12) translate(-3%, -1%)',
  ambient: 'scale(1.04) translate(0%, 1%)',
  macro: 'scale(1.28) translate(2%, -2%)',
};

function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const Player: React.FC<PlayerProps> = ({ capsule, setActiveTab }) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activePerspective, setActivePerspective] = useState<PerspectiveType>('primary');
  const [isAudioMuted, setIsAudioMuted] = useState(true);
  const [needsAudioTap, setNeedsAudioTap] = useState(true);
  const [selectedPoint, setSelectedPoint] = useState<InteractivePoint | null>(null);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [usingFallbackVideo, setUsingFallbackVideo] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const currentScene = capsule.sceneSequence[currentSceneIndex] || capsule.sceneSequence[0];
  const activeAsset = useMemo(() => {
    return (
      capsule.mediaAssets.find(a => currentScene?.assetIds.includes(a.id)) ||
      capsule.mediaAssets[currentSceneIndex] ||
      capsule.mediaAssets[0]
    );
  }, [capsule.mediaAssets, currentScene, currentSceneIndex]);

  const environmentalAudio = capsule.audioTracks[0];

  // Resolve real video source — prefer stored Blob for offline user recordings
  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string>('');
  useEffect(() => {
    setVideoError(null);
    setUsingFallbackVideo(false);
    setIsBuffering(true);
    setCurrentTime(0);

    if (activeAsset?.blob instanceof Blob && activeAsset.blob.size > 0) {
      const objectUrl = URL.createObjectURL(activeAsset.blob);
      setResolvedVideoSrc(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }

    if (activeAsset?.url && !activeAsset.url.startsWith('blob:')) {
      setResolvedVideoSrc(activeAsset.url);
    } else if (activeAsset?.url) {
      // Stale blob URL without attached Blob — use verified fallback stream
      setResolvedVideoSrc(FALLBACK_VIDEO_URL);
      setUsingFallbackVideo(true);
    } else {
      setResolvedVideoSrc(FALLBACK_VIDEO_URL);
      setUsingFallbackVideo(true);
    }
  }, [activeAsset]);

  // Reset audio error state when audio source changes
  useEffect(() => {
    setAudioFailed(false);
  }, [environmentalAudio?.url]);

  // Subtle Web Audio fallback ONLY when remote audio track fails (e.g. offline)
  const startFallbackAmbience = () => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isAudioMuted || !isPlaying ? 0 : 0.12, ctx.currentTime);
      gain.connect(ctx.destination);
      gainNodeRef.current = gain;

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, ctx.currentTime);

      source.connect(filter);
      filter.connect(gain);
      source.start();
    } catch (err) {
      console.warn('Web Audio fallback unavailable:', err);
    }
  };

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      const shouldPlay = audioFailed && isPlaying && !isAudioMuted;
      gainNodeRef.current.gain.setValueAtTime(shouldPlay ? 0.12 : 0, audioCtxRef.current.currentTime);
    }
  }, [audioFailed, isPlaying, isAudioMuted]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Keep video element synced with play/pause and mute state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !resolvedVideoSrc) return;
    video.muted = isAudioMuted;
    if (isPlaying) {
      video.play().catch((err) => {
        console.warn('Video play deferred until interaction:', err);
      });
    } else {
      video.pause();
    }
  }, [isPlaying, isAudioMuted, resolvedVideoSrc]);

  // Keep environmental audio element synced with play/pause, mute, and volume
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !environmentalAudio || audioFailed) return;
    audio.volume = environmentalAudio.volume ?? 0.75;
    audio.muted = isAudioMuted;
    if (isPlaying && !isAudioMuted) {
      audio.play().catch((err) => {
        console.warn('Audio play deferred until interaction:', err);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, isAudioMuted, environmentalAudio, audioFailed]);

  const enableSoundAndPlay = () => {
    setNeedsAudioTap(false);
    setIsAudioMuted(false);
    setIsPlaying(true);
    if (videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
    }
    if (environmentalAudio && audioRef.current && !audioFailed) {
      audioRef.current.muted = false;
      audioRef.current.volume = environmentalAudio.volume ?? 0.75;
      audioRef.current.play().catch(() => {
        setAudioFailed(true);
        startFallbackAmbience();
      });
    } else if (audioFailed) {
      startFallbackAmbience();
    }
  };

  const togglePlayPause = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next && needsAudioTap) {
      enableSoundAndPlay();
    }
  };

  const toggleMute = () => {
    const nextMuted = !isAudioMuted;
    setIsAudioMuted(nextMuted);
    setNeedsAudioTap(false);
    if (!nextMuted) {
      if (videoRef.current) {
        videoRef.current.muted = false;
        videoRef.current.play().catch(() => {});
      }
      if (environmentalAudio && audioRef.current && !audioFailed) {
        audioRef.current.muted = false;
        audioRef.current.play().catch(() => {
          setAudioFailed(true);
          startFallbackAmbience();
        });
      } else if (audioFailed) {
        startFallbackAmbience();
      }
    }
  };

  const handleVideoError = () => {
    if (!usingFallbackVideo && resolvedVideoSrc !== FALLBACK_VIDEO_URL) {
      console.warn('Primary experience video failed to load, switching to fallback stream.');
      setUsingFallbackVideo(true);
      setResolvedVideoSrc(FALLBACK_VIDEO_URL);
      setVideoError(null);
      setIsBuffering(true);
    } else {
      setIsBuffering(false);
      setVideoError('Video unavailable offline. Showing experience cover frame.');
    }
  };

  const handleVideoEnded = () => {
    if (currentSceneIndex < capsule.sceneSequence.length - 1) {
      setCurrentSceneIndex((i) => i + 1);
      setCurrentTime(0);
    } else if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    video.currentTime = ratio * video.duration;
    setCurrentTime(video.currentTime);
  };

  const effectiveDuration = duration > 0 ? duration : (currentScene?.durationSec || 15);
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden">
      {/* Top Header Controls */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/90 via-black/50 to-transparent px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setActiveTab('home')}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer shrink-0"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">{capsule.title}</h1>
            <p className="text-xs text-zinc-300 flex items-center gap-2 truncate">
              <span>By {capsule.creatorName}</span>
              <span>•</span>
              <span className="text-cyan-400 truncate">{currentScene?.title || 'Experience Video'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleMute}
            className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer flex items-center gap-2"
          >
            {isAudioMuted ? <VolumeX className="w-4 h-4 text-amber-300" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            <span className="text-xs font-medium hidden sm:inline">{isAudioMuted ? 'Tap for Sound' : 'Sound On'}</span>
          </button>
          <button
            onClick={() => setShowInfoDrawer(!showInfoDrawer)}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer"
            aria-label="Experience details"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Real Video Viewport */}
      <div className="relative flex-1 bg-zinc-950 flex items-center justify-center overflow-hidden">
        {resolvedVideoSrc && !videoError ? (
          <video
            key={resolvedVideoSrc}
            ref={videoRef}
            src={resolvedVideoSrc}
            poster={capsule.thumbnail}
            autoPlay
            loop={capsule.sceneSequence.length <= 1}
            muted={isAudioMuted}
            playsInline
            preload="auto"
            onLoadStart={() => setIsBuffering(true)}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration);
              }
            }}
            onCanPlay={() => setIsBuffering(false)}
            onPlaying={() => setIsBuffering(false)}
            onWaiting={() => setIsBuffering(true)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onEnded={handleVideoEnded}
            onError={handleVideoError}
            style={{ transform: PERSPECTIVE_TRANSFORM[activePerspective] }}
            className="w-full h-full object-cover transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <img
              src={capsule.thumbnail}
              alt={capsule.title}
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="w-10 h-10 text-amber-400 mb-3" />
              <p className="text-sm font-semibold text-white mb-1">Video Stream Unavailable</p>
              <p className="text-xs text-zinc-300 max-w-sm">{videoError || 'Check your connection or record a local clip.'}</p>
            </div>
          </div>
        )}

        {/* Environmental Audio Track */}
        {environmentalAudio && !audioFailed && (
          <audio
            ref={audioRef}
            src={environmentalAudio.url}
            loop={environmentalAudio.loop ?? true}
            muted={isAudioMuted}
            preload="auto"
            onError={() => {
              setAudioFailed(true);
              if (!isAudioMuted && isPlaying) startFallbackAmbience();
            }}
          />
        )}

        {/* Subtle bottom/top vignette for legible HUD without obscuring the video */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35 pointer-events-none" />

        {/* Buffering indicator */}
        {isBuffering && !videoError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
            <div className="px-4 py-2.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 flex items-center gap-2 text-xs text-zinc-200">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Loading experience video...</span>
            </div>
          </div>
        )}

        {/* Unmute pill prompt — keeps video clearly visible behind it */}
        {needsAudioTap && !videoError && (
          <button
            onClick={enableSoundAndPlay}
            className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-violet-600/90 hover:bg-violet-500 border border-white/25 text-white text-xs font-semibold shadow-xl backdrop-blur-md transition-all cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-cyan-300" />
            <span>Tap to Enable Sound</span>
          </button>
        )}

        {/* Fallback badge if primary URL failed */}
        {usingFallbackVideo && !videoError && (
          <div className="absolute bottom-36 right-4 sm:right-6 z-20 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" />
            <span>Fallback preview video</span>
          </div>
        )}

        {/* Interactive Hotspots Overlay */}
        {capsule.interactivePoints
          .filter(p => p.sceneId === currentScene?.id)
          .map((point) => (
            <button
              key={point.id}
              onClick={() => setSelectedPoint(point)}
              style={{ top: `${point.coordinates.y}%`, left: `${point.coordinates.x}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-cyan-500/30 border border-cyan-400 flex items-center justify-center animate-ping absolute inset-0" />
              <div className="relative w-8 h-8 rounded-full bg-cyan-600/90 border-2 border-white text-white flex items-center justify-center shadow-xl group-hover:scale-125 transition-transform">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-black/80 backdrop-blur-md border border-white/25 rounded-lg text-[11px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {point.title}
              </div>
            </button>
          ))}

        {/* Selected Point Popup Modal */}
        {selectedPoint && (
          <div className="absolute inset-x-4 bottom-36 z-40 max-w-lg mx-auto bg-black/85 backdrop-blur-2xl border border-cyan-500/40 p-5 rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <h4 className="text-sm font-bold text-white">{selectedPoint.title}</h4>
              </div>
              <button onClick={() => setSelectedPoint(null)} className="text-xs text-zinc-400 hover:text-white cursor-pointer">Close</button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{selectedPoint.content}</p>
          </div>
        )}

        {/* Perspective Switcher HUD */}
        <div className="absolute bottom-36 left-4 sm:left-6 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-white/15">
          <span className="text-[10px] uppercase font-bold text-violet-300 mr-1 hidden sm:inline">View</span>
          {(['primary', 'secondary', 'ambient', 'macro'] as PerspectiveType[]).map((p) => (
            <button
              key={p}
              onClick={() => setActivePerspective(p)}
              className={`px-2.5 py-1 rounded-lg text-xs capitalize transition-all cursor-pointer ${
                activePerspective === p
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold shadow-md'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Control & Timeline Bar */}
      <div className="relative z-30 bg-black/95 backdrop-blur-2xl border-t border-white/10 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-white font-semibold truncate">{currentScene?.title}</span>
              <span>•</span>
              <span className="shrink-0">Scene {currentSceneIndex + 1} of {Math.max(1, capsule.sceneSequence.length)}</span>
            </div>
            <span className="shrink-0 tabular-nums">{formatTime(currentTime)} / {formatTime(effectiveDuration)}</span>
          </div>

          {/* Interactive Timeline Scrubber */}
          <div
            onClick={handleSeek}
            role="slider"
            aria-label="Video playback progress"
            aria-valuemin={0}
            aria-valuemax={Math.round(effectiveDuration)}
            aria-valuenow={Math.round(currentTime)}
            className="relative w-full h-2.5 bg-white/10 rounded-full overflow-hidden cursor-pointer"
          >
            <div
              className="absolute top-0 left-0 bottom-0 bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 overflow-x-auto">
              <button
                onClick={togglePlayPause}
                className="w-11 h-11 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer shrink-0"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <div className="flex items-center gap-1.5">
                {capsule.sceneSequence.map((scene, idx) => (
                  <button
                    key={scene.id}
                    onClick={() => {
                      setCurrentSceneIndex(idx);
                      setCurrentTime(0);
                      setIsPlaying(true);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                      currentSceneIndex === idx
                        ? 'bg-violet-600 text-white shadow'
                        : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Scene {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-1.5 text-xs text-zinc-400 shrink-0">
              <Volume2 className="w-4 h-4 text-cyan-400" />
              <span className="truncate max-w-[200px]">
                {audioFailed ? 'Ambient Soundscape Fallback' : (environmentalAudio?.name || 'Original Video Audio')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Context Drawer */}
      {showInfoDrawer && (
        <div className="absolute top-20 right-4 sm:right-6 z-40 w-80 max-w-[calc(100vw-2rem)] bg-black/90 backdrop-blur-2xl border border-white/15 rounded-2xl p-5 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Experience Context</h3>
            <button onClick={() => setShowInfoDrawer(false)} className="text-xs text-zinc-400 hover:text-white cursor-pointer">Close</button>
          </div>

          <p className="text-xs text-zinc-300 leading-relaxed mb-4">{capsule.description}</p>

          {capsule.aiSummary && (
            <div className="mb-4 p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
              <span className="text-[10px] uppercase font-bold text-violet-400 block mb-1">AI Spatial Summary</span>
              <p className="text-xs text-violet-200">{capsule.aiSummary}</p>
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-white/10 text-xs text-zinc-400">
            <div className="flex justify-between gap-2">
              <span>Capture Device:</span>
              <span className="text-white text-right">{capsule.captureMetadata.deviceModel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Ambient Noise:</span>
              <span className="text-white text-right">{capsule.captureMetadata.ambientNoiseLevel || 'Balanced'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Explorations:</span>
              <span className="text-cyan-400">{capsule.viewsCount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
