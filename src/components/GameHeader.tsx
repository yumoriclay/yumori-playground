import type { ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { IconBack, IconMusic, IconSound } from './Icons';

/** Compact header shown inside games: back, title, stats slot, audio toggles. */
export default function GameHeader({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) {
  const { t, settings, setMusic, setSfx, sfx } = useApp();
  return (
    <header className="game-header">
      <button className="icon-btn" onClick={onBack} aria-label={t.common.back}>
        <IconBack size={22} />
      </button>
      <h1 className="game-title">{title}</h1>
      <div className="game-header-right">
        <button className={`icon-btn sm ${settings.music ? '' : 'muted'}`} onClick={() => { setMusic(!settings.music); sfx('switch'); }} aria-pressed={settings.music} aria-label={t.settings.music}>
          <IconMusic size={18} off={!settings.music} />
        </button>
        <button className={`icon-btn sm ${settings.sfx ? '' : 'muted'}`} onClick={() => setSfx(!settings.sfx)} aria-pressed={settings.sfx} aria-label={t.settings.sfx}>
          <IconSound size={18} off={!settings.sfx} />
        </button>
      </div>
      {children && <div className="game-stats">{children}</div>}
    </header>
  );
}
