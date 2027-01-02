import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ArtIcon } from '../../assets/art/art';
import { activeEvents } from '../../data/events';
import { recipeById } from './cafeRecipes';
import { PACE, guestsPerDay, type Pace } from './cafeWorld';
import { useCafeStore } from './useCafeStore';
import CafeDay from './CafeDay';
import { CafeChef, CafeScene, StoryDialog, useChef, type StoryLine } from './CafeScene';
import { Awards, Diary, GuestBook, Kitchen, Shop } from './CafeSheets';
import CookBook from './lab/CookBook';
import type { CafeRecipe } from './cafeRecipes';
import PartyOrder from './party/PartyOrder';
import { guestById } from './cafeWorld';
import { letterAt } from './party/partyData';
import TestKitchen, { StationOverlay, type Station } from './lab/TestKitchen';
import { SPECIALS } from './lab/flavors';

const ALL_SPECIALS = SPECIALS.filter((s) => !s.event).map((s) => `special:${s.id}`);
import './cafe2.css';
import './party/party.css';
import './lab/lab.css';

type Sheet = 'recipes' | 'guests' | 'shop' | 'kitchen' | 'diary' | 'awards' | null;

interface DayEnd {
  day: number;
  served: number;
  guests: number;
  sales: number;
  tips: number;
  costs: number;
  stars: number;
  maxStars: number;
  rep: number;
  best?: string;
  xp: number;
  global: number;
}

/**
 * Yumori's Little Café: the café's own home — open for a day of guests,
 * read the recipe book, meet guests, decorate and upgrade, and keep a diary.
 */
