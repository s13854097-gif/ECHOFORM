import React, { useState } from 'react';
import { UserProfile, Capsule } from '../types/echoform';
import { User, Shield, Check, Edit2, Radio, BookOpen, Compass, Play } from 'lucide-react';

interface ProfileProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  capsules: Capsule[];
  onSelectCapsule: (capsule: Capsule) => void;
}

export const Profile: React.FC<ProfileProps> = ({ profile, onUpdateProfile, capsules, onSelectCapsule }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);

  const myPublished = capsules.filter(c => c.privacySettings === 'public');

  const handleSave = () => {
    const updated = { ...profile, username, bio };
    onUpdateProfile(updated);
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-6 lg:px-16 py-12">
      <div className="max-w-4xl mx-auto">
        {/* Profile Card Header */}
        <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-8 mb-10 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-l from-violet-600/20 to-transparent blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
            <img
              src={profile.profileImage}
              alt={profile.username}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-violet-500/50 shadow-xl shadow-violet-600/20"
            />

            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">{profile.username}</h1>
                  <span className="text-xs text-violet-400 font-medium">{profile.handle}</span>
                </div>
                <button
                  onClick={() => {
                    if (isEditing) handleSave();
                    else setIsEditing(true);
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                  {isEditing ? 'Save Profile' : 'Edit Creator Profile'}
                </button>
              </div>

              {isEditing ? (
                <div className="space-y-3 mt-4">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
                    placeholder="Creator Name"
                  />
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white resize-none"
                    placeholder="Creator Bio"
                  />
                </div>
              ) : (
                <p className="text-xs text-zinc-300 leading-relaxed max-w-xl">{profile.bio}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10 text-center">
            <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
              <span className="text-2xl font-bold text-white block mb-1">{myPublished.length}</span>
              <span className="text-[11px] text-zinc-400 font-medium uppercase tracking-wider">Published Capsules</span>
            </div>
            <div className="bg-black/40 p-4 rounded-2xl border border-white/5">
              <span className="text-2xl font-bold text-cyan-400 block mb-1">
                {capsules.reduce((acc, c) => acc + c.viewsCount, 0).toLocaleString()}
              </span>
              <span className="text-[11px] text-zinc-400 font-medium uppercase tracking-wider">Total Explorations</span>
            </div>
            <div className="bg-black/40 p-4 rounded-2xl border border-white/5 col-span-2 sm:col-span-1">
              <span className="text-2xl font-bold text-violet-400 block mb-1">Spatial Node</span>
              <span className="text-[11px] text-zinc-400 font-medium uppercase tracking-wider">Global Registry</span>
            </div>
          </div>
        </div>

        {/* Published Capsules Section */}
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Radio className="w-5 h-5 text-violet-400" />
          My Published Living Experiences
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myPublished.map((cap) => (
            <div
              key={cap.id}
              onClick={() => onSelectCapsule(cap)}
              className="flex items-center gap-4 bg-zinc-900/40 border border-white/10 rounded-2xl p-4 hover:border-violet-500/40 transition-all cursor-pointer group"
            >
              <div className="relative w-28 h-20 rounded-xl overflow-hidden bg-zinc-950 shrink-0">
                <img src={cap.thumbnail} alt={cap.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-5 h-5 text-white fill-current" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase font-medium">
                    Public
                  </span>
                  <span className="text-[11px] text-zinc-400">{cap.viewsCount} Explorations</span>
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
