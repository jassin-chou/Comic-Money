import { useEffect, useMemo, useState } from 'react';
import { calc, fmt, todayKey, weekday } from '../lib/utils.js';
import { CatGlyph } from '../lib/icons.jsx';
import { X, Trash2, Delete, CalendarDays, Plus, TrainFront } from 'lucide-react';
import MetroPicker from './MetroPicker.jsx';

export default function RecordForm({ initial, categories, records, mrtFares, onMrtSettings, onSave, onDelete, onClose, onManage }) {
  const editing = Boolean(initial?.id);
  const [type, setType] = useState(initial?.type || 'expense');
  const [categoryId, setCategoryId] = useState(initial?.categoryId || '');
  const [expr, setExpr] = useState(initial?.amount ? String(initial.amount) : '');
  const [note, setNote] = useState(initial?.note || '');
  const [date, setDate] = useState(initial?.date || todayKey());
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);

  const cats = categories.filter((c) => c.type === type);
  useEffect(() => {
    if (!cats.find((c) => c.id === categoryId)) setCategoryId(cats[0]?.id || '');
  }, [type, categories]); // eslint-disable-line

  const hasOp = /[+\-×÷]/.test(expr.slice(1));
  const value = calc(expr);

  // 智能備註：依過去紀錄找出常用 (備註, 分類, 金額) 組合
  const suggestions = useMemo(() => {
    const m = new Map();
    records.forEach((r) => {
      if (r.type !== type || !r.note) return;
      const k = `${r.note}|${r.categoryId}|${r.amount}`;
      const e = m.get(k) || { note: r.note, categoryId: r.categoryId, amount: r.amount, n: 0, last: '' };
      e.n++; if (r.date > e.last) e.last = r.date;
      m.set(k, e);
    });
    const q = note.trim().toLowerCase();
    return [...m.values()]
      .filter((s) => !q || s.note.toLowerCase().includes(q))
      .filter((s) => !(q && s.note === note))
      .sort((a, b) => b.n - a.n || (a.last < b.last ? 1 : -1))
      .slice(0, 6);
  }, [records, type, note]);

  const press = (k) => {
    if (k === 'C') return setExpr('');
    if (k === 'del') return setExpr((e) => e.slice(0, -1));
    if (k === '=') return setExpr(value ? String(value) : '');
    setExpr((e) => {
      if (/[+\-×÷]/.test(k)) {
        if (!e) return e;
        return /[+\-×÷]$/.test(e) ? e.slice(0, -1) + k : e + k;
      }
      if (k === '.') {
        const lastNum = e.split(/[+\-×÷]/).pop();
        if (lastNum.includes('.')) return e;
        return e + (lastNum ? '.' : '0.');
      }
      if (e.length > 18) return e;
      const lastNum = e.split(/[+\-×÷]/).pop();
      if (lastNum === '0') return e.slice(0, -1) + k;
      return e + k;
    });
  };

  const submit = async () => {
    if (hasOp) return press('=');
    if (!value || value <= 0 || !categoryId) {
      setShake(true); setTimeout(() => setShake(false), 400);
      return;
    }
    setBusy(true);
    try {
      await onSave({ ...(initial?.id ? { id: initial.id } : {}), type, categoryId, amount: value, note: note.trim(), date });
      onClose();
    } finally { setBusy(false); }
  };

  const [mrtOpen, setMrtOpen] = useState(false);

  useEffect(() => {
    const h = (e) => {
      if (mrtOpen) return; // 捷運視窗開著時，鍵盤交給它
      if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') submit(); return; }
      if (/^[0-9.]$/.test(e.key)) press(e.key);
      else if (e.key === '+' || e.key === '-') press(e.key);
      else if (e.key === '*') press('×');
      else if (e.key === '/') { e.preventDefault(); press('÷'); }
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter' || e.key === '=') submit();
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '.', '0', 'del', '+'];
  const cat = categories.find((c) => c.id === categoryId);
  // 交通類分類才顯示捷運快捷
  const isTransit = type === 'expense' && cat && (/交通|捷運/.test(cat.name) || ['bus', 'train'].includes(cat.icon));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet record-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
          <div className="seg">
            <button className={type === 'expense' ? 'on exp' : ''} onClick={() => setType('expense')}>支出</button>
            <button className={type === 'income' ? 'on inc' : ''} onClick={() => setType('income')}>收入</button>
          </div>
          {editing ? (
            <button className="icon-btn danger" onClick={() => onDelete(initial.id)} aria-label="刪除"><Trash2 size={18} strokeWidth={2.4} /></button>
          ) : <span style={{ width: 36 }} />}
        </div>

        <div className="cat-grid">
          {cats.map((c) => (
            <button key={c.id} className={`cat-btn ${c.id === categoryId ? 'on' : ''}`} onClick={() => setCategoryId(c.id)}>
              <span className="cat-icon" style={{ background: c.color }}><CatGlyph icon={c.icon} /></span>
              <span className="cat-name">{c.name}</span>
            </button>
          ))}
          <button className="cat-btn" onClick={onManage}>
            <span className="cat-icon add"><Plus size="1.1em" strokeWidth={2.8} /></span>
            <span className="cat-name">管理</span>
          </button>
        </div>

        <div className={`amount-row ${type} ${shake ? 'shake' : ''}`}>
          <span className="amount-cat">
            {cat && <span className="cat-icon sm" style={{ background: cat.color }}><CatGlyph icon={cat.icon} /></span>}
            {cat?.name}
          </span>
          <span className="amount-val">
            {hasOp && <small>{expr} =</small>}
            ${fmt(hasOp ? value : expr || 0)}
          </span>
        </div>

        <div className="note-row">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="備註（選填）" maxLength={60} />
          {isTransit && (
            <button className="mrt-btn" onClick={() => setMrtOpen(true)} title="選起訖站自動帶出票價">
              <TrainFront size="1.1em" strokeWidth={2.4} /> 捷運
            </button>
          )}
          <label className="date-chip">
            <CalendarDays size="1.1em" /> {date === todayKey() ? '今天' : `${date.slice(5).replace('-', '/')} ${weekday(date).slice(2)}`}
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>
        {suggestions.length > 0 && (
          <div className="suggest">
            {suggestions.map((s, i) => {
              const c = categories.find((x) => x.id === s.categoryId);
              return (
                <button key={i} className="chip" onClick={() => { setNote(s.note); setCategoryId(s.categoryId); setExpr(String(s.amount)); }}>
                  {c && <CatGlyph icon={c.icon} />} {s.note} <b>${fmt(s.amount)}</b>
                </button>
              );
            })}
          </div>
        )}

        <div className="keypad">
          {keys.map((k) => (
            <button key={k} className={/[+\-×÷]/.test(k) ? 'op' : ''} aria-label={k === 'del' ? '刪除' : k} onClick={() => press(k)}>{k === 'del' ? <Delete size={24} strokeWidth={2.4} /> : k}</button>
          ))}
          <button className="op" onClick={() => press('C')}>C</button>
          <button className={`ok ${type}`} disabled={busy} onClick={submit}>{hasOp ? '=' : 'OK'}</button>
        </div>
      </div>
      {mrtOpen && (
        <MetroPicker records={records} fareTable={mrtFares} onOpenSettings={onMrtSettings} onClose={() => setMrtOpen(false)}
          onApply={({ from, to, amount }) => {
            setNote(`捷運${from}-${to}`);
            if (amount) setExpr(String(amount));
            setMrtOpen(false);
          }} />
      )}
    </div>
  );
}
