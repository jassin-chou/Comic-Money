// 會跟著主題變色的 Logo（使用 CSS 變數）
export default function Logo({ size = 46, className = '' }) {
  return (
    <svg className={`logo-svg ${className}`} width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="var(--bg)" />
      <circle cx="256" cy="256" r="170" fill="var(--exp)" stroke="var(--line)" strokeWidth="22" />
      <path d="M256 86 A170 170 0 0 1 418 308 L330 280 A78 78 0 0 0 256 178 Z" fill="var(--inc)" stroke="var(--line)" strokeWidth="22" strokeLinejoin="round" />
      <circle cx="256" cy="256" r="78" fill="var(--accent)" stroke="var(--line)" strokeWidth="22" />
      <text x="256" y="284" fontFamily="Arial Black, Arial, sans-serif" fontSize="84" fontWeight="900" textAnchor="middle" fill="#1F1F1F">$</text>
    </svg>
  );
}

// 分頁小圖示（favicon）也跟著主題換色
export function themedFaviconHref(t, line) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${t.bg}"/><circle cx="256" cy="256" r="170" fill="${t.exp}" stroke="${line}" stroke-width="22"/><path d="M256 86 A170 170 0 0 1 418 308 L330 280 A78 78 0 0 0 256 178 Z" fill="${t.inc}" stroke="${line}" stroke-width="22" stroke-linejoin="round"/><circle cx="256" cy="256" r="78" fill="${t.accent}" stroke="${line}" stroke-width="22"/><text x="256" y="284" font-family="Arial Black, Arial, sans-serif" font-size="84" font-weight="900" text-anchor="middle" fill="#1F1F1F">$</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
