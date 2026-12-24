import React, { useState } from 'react';
import { Capsule, ActiveTab } from '../types/echoform';
import { BookOpen, Search, Play, Edit3, Trash2, Download, Upload, Plus, Shield, Globe, Lock } from 'lucide-react';
import { AdBanner } from './ads/AdBanner';
import { showRewardedAd } from '../services/ads/AdService';

interface LibraryProps {
  capsules: Capsule[];
  onSelectCapsule: (capsule: Capsule) => void;
  onEditCapsule: (capsule: Capsule) => void;
  onDeleteCapsule: (id: string) => void;
  onImportCapsule: (capsule: Capsule) => void;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Library: React.FC<LibraryProps> = ({
  capsules,
  onSelectCapsule,
  onEditCapsule,
  onDeleteCapsule,
  onImportCapsule,
  setActiveTab,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'drafts' | 'public' | 'private'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = capsules.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.description.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterType === 'drafts') return matchesSearch && c.isDraft;
    if (filterType === 'public') return matchesSearch && c.privacySettings === 'public';
    if (filterType === 'private') return matchesSearch && c.privacySettings === 'private';
    return matchesSearch;
  });

  // Export capsule package (.echo format)
  const handleExportCapsule = (cap: Capsule, e: React.MouseEvent) => {
    e.stopPropagation();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cap, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${cap.title.toLowerCase().replace(/\s+/g, '-')}.echo`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import capsule package
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (parsed && parsed.id && parsed.title) {
            onImportCapsule(parsed);
          } else {
            alert('Invalid .echo capsule package format.');
          }
        } catch (err) {
          alert('Failed to parse capsule package file.');
        }
      };
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24">
      <AdBanner onRewardClick={() => showRewardedAd(() => {})} />
      <div className="max-w-7xl mx-auto px-6 lg:px-16 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-medium mb-3">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Personal Experience Library</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Your Living Capsules</h1>
            <p className="text-xs text-zinc-400 mt-1">Manage, edit, export, and replay your local & offline experience library</p>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Import .echo Package</span>
              <input type="file" accept=".echo,.json" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              onClick={() => setActiveTab('capture')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/30 hover:scale-105 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Capture
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            {(['all', 'drafts', 'public', 'private'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-all cursor-pointer ${
                  filterType === type
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search library..."
              className="w-full bg-zinc-900/80 border border-white/15 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-3xl">
            <BookOpen className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-white mb-1">No capsules found</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-6">Create a new experience capture or import an existing .echo package to get started.</p>
            <button
              onClick={() => setActiveTab('capture')}
              className="px-6 py-3 rounded-xl bg-violet-600 text-white text-xs font-semibold shadow-lg hover:scale-105 transition-transform cursor-pointer"
            >
              Start Experience Capture
            </button>
          </div>
        ) : (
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
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium uppercase border ${
                      cap.isDraft ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
                      cap.privacySettings === 'public' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                      'bg-violet-500/20 text-violet-300 border-violet-500/30'
                    }`}>
                      {cap.isDraft ? 'Draft' : cap.privacySettings}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-300 font-medium">
                      {new Date(cap.creationDate).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleExportCapsule(cap, e)}
                        title="Export .echo package"
                        className="p-2 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-violet-600 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditCapsule(cap);
                          setActiveTab('builder');
                        }}
                        title="Edit Capsule"
                        className="p-2 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-violet-600 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this capsule permanently?')) {
                            onDeleteCapsule(cap.id);
                          }
                        }}
                        title="Delete Capsule"
                        className="p-2 rounded-full bg-black/60 backdrop-blur-md text-red-400 hover:bg-red-600 hover:text-white transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
                    <span>{cap.sceneSequence.length} Scenes • {cap.mediaAssets.length} Clips</span>
                    <span className="text-cyan-400 font-medium">Offline Ready</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
