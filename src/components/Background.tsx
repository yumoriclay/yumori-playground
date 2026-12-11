import { memo } from 'react';
import { ArtIcon } from '../assets/art/art';

/** Soft dreamy decorative layer behind every page. Pure CSS animation. */
function Background() {
  return (
    <div className="bg-world" aria-hidden="true">
      <div className="bg-glow g1" />
      <div className="bg-glow g2" />
      <div className="bg-glow g3" />
      <div className="bg-cloud c1"><ArtIcon id="cloud" size={110} /></div>
      <div className="bg-cloud c2"><ArtIcon id="cloud" size={80} /></div>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="bg-twinkle" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%`, animationDelay: `${(i % 7) * 0.7}s` }} />
      ))}
      <div className="bg-hills">
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" width="100%" height="100%">
          <path d="M0 50 C 60 20 120 30 180 45 C 240 60 300 20 400 35 L400 80 L0 80Z" fill="#d8f5e7" />
          <path d="M0 62 C 80 45 160 70 240 58 C 300 50 350 60 400 52 L400 80 L0 80Z" fill="#bfefd8" />
        </svg>
      </div>
    </div>
  );
}

export default memo(Background);
