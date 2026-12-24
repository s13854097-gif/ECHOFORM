import React, { useState, useEffect, useRef } from 'react';
import { Capsule, ActiveTab, PerspectiveType, InteractivePoint } from '../types/echoform';
import { Play, Pause, ArrowLeft, Volume2, VolumeX, MapPin, Layers, Info, Sparkles, Compass } from 'lucide-react';

interface PlayerProps {
  capsule: Capsule;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Player: React.FC<PlayerProps> = ({ capsule, setActiveTab }) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [activePerspective, setActivePerspective] = useState<PerspectiveType>('primary');
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<InteractivePoint | null>(null);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [hasStartedAudio, setHasStartedAudio] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  const currentScene = capsule.sceneSequence[currentSceneIndex] || capsule.sceneSequence[0];

  // Initialize Web Audio API Synthesizer for 100% reliable sound without CORS failures
  const initWebAudio = () => {
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isAudioMuted ? 0 : 0.25, ctx.currentTime);
      gain.connect(ctx.destination);
      gainNodeRef.current = gain;

      // Create pink/white noise buffer for environmental rain/wind soundscape
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(gain);
      whiteNoise.start();
      noiseNodeRef.current = whiteNoise;
      setHasStartedAudio(true);
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  };

  // Update gain when mute changes
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(isAudioMuted ? 0 : 0.25, audioCtxRef.current.currentTime);
    }
  }, [isAudioMuted]);

  // Timeline timer & Canvas animation loop
  useEffect(() => {
    let timer: any = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentTime(t => {
          if (t >= (currentScene?.durationSec || 15)) {
            if (currentSceneIndex < capsule.sceneSequence.length - 1) {
              setCurrentSceneIndex(i => i + 1);
              return 0;
            } else {
              setIsPlaying(false);
              return 0;
            }
          }
          return t + 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, currentSceneIndex, currentScene, capsule]);

  // Canvas visualizer rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particleOffset = 0;

    const render = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;

      // Background gradient based on active perspective & scene
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      if (currentSceneIndex === 0) {
        grad.addColorStop(0, '#0f0c1b');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#07090e');
      } else {
        grad.addColorStop(0, '#022329');
        grad.addColorStop(0.5, '#090d16');
        grad.addColorStop(1, '#000000');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw immersive animated particles / spatial visualizer
      ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
      for (let i = 0; i < 60; i++) {
        const x = (i * 73 + particleOffset * (i % 2 === 0 ? 1 : -1)) % canvas.width;
        const y = (i * 41 + particleOffset * 1.5) % canvas.height;
        const radius = (i % 3) + 1;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw active scene title & pulse rings
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.strokeStyle = 'rgba(124, 58, 237, 0.3)';
      ctx.lineWidth = 2;
      const pulseRadius = 120 + Math.sin(particleOffset * 0.05) * 20;
      ctx.beginPath();
      ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      particleOffset += 1.5;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [currentSceneIndex]);

  const handleInteraction = () => {
    initWebAudio();
    setIsAudioMuted(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden" onClick={handleInteraction}>
      {/* Top Header Controls */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/90 via-black/50 to-transparent px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={(e) => { e.stopPropagation(); setActiveTab('home'); }}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide">{capsule.title}</h1>
            <p className="text-xs text-zinc-400 flex items-center gap-2">
              <span>By {capsule.creatorName}</span>
              <span>•</span>
              <span className="text-cyan-400 capitalize">{currentScene?.title}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              initWebAudio();
              setIsAudioMuted(!isAudioMuted);
            }}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer flex items-center gap-2"
          >
            {isAudioMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-cyan-400" />}
            <span className="text-xs font-medium pr-1">{isAudioMuted ? 'Muted' : 'Sound ON'}</span>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setShowInfoDrawer(!showInfoDrawer); }}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/25 transition-colors text-white backdrop-blur-md cursor-pointer"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Visualizer Viewport */}
      <div className="relative flex-1 bg-zinc-950 flex items-center justify-center overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {!hasStartedAudio && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md z-30 flex flex-col items-center justify-center p-6 text-center cursor-pointer">
            <div className="p-5 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-2xl mb-4 animate-bounce">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Tap Anywhere to Enter Living Experience</h3>
            <p className="text-xs text-zinc-300 max-w-sm mb-4">ZYVALIN Spatial Engine ready. Tap to initialize immersive video simulation and 3D soundscape.</p>
            <button
              onClick={handleInteraction}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/40 cursor-pointer"
            >
              Start Experience
            </button>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

        {/* Scene Watermark Center */}
        <div className="absolute z-10 text-center pointer-events-none px-6">
          <span className="text-xs uppercase tracking-widest text-violet-400 font-bold block mb-2">Scene {currentSceneIndex + 1}</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-lg mb-2">{currentScene?.title}</h2>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-lg mx-auto drop-shadow">{currentScene?.description}</p>
        </div>

        {/* Interactive Hotspots Overlay */}
        {capsule.interactivePoints
          .filter(p => p.sceneId === currentScene?.id)
          .map((point) => (
            <button
              key={point.id}
              onClick={(e) => { e.stopPropagation(); setSelectedPoint(point); }}
              style={{ top: `${point.coordinates.y}%`, left: `${point.coordinates.x}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 group cursor-pointer"
            >
              <div className="relative w-8 h-8 rounded-full bg-cyan-500/30 border border-cyan-400 flex items-center justify-center animate-ping absolute inset-0" />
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
          <div className="absolute inset-x-4 bottom-28 z-40 max-w-lg mx-auto bg-black/85 backdrop-blur-2xl border border-cyan-500/40 p-6 rounded-3xl shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <h4 className="text-sm font-bold text-white">{selectedPoint.title}</h4>
              </div>
              <button onClick={(e) => { e.stopPropagation(); setSelectedPoint(null); }} className="text-xs text-zinc-400 hover:text-white">Close</button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{selectedPoint.content}</p>
          </div>
        )}

        {/* Perspective Switcher HUD */}
        <div className="absolute bottom-28 left-6 z-30 flex items-center gap-2 bg-black/60 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/15">
          <span className="text-[10px] uppercase font-bold text-violet-400 mr-2">Perspective</span>
          {(['primary', 'secondary', 'ambient', 'macro'] as PerspectiveType[]).map((p) => (
            <button
              key={p}
              onClick={(e) => { e.stopPropagation(); setActivePerspective(p); }}
              className={`px-3 py-1 rounded-xl text-xs capitalize transition-all cursor-pointer ${
                activePerspective === p
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Control & Timeline Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-30 bg-black/90 backdrop-blur-2xl border-t border-white/10 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-3">
              <span className="text-white font-semibold">{currentScene?.title}</span>
              <span>•</span>
              <span>Scene {currentSceneIndex + 1} of {capsule.sceneSequence.length}</span>
            </div>
            <span>{currentTime}s / {currentScene?.durationSec || 15}s</span>
          </div>

          {/* Timeline Scrubber */}
          <div className="relative w-full h-2 bg-white/10 rounded-full overflow-hidden cursor-pointer">
            <div
              className="absolute top-0 left-0 bottom-0 bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-1000"
              style={{ width: `${(currentTime / (currentScene?.durationSec || 15)) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              <button
                onClick={() => { setIsPlaying(!isPlaying); initWebAudio(); }}
                className="w-12 h-12 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform cursor-pointer"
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
                      initWebAudio();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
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

            <div className="flex items-center gap-3 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                ZYVALIN Spatial 3D Soundscape
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Context Drawer */}
      {showInfoDrawer && (
        <div className="absolute top-20 right-6 z-40 w-80 bg-black/90 backdrop-blur-2xl border border-white/15 rounded-3xl p-6 shadow-2xl animate-in slide-in-from-right-6" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white">Experience Context</h3>
            <button onClick={() => setShowInfoDrawer(false)} className="text-xs text-zinc-400 hover:text-white">Close</button>
          </div>

          <p className="text-xs text-zinc-300 leading-relaxed mb-4">{capsule.description}</p>

          {capsule.aiSummary && (
            <div className="mb-4 p-3 rounded-2xl bg-violet-500/10 border border-violet-500/20">
              <span className="text-[10px] uppercase font-bold text-violet-400 block mb-1">AI Spatial Summary</span>
              <p className="text-xs text-violet-200">{capsule.aiSummary}</p>
            </div>
          )}

          <div className="space-y-2 pt-4 border-t border-white/10 text-xs text-zinc-400">
            <div className="flex justify-between">
              <span>Capture Device:</span>
              <span className="text-white">{capsule.captureMetadata.deviceModel}</span>
            </div>
            <div className="flex justify-between">
              <span>Ambient Noise:</span>
              <span className="text-white">{capsule.captureMetadata.ambientNoiseLevel || 'Balanced'}</span>
            </div>
            <div className="flex justify-between">
              <span>Explorations:</span>
              <span className="text-cyan-400">{capsule.viewsCount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
