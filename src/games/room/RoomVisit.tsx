import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import Yumori, { type Expression } from '../../components/Yumori';
import { IconEdit } from '../../components/Icons';
import type { GardenItem, SavedRoom } from '../../services/progress';
import type { SfxName } from '../../services/audio';
import RoomCanvas from './RoomCanvas';
import { ACTIVITIES, ALL_ACTS, FLOOR_Y, RH, RW, roomItem } from './roomData';

/** where Yumori stands to use a piece of furniture (in room coordinates) */
function spotFor(it: GardenItem) {
  const wall = roomItem(it.type)?.wall;
  const y = wall ? FLOOR_Y + 60 : Math.min(RH - 12, Math.max(FLOOR_Y + 24, it.y + 26 * it.s));
  const x = Math.min(RW - 30, Math.max(30, it.x + (wall ? 0 : 34 * it.s * (it.x > RW / 2 ? -1 : 1))));
  return { x, y };
}

/**
 * Visiting a saved room: Yumori wanders around and uses the furniture.
 * Tap a piece of furniture to send Yumori there; tap Yumori to say hi.
 */
export default function RoomVisit({ room, onBack, onEdit, onToggleNight }: { room: SavedRoom; onBack: () => void; onEdit: () => void; onToggleNight: (night: boolean) => void }) {
  const { t, sfx, voice, update, progress } = useApp();
  const [night, setNight] = useState(!!room.night);
  const [pos, setPos] = useState({ x: RW / 2, y: FLOOR_Y + 90 });
  const [mood, setMood] = useState<Expression>('happy');
  const [bubble, setBubble] = useState<{ k: number; text: string } | null>(null);
  const [walking, setWalking] = useState(false);
  const [walkMs, setWalkMs] = useState(600);
  const [facing, setFacing] = useState<1 | -1>(1);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const lastTarget = useRef<string | null>(null);
  const usable = room.items.filter((i) => ACTIVITIES[i.type]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);

  const setLights = useCallback((n: boolean) => {
    setNight(n);
    onToggleNight(n);
  }, [onToggleNight]);

  const visit = useCallback(
    (it: GardenItem, fromTap: boolean) => {
      if (busy.current && !fromTap) return;
      timers.current.forEach((x) => window.clearTimeout(x));
      timers.current = [];
      busy.current = true;
      lastTarget.current = it.uid;
      const a = ACTIVITIES[it.type];
      const to = spotFor(it);
      const dist = Math.hypot(to.x - pos.x, to.y - pos.y);
      const ms = Math.max(500, Math.min(2200, dist * 9));
      setFacing(to.x < pos.x ? -1 : 1);
      setWalking(true);
      setWalkMs(ms);
      setMood('happy');
      setBubble(null);
      setPos(to);
      if (fromTap) sfx('tap');
      later(() => {
        setWalking(false);
        setMood(a.mood as Expression);
        setBubble({ k: Date.now(), text: a.bubble });
        sfx(a.sfx as SfxName);
        if (a.act === 'nap') voice('yawn');
        else if (a.mood === 'yum') voice('yum');
        else if (a.mood === 'curious') voice('curious');
        else if (a.mood === 'love' || a.mood === 'giggle' || a.mood === 'excited') voice('happy');
        if (a.act === 'lights') setLights(!night);
        if (!(progress.room.acts ?? []).includes(a.act)) update((p) => ({ ...p, room: { ...p.room, acts: [...new Set([...(p.room.acts ?? []), a.act])] } }));
        later(() => {
          busy.current = false;
          setBubble(null);
          setMood(a.act === 'nap' ? 'yawn' : 'happy');
        }, a.act === 'nap' ? 4200 : 2600);
      }, ms);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos, night, progress.room.acts, sfx, voice, update, setLights],
  );

  // wander on its own every few seconds
  useEffect(() => {
    if (!usable.length) return;
    const id = window.setInterval(() => {
      if (busy.current) return;
      const choices = usable.filter((i) => i.uid !== lastTarget.current && ACTIVITIES[i.type].act !== 'lights');
      const pick = (choices.length ? choices : usable)[Math.floor(Math.random() * (choices.length || usable.length))];
      visit(pick, false);
    }, 5200);
    const calm = usable.filter((i) => ACTIVITIES[i.type].act !== 'lights');
    const first = window.setTimeout(() => calm.length && visit(calm[Math.floor(Math.random() * calm.length)], false), 1200);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [usable.length, visit]); // eslint-disable-line react-hooks/exhaustive-deps

  const acts = progress.room.acts ?? [];

  return (
    <div className="game-screen room-game">
      <GameHeader title={room.name} onBack={onBack}>
        <button className="btn btn-small btn-soft" onClick={() => { sfx('switch'); setLights(!night); }} aria-pressed={night}>
          {night ? '🌙' : '💡'} {night ? t.room.lightsOff : t.room.lightsOn}
        </button>
      </GameHeader>
      <div className="room-wrap visit">
        <RoomCanvas
          items={room.items}
          theme={room.theme}
          night={night}
          idPrefix="visit"
          onItemDown={(e, it) => {
            e.stopPropagation();
            if (ACTIVITIES[it.type]) visit(it, true);
            else sfx('pop');
          }}
        />
        <motion.button
          className="room-yumori"
          style={{ left: 0, top: 0 }}
          animate={{ left: `${(pos.x / RW) * 100}%`, top: `${(pos.y / RH) * 100}%` }}
          transition={{ duration: walkMs / 1000, ease: 'easeInOut' }}
          onClick={() => { sfx('pop'); voice('laugh'); setMood('giggle'); setBubble({ k: Date.now(), text: '♡' }); }}
          aria-label={t.dress.tapYumori}
        >
          <div className={`ry-body ${walking ? 'walking' : ''}`} style={{ transform: `scaleX(${facing})` }}>
            <Yumori expression={mood} size={74} alive={false} />
          </div>
          <AnimatePresence>
            {bubble && (
              <motion.span key={bubble.k} className="ry-bubble" initial={{ opacity: 0, y: 6, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>
                {bubble.text}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
      <p className="muted-text center room-visit-hint">{usable.length ? t.room.visitHint : t.room.visitEmpty}</p>
      <div className="room-acts card">
        <strong>{t.room.actsTitle(acts.length, ALL_ACTS.length)}</strong>
        <div className="room-acts-row">
          {ALL_ACTS.map((a) => <span key={a} className={acts.includes(a) ? 'on' : ''} title={t.room.acts[a]}>{acts.includes(a) ? t.room.acts[a] : '?'}</span>)}
        </div>
      </div>
      <div className="room-visit-actions">
        <button className="btn btn-primary" onClick={onEdit}><IconEdit size={18} /> {t.room.decorate}</button>
      </div>
    </div>
  );
}
