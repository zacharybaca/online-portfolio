import { useEffect, useState, useCallback } from 'react';
import './intro-preloader.css';

const STORAGE_KEY = 'stack_by_zach_intro_seen';
const FADE_DURATION_MS = 650;

export default function IntroPreloader({
  videoSrc = '/stack-by-zach-intro.mp4',
  posterSrc,
  onComplete,
}) {
  const [status, setStatus] = useState(() => {
    try {
      const seen = window.sessionStorage.getItem(STORAGE_KEY) === 'true';
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return seen || prefersReduced ? 'hidden' : 'playing';
    } catch {
      return 'playing';
    }
  });

  const finishIntro = useCallback(() => {
    if (status !== 'playing') return;

    try {
      window.sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    setStatus('fading');
    window.setTimeout(() => {
      setStatus('hidden');
      onComplete?.();
    }, FADE_DURATION_MS);
  }, [status, onComplete]);

  // Lock page scrolling while the intro covers the viewport
  useEffect(() => {
    if (status === 'hidden') return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [status]);

  // Allow pressing Escape to skip
  useEffect(() => {
    if (status !== 'playing') return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') finishIntro();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, finishIntro]);

  if (status === 'hidden') return null;

  return (
    <div
      className={`intro-preloader ${status === 'fading' ? 'intro-preloader--fading' : ''}`}
      role="dialog"
      aria-label="Stack by Zach introduction"
      aria-modal="true"
    >
      <video
        className="intro-preloader__video"
        src={videoSrc}
        poster={posterSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishIntro}
        onError={finishIntro}
      />

      <button
        type="button"
        className="intro-preloader__skip"
        onClick={finishIntro}
        aria-label="Skip introduction video"
      >
        Skip intro
      </button>
    </div>
  );
}
