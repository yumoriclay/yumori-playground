import { useEffect, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import Modal from './Modal';
import Yumori, { type Expression } from './Yumori';
import Celebration from './Celebration';
import StarRow from './StarRow';
import { useApp } from '../context/AppContext';

interface Props {
  open: boolean;
  title: string;
  body?: ReactNode;
  stars?: number;
  earned?: number;
  extra?: ReactNode;
  expression?: Expression;
  primary: { label: string; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
}

export default function WinScreen({ open, title, body, stars, earned, extra, expression = 'sparkle', primary, secondary }: Props) {
  const { t, sfx } = useApp();
  useEffect(() => {
    if (open) sfx('win');
  }, [open, sfx]);
  return (
    <Modal open={open} labelledBy="win-title" className="win-card">
      {open && <Celebration />}
      <motion.div initial={{ y: 20, scale: 0.6 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.1 }} className="win-yumori">
        <Yumori expression={expression} size={130} wave />
      </motion.div>
      <h2 id="win-title" className="modal-title">{title}</h2>
      {typeof stars === 'number' && <StarRow value={stars} />}
      {body && <p className="modal-body">{body}</p>}
      {extra}
      {!!earned && (
        <motion.div className="earned-pill" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1, type: 'spring' }}>
          {t.common.starsEarned(earned)}
        </motion.div>
      )}
      <div className="modal-actions">
        {secondary && (
          <button className="btn btn-soft" onClick={secondary.onClick}>
            {secondary.label}
          </button>
        )}
        <button className="btn btn-primary" onClick={primary.onClick}>
          {primary.label}
        </button>
      </div>
    </Modal>
  );
}
