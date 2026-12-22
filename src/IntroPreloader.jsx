import { useEffect, useRef, useState, useCallback } from 'react';
import './intro-preloader.css';

const STORAGE_KEY = 'stack_by_zach_intro_seen';
const FADE_DURATION_MS = 650;

export default function IntroPreloader({
  videoSrc = '/stack-by-zach-intro.mp4',
  posterSrc,
  maxDurationMs = 12000, // Failsafe if the video stalls or fails to fire onEnded
  onComplete,
}) {
  const videoRef = useRef(null);
  const finishedRef = useRef(false);

  const [status, setStatus] = useState(() => {
    try {
      const seen = window.sessionStorage.getItem(STORAGE_KEY) === 'true';
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return seen || prefersReduced ? 'hidden' : 'playing';
    } catch {
      return 'playing';
    }
  });

  const finishIntro = useCallback(
    (markSeen = true) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      if (markSeen) {
        try {
          window.sessionStorage.setItem(STORAGE_KEY, 'true');
        } catch {
          // Ignore storage errors in restricted browsing modes
        }
      }

      setStatus('fading');
      window.setTimeout(() => {
        setStatus('hidden');
        onComplete?.();
      }, FADE_DURATION_MS);
    },
    [onComplete]
  );

  // Start playback explicitly and set a failsafe timer
  useEffect(() => {
    if (status !== 'playing') return undefined;

    const video = videoRef.current;
    if (video) {
      video.muted = true; // Ensure browser allows autoplay
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Intro video autoplay was prevented:', err);
        });
      }
    }

    const fallbackTimer = window.setTimeout(() => {
      finishIntro(true);
    }, maxDurationMs);

    return () => window.clearTimeout(fallbackTimer);
  }, [status, maxDurationMs, finishIntro]);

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
      if (event.key === 'Escape') finishIntro(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, finishIntro]);

  const handleVideoError = (event) => {
    console.error(
      `IntroPreloader failed to load video at "${videoSrc}". Check that the file exists in your public/ folder and matches the exact filename.`,
      event
    );
    // Keep the poster visible briefly instead of flashing off immediately
    window.setTimeout(() => finishIntro(false), 3000);
  };

  if (status === 'hidden') return null;

  return (
    <div
      className={`intro-preloader ${status === 'fading' ? 'intro-preloader--fading' : ''}`}
      role="dialog"
      aria-label="Stack by Zach introduction"
      aria-modal="true"
    >
      <video
        ref={videoRef}
        className="intro-preloader__video"
        src={videoSrc}
        poster={posterSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={() => finishIntro(true)}
        onError={handleVideoError}
      />

      <button
        type="button"
        className="intro-preloader__skip"
        onClick={() => finishIntro(true)}
        aria-label="Skip introduction video"
      >
        Skip intro
      </button>
    </div>
  );
}
