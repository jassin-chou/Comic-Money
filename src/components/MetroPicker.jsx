// 捷運快捷：在路網圖上選起站、訖站，用官方票價表帶出票價
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Search, TrainFront, X, History, ZoomIn, ZoomOut, Settings } from 'lucide-react';
import { STATION_LINES, ALL_STATIONS, normStation, officialFare, recentTrips } from '../lib/mrt.js';
import MetroMap from './MetroMap.jsx';
import { fmt } from '../lib/utils.js';

function LineBadges({ name }) {
  return (
    <span className="mrt-badges">
      {(STATION_LINES.get(name) || []).map((x) => <i key={x.code} style={{ background: x.color, color: x.text }}>{x.code}</i>)}
    </span>
  );
}

export default function MetroPicker({ records, fareTable, onClose, onApply, onOpenSettings }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [slot, setSlot] = useState('from');
  const [q, setQ] = useState('');
  const [zoom, setZoom] = useState(() => Number(localStorage.getItem('cm-mrt-zoom')) || (window.innerWidth < 640 ? 0.85 : 1));
  const map = useRef(null);

  useEffect(() => { localStorage.setItem('cm-mrt-zoom', String(zoom)); }, [zoom]);
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onClose]);

  const recent = useMemo(() => recentTrips(records), [records]);
  const results = q.trim() ? ALL_STATIONS.filter((n) => n.includes(normStation(q)) || n.includes(q.trim())) : null;

  const pick = (name) => {
    if (slot === 'from') {
      setFrom(name);
      if (name === to) setTo('');
      setSlot('to');
    } else {
      if (name === from) { setFrom(''); setSlot('from'); return; }
      setTo(name);
    }
    setQ('');
  };
  const swap = () => { setFrom(to); setTo(from); };
  const fare = from && to ? officialFare(fareTable, from, to) : null;
  const hasTable = Boolean(fareTable?.fares);

  return (
    <div className="sheet-backdrop nested" onClick={(e) => { e.stopPropagation(); onClose(); }}>
      <div className="sheet mrt-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
          <b className="mrt-title"><TrainFront size={20} strokeWidth={2.4} /> 捷運票價</b>
          <button className="icon-btn" onClick={onOpenSettings} aria-label="票價資料設定" title="票價資料設定"><Settings size={18} strokeWidth={2.4} /></button>
        </div>

        <div className="mrt-od">
          <button className={`mrt-slot ${slot === 'from' ? 'on' : ''}`} onClick={() => { setSlot('from'); from && map.current?.scrollTo(from); }}>
            <small>起站</small>
            {from ? <><b>{from}</b><LineBadges name={from} /></> : <span className="muted">在圖上點選</span>}
          </button>
          <button className="mrt-swap" onClick={swap} disabled={!from && !to} aria-label="交換起訖站"><ArrowLeftRight size={18} strokeWidth={2.6} /></button>
          <button className={`mrt-slot ${slot === 'to' ? 'on' : ''}`} onClick={() => { setSlot('to'); to && map.current?.scrollTo(to); }}>
            <small>訖站</small>
            {to ? <><b>{to}</b><LineBadges name={to} /></> : <span className="muted">在圖上點選</span>}
          </button>
        </div>

        {from && to ? (
          <div className={`mrt-result ${fare ? '' : 'none'}`}>
            <div className="mrt-route"><b>{from}</b><ArrowRight size={16} strokeWidth={2.8} /><b>{to}</b></div>
            {fare ? (
              <>
                <div className="mrt-fare">全票 <b>${fmt(fare)}</b></div>
                <small className="mrt-src">{fareTable.source} · {fareTable.updated} 更新</small>
              </>
            ) : (
              <small className="mrt-src">{hasTable ? '票價表裡沒有這組站點' : '還沒有票價資料，請先到設定載入官方票價（只要做一次）'}</small>
            )}
            <div className="mrt-actions">
              {!hasTable && <button className="big-btn alt" onClick={onOpenSettings}><Settings size={18} strokeWidth={2.6} /> 載入票價</button>}
              <button className="big-btn" onClick={() => onApply({ from, to, amount: fare })}>
                <Check size={20} strokeWidth={3} /> 帶入：捷運{from}-{to}{fare ? ` $${fmt(fare)}` : ''}
              </button>
            </div>
          </div>
        ) : recent.length > 0 && (
          <div className="mrt-recent">
            <small className="icon-group"><History size="1em" className="inline-ico" /> 常搭路線（點一下選站）</small>
            <div className="mrt-recent-list">
              {recent.map((t) => (
                <button key={t.a + t.b} className="chip" onClick={() => { setFrom(t.a); setTo(t.b); setSlot('to'); }}>{t.a} → {t.b}</button>
              ))}
            </div>
          </div>
        )}

        <div className="mrt-tools">
          <label className="search-input mrt-search">
            <Search size={18} strokeWidth={2.6} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`搜尋${slot === 'from' ? '起站' : '訖站'}`} />
          </label>
          <button className="mini" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))} aria-label="縮小"><ZoomOut size={16} strokeWidth={2.6} /></button>
          <button className="mini" onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))} aria-label="放大"><ZoomIn size={16} strokeWidth={2.6} /></button>
        </div>

        {results ? (
          <div className="mrt-results">
            {results.length === 0 && <p className="muted center">找不到「{q}」</p>}
            {results.map((n) => (
              <button key={n} className={`mrt-st ${n === from || n === to ? 'picked' : ''}`} onClick={() => { pick(n); setTimeout(() => map.current?.scrollTo(n), 50); }}>
                <span className="mrt-st-name">{n}</span><LineBadges name={n} />
              </button>
            ))}
          </div>
        ) : (
          <MetroMap ref={map} from={from} to={to} zoom={zoom} onPick={pick} />
        )}
      </div>
    </div>
  );
}
