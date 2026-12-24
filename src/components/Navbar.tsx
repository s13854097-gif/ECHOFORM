import React from 'react';
import { ActiveTab } from '../types/echoform';
import { Compass, BookOpen, User, Settings as SettingsIcon, Home, PlusCircle, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  draftCount: number;
  publicHandle?: string;
  isAdmin?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, draftCount, publicHandle, isAdmin }) => {
  return (
    <header className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-white/10 px-4 lg:px-8 py-3.5 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <button 
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-[#01040B] border border-cyan-500/30 overflow-hidden shadow-lg shadow-violet-500/25 group-hover:scale-105 transition-transform shrink-0">
            <img
              src="/assets/echoform-e-icon.png"
              alt="ECHOFORM Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col text-left">
            <span className="font-bold tracking-widest text-white text-lg bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text text-transparent">
              ZYVALIN ECHOFORM
            </span>
            <span className="text-[10px] tracking-wider text-violet-400 font-medium uppercase">
              A ZYVALIN COMPANY PRODUCT
            </span>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === 'home' 
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </button>
          <button
            onClick={() => setActiveTab('explore')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === 'explore' 
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Explore
          </button>
          <button
            onClick={() => setActiveTab('library')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === 'library' 
                ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md' 
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Library
            {draftCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-cyan-500/20 text-cyan-300 text-[10px] rounded-full border border-cyan-500/30">
                {draftCount}
              </span>
            )}
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setActiveTab('capture')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/30 hover:shadow-violet-600/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Create Experience</span>
          <span className="sm:hidden">Create</span>
        </button>

        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setActiveTab('profile')}
            title={publicHandle ? `Profile (${publicHandle.startsWith('@') ? publicHandle : `@${publicHandle}`})` : 'Creator Profile'}
            className={`flex items-center gap-1.5 p-2 sm:px-2.5 rounded-lg transition-colors cursor-pointer ${
              activeTab === 'profile' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            {publicHandle && (
              <span className="hidden lg:inline text-xs font-medium max-w-[110px] truncate">
                {publicHandle.startsWith('@') ? publicHandle : `@${publicHandle}`}
              </span>
            )}
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('accounts')}
              title="Accounts System (Admin)"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'accounts' ? 'bg-cyan-600 text-white' : 'text-cyan-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setActiveTab('settings')}
            title="Settings"
            className={`p-2 rounded-lg transition-colors ${
              activeTab === 'settings' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
