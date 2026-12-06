import { groupByDate, signed, fmt, weekday } from '../lib/utils.js';
import { CatGlyph } from '../lib/icons.jsx';
import { Repeat, PiggyBank } from 'lucide-react';

export function RecordItem({ r, cat, onClick, memberName }) {
  const amt = r.type === 'expense' ? -r.amount : r.amount;
  return (
    <button className="rec-item" onClick={() => onClick?.(r)}>
      <span className="cat-icon" style={{ background: cat?.color || '#ddd' }}><CatGlyph icon={cat?.icon || 'tag'} /></span>
      <span className="rec-main">
        <span className="rec-title">{r.note || cat?.name || '未分類'}</span>
        {(r.note || memberName || r.recurringId) && (
          <span className="rec-sub">
            {r.note ? cat?.name : ''}{r.recurringId ? <> · <Repeat size="0.95em" className="inline-ico" />固定</> : ''}{memberName ? ` · ${memberName}` : ''}
          </span>
        )}
      </span>
      <span className={`rec-amt ${r.type}`}>{amt < 0 ? `$-${fmt(-amt)}` : `$ ${fmt(amt)}`}</span>
    </button>
  );
}

export default function RecordList({ records, catMap, onEdit, members, empty = '這段期間還沒有記帳喔！按「記一筆」開始記第一筆吧' }) {
  const groups = groupByDate(records);
  const multi = members && Object.keys(members).length > 1;
  if (!groups.length) return <div className="empty-card"><PiggyBank size={36} strokeWidth={2} /><span>{empty}</span></div>;
  return (
    <div className="day-list">
      {groups.map(([date, list]) => {
        const net = list.reduce((s, r) => s + (r.type === 'income' ? r.amount : -r.amount), 0);
        return (
          <section className="day-card" key={date}>
            <header>
              <span>{date.replace(/-/g, '/')} {weekday(date)}</span>
              <span className={net < 0 ? 'neg' : 'pos'}>{signed(net)}</span>
            </header>
            {list.map((r) => (
              <RecordItem key={r.id} r={r} cat={catMap[r.categoryId]} onClick={onEdit}
                memberName={multi ? members[r.createdBy] : ''} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