export default function CafeHome() {
  const { t, sfx, voice, awardStars, markPlayed } = useApp();
  const store = useCafeStore();
  const { cafe, lvl } = store;
  const [open, setOpen] = useState(false);
  const [lab, setLab] = useState(false);
  const [party, setParty] = useState(false);
  const [practice, setPractice] = useState<{ station: Station | null; recipe?: CafeRecipe } | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [story, setStory] = useState<{ lines: StoryLine[]; title: string; id?: string } | null>(null);
  const [end, setEnd] = useState<DayEnd | null>(null);
  const chef = useChef();
  const terrace = cafe.upgrades.includes('terrace');
  const event = useMemo(() => activeEvents()[0], []);

  const play = useCallback(
    (id: keyof typeof t.cafe2.story, key: string = id) => {
      if (cafe.story[key]) return false;
      setStory({ lines: t.cafe2.story[id] as StoryLine[], title: t.cafe2.chapters[id][0], id: key });
      return true;
    },
    [cafe.story, t],
  );

  // story chapters appear when their moment comes (one at a time)
  useEffect(() => {
    if (open || story || end || sheet || party) return;
    if (play('opening')) return;
    if (cafe.counters.days >= 1 && play('firstGuests')) return;
    if (lvl.level >= 3 && play('recipeCard')) return;
    if (cafe.counters.bought >= 1 && play('firstDecor')) return;
    if (terrace && play('terrace')) return;
    if (event && cafe.counters.days >= 1 && play('seasonal', `seasonal:${event.instance}`)) return;
    if (cafe.rep >= 80) play('starCafe');
  }, [cafe.counters.bought, cafe.counters.days, cafe.rep, end, event, lvl.level, open, party, play, sheet, story, terrace]);

  // Yumori keeps busy in the café
  useEffect(() => {
    if (open) return;
    const id = window.setInterval(() => {
      if (performance.now() < chef.busyUntil.current) return;
      const a = (['stir', 'taste', 'look', 'flour', 'nap'] as const)[Math.floor(Math.random() * 5)];
      chef.say(a, a === 'nap' ? 3200 : 2200, t.cafe2.chef.idle[a] ?? '');
      if (a === 'flour') window.setTimeout(() => voice('sneeze'), 500);
    }, 7000 + Math.random() * 4000);
    return () => window.clearInterval(id);
  }, [chef, open, t, voice]);

  const lastTap = useRef(0);
  const tapChef = () => {
    const now = performance.now();
    if (now - lastTap.current < 600) return;
    lastTap.current = now;
    const lines = t.cafe2.chef.tap;
    voice('happy');
    chef.say(Math.random() < 0.5 ? 'cheer' : 'dance', 1600, lines[Math.floor(Math.random() * lines.length)]);
  };

  const setPace = (p: Pace) => {
    sfx('switch');
    store.set((s) => ({ ...s, pace: p }));
  };

  if (practice) return <StationOverlay station={practice.station} recipe={practice.recipe} store={store} onDone={() => { setPractice(null); setSheet('recipes'); }} />;
  if (party) return <PartyOrder store={store} onBack={() => { setParty(false); sfx('select'); }} />;
  if (lab) return <TestKitchen store={store} onBack={() => { setLab(false); sfx('select'); }} />;
  if (open) {
    return (
      <CafeDay
        store={store}
        onClose={(r) => {
          store.endDay(r, r.auto);
          const global = r.served ? Math.min(5, 1 + Math.floor(r.stars / 6)) : 0;
          if (global) awardStars(global);
          setOpen(false);
          setEnd({ ...r, global });
          window.setTimeout(() => sfx(r.served ? 'win' : 'select'), 200);
        }}
      />
    );
  }

  const repStars = (cafe.rep / 20).toFixed(1);
  const pace = cafe.pace;
  const writer = guestById(letterAt(cafe.party.at).guest)!;
  const tiles: { id: Exclude<Sheet, null>; art: string; badge?: string }[] = [
    { id: 'recipes', art: 'memoryBook', badge: `${store.recipes.length}` },
    { id: 'guests', art: 'bunny', badge: `${Object.keys(cafe.guests).length}` },
    { id: 'shop', art: 'paperLantern' },
    { id: 'kitchen', art: 'chefHat', badge: `${cafe.upgrades.length}` },
    { id: 'diary', art: 'mapScroll' },
    { id: 'awards', art: 'ribbon', badge: `${Object.keys(cafe.achievements).length}` },
  ];

  return (
    <div className="game-screen cafe2-home">
      <GameHeader title={t.games.cafe.name} onBack={() => navigate('/')}>
        <span className="stat"><small>{t.cafe2.coins}</small><b className="coin-text">● {cafe.coins}</b></span>
      </GameHeader>

      <CafeScene placed={cafe.placed} terrace={terrace} chef={<button className="chef-btn" onClick={tapChef} aria-label={t.cafe2.tapYumori}><CafeChef act={chef.act} line={chef.line} size={96} /></button>} />

      <div className="cafe2-body">
        <div className="card c2-status">
          <div className="c2s-level">
            <span className="c2-lv">Lv {lvl.level}</span>
            <div className="grow">
              <small>{t.cafe2.cafeLevel}</small>
              <div className="c2-xp"><span style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div>
              <small className="dim">{lvl.into}/{lvl.need} xp</small>
            </div>
          </div>
          <div className="c2s-row">
            <span><small>{t.cafe2.reputation}</small><b>★ {repStars}</b></span>
            <span><small>{t.cafe2.dayLabel}</small><b>{cafe.day}</b></span>
            <span><small>{t.cafe2.served}</small><b>{cafe.counters.orders}</b></span>
          </div>
        </div>

        <div className="segmented wide" role="radiogroup" aria-label={t.cafe2.paceLabel}>
          {(['relaxed', 'normal', 'busy'] as Pace[]).map((p) => (
            <button key={p} role="radio" aria-checked={pace === p} className={pace === p ? 'on' : ''} onClick={() => setPace(p)}>
              {t.cafe2.pace[p][0]}
            </button>
          ))}
        </div>
        <p className="muted-text center">{t.cafe2.pace[pace][1]}{PACE[pace].coins > 1 ? ` · ${t.cafe2.paceBonus(Math.round((PACE[pace].coins - 1) * 100))}` : ''}</p>

        <motion.button className="btn btn-primary btn-big c2-open" whileTap={{ scale: 0.96 }} onClick={() => { sfx('bell'); markPlayed('cafe'); setOpen(true); }}>
          🔔 {t.cafe2.open(cafe.day)}
        </motion.button>
        <p className="muted-text center small">{t.cafe2.todayGuests(guestsPerDay(lvl.level, terrace))}</p>

        <motion.button className="lab-tile pt-tile" whileTap={{ scale: 0.96 }} onClick={() => { sfx('open'); setParty(true); }}>
          <ArtIcon id={writer.art} size={46} />
          <span>
            <strong>{t.lab.party.title}</strong>
            <small>{cafe.party.cake ? t.lab.party.waiting : t.lab.party.tile(t.cafe2.guests[writer.id]?.name ?? '')}</small>
          </span>
          <b aria-hidden>▸</b>
        </motion.button>

        <motion.button className="lab-tile" whileTap={{ scale: 0.96 }} onClick={() => { sfx('open'); setLab(true); }}>
          <ArtIcon id="cake" size={46} />
          <span>
            <strong>{t.lab.kitchen.tile}</strong>
            <small>{t.lab.kitchen.discoveries(Object.keys(cafe.discoveries).filter((k) => ALL_SPECIALS.includes(k)).length, ALL_SPECIALS.length)}</small>
          </span>
          <b aria-hidden>▸</b>
        </motion.button>

        <div className="c2-tiles">
          {tiles.map((x) => (
            <motion.button key={x.id} className="c2-tile" whileTap={{ scale: 0.94 }} onClick={() => { sfx('open'); setSheet(x.id); }}>
              <ArtIcon id={x.art} size={40} />
              <span>{t.cafe2.tiles[x.id]}</span>
              {x.badge && <b className="c2-tile-badge">{x.badge}</b>}
            </motion.button>
          ))}
        </div>
      </div>

      <CookBook open={sheet === 'recipes'} onClose={() => setSheet(null)} store={store} onCook={(station, recipe) => { setSheet(null); setPractice({ station, recipe }); }} />
      <GuestBook open={sheet === 'guests'} onClose={() => setSheet(null)} store={store} onStory={(lines, title) => { setSheet(null); setStory({ lines, title }); }} />
      <Shop open={sheet === 'shop'} onClose={() => setSheet(null)} store={store} />
      <Kitchen open={sheet === 'kitchen'} onClose={() => setSheet(null)} store={store} />
      <Diary open={sheet === 'diary'} onClose={() => setSheet(null)} store={store} onStory={(lines, title) => { setSheet(null); setStory({ lines, title }); }} />
      <Awards open={sheet === 'awards'} onClose={() => setSheet(null)} store={store} />

      <StoryDialog
        lines={story?.lines ?? null}
        title={story?.title}
        onDone={() => {
          if (story?.id) store.seeStory(story.id);
          setStory(null);
        }}
      />

      <WinScreen
        open={!!end}
        title={end && end.served ? (end.stars >= end.maxStars * 0.8 ? t.cafe2.greatDay : t.cafe2.dayDone) : t.cafe2.quietDay}
        body={end ? t.cafe2.dayLine(end.served, end.guests) : ''}
        earned={end?.global || undefined}
        expression="happy"
        extra={end ? (
          <div className="c2-results">
            <div><small>{t.cafe2.stats.sales}</small><b className="coin-text">+{end.sales}</b></div>
            <div><small>{t.cafe2.stats.tips}</small><b className="coin-text">+{end.tips}</b></div>
            <div><small>{t.cafe2.stats.costs}</small><b className="coin-text">−{end.costs}</b></div>
            <div className="total"><small>{t.cafe2.profit}</small><b className="coin-text">● {end.sales + end.tips - end.costs}</b></div>
            <div><small>{t.cafe2.reputation}</small><b>{end.rep >= 0 ? '+' : ''}{(end.rep / 20).toFixed(2)} ★</b></div>
            <div><small>XP</small><b>+{end.xp}</b></div>
            {end.best && (
              <div className="best"><ArtIcon id={recipeById(end.best)?.art ?? 'cake'} size={34} /><small>{t.cafe2.bestDish}: {t.cafe2.recipes[end.best]?.[0]}</small></div>
            )}
          </div>
        ) : undefined}
        primary={{ label: t.cafe2.backToCafe, onClick: () => setEnd(null) }}
      />
    </div>
  );
}
