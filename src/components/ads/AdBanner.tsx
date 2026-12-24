import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';

interface AdBannerProps {
  onRewardClick?: () => void;
}

export const AdBanner: React.FC<AdBannerProps> = ({ onRewardClick }) => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="w-full bg-gradient-to-r from-violet-950/60 via-zinc-900 to-cyan-950/50 border-y border-violet-500/30 px-4 py-3 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-3">
        <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-500/40 text-[10px] uppercase font-bold text-violet-300 tracking-wider">
          Sponsored by ZYVALIN Ads
        </span>
        <p className="text-xs text-zinc-300">
          Unlock 50 free cloud processing credits with <strong className="text-cyan-400">ZYVALIN ECHOFORM</strong> Rewarded Pass.
        </p>
      </div>

      <div className="flex items-center gap-3">
        {onRewardClick && (
          <button
            onClick={onRewardClick}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold hover:scale-105 transition-transform cursor-pointer flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Watch Ad for Credits
          </button>
        )}
        <button
          onClick={() => setDismissed(true)}
          className="text-zinc-400 hover:text-white p-1"
          title="Dismiss ad"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
