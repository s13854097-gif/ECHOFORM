import React, { useState, useEffect } from 'react';
import { UserProfile, Capsule, OwnerPrivateInfo } from '../types/echoform';
import {
  getOwnerPrivateAccountInfo,
  maskEmail,
  sendPasswordResetToCurrentUser,
  sendVerificationEmailToCurrentUser,
} from '../services/auth';
import {
  ShieldCheck,
  Edit2,
  Radio,
  Play,
  LogOut,
  AlertCircle,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Users,
} from 'lucide-react';

interface ProfileProps {
  profile: UserProfile;
  isAdmin?: boolean;
  onOpenAccounts?: () => void;
  onUpdateProfile: (profile: UserProfile) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignOut: () => void;
  capsules: Capsule[];
  onSelectCapsule: (capsule: Capsule) => void;
}

export const Profile: React.FC<ProfileProps> = ({
  profile,
  isAdmin,
  onOpenAccounts,
  onUpdateProfile,
  onSignOut,
  capsules,
  onSelectCapsule,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [error, setError] = useState<string | null>(null);
  const [privateInfo, setPrivateInfo] = useState<OwnerPrivateInfo | null>(null);
  const [revealEmail, setRevealEmail] = useState(false);
  const [securityMessage, setSecurityMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [securityBusy, setSecurityBusy] = useState(false);

  useEffect(() => {
    setUsername(profile.username);
    setBio(profile.bio);
  }, [profile.username, profile.bio]);

  useEffect(() => {
    if (!profile.uid) return;
    getOwnerPrivateAccountInfo(profile.uid)
      .then((info) => setPrivateInfo(info))
      .catch(() => setPrivateInfo(null));
  }, [profile.uid]);

  const myPublished = capsules.filter(c => c.privacySettings === 'public');

  const handleSave = async () => {
    setError(null);
    const result = await onUpdateProfile({ ...profile, username, bio });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setIsEditing(false);
  };

  const handleSendReset = async () => {
    setSecurityBusy(true);
    setSecurityMessage(null);
    try {
      const res = await sendPasswordResetToCurrentUser();
      if (!res.ok) {
        setSecurityMessage({ type: 'err', text: res.error });
      } else {
        setSecurityMessage({
          type: 'ok',
          text: `Password recovery email sent to ${res.maskedEmail}.`,
        });
      }
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleSendVerification = async () => {
    setSecurityBusy(true);
    setSecurityMessage(null);
    try {
      const res = await sendVerificationEmailToCurrentUser();
      if (!res.ok) {
        setSecurityMessage({ type: 'err', text: res.error });
      } else {
        setSecurityMessage({
          type: 'ok',
          text: 'Verification email sent. Check your inbox and refresh after confirming.',
        });
      }
    } finally {
      setSecurityBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 pb-24 px-6 lg:px-16 py-12">
      <div className="max-w-4xl mx-auto">
        {/* Profile Card Header */}
        <div className="bg-zinc-900/60 border border-white/10 rounded-3xl p-8 mb-6 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-40 bg-gradient-to-l from-violet-600/20 to-transparent blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
            <img
              src={profile.profileImage}
              alt={profile.handle}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-violet-500/50 shadow-xl shadow-violet-600/20"
            />

            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-white">{profile.handle}</h1>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium mt-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Real name is kept private and hidden publicly
                  </span>
                </div>
                <div className="flex items-center justify-center flex-wrap gap-2">
                  {isAdmin && onOpenAccounts && (
                    <button
                      onClick={onOpenAccounts}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Accounts System
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (isEditing) handleSave();
                      else {
                        setError(null);
                        setIsEditing(true);
                      }
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                    {isEditing ? 'Save Profile' : 'Edit Profile'}
                  </button>
                  <button
                    onClick={onSignOut}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="space-y-3 mt-4">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Public Username</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      placeholder="Public username (different from your real name)"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Bio</label>
                    <textarea
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white resize-none focus:outline-none focus:border-violet-500"
                      placeholder="Creator Bio"
                    />
                  </div>
                  {error && (
                    <div className="flex items-center gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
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
              <span className="text-[11px] text-zinc-400 font-medium uppercase tracking-wider">Cloud Registry</span>
            </div>
          </div>
        </div>

        {/* Private Owner-Only Account Security & Recovery */}
        {privateInfo && (
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-6 mb-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-cyan-400" />
                  Account Security & Email Recovery
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                    Only visible to you
                  </span>
                </h2>
                <div className="flex items-center flex-wrap gap-2 mt-2 text-xs text-zinc-300">
                  <Mail className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="font-mono">
                    {revealEmail ? privateInfo.email : maskEmail(privateInfo.email)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevealEmail((v) => !v)}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                    aria-label={revealEmail ? 'Hide email' : 'Show email'}
                  >
                    {revealEmail ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border ${
                      privateInfo.emailVerified
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    }`}
                  >
                    {privateInfo.emailVerified ? 'Email verified' : 'Unverified'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!privateInfo.emailVerified && (
                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={() => void handleSendVerification()}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer disabled:opacity-50"
                  >
                    Verify Email
                  </button>
                )}
                {privateInfo.providerIds.includes('password') && (
                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={() => void handleSendReset()}
                    className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer disabled:opacity-50"
                  >
                    Send Password Reset Email
                  </button>
                )}
              </div>
            </div>

            {securityMessage && (
              <div
                className={`mt-4 flex items-center gap-2 text-xs rounded-xl px-3 py-2 border ${
                  securityMessage.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/25 text-red-300'
                }`}
              >
                {securityMessage.type === 'ok' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{securityMessage.text}</span>
              </div>
            )}
          </div>
        )}

        {/* Published Capsules Section */}
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Radio className="w-5 h-5 text-violet-400" />
          Public Living Experiences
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
