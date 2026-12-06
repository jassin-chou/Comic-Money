import { useCallback, useEffect, useState } from 'react';

const doc = typeof document !== 'undefined' ? document : null;
const fsElement = () => doc?.fullscreenElement || doc?.webkitFullscreenElement || null;

export const fullscreenSupported = () => Boolean(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
export const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);

export function useFullscreen() {
  const [on, setOn] = useState(() => Boolean(fsElement()));
  useEffect(() => {
    const h = () => setOn(Boolean(fsElement()));
    doc.addEventListener('fullscreenchange', h);
    doc.addEventListener('webkitfullscreenchange', h);
    return () => {
      doc.removeEventListener('fullscreenchange', h);
      doc.removeEventListener('webkitfullscreenchange', h);
    };
  }, []);
  const toggle = useCallback(async () => {
    try {
      if (fsElement()) await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      else {
        const el = doc.documentElement;
        await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
      }
    } catch { /* 使用者拒絕或瀏覽器不支援 */ }
  }, []);
  return { on, toggle, supported: fullscreenSupported(), standalone: isStandalone() };
}
