import { useEffect, useMemo, useState } from 'react';
import { DayPanel } from '../components/DetailModals.jsx';
import { addDays, daysInMonth, fmt, pad, todayKey, WEEK } from '../lib/utils.js';

export default function CalendarView({ s, period, setPeriod, onEdit }) {
  const today = todayKey();
  const { y, m } = period;
  const ym = `${y}-${pad(m)}`;
  const [sel, setSel] = useState(today.startsWith(ym) ? today : `${ym}-01`);
  const selected = sel.startsWith(ym) ? sel : `${ym}-01`;

  const byDay = useMemo(() => {
    const map = {};
    s.records.forEach((r) => {
      const d = (map[r.date] ||= { exp: 0, inc: 0, n: 0 });
      d.n++;
      if (r.type === 'expense') d.exp += r.amount; else d.inc += r.amount;
    });
    return map;
  }, [s.records]);


  // 點日期：右側（手機在下方）顯示當天明細；切到別的月份時月曆跟著換月
  const pickDay = (k) => {
    setSel(k);
    const [yy, mm] = k.split('-').map(Number);
    if (yy !== y || mm !== m) setPeriod({ ...period, mode: 'month', y: yy, m: mm });
  };
  useEffect(() => {
    const h = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (document.documentElement.classList.contains('no-scroll')) return; // 有彈跳視窗時不動作
      if (e.key === 'ArrowLeft') pickDay(addDays(selected, -1));
      if (e.key === 'ArrowRight') pickDay(addDays(selected, 1));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });
  const dim = daysInMonth(y, m);
  const first = new Date(y, m - 1, 1).getDay();
  const cells = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`)];

  return (
    <div className="calendar-wrap">
      <div className="calendar card">
        {WEEK.map((w) => <div key={w} className="cal-w">{w}</div>)}
        {cells.map((k, i) => {
          if (!k) return <div key={'e' + i} />;
          const d = byDay[k];
          return (
            <button key={k} className={`cal-d ${k === selected ? 'sel' : ''} ${k === today ? 'today' : ''} ${d ? 'has' : ''} ${k > today ? 'future' : ''}`} onClick={() => pickDay(k)}>
              <span className="n">{Number(k.slice(8))}</span>
              {d?.exp ? <span className="amt e">-{short(d.exp)}</span> : null}
              {d?.inc ? <span className="amt i">+{short(d.inc)}</span> : null}
            </button>
          );
        })}
      </div>
      <DayPanel s={s} date={selected} onChange={pickDay} onOpenRecord={onEdit} />
    </div>
  );
}

const short = (n) => (n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + '萬' : fmt(Math.round(n)));
