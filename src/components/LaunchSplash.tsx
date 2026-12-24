import React, { useEffect, useState } from 'react';

interface LaunchSplashProps {
  /** When true, the splash may finish after the final E logo hold period. */
  isReady: boolean;
  onComplete: () => void;
}

type SplashPhase = 'zyvalin' | 'transition' | 'echoform' | 'exit';

export const LaunchSplash: React.FC<LaunchSplashProps> = ({ isReady, onComplete }) => {
  const [phase, setPhase] = useState<SplashPhase>('zyvalin');
  const [timelineDone, setTimelineDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('echoform');
      const t = window.setTimeout(() => setTimelineDone(true), 700);
      return () => window.clearTimeout(t);
    }

    const tTransition = window.setTimeout(() => setPhase('transition'), 1250);
    const tEchoform = window.setTimeout(() => setPhase('echoform'), 1950);
    const tHoldDone = window.setTimeout(() => setTimelineDone(true), 3150);

    return () => {
      window.clearTimeout(tTransition);
      window.clearTimeout(tEchoform);
      window.clearTimeout(tHoldDone);
    };
  }, []);

  useEffect(() => {
    if (!timelineDone || !isReady) return;
    setPhase('exit');
    const tExit = window.setTimeout(() => onComplete(), 420);
    return () => window.clearTimeout(tExit);
  }, [timelineDone, isReady, onComplete]);

  const handleSkip = () => {
    if (!isReady) return;
    setPhase('exit');
    window.setTimeout(() => onComplete(), 250);
  };

  const showZ = phase === 'zyvalin';
  const showFlash = phase === 'transition';
  const showE = phase === 'echoform' || phase === 'transition' || phase === 'exit';

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#010103] flex flex-col items-center justify-center p-6 overflow-hidden transition-opacity duration-400 ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={handleSkip}
    >
      {/* Subtle cosmic radial energy aura */}
      <div
        className={`absolute w-[480px] h-[480px] rounded-full blur-[120px] pointer-events-none transition-all duration-700 ${
          showFlash
            ? 'bg-gradient-to-tr from-cyan-400/45 via-violet-500/40 to-fuchsia-500/45 scale-125 opacity-100'
            : showZ
            ? 'bg-gradient-to-tr from-cyan-500/20 via-blue-600/15 to-fuchsia-500/20 scale-95 opacity-80'
            : 'bg-gradient-to-tr from-cyan-400/25 via-purple-600/20 to-fuchsia-500/25 scale-105 opacity-90'
        }`}
      />

      {/* Logo Stage: Z morphs smoothly into E */}
      <div className="relative w-60 h-60 sm:w-72 sm:h-72 flex items-center justify-center">
        {/* Stage 1: ZYVALIN Company Z Identity */}
        <img
          src="/assets/zyvalin-logo-full.png"
          alt="ZYVALIN Company Logo"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-contain transition-all duration-700 ease-out ${
            showZ
              ? 'opacity-100 scale-100 blur-0 rotate-0'
              : 'opacity-0 scale-115 blur-md -rotate-6 pointer-events-none'
          }`}
        />

        {/* Transition flash ring between Z and E */}
        <div
          className={`absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border border-cyan-300/60 transition-all duration-700 pointer-events-none ${
            showFlash ? 'scale-150 opacity-80' : 'scale-75 opacity-0'
          }`}
        />

        {/* Stage 2 & Final Splash Identity: ECHOFORM E Logo */}
        <img
          src="/assets/echoform-e-logo-full.png"
          alt="ECHOFORM — A branch of Zyvalin"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-contain transition-all duration-700 ease-out ${
            phase === 'zyvalin'
              ? 'opacity-0 scale-90 blur-md rotate-6 pointer-events-none'
              : showE
              ? 'opacity-100 scale-100 blur-0 rotate-0'
              : 'opacity-0'
          }`}
        />
      </div>

      {/* Caption synced to active brand stage */}
      <div className="relative z-10 mt-6 h-14 text-center flex flex-col items-center justify-start">
        <span
          className={`block text-base sm:text-lg font-extrabold tracking-[0.28em] bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 bg-clip-text text-transparent transition-all duration-500 ${
            showFlash ? 'opacity-40 scale-95' : 'opacity-100 scale-100'
          }`}
        >
          {showZ ? 'ZYVALIN' : 'ZYVALIN ECHOFORM'}
        </span>
        <span className="block text-[10px] uppercase font-semibold tracking-[0.22em] text-violet-300/90 mt-1.5 transition-opacity duration-500">
          {showZ
            ? 'Parent Company'
            : !isReady && timelineDone
            ? 'Preparing Living Experiences...'
            : 'A Branch of Zyvalin'}
        </span>
      </div>

      {isReady && phase !== 'exit' && (
        <span className="absolute bottom-8 text-[10px] uppercase tracking-widest text-zinc-500">
          Tap to enter
        </span>
      )}
    </div>
  );
};
