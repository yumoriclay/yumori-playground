import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import Modal from './Modal';
import { IconLock } from './Icons';
import { packById } from '../data/specials';
import { activeEvents, eventOfPack } from '../data/events';
import { navigate } from '../hooks/useHashRoute';

/**
 * One shared "this is an exclusive item" sheet for every game. Games call
 * openSpecial() when a locked code/event item is tapped; <SpecialLockHost />
 * (mounted once in App) shows where to get it.
 */
interface Req { pack: string; label: string; art: ReactNode }
let show: ((r: Req) => void) | null = null;
export const openSpecial = (r: Req) => show?.(r);

/** small chip on locked exclusive items: "Code" or "Event" */
export function SpecialTag({ pack }: { pack: string }) {
  const { t } = useApp();
  const def = packById(pack);
  if (!def) return null;
  return (
    <span className={`special-tag ${def.kind}`}>
      <IconLock size={10} /> {def.kind === 'code' ? t.special.codeTag : t.special.eventTag}
    </span>
  );
}

export function SpecialLockHost() {
  const { t, sfx, progress } = useApp();
  const [req, setReq] = useState<Req | null>(null);
  useEffect(() => {
    show = (r) => {
      sfx('select');
      setReq(r);
    };
    return () => {
      show = null;
    };
  }, [sfx]);

  const def = req ? packById(req.pack) : null;
  const ev = def?.kind === 'event' ? eventOfPack(def.id) : null;
  const run = ev ? activeEvents().find((r) => r.def.id === ev.id) : null;
  const got = run ? progress.extras.events[run.instance] ?? 0 : 0;
  const go = (path: string) => {
    setReq(null);
    navigate(path);
  };

  return (
    <Modal open={!!req} onClose={() => setReq(null)} labelledBy="special-title">
      {req && def && (
        <div className="buy-sheet special-sheet">
          <div className="special-art" style={{ background: `radial-gradient(circle at 50% 40%, #fff, ${def.color})` }}>{req.art}</div>
          <p className="card-kicker">{t.special.exclusive} · {t.special.packs[def.id].name}</p>
          <h2 id="special-title" className="modal-title">{req.label}</h2>
          {def.kind === 'code' ? (
            <>
              <p className="modal-body">{t.special.codeLocked}</p>
              <div className="modal-actions">
                <button className="btn" onClick={() => setReq(null)}>{t.common.close}</button>
                <button className="btn btn-primary" onClick={() => go('/redeem')}>
                  {t.special.enterCode}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="modal-body">{t.special.eventLocked(t.special.eventNames[ev?.id ?? def.id] ?? '')}</p>
              <p className="badge-desc">{run ? t.special.eventNow(Math.max(0, run.def.goal - got), run.def.goal) : t.special.eventLater}</p>
              <div className="modal-actions">
                <button className="btn" onClick={() => setReq(null)}>{t.common.close}</button>
                {run && <button className="btn btn-primary" onClick={() => go('/')}>{t.special.seeEvent}</button>}
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
