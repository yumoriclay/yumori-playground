import { useApp } from '../context/AppContext';
import { applyUpdate, BUILD, checkUpdate, useUpdate } from '../services/updater';

/** a small pill at the top while a new version is coming in */
export function UpdateBar() {
  const { t } = useApp();
  const s = useUpdate();
  if (s !== 'loading' && s !== 'ready') return null;
  return (
    <div className="update-bar" role="status">
      <span>{s === 'ready' ? t.update.ready : t.update.loading}</span>
      {s === 'ready' && <button className="btn btn-primary btn-small" onClick={() => void applyUpdate().catch(() => {})}>{t.update.now}</button>}
    </div>
  );
}

export function UpdateCard() {
  const { t, lang, sfx } = useApp();
  const s = useUpdate();
  const made = new Date(Number(BUILD)).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <section className="card">
      <h2 className="card-title">{t.update.title}</h2>
      <p>{t.update.made} {made}</p>
      {s !== 'idle' && <p role="status">{t.update[s]}</p>}
      {s === 'ready' || s === 'loading'
        ? <button className="btn btn-primary" onClick={() => void applyUpdate().catch(() => {})}>{t.update.now}</button>
        : <button className="btn btn-soft" disabled={s === 'checking'} onClick={() => { sfx('tap'); void checkUpdate(); }}>{t.update.check}</button>}
    </section>
  );
}
