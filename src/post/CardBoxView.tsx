import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import Yumori from '../components/Yumori';
import { ConfirmModal } from '../components/Modal';
import { navigate } from '../hooks/useHashRoute';
import CardArt from './CardArt';
import { cardRoute, decodeCard, dropCard, loadBox, type CardBox, type Kept } from './card';

export default function CardBoxView({ onMake }: { onMake: () => void }) {
  const { t, lang, sfx } = useApp();
  const P = t.post;
  const [box, setBox] = useState<CardBox>(loadBox);
  const [del, setDel] = useState<{ kind: keyof CardBox; code: string } | null>(null);
  const cards = useMemo(() => new Map([...box.sent, ...box.got].map((k) => [k.code, decodeCard(k.code)!])), [box]);
  const row = (kind: keyof CardBox, list: Kept[]) => list.length > 0 && (
    <section key={kind}>
      <h2 className="post-h">{P[kind]} ({list.length})</h2>
      <div className="post-box">
        {list.map((k) => {
          const c = cards.get(k.code)!;
          const who = kind === 'got' ? c.from : c.to;
          return (
            <div key={k.code}>
              <button type="button" className="post-thumb" onClick={() => { sfx('open'); navigate(`${cardRoute(k.code, lang)}&${kind === 'sent' ? 'own' : 'kept'}=1`); }}><CardArt card={c} /></button>
              <p><span><b>{who || '♥'}</b><small>{new Date(k.at).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' })}</small></span>
                <button type="button" className="icon-btn sm ghost" aria-label={P.delete} onClick={() => { sfx('tap'); setDel({ kind, code: k.code }); }}>✕</button></p>
            </div>
          );
        })}
      </div>
    </section>
  );
  return (
    <>
      {row('got', box.got)}
      {row('sent', box.sent)}
      {!cards.size && <div className="empty-state"><Yumori expression="curious" size={90} /><p>{P.empty}</p><button type="button" className="btn btn-primary" onClick={onMake}>{P.make}</button></div>}
      {createPortal(<ConfirmModal open={!!del} title={P.deleteAsk} confirmLabel={P.delete} cancelLabel={P.keep} danger onCancel={() => setDel(null)} onConfirm={() => { sfx('remove'); setBox(dropCard(del!.kind, del!.code)); setDel(null); }} />, document.body)}
    </>
  );
}
