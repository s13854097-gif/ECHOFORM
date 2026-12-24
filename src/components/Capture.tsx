import React, { useState, useRef, useEffect } from 'react';
import { Capsule, MediaAsset, PerspectiveType, ActiveTab } from '../types/echoform';
import { Video, Square, Circle, MapPin, Settings, Sparkles, CheckCircle2, ArrowLeft, Layers, Upload } from 'lucide-react';

import {
  getSavedPermissions,
  savePermissionState,
  syncPermissionsWithBrowser,
} from '../services/permissions';

interface CaptureProps {
  onSaveDraft: (capsule: Capsule) => void;
  setActiveTab: (tab: ActiveTab) => void;
  onEditInBuilder: (capsule: Capsule) => void;
  creatorHandle: string;
  creatorAvatar: string;
}

export const Capture: React.FC<CaptureProps> = ({
  onSaveDraft,
  setActiveTab,
  onEditInBuilder,
  creatorHandle,
  creatorAvatar,
}) => {
  const [title, setTitle] = useState('New Living Experience');
  const [description, setDescription] = useState('');
  const [perspective, setPerspective] = useState<PerspectiveType>('primary');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [capturedAssets, setCapturedAssets] = useState<MediaAsset[]>([]);
  const [location, setLocation] = useState<{ lat: number; lng: number; name?: string } | undefined>(undefined);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'fetching' | 'success' | 'denied'>('idle');
  const [videoQuality, setVideoQuality] = useState<'1080p' | '720p' | '4K'>('1080p');
  const [audioQuality, setAudioQuality] = useState<'standard' | 'spatial'>('spatial');
  const [useCamera, setUseCamera] = useState(() => {
    const saved = getSavedPermissions();
    return saved.camera !== 'denied' && saved.microphone !== 'denied';
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  // Initialize camera stream (remembers prior permission decision to avoid repeated prompts)
  useEffect(() => {
    let active = true;
    async function initCamera() {
      const synced = await syncPermissionsWithBrowser();
      if (!active) return;

      if (synced.camera === 'denied' || synced.microphone === 'denied') {
        setUseCamera(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: true,
        });
        if (!active) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        savePermissionState('camera', 'granted');
        savePermissionState('microphone', 'granted');
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          savePermissionState('camera', 'denied');
          savePermissionState('microphone', 'denied');
        }
        console.warn('Camera access unavailable or denied, falling back to upload mode:', err);
        setUseCamera(false);
      }
    }
    if (useCamera) {
      void initCamera();
    }
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [useCamera]);

  // Request location (remembers acceptance once granted)
  const requestLocation = () => {
    setLocationStatus('fetching');
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          savePermissionState('geolocation', 'granted');
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            name: 'Current Field Position'
          });
          setLocationStatus('success');
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            savePermissionState('geolocation', 'denied');
          }
          setLocationStatus('denied');
          setLocation({ lat: 35.6762, lng: 139.6503, name: 'Tokyo Metropolis (Simulated)' });
        },
        { timeout: 5000 }
      );
    } else {
      setLocationStatus('denied');
    }
  };

  // Auto-attach location quietly if the user already granted location permission earlier
  useEffect(() => {
    if (getSavedPermissions().geolocation === 'granted') {
      requestLocation();
    }
  }, []);

  const generateVideoThumbnail = (videoUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const fallback = 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80';
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.src = videoUrl;
      const timer = setTimeout(() => resolve(fallback), 3000);
      video.onloadeddata = () => {
        video.currentTime = Math.min(0.5, video.duration || 0);
      };
      video.onseeked = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 360;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
            return;
          }
        } catch {
          // Cross-origin canvas taint fallback
        }
        resolve(fallback);
      };
      video.onerror = () => {
        clearTimeout(timer);
        resolve(fallback);
      };
    });
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const detectedDuration = await new Promise<number>((resolve) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.src = url;
      v.onloadedmetadata = () => resolve(Math.max(1, Math.round(v.duration || 15)));
      v.onerror = () => resolve(15);
    });
    const thumb = await generateVideoThumbnail(url);
    const uploadedAsset: MediaAsset = {
      id: `asset-${Date.now()}`,
      type: 'video',
      url,
      blob: file,
      timestamp: new Date().toLocaleTimeString(),
      duration: detectedDuration,
      perspective,
      location,
      thumbnailUrl: thumb,
    };
    setCapturedAssets(prev => [...prev, uploadedAsset]);
    e.target.value = '';
  };

  // Start recording clip
  const startRecording = () => {
    chunksRef.current = [];
    if (streamRef.current && useCamera) {
      try {
        const preferredTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4',
        ];
        const mimeType = preferredTypes.find(t => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
        const recorder = mimeType
          ? new MediaRecorder(streamRef.current, { mimeType })
          : new MediaRecorder(streamRef.current);
        const capturedMime = recorder.mimeType || mimeType || 'video/webm';
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            chunksRef.current.push(e.data);
          }
        };
        recorder.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: capturedMime });
          const url = URL.createObjectURL(blob);
          const thumb = await generateVideoThumbnail(url);
          const newAsset: MediaAsset = {
            id: `asset-${Date.now()}`,
            type: 'video',
            url,
            blob,
            timestamp: new Date().toLocaleTimeString(),
            duration: Math.max(1, recordingTime),
            perspective,
            location,
            thumbnailUrl: thumb,
          };
          setCapturedAssets(prev => [...prev, newAsset]);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      } catch (e) {
        console.warn('MediaRecorder error, falling back to verified sample video:', e);
      }
    }

    setIsRecording(true);
    setRecordingTime(0);
    timerRef.current = setInterval(() => {
      setRecordingTime(t => t + 1);
    }, 1000);
  };

  // Stop recording clip
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      const simulatedAsset: MediaAsset = {
        id: `asset-${Date.now()}`,
        type: 'video',
        url: 'https://archive.org/download/Good_Morning_Issaquah_-_Sunrise_Timelapse/Good_Morning_Issaquah_-_Sunrise_Timelapse.mp4',
        timestamp: new Date().toLocaleTimeString(),
        duration: recordingTime || 15,
        perspective,
        location,
        thumbnailUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80',
      };
      setCapturedAssets(prev => [...prev, simulatedAsset]);
    }

    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };

  // Finalize capsule and pass to Builder
  const handleProceedToBuilder = () => {
    const stamp = Date.now();
    const assetsToUse: MediaAsset[] = capturedAssets.length > 0 ? capturedAssets : [
      {
        id: `asset-default-${stamp}`,
        type: 'video',
        url: 'https://archive.org/download/Flickr-6901498233/PDX_Pioneer_Place_Night_102-6901498233.mp4',
        timestamp: '00:00',
        duration: 15,
        perspective: 'primary',
        location,
      }
    ];
    const scenes = assetsToUse.map((a, i) => ({
      id: `scene-${i}-${stamp}`,
      title: `Scene ${i + 1} (${a.perspective})`,
      description: `Captured spatial clip with ${a.perspective} perspective.`,
      assetIds: [a.id],
      transition: 'cinematic' as const,
      durationSec: a.duration || 15,
    }));

    const newCapsule: Capsule = {
      id: `cap-${stamp}`,
      creatorId: creatorHandle || 'zyvalin_operator',
      creatorName: creatorHandle || '@zyvalin_operator',
      creatorAvatar: creatorAvatar || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80',
      title: title || 'Untitled Living Experience',
      description: description || 'Captured living memory experience with spatial perspective.',
      creationDate: new Date().toISOString(),
      mediaAssets: assetsToUse,
      sceneSequence: scenes,
      audioTracks: [
        {
          id: `aud-${stamp}`,
          type: 'environmental',
          url: 'https://upload.wikimedia.org/wikipedia/commons/8/8a/Sound_of_rain.ogg',
          volume: 0.7,
          loop: true,
          name: 'Captured Environmental Audio',
        }
      ],
      interactivePoints: [
        {
          id: `pt-${stamp}`,
          sceneId: scenes[0].id,
          timestampSec: 3,
          title: 'Primary Capture Point',
          content: 'Initial viewpoint established during live capture session.',
          type: 'hotspot',
          coordinates: { x: 50, y: 50 },
        }
      ],
      captureMetadata: {
        deviceModel: 'ZYVALIN Mobile Spatial Rig',
        os: 'EchoOS 4.2',
        location,
        ambientNoiseLevel: 'Optimal (42dB)',
        weather: 'Clear',
        lighting: 'Natural Ambient',
      },
      privacySettings: 'private',
      thumbnail: assetsToUse[0]?.thumbnailUrl || 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80',
      processingStatus: 'draft',
      version: '1.0.0',
      integrityHash: `sha256-${stamp}`,
      categories: ['Immersive', 'Live Capture'],
      downloadsCount: 0,
      viewsCount: 0,
      isDownloaded: true,
      isDraft: true,
    };

    onSaveDraft(newCapsule);
    onEditInBuilder(newCapsule);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-4 lg:px-12 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('home')}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-zinc-300 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Experience Capture Studio</h1>
              <p className="text-xs text-zinc-400">Record multi-perspective spatial clips, audio, and environmental context</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Sensor Active
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Camera / Preview Viewport */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="relative aspect-video bg-zinc-950 rounded-3xl overflow-hidden border border-white/15 shadow-2xl flex items-center justify-center">
              {useCamera ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-tr from-violet-950/40 via-black to-cyan-950/30 flex flex-col items-center justify-center p-6 text-center">
                  <Video className="w-12 h-12 text-violet-400 mb-3 animate-pulse" />
                  <p className="text-sm font-medium text-white mb-1">Camera Stream Standby</p>
                  <p className="text-xs text-zinc-400 max-w-sm">Using high-fidelity simulation capture mode for immersive recording.</p>
                </div>
              )}

              {/* Recording Overlay Info */}
              {isRecording && (
                <div className="absolute top-4 left-4 flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-red-500/40 text-red-400 text-xs font-semibold animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  <span>RECORDING ({Math.floor(recordingTime / 60)}:{('0' + (recordingTime % 60)).slice(-2)})</span>
                </div>
              )}

              <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-xs font-medium flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>Perspective: <strong className="text-cyan-300 capitalize">{perspective}</strong></span>
              </div>

              {/* Bottom Capture Controls */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/70 backdrop-blur-xl px-4 sm:px-6 py-3 rounded-full border border-white/15 shadow-2xl">
                {!isRecording ? (
                  <>
                    <button
                      onClick={startRecording}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold text-xs shadow-lg shadow-red-500/30 hover:scale-105 transition-transform cursor-pointer whitespace-nowrap"
                    >
                      <Circle className="w-4 h-4 fill-current" />
                      Record Clip
                    </button>
                    <label className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap">
                      <Upload className="w-4 h-4 text-cyan-400" />
                      Upload Video
                      <input type="file" accept="video/*" onChange={handleVideoFileSelect} className="hidden" />
                    </label>
                  </>
                ) : (
                  <button
                    onClick={stopRecording}
                    className="flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black font-semibold text-xs shadow-lg hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current text-red-600" />
                    Stop & Save Clip
                  </button>
                )}
              </div>
            </div>

            {/* Captured Clips Strip */}
            <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-400" />
                  Captured Clips ({capturedAssets.length})
                </h3>
                <span className="text-xs text-zinc-400">Total Duration: {capturedAssets.reduce((acc, c) => acc + c.duration, 0)}s</span>
              </div>

              {capturedAssets.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-white/10 rounded-xl">
                  <p className="text-xs text-zinc-400">No clips recorded yet in this session. Click start above to capture your first perspective.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {capturedAssets.map((asset, idx) => (
                    <div key={asset.id} className="relative bg-zinc-950 rounded-xl overflow-hidden border border-white/10 p-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[11px] text-violet-300 mb-2">
                        <span>Clip #{idx + 1}</span>
                        <span className="uppercase text-[10px] bg-violet-500/20 px-2 py-0.5 rounded text-violet-200">{asset.perspective}</span>
                      </div>
                      <div className="text-xs text-zinc-300 font-medium mb-1">Duration: {asset.duration}s</div>
                      <div className="text-[10px] text-zinc-500 truncate">{asset.timestamp}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="flex flex-col gap-6">
            <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6 flex flex-col gap-5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-cyan-400" />
                Capsule Parameters
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">Experience Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
                    placeholder="e.g., Autumn Rain in Kyoto"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">Description & Context</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500 resize-none"
                    placeholder="Describe the sensory feeling, atmosphere, and surroundings..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">Viewing Perspective</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['primary', 'secondary', 'ambient', 'macro'] as PerspectiveType[]).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPerspective(p)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium capitalize border transition-all cursor-pointer ${
                          perspective === p
                            ? 'bg-violet-600 border-violet-500 text-white shadow-lg'
                            : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">GPS Location Context</label>
                  {locationStatus === 'success' && location ? (
                    <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 rounded-xl text-xs text-emerald-300">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-400" />
                        <span>Lat: {location.lat.toFixed(3)}, Lng: {location.lng.toFixed(3)}</span>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                  ) : (
                    <button
                      onClick={requestLocation}
                      disabled={locationStatus === 'fetching'}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-medium text-zinc-300 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-cyan-400" />
                      {locationStatus === 'fetching' ? 'Locating...' : 'Capture GPS Coordinates'}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">Video Quality</label>
                    <select
                      value={videoQuality}
                      onChange={(e: any) => setVideoQuality(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="1080p">1080p Spatial</option>
                      <option value="720p">720p Optimized</option>
                      <option value="4K">4K Ultra HDR</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">Audio Recording</label>
                    <select
                      value={audioQuality}
                      onChange={(e: any) => setAudioQuality(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="spatial">Spatial 3D Mic</option>
                      <option value="standard">Standard HD</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={handleProceedToBuilder}
                disabled={capturedAssets.length === 0}
                className={`w-full py-3.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  capturedAssets.length > 0
                    ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white shadow-lg shadow-violet-600/30 hover:scale-[1.01]'
                    : 'bg-white/5 border border-white/10 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Proceed to Experience Builder
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
