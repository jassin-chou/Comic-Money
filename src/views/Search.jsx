import { useMemo, useState } from 'react';
import RecordList from '../components/RecordList.jsx';
import { money, sumBy } from '../lib/utils.js';
import { Search as SearchIcon } from 'lucide-react';

export default function Search({ s, onEdit }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [catId, setCatId] = useState('');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');

  const res = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw && !catId && !min && !max && type === 'all') return null;
    return s.records.filter((r) => {
      if (type !== 'all' && r.type !== type) return false;
      if (catId && r.categoryId !== catId) return false;
      if (min && r.amount < Number(min)) return false;
      if (max && r.amount > Number(max)) return false;
      if (!kw) return true;
      const c = s.catMap[r.categoryId];
      return (r.note || '').toLowerCase().includes(kw) || (c?.name || '').toLowerCase().includes(kw) || String(r.amount).includes(kw) || r.date.includes(kw);
    });
  }, [q, type, catId, min, max, s.records, s.catMap]);

  return (
    <div className="page">
      <h1 className="page-title">搜尋帳務</h1>
      <div className="search-box card">
        <label className="search-input"><SearchIcon size={20} strokeWidth={2.6} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="備註、分類、金額、日期…" /></label>
        <div className="filters">
          <select value={type} onChange={(e) => { setType(e.target.value); setCatId(''); }}>
            <option value="all">全部</option><option value="expense">支出</option><option value="income">收入</option>
          </select>
          <select value={catId} onChange={(e) => setCatId(e.target.value)}>
            <option value="">所有分類</option>
            {s.categories.filter((c) => type === 'all' || c.type === type).map((c) => (
              <option key={c.id} value={c.id}>{c.name}{type === 'all' ? (c.type === 'expense' ? '（支）' : '（收）') : ''}</option>
            ))}
          </select>
          <input type="number" inputMode="decimal" placeholder="最低$" value={min} onChange={(e) => setMin(e.target.value)} />
          <input type="number" inputMode="decimal" placeholder="最高$" value={max} onChange={(e) => setMax(e.target.value)} />
        </div>
      </div>
      {res && (
        <>
          <p className="range-text">找到 {res.length} 筆 · 支出 {money(sumBy(res, 'expense'))} · 收入 {money(sumBy(res, 'income'))}</p>
          <RecordList records={res.slice(0, 500)} catMap={s.catMap} onEdit={onEdit} members={s.ledger?.memberNames} empty="找不到符合的紀錄" />
        </>
      )}
    </div>
  );
}
