import { useMemo, useState } from 'react';
import RecordList from '../components/RecordList.jsx';
import { addDays, daysInMonth, fmt, pad, todayKey, WEEK } from '../lib/utils.js';
import { Flame, BookCheck, Check } from 'lucide-react';
import { useDetail } from '../lib/detailContext.js';

export default function CalendarView({ s, period, onEdit }) {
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

  // 連續記帳天數（今天還沒記的話，從昨天往回算）
  const streak = useMemo(() => {
    let k = byDay[today] ? today : addDays(today, -1), n = 0;
    while (byDay[k] && n < 3650) { n++; k = addDays(k, -1); }
    return n;
  }, [byDay, today]);

  const { openRange } = useDetail();
  const pickDay = (k) => {
    setSel(k);
    if (byDay[k]) openRange({ from: k, to: k, label: `${k.replace(/-/g, '/')} 星期${WEEK[new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8)).getDay()]}` });
  };
  const dim = daysInMonth(y, m);
  const first = new Date(y, m - 1, 1).getDay();
  const recordedDays = Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`).filter((k) => byDay[k]).length;
  const cells = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => `${ym}-${pad(i + 1)}`)];
  const dayList = s.records.filter((r) => r.date === selected);

  return (
    <div className="calendar-wrap">
      <div className="streak-card">
        <div><span className="big"><Flame size="1em" strokeWidth={2.6} /> {streak}</span><small>連續記帳天數</small></div>
        <div><span className="big"><BookCheck size="1em" strokeWidth={2.6} /> {recordedDays}</span><small>本月記帳天數</small></div>
      </div>
      <div className="calendar card">
        {WEEK.map((w) => <div key={w} className="cal-w">{w}</div>)}
        {cells.map((k, i) => {
          if (!k) return <div key={'e' + i} />;
          const d = byDay[k];
          return (
            <button key={k} className={`cal-d ${k === selected ? 'sel' : ''} ${k === today ? 'today' : ''} ${d ? 'has' : ''} ${k > today ? 'future' : ''}`} onClick={() => pickDay(k)}>
              <span className="n">{Number(k.slice(8))}{d && k <= today ? <i className="stamp"><Check size={9} strokeWidth={4} /></i> : null}</span>
              {d?.exp ? <span className="amt e">-{short(d.exp)}</span> : null}
              {d?.inc ? <span className="amt i">+{short(d.inc)}</span> : null}
            </button>
          );
        })}
      </div>
      <RecordList records={dayList} catMap={s.catMap} onEdit={onEdit} members={s.ledger?.memberNames} empty={`${selected.slice(5).replace('-', '/')} 沒有紀錄`} />
    </div>
  );
}

const short = (n) => (n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + '萬' : fmt(Math.round(n)));
