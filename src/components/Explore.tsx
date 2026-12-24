import React, { useState } from 'react';
import { Capsule } from '../types/echoform';
import { Compass, Search, Play, Download, Sparkles, Filter, Radio } from 'lucide-react';
import { AdBanner } from './ads/AdBanner';
import { showRewardedAd } from '../services/ads/AdService';

interface ExploreProps {
  capsules: Capsule[];
  onSelectCapsule: (capsule: Capsule) => void;
}

export const Explore: React.FC<ExploreProps> = ({ capsules, onSelectCapsule }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const publicCapsules = capsules.filter(c => c.privacySettings === 'public');
  const categories = ['All', 'Ambient', 'Nature', 'Urban', 'Music', 'Expedition', 'Meditation'];

  const filtered = publicCapsules.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.creatorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || c.categories.includes(selectedCategory);
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24">
      <AdBanner onRewardClick={() => showRewardedAd(() => {})} />
      <div className="max-w-7xl mx-auto px-6 lg:px-16 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-medium mb-3">
              <Compass className="w-3.5 h-3.5" />
              <span>Living Experiences Discovery</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Explore Public Capsules</h1>
            <p className="text-xs text-zinc-400 mt-1">Step inside verified spatial memories captured across the globe</p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search experiences, creators..."
              className="w-full bg-zinc-900/80 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-lg'
                  : 'bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Capsules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cap) => (
            <div
              key={cap.id}
              onClick={() => onSelectCapsule(cap)}
              className="group relative bg-zinc-900/60 border border-white/10 rounded-2xl overflow-hidden hover:border-violet-500/50 transition-all duration-300 cursor-pointer flex flex-col shadow-xl"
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
    </div>
  );
};
