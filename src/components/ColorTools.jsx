// 自訂配色用的取色工具：螢幕滴管、色碼輸入、從圖片取色
import { useEffect, useRef, useState } from 'react';
import { Pipette, ImagePlus, X } from 'lucide-react';

export const eyeDropperSupported = () => typeof window !== 'undefined' && 'EyeDropper' in window;

// 用瀏覽器的 EyeDropper API 吸取螢幕上任何位置的顏色（Chrome / Edge 桌機版）
export async function pickFromScreen() {
  try {
    const r = await new window.EyeDropper().open();
    return r.sRGBHex;
  } catch {
    return null; // 使用者按 Esc 取消
  }
}

const toHex = (r, g, b) => '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
const normHex = (s) => {
  let h = String(s).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(h) ? '#' + h.toLowerCase() : null;
};

export function HexInput({ value, onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input className="hex-input" value={text} maxLength={7} spellCheck={false}
      onChange={(e) => { setText(e.target.value); const h = normHex(e.target.value); if (h) onChange(h); }}
      onBlur={() => setText(value)} aria-label="色碼" />
  );
}

// 從圖片中萃取代表色（依出現次數，排除太相近的顏色）
function extractPalette(ctx, w, h, n = 10) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const buckets = new Map();
  const step = Math.max(1, Math.floor((w * h) / 40000)) * 4;
  for (let i = 0; i < data.length; i += step) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
    const b = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2]; b.n++;
    buckets.set(key, b);
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n].map(Math.round));
  const out = [];
  for (const c of sorted) {
    if (out.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) > 48)) out.push(c);
    if (out.length >= n) break;
  }
  return out.map((c) => toHex(...c));
}

export function ImageColorPicker({ slotLabel, onPick, onClose }) {
  const canvasRef = useRef(null);
  const [img, setImg] = useState(null);
  const [palette, setPalette] = useState([]);
  const [hover, setHover] = useState(null);

  const load = (file) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = url;
  };

  useEffect(() => {
    if (!img) return;
    const c = canvasRef.current;
    const scale = Math.min(1, 900 / img.width, 700 / img.height);
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    setPalette(extractPalette(ctx, c.width, c.height));
  }, [img]);

  const colorAt = (e) => {
    const c = canvasRef.current;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const d = c.getContext('2d').getImageData(Math.max(0, Math.min(c.width - 1, x)), Math.max(0, Math.min(c.height - 1, y)), 1, 1).data;
    return toHex(d[0], d[1], d[2]);
  };

  return (
    <div className="img-picker">
      <div className="img-picker-head">
        <b>從圖片取色</b>
        <small className="muted">點圖片任一處 → 設為「{slotLabel}」</small>
        <button className="mini" onClick={onClose} aria-label="關閉"><X size={16} strokeWidth={3} /></button>
      </div>
      {!img ? (
        <label className="img-drop">
          <ImagePlus size={30} strokeWidth={2.2} />
          <span>選擇圖片或截圖</span>
          <small className="muted">也可以先截下想要的畫面再選</small>
          <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && load(e.target.files[0])} />
        </label>
      ) : (
        <>
          <div className="img-canvas-wrap">
            <canvas ref={canvasRef} onClick={(e) => onPick(colorAt(e))}
              onMouseMove={(e) => setHover(colorAt(e))} onMouseLeave={() => setHover(null)} />
            {hover && <span className="img-hover" style={{ "--c": hover }}>{hover}</span>}
          </div>
          {palette.length > 0 && (
            <>
              <p className="label">圖片代表色（點一下套用）</p>
              <div className="palette-row">
                {palette.map((h) => <button key={h} className="palette-chip" style={{ background: h }} title={h} onClick={() => onPick(h)} />)}
              </div>
            </>
          )}
          <label className="link img-change">換一張圖片<input type="file" accept="image/*" onChange={(e) => e.target.files[0] && load(e.target.files[0])} /></label>
        </>
      )}
    </div>
  );
}

export function EyeDropperButton({ onPick }) {
  if (!eyeDropperSupported()) return null;
  return (
    <button className="mini dropper" title="吸取螢幕上的顏色" aria-label="吸取螢幕上的顏色"
      onClick={async (e) => { e.preventDefault(); const h = await pickFromScreen(); if (h) onPick(h); }}>
      <Pipette size={14} strokeWidth={2.6} />
    </button>
  );
}
