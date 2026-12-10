// 可點選車站的捷運路網圖（SVG），支援縮放與捲動
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { MRT_MAP } from '../lib/mrtMap.js';
import { MRT_LINES } from '../lib/mrt.js';

const S = 46; // 每格像素
const PAD = 2.2; // 邊界留白（格）
const { stations, paths, bounds } = MRT_MAP;
const W = (bounds.maxX - bounds.minX + PAD * 2) * S;
const H = (bounds.maxY - bounds.minY + PAD * 2) * S;
const px = (x) => (x - bounds.minX + PAD) * S;
const py = (y) => (y - bounds.minY + PAD) * S;
const LINE_COLOR = Object.fromEntries(MRT_LINES.map((l) => [l.id, l.color]));

const LABEL = {
  e: [11, 4, 'start'], w: [-11, 4, 'end'], n: [0, -11, 'middle'], s: [0, 19, 'middle'],
  ne: [8, -8, 'start'], nw: [-8, -8, 'end'], se: [9, 16, 'start'], sw: [-9, 17, 'end'],
};

const MetroMap = forwardRef(function MetroMap({ from, to, zoom, onPick }, ref) {
  const box = useRef(null);

  const scrollTo = (name, smooth = true) => {
    const st = stations.get(name);
    const el = box.current;
    if (!st || !el) return;
    el.scrollTo({ left: px(st.x) * zoom - el.clientWidth / 2, top: py(st.y) * zoom - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' });
  };
  useImperativeHandle(ref, () => ({ scrollTo }));

  // 一開始置中在起站（沒有的話台北車站）；縮放時保持畫面中心
  const prevZoom = useRef(zoom);
  useLayoutEffect(() => { scrollTo(from || '台北車站', false); }, []); // eslint-disable-line
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || prevZoom.current === zoom) return;
    const cx = (el.scrollLeft + el.clientWidth / 2) / prevZoom.current, cy = (el.scrollTop + el.clientHeight / 2) / prevZoom.current;
    el.scrollLeft = cx * zoom - el.clientWidth / 2;
    el.scrollTop = cy * zoom - el.clientHeight / 2;
    prevZoom.current = zoom;
  }, [zoom]);

  const pts = (p) => p.points.map(([x, y]) => `${px(x)},${py(y)}`).join(' ');

  return (
    <div className="mrt-map" ref={box}>
      <svg width={W * zoom} height={H * zoom} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="臺北捷運路網圖">
        {paths.map((p) => <polyline key={p.id + 'o'} points={pts(p)} fill="none" stroke="#1f1f1f" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />)}
        {paths.map((p) => <polyline key={p.id} points={pts(p)} fill="none" stroke={p.color} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />)}
        {[...stations.values()].map((st) => {
          const x = px(st.x), y = py(st.y);
          const transfer = st.lines.length > 1;
          const role = st.name === from ? '起' : st.name === to ? '訖' : '';
          const [dx, dy, anchor] = LABEL[st.label] || LABEL.e;
          return (
            <g key={st.name} className={`mrt-node ${role ? 'picked' : ''}`} onClick={() => onPick(st.name)} role="button" tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onPick(st.name)} aria-label={st.name}>
              <circle cx={x} cy={y} r="17" fill="transparent" />
              {role ? (
                <>
                  <circle cx={x} cy={y} r="12" className="mrt-pick" stroke="#1f1f1f" strokeWidth="3" />
                  <text x={x} y={y + 4.5} textAnchor="middle" className="mrt-pick-text">{role}</text>
                </>
              ) : transfer ? (
                <circle cx={x} cy={y} r="7.5" fill="#fff" stroke="#1f1f1f" strokeWidth="3.2" />
              ) : (
                <circle cx={x} cy={y} r="5" fill="#fff" stroke={LINE_COLOR[st.lines[0]]} strokeWidth="2.6" />
              )}
              <text x={x + dx * (role ? 1.35 : 1)} y={y + dy * (role && st.label !== 's' ? 1 : role ? 1.15 : 1)} textAnchor={anchor} className="mrt-label">{st.name}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});

export default MetroMap;
