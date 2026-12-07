// 美漫風格甜甜圈圖：每一片都有粗黑框
const pt = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

function ring(cx, cy, R, r, a0, a1) {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x1, y1] = pt(cx, cy, R, a0), [x2, y2] = pt(cx, cy, R, a1);
  const [x3, y3] = pt(cx, cy, r, a1), [x4, y4] = pt(cx, cy, r, a0);
  return `M${x1} ${y1}A${R} ${R} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${large} 0 ${x4} ${y4}Z`;
}

export default function Donut({ data, size = 120, thickness = 0.32, stroke = 2.5, gap = 0, onClick, onSlice, children, className = '', emptyColor = 'var(--soft)', offset = 0 }) {
  const pad = stroke + gap + 2;
  const cx = size / 2, cy = size / 2;
  const R = size / 2 - pad, r = R * (1 - thickness * 2) + R * thickness * 0.0;
  const inner = R - R * thickness * 1.6;
  const items = data.filter((d) => d.value > 0);
  const total = items.reduce((s, d) => s + d.value, 0);
  let a = -Math.PI / 2 + offset;
  const sliceProps = (d) => (onSlice && d ? {
    className: 'slice', role: 'button', tabIndex: 0, 'aria-label': d.label || '',
    onClick: (e) => { e.stopPropagation(); onSlice(d); },
    onKeyDown: (e) => { if (e.key === 'Enter') { e.stopPropagation(); onSlice(d); } },
  } : {});
  const fullCircle = (fill, key, d) => (
    <path key={key} {...sliceProps(d)} fillRule="evenodd" fill={fill} stroke="var(--line)" strokeWidth={stroke}
      d={`M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z M${cx - inner} ${cy}a${inner} ${inner} 0 1 0 ${2 * inner} 0a${inner} ${inner} 0 1 0 ${-2 * inner} 0Z`} />
  );
  void r;
  return (
    <div className={`donut ${className}`} style={{ width: size, height: size }} onClick={onClick}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {total === 0 && fullCircle(emptyColor, 'e')}
        {items.length === 1 && fullCircle(items[0].color, 'one', items[0])}
        {items.length > 1 && items.map((d, i) => {
          const sweep = (d.value / total) * Math.PI * 2;
          const g = gap ? gap / R : 0;
          const path = ring(cx, cy, R, inner, a + g / 2, a + sweep - g / 2);
          a += sweep;
          return <path key={i} {...sliceProps(d)} d={path} fill={d.color} stroke="var(--line)" strokeWidth={stroke} strokeLinejoin="round"><title>{d.label}</title></path>;
        })}
      </svg>
      {children && <div className="donut-center">{children}</div>}
    </div>
  );
}
