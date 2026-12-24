import React from 'react';
import { Capsule, ActiveTab } from '../types/echoform';
import { Sparkles, Play, Compass, ArrowRight, Radio, Shield, Zap, Download } from 'lucide-react';
import { AdBanner } from './ads/AdBanner';
import { showRewardedAd } from '../services/ads/AdService';

interface HomeProps {
  capsules: Capsule[];
  onSelectCapsule: (capsule: Capsule) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Home: React.FC<HomeProps> = ({ capsules, onSelectCapsule, setActiveTab }) => {
  const featured = capsules.filter(c => c.privacySettings === 'public').slice(0, 3);
  const myCapsules = capsules.slice(0, 2);

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-20">
      <AdBanner onRewardClick={() => showRewardedAd(() => {})} />
      {/* Hero Section */}
      <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-violet-950/30 via-black to-[#07090e] px-6 lg:px-16 py-16 lg:py-24">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-r from-violet-600/25 to-cyan-500/20 blur-[140px] rounded-full pointer-events-none" />
        
        <div className="max-w-5xl mx-auto relative z-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-6">
            <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
            <span>ZYVALIN Living Experiences Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6">
            Don't just remember. <br />
            <span className="bg-gradient-to-r from-violet-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              Experience again.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mb-10 leading-relaxed">
            Capture real-life moments with multi-perspective spatial audio, environmental context, and interactive exploration points. Step inside moments as if you never left.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => setActiveTab('capture')}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white font-semibold text-sm shadow-xl shadow-violet-600/30 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2.5"
            >
              <Sparkles className="w-4 h-4" />
              Create Experience
            </button>
            <button
              onClick={() => setActiveTab('explore')}
              className="px-8 py-4 rounded-2xl bg-white/5 border border-white/15 text-white font-semibold text-sm hover:bg-white/10 active:scale-95 transition-all cursor-pointer flex items-center gap-2.5"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              Explore Public Capsules
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-16 pt-12 border-t border-white/10 w-full max-w-3xl text-left">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">Spatial Capture</h3>
                <p className="text-xs text-zinc-400">Multi-clip video and ambient audio recording with real GPS context.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">AI Intelligence</h3>
                <p className="text-xs text-zinc-400">Automatic scene detection, transcription, and summary generation.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">Offline-First</h3>
                <p className="text-xs text-zinc-400">Local IndexedDB persistence. Replay anytime without internet.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Featured Experiences */}
      <div className="max-w-7xl mx-auto px-6 lg:px-16 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Featured Living Experiences</h2>
            <p className="text-xs text-zinc-400">Curated spatial capsules from creators around the world</p>
          </div>
          <button
            onClick={() => setActiveTab('explore')}
            className="flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featured.map((cap) => (
            <div
              key={cap.id}
              onClick={() => onSelectCapsule(cap)}
              className="group relative bg-zinc-900/60 border border-white/10 rounded-2xl overflow-hidden hover:border-violet-500/50 transition-all duration-300 cursor-pointer flex flex-col shadow-xl hover:shadow-violet-600/10"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-zinc-950">
                <img
                  src={cap.thumbnail}
                  alt={cap.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-medium text-cyan-300">
                    {cap.categories[0] || 'Experience'}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img src={cap.creatorAvatar} alt={cap.creatorName} className="w-6 h-6 rounded-full border border-white/20 object-cover" />
                    <span className="text-xs text-zinc-300 font-medium">{cap.creatorName}</span>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </div>
              </div>

              <div className="p-5 flex flex-col flex-1 justify-between">
                <div>
                  <h3 className="text-base font-bold text-white mb-2 group-hover:text-violet-300 transition-colors line-clamp-1">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-4">
                    {cap.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-white/5 text-[11px] text-zinc-400">
                  <div className="flex items-center gap-3">
                    <span>{cap.mediaAssets.length} Scenes</span>
                    <span>•</span>
                    <span>{cap.viewsCount.toLocaleString()} Explorations</span>
                  </div>
                  {cap.isDownloaded && (
                    <span className="flex items-center gap-1 text-cyan-400">
                      <Download className="w-3 h-3" />
                      Downloaded
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* My Recent Capsules */}
      <div className="max-w-7xl mx-auto px-6 lg:px-16 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white mb-1">My Recent Experiences & Drafts</h2>
            <p className="text-xs text-zinc-400">Locally stored in secure IndexedDB</p>
          </div>
          <button
            onClick={() => setActiveTab('library')}
            className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
          >
            Open Library
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {myCapsules.map((cap) => (
            <div
              key={cap.id}
              onClick={() => onSelectCapsule(cap)}
              className="flex items-center gap-4 bg-zinc-900/40 border border-white/10 rounded-2xl p-4 hover:border-violet-500/40 transition-all cursor-pointer group"
            >
              <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-zinc-950 shrink-0">
                <img src={cap.thumbnail} alt={cap.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-5 h-5 text-white fill-current" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    cap.privacySettings === 'private' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {cap.privacySettings}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {new Date(cap.creationDate).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                  {cap.title}
                </h4>
                <p className="text-xs text-zinc-400 truncate mt-1">
                  {cap.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
