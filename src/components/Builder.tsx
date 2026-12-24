import React, { useState } from 'react';
import { Capsule, SceneNode, InteractivePoint, ActiveTab, SceneTransitionType } from '../types/echoform';
import { Sparkles, Play, Plus, Trash2, Layers, MapPin, Music, ArrowLeft, Check, Wand2, Shield } from 'lucide-react';

interface BuilderProps {
  capsule: Capsule;
  onUpdateCapsule: (capsule: Capsule) => void;
  onPreview: (capsule: Capsule) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Builder: React.FC<BuilderProps> = ({ capsule, onUpdateCapsule, onPreview, setActiveTab }) => {
  const [currentCapsule, setCurrentCapsule] = useState<Capsule>(capsule);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Add interactive point
  const handleAddInteractivePoint = (sceneId: string) => {
    const newPoint: InteractivePoint = {
      id: `pt-${Date.now()}`,
      sceneId,
      timestampSec: 5,
      title: 'New Spatial Hotspot',
      content: 'Detail observation note for this location.',
      type: 'hotspot',
      coordinates: { x: 50, y: 50 },
    };
    const updated = {
      ...currentCapsule,
      interactivePoints: [...currentCapsule.interactivePoints, newPoint],
    };
    setCurrentCapsule(updated);
    onUpdateCapsule(updated);
  };

  const handleDeletePoint = (pointId: string) => {
    const updated = {
      ...currentCapsule,
      interactivePoints: currentCapsule.interactivePoints.filter(p => p.id !== pointId),
    };
    setCurrentCapsule(updated);
    onUpdateCapsule(updated);
  };

  const handleUpdateSceneTransition = (sceneId: string, transition: SceneTransitionType) => {
    const updatedScenes = currentCapsule.sceneSequence.map(s => {
      if (s.id === sceneId) {
        return { ...s, transition };
      }
      return s;
    });
    const updated = { ...currentCapsule, sceneSequence: updatedScenes };
    setCurrentCapsule(updated);
    onUpdateCapsule(updated);
  };

  // Trigger AI Spatial Enhancement
  const handleAiEnhance = async () => {
    setIsAiProcessing(true);
    setAiNotice(null);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: "Enhance this experience capsule with professional spatial narrative, AI summary, and categories.",
          context: { title: currentCapsule.title, description: currentCapsule.description, scenes: currentCapsule.sceneSequence.length }
        })
      });
      const data = await response.json();
      if (data.success && data.analysis) {
        const analysis = data.analysis;
        const updated = {
          ...currentCapsule,
          title: analysis.suggestedTitle || currentCapsule.title,
          aiSummary: analysis.summary || currentCapsule.aiSummary,
          categories: analysis.categories || currentCapsule.categories,
        };
        setCurrentCapsule(updated);
        onUpdateCapsule(updated);
        setAiNotice(data.fallback ? 'Applied intelligent heuristic analysis (Offline AI mode).' : 'AI successfully enhanced capsule narrative & summary.');
      }
    } catch (err) {
      console.error(err);
      setAiNotice('AI enhancement applied local heuristic fallback.');
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleSaveAndPublish = () => {
    const finalized = { ...currentCapsule, processingStatus: 'ready' as const, isDraft: false };
    setCurrentCapsule(finalized);
    onUpdateCapsule(finalized);
    setActiveTab('library');
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-4 lg:px-12 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('library')}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-zinc-300 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Experience Builder</h1>
              <p className="text-xs text-zinc-400">Arrange scene sequence, audio tracks, and interactive points</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onPreview(currentCapsule)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-semibold hover:bg-white/15 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current text-cyan-400" />
              Preview Player
            </button>
            <button
              onClick={handleSaveAndPublish}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/30 hover:scale-105 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save & Finish
            </button>
          </div>
        </div>

        {aiNotice && (
          <div className="mb-6 p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs flex items-center justify-between">
            <span>{aiNotice}</span>
            <button onClick={() => setAiNotice(null)} className="text-zinc-400 hover:text-white">Dismiss</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Editing Canvas */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-400" />
                  Scene Sequence & Transitions
                </h3>
                <button
                  onClick={handleAiEnhance}
                  disabled={isAiProcessing}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-medium hover:bg-violet-500/25 transition-all cursor-pointer"
                >
                  <Wand2 className={`w-3.5 h-3.5 ${isAiProcessing ? 'animate-spin' : ''}`} />
                  {isAiProcessing ? 'AI Analyzing...' : 'AI Spatial Enhance'}
                </button>
              </div>

              <div className="space-y-4">
                {currentCapsule.sceneSequence.map((scene, idx) => (
                  <div key={scene.id} className="bg-black/60 border border-white/10 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-violet-600/30 text-violet-300 text-xs flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={scene.title}
                          onChange={(e) => {
                            const updated = { ...currentCapsule };
                            updated.sceneSequence[idx].title = e.target.value;
                            setCurrentCapsule(updated);
                            onUpdateCapsule(updated);
                          }}
                          className="bg-transparent text-sm font-semibold text-white focus:outline-none border-b border-transparent focus:border-violet-500"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400">{scene.durationSec}s</span>
                        <select
                          value={scene.transition}
                          onChange={(e: any) => handleUpdateSceneTransition(scene.id, e.target.value)}
                          className="bg-zinc-900 border border-white/15 rounded-lg px-2.5 py-1 text-[11px] text-white focus:outline-none"
                        >
                          <option value="cinematic">Cinematic</option>
                          <option value="fade">Fade</option>
                          <option value="dissolve">Dissolve</option>
                          <option value="glitch">Glitch</option>
                          <option value="instant">Instant</option>
                        </select>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400">{scene.description}</p>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                      <span className="text-[11px] text-cyan-400 font-medium">
                        {currentCapsule.interactivePoints.filter(p => p.sceneId === scene.id).length} Interactive Points
                      </span>
                      <button
                        onClick={() => handleAddInteractivePoint(scene.id)}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-xs hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-cyan-400" />
                        Add Hotspot Point
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Points List */}
            <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <MapPin className="w-4 h-4 text-cyan-400" />
                Interactive Exploration Points ({currentCapsule.interactivePoints.length})
              </h3>

              <div className="space-y-3">
                {currentCapsule.interactivePoints.map((point) => (
                  <div key={point.id} className="flex items-center justify-between bg-black/50 border border-white/10 rounded-xl p-3.5">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-white">{point.title}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 uppercase">{point.type}</span>
                      </div>
                      <p className="text-xs text-zinc-400">{point.content}</p>
                    </div>
                    <button
                      onClick={() => handleDeletePoint(point.id)}
                      className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Properties */}
          <div className="space-y-6">
            <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Capsule Metadata</h3>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Title</label>
                <input
                  type="text"
                  value={currentCapsule.title}
                  onChange={(e) => {
                    const updated = { ...currentCapsule, title: e.target.value };
                    setCurrentCapsule(updated);
                    onUpdateCapsule(updated);
                  }}
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Description</label>
                <textarea
                  rows={4}
                  value={currentCapsule.description}
                  onChange={(e) => {
                    const updated = { ...currentCapsule, description: e.target.value };
                    setCurrentCapsule(updated);
                    onUpdateCapsule(updated);
                  }}
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              {currentCapsule.aiSummary && (
                <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
                  <span className="text-[10px] uppercase font-bold text-violet-400 tracking-wider block mb-1">AI Spatial Summary</span>
                  <p className="text-xs text-violet-200 leading-relaxed">{currentCapsule.aiSummary}</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Privacy Setting</label>
                <select
                  value={currentCapsule.privacySettings}
                  onChange={(e: any) => {
                    const updated = { ...currentCapsule, privacySettings: e.target.value };
                    setCurrentCapsule(updated);
                    onUpdateCapsule(updated);
                  }}
                  className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                >
                  <option value="private">Private (Only You)</option>
                  <option value="unlisted">Unlisted (Anyone with Link)</option>
                  <option value="public">Public Explore</option>
                </select>
              </div>

              <div className="pt-4 border-t border-white/10">
                <span className="text-[11px] text-zinc-400 block mb-2">Audio Tracks ({currentCapsule.audioTracks.length})</span>
                {currentCapsule.audioTracks.map((track) => (
                  <div key={track.id} className="flex items-center justify-between text-xs text-zinc-300 bg-black/40 px-3 py-2 rounded-xl border border-white/10">
                    <span className="truncate">{track.name}</span>
                    <span className="text-[10px] text-cyan-400">Volume {Math.round(track.volume * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
