// 捷運快捷：選起站、訖站，自動帶出票價
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Search, TrainFront, X, History } from 'lucide-react';
import { MRT_LINES, STATION_LINES, ALL_STATIONS, normStation, loadOfficialFares, officialFare, historyTrips, historyFare } from '../lib/mrt.js';
import { fmt } from '../lib/utils.js';

function LineBadges({ name, size = 'sm' }) {
  return (
    <span className={`mrt-badges ${size}`}>
      {(STATION_LINES.get(name) || []).map((x) => (
        <i key={x.code} style={{ background: x.color, color: x.text }}>{x.code}</i>
      ))}
    </span>
  );
}

export default function MetroPicker({ records, onClose, onApply }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [slot, setSlot] = useState('from');
  const [lineId, setLineId] = useState(() => localStorage.getItem('cm-mrt-line') || 'BL');
  const [q, setQ] = useState('');
  const [official, setOfficial] = useState(undefined); // undefined = 載入中, null = 沒有官方資料

  useEffect(() => { loadOfficialFares().then(setOfficial); }, []);
  useEffect(() => { localStorage.setItem('cm-mrt-line', lineId); }, [lineId]);
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onClose]);

  const trips = useMemo(() => historyTrips(records), [records]);
  const recent = useMemo(() => [...trips.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8), [trips]);
  const line = MRT_LINES.find((l) => l.id === lineId) || MRT_LINES[0];
  const results = q.trim() ? ALL_STATIONS.filter((n) => n.includes(normStation(q))) : null;

  const pick = (name) => {
    if (slot === 'from') {
      setFrom(name);
      if (name === to) setTo('');
      setSlot('to');
    } else {
      if (name === from) return;
      setTo(name);
    }
    setQ('');
  };
  const swap = () => { setFrom(to); setTo(from); };

  // 票價：官方資料優先，其次是自己過去的紀錄
  const fare = useMemo(() => {
    if (!from || !to) return null;
    const off = officialFare(official, from, to);
    if (off) return { amount: off, source: 'official' };
    const h = historyFare(trips, from, to);
    if (h) return { amount: h.amount, source: 'history', date: h.date };
    return { amount: null, source: 'none' };
  }, [from, to, official, trips]);

  const apply = () => onApply({ from, to, amount: fare?.amount || null });

  return (
    <div className="sheet-backdrop nested" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="sheet mrt-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
          <b className="mrt-title"><TrainFront size={20} strokeWidth={2.4} /> 捷運票價</b>
          <span style={{ width: 36 }} />
        </div>

        {/* 起訖站 */}
        <div className="mrt-od">
          <button className={`mrt-slot ${slot === 'from' ? 'on' : ''}`} onClick={() => setSlot('from')}>
            <small>起站</small>
            {from ? <><b>{from}</b><LineBadges name={from} /></> : <span className="muted">點選車站</span>}
          </button>
          <button className="mrt-swap" onClick={swap} disabled={!from && !to} aria-label="交換起訖站"><ArrowLeftRight size={18} strokeWidth={2.6} /></button>
          <button className={`mrt-slot ${slot === 'to' ? 'on' : ''}`} onClick={() => setSlot('to')}>
            <small>訖站</small>
            {to ? <><b>{to}</b><LineBadges name={to} /></> : <span className="muted">點選車站</span>}
          </button>
        </div>

        {/* 票價結果 */}
        {from && to && (
          <div className={`mrt-result ${fare.source}`}>
            <div className="mrt-route"><b>{from}</b><ArrowRight size={16} strokeWidth={2.8} /><b>{to}</b></div>
            <div className="mrt-fare">{fare.amount ? <>全票 <b>${fmt(fare.amount)}</b></> : <span>查無票價</span>}</div>
            <small className="mrt-src">
              {fare.source === 'official' ? '臺北捷運官方票價' : fare.source === 'history' ? `依你 ${fare.date.replace(/-/g, '/')} 的紀錄` : '沒有官方資料也沒有過去紀錄，帶入後請自行輸入金額'}
            </small>
            <button className="big-btn" onClick={apply}><Check size={20} strokeWidth={3} /> 帶入記帳：捷運{from}-{to}{fare.amount ? ` $${fmt(fare.amount)}` : ''}</button>
          </div>
        )}

        {/* 最近路線 */}
        {recent.length > 0 && !(from && to) && (
          <div className="mrt-recent">
            <small className="icon-group"><History size="1em" className="inline-ico" /> 最近路線</small>
            <div className="mrt-recent-list">
              {recent.map((t) => (
                <button key={t.a + t.b} className="chip" onClick={() => { setFrom(t.a); setTo(t.b); setSlot('to'); }}>
                  {t.a} → {t.b} <b>${fmt(t.amount)}</b>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 搜尋 */}
        <label className="search-input mrt-search">
          <Search size={18} strokeWidth={2.6} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`搜尋${slot === 'from' ? '起站' : '訖站'}，例如：昆陽`} />
        </label>

        {results ? (
          <div className="mrt-results">
            {results.length === 0 && <p className="muted center">找不到「{q}」</p>}
            {results.map((n) => (
              <button key={n} className={`mrt-st ${n === from || n === to ? 'picked' : ''}`} onClick={() => pick(n)}>
                <span className="mrt-st-name">{n}</span><LineBadges name={n} />
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="mrt-lines">
              {MRT_LINES.map((l) => (
                <button key={l.id} className={`mrt-line-tab ${l.id === lineId ? 'on' : ''}`} style={{ '--lc': l.color, '--lt': l.text }} onClick={() => setLineId(l.id)}>
                  <i>{l.id}</i>{l.name}
                </button>
              ))}
            </div>
            <div className="mrt-stations" style={{ '--lc': line.color, '--lt': line.text }}>
              {line.stations.map((st) => {
                const others = (STATION_LINES.get(st.name) || []).filter((x) => x.line !== line.id);
                const role = st.name === from ? '起' : st.name === to ? '訖' : '';
                return (
                  <button key={st.code} className={`mrt-st ${role ? 'picked' : ''}`} onClick={() => pick(st.name)}>
                    <span className="mrt-dot">{role || ''}</span>
                    <span className="mrt-code">{st.code}</span>
                    <span className="mrt-st-name">{st.name}</span>
                    {others.length > 0 && (
                      <span className="mrt-badges sm">{others.map((x) => <i key={x.code} style={{ background: x.color, color: x.text }}>{x.code}</i>)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {official === null && (
          <p className="muted mrt-note">尚未載入官方票價表，目前依你過去的捷運紀錄帶入金額。</p>
        )}
      </div>
    </div>
  );
}
