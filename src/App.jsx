import { useEffect, useRef, useState } from 'react';
import { useStore } from './lib/useStore.js';
import { applyTheme, applyFont, sha256, todayKey, money, sumBy, DEFAULT_CUSTOM } from './lib/utils.js';
import { House, CalendarDays, ChartPie, Search as SearchIcon, Settings as SettingsIcon, Plus, Tags, Repeat, Target, Palette, Users, FileDown, Lock, Delete, Smile, Coins, PiggyBank, Wallet, ChevronRight, Maximize, Minimize, Smartphone } from 'lucide-react';
import { useMedia } from './lib/useMedia.js';
import { useFullscreen } from './lib/useFullscreen.js';
import Home from './views/Home.jsx';
import Reports from './views/Reports.jsx';
import Search from './views/Search.jsx';
import Settings from './views/Settings.jsx';
import RecordForm from './components/RecordForm.jsx';
import { CategoryDetail, RecordDetail, RangeDetail } from './components/DetailModals.jsx';
import { DetailContext } from './lib/detailContext.js';
import Logo from './components/Logo.jsx';

export default function App() {
  const s = useStore();
  const [view, setView] = useState('home');
  const [section, setSection] = useState(null);
  const [homeMode, setHomeMode] = useState('list');
  const [reportType, setReportType] = useState('expense');
  const now = new Date();
  const [period, setPeriod] = useState({ mode: 'month', y: now.getFullYear(), m: now.getMonth() + 1 });
  const [form, setForm] = useState(null);
  const [modals, setModals] = useState([]); // 彈跳視窗堆疊：分類明細 / 紀錄明細
  const [drawer, setDrawer] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [locked, setLocked] = useState(() => Boolean(localStorage.getItem('cm-pin')));
  const [theme, setThemeState] = useState(() => localStorage.getItem('cm-theme') || 'candy');
  const [customTheme, setCustomState] = useState(() => {
    try { return { ...DEFAULT_CUSTOM, ...JSON.parse(localStorage.getItem('cm-custom-theme') || '{}') }; } catch { return DEFAULT_CUSTOM; }
  });
  const [font, setFontState] = useState(() => ({ family: localStorage.getItem('cm-font') || 'noto', size: localStorage.getItem('cm-font-size') || 'm' }));
  const hiddenAt = useRef(0);
  const isDesktop = useMedia();
  const fs = useFullscreen();
  const [fsHelp, setFsHelp] = useState(false);
  const toggleFullscreen = () => (fs.supported ? fs.toggle() : setFsHelp(true));

  const toast = (m) => { setToastMsg(m); clearTimeout(toast.t); toast.t = setTimeout(() => setToastMsg(''), 2200); };

  // 主題（本機快取 + 雲端同步）
  useEffect(() => applyTheme(theme, customTheme), [theme, customTheme]);
  useEffect(() => {
    const t = s.userDoc?.theme;
    if (t && t !== theme) { setThemeState(t); localStorage.setItem('cm-theme', t); }
  }, [s.userDoc?.theme]); // eslint-disable-line
  const setTheme = (t) => { setThemeState(t); localStorage.setItem('cm-theme', t); s.user && s.setPref({ theme: t }); };
  useEffect(() => {
    const c = s.userDoc?.customTheme;
    if (c && JSON.stringify(c) !== JSON.stringify(customTheme)) { setCustomState(c); localStorage.setItem('cm-custom-theme', JSON.stringify(c)); }
  }, [s.userDoc?.customTheme]); // eslint-disable-line
  const saveCustomTheme = (c) => {
    setCustomState(c); localStorage.setItem('cm-custom-theme', JSON.stringify(c));
    setTheme('custom');
    s.user && s.setPref({ customTheme: c, theme: 'custom' });
  };

  // 字型與字體大小（本機快取 + 雲端同步）
  useEffect(() => applyFont(font.family, font.size), [font]);
  useEffect(() => {
    const f = s.userDoc?.fontFamily, z = s.userDoc?.fontSize;
    if ((f && f !== font.family) || (z && z !== font.size)) {
      const next = { family: f || font.family, size: z || font.size };
      setFontState(next); localStorage.setItem('cm-font', next.family); localStorage.setItem('cm-font-size', next.size);
    }
  }, [s.userDoc?.fontFamily, s.userDoc?.fontSize]); // eslint-disable-line
  const setFont = (patch) => {
    const next = { ...font, ...patch };
    setFontState(next);
    localStorage.setItem('cm-font', next.family); localStorage.setItem('cm-font-size', next.size);
    s.user && s.setPref({ fontFamily: next.family, fontSize: next.size });
  };

  // 離開超過 3 分鐘自動上鎖
  useEffect(() => {
    const h = () => {
      if (document.hidden) hiddenAt.current = Date.now();
      else if (localStorage.getItem('cm-pin') && hiddenAt.current && Date.now() - hiddenAt.current > 180000) setLocked(true);
    };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, []);

  // 舊版存過的捷運票價表／TDX 金鑰已不再需要，自動清掉
  useEffect(() => {
    if (s.userDoc?.mrtFares || s.userDoc?.tdx) s.setPref({ mrtFares: null, tdx: null });
  }, [s.userDoc?.mrtFares, s.userDoc?.tdx]); // eslint-disable-line

  // 有彈跳視窗時鎖住背景頁面，避免滾輪捲到後面
  const overlayOpen = Boolean(form || modals.length || drawer || fsHelp);
  useEffect(() => {
    document.documentElement.classList.toggle('no-scroll', overlayOpen);
    return () => document.documentElement.classList.remove('no-scroll');
  }, [overlayOpen]);

  // Esc 關閉最上層彈跳視窗（記帳面板自己處理 Esc）
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape' && !form && modals.length) setModals((m) => m.slice(0, -1)); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [form, modals.length]);

  // 記帳提醒（網頁開著時）
  useEffect(() => {
    const id = setInterval(() => {
      const t = localStorage.getItem('cm-remind');
      if (!t || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const d = new Date();
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const key = 'cm-reminded-' + todayKey();
      if (hm >= t && !localStorage.getItem(key)) {
        localStorage.setItem(key, '1');
        if (!s.records.some((r) => r.date === todayKey())) new Notification('該記帳囉！', { body: '今天還沒有記帳，花 5 秒記一下吧～', icon: './icon.svg' });
      }
    }, 30000);
    return () => clearInterval(id);
  }, [s.records]);

  useEffect(() => { if (s.error) { toast('錯誤：' + s.error); s.setError(''); } }, [s.error]); // eslint-disable-line

  // ---------- 畫面 ----------
  if (s.user === undefined) return <Splash />;
  if (s.user === null) return <Login onLogin={() => s.signIn().catch((e) => toast(e.message))} toastMsg={toastMsg} />;
  if (locked) return <LockScreen onUnlock={() => setLocked(false)} onForgot={s.mode === 'cloud' ? async () => { localStorage.removeItem('cm-pin'); await s.signOut(); setLocked(false); } : null} />;
  if (!s.currentId || !s.ledger) return <Splash text="準備帳本中…" />;

  const openEdit = (r) => setModals((m) => [...m, { kind: 'record', record: r }]);
  const openCategory = (c) => setModals((m) => [...m, { kind: 'category', ...c }]);
  const openRange = (c) => setModals((m) => [...m, { kind: 'range', ...c }]);
  const detailApi = { openRecord: openEdit, openCategory, openRange };
  const popModal = () => setModals((m) => m.slice(0, -1));
  const deleteRecord = async (r) => {
    if (!confirm('刪除這筆紀錄？')) return false;
    await s.deleteRecord(r.id);
    setModals((m) => m.filter((x) => !(x.kind === 'record' && x.record.id === r.id)));
    toast('已刪除');
    return true;
  };
  const go = (v, sec = null) => { setView(v); setSection(sec); setDrawer(false); window.scrollTo(0, 0); };

  const monthKey = todayKey().slice(0, 7);
  const monthList = s.records.filter((r) => r.date?.startsWith(monthKey));
  const navItems = [
    ['home-list', House, '明細', view === 'home' && homeMode === 'list', () => { setHomeMode('list'); go('home'); }],
    ['home-cal', CalendarDays, '月曆', view === 'home' && homeMode === 'calendar', () => { setHomeMode('calendar'); setPeriod({ ...period, mode: 'month' }); go('home'); }],
    ['reports', ChartPie, '報表', view === 'reports', () => go('reports')],
    ['search', SearchIcon, '搜尋', view === 'search', () => go('search')],
    ['settings', SettingsIcon, '設定', view === 'settings', () => go('settings', isDesktop ? 'theme' : null)],
  ];

  return (
    <DetailContext.Provider value={detailApi}>
    <div className={`app ${isDesktop ? 'desktop' : 'mobile'}`}>
      <aside className="side-nav">
        <div className="brand">
          <Logo size={46} />
          <div><b>天天記帳</b><small>Daily Money</small></div>
        </div>
        <button className="side-add" onClick={() => setForm({ type: 'expense', date: defaultDate(period) })}><Plus size="1.2em" strokeWidth={3} /> 記一筆</button>
        <nav>
          {navItems.map(([k, i, l, on, f]) => (
            <button key={k} className={`side-item ${on ? 'on' : ''}`} onClick={f}><Ico as={i} />{l}</button>
          ))}
        </nav>
        <div className="side-month">
          <small>本月（{Number(monthKey.slice(5))}月）</small>
          <button onClick={() => openRange({ ...monthRange(), type: 'expense' })}><span className="hl exp">支出</span><b>{money(sumBy(monthList, 'expense'))}</b></button>
          <button onClick={() => openRange({ ...monthRange(), type: 'income' })}><span className="hl inc">收入</span><b>{money(sumBy(monthList, 'income'))}</b></button>
        </div>
        <button className={`side-item side-fs ${fs.on ? 'on' : ''}`} onClick={toggleFullscreen}>
          <Ico as={fs.on ? Minimize : Maximize} />{fs.on ? '離開全螢幕' : '全螢幕'}
        </button>
        <button className="side-user" onClick={() => go('settings', 'ledger')}>
          {s.user.photo ? <img src={s.user.photo} alt="" referrerPolicy="no-referrer" /> : <span className="avatar-sm"><Smile size={20} /></span>}
          <span className="grow"><b>{s.ledger.name}</b><small>{s.user.name}</small></span>
          <span className="chev"><ChevronRight size={18} /></span>
        </button>
      </aside>

      <main className="phone">
        {s.mode === 'local' && view === 'home' && <div className="local-banner">本機試用模式 · 資料僅存在此瀏覽器</div>}
        {view === 'home' && (
          <Home s={s} period={period} setPeriod={setPeriod} onEdit={openEdit} onCategory={openCategory} onMenu={() => setDrawer(true)} isDesktop={isDesktop}
            onReport={(t) => { setReportType(t); go('reports'); }} homeMode={homeMode} setHomeMode={setHomeMode} />
        )}
        {view === 'reports' && <Reports key={reportType} s={s} initialType={reportType} onEdit={openEdit} onCategory={openCategory} isDesktop={isDesktop} />}
        {view === 'search' && <Search s={s} onEdit={openEdit} />}
        {view === 'settings' && <Settings s={s} section={section} setSection={setSection} theme={theme} setTheme={setTheme} customTheme={customTheme} setCustomTheme={saveCustomTheme} font={font} setFont={setFont} toast={toast} isDesktop={isDesktop} fs={fs} onFullscreen={toggleFullscreen} />}
      </main>

      <nav className="bottom-nav">
        <NavBtn on={view === 'home'} onClick={() => go('home')} icon={House} label="明細" />
        <NavBtn on={view === 'reports'} onClick={() => go('reports')} icon={ChartPie} label="報表" />
        <button className="fab" onClick={() => setForm({ type: 'expense', date: defaultDate(period) })} aria-label="記一筆"><Plus size={34} strokeWidth={3.2} /></button>
        <NavBtn on={view === 'search'} onClick={() => go('search')} icon={SearchIcon} label="搜尋" />
        <NavBtn on={view === 'settings'} onClick={() => go('settings')} icon={SettingsIcon} label="設定" />
      </nav>

      {drawer && (
        <div className="sheet-backdrop left" onClick={() => setDrawer(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <Logo size={42} className="logo" />
              <div><b>{s.ledger.name}</b><br /><small>{s.user.name}</small></div>
            </div>
            {[
              [CalendarDays, '月曆', () => { setHomeMode('calendar'); setPeriod({ ...period, mode: 'month' }); go('home'); }],
              [ChartPie, '帳務報表', () => go('reports')],
              [SearchIcon, '搜尋', () => go('search')],
              [Tags, '分類管理', () => go('settings', 'categories')],
              [Repeat, '固定收支', () => go('settings', 'recurring')],
              [Target, '每月預算', () => go('settings', 'budget')],
              [Palette, '主題配色', () => go('settings', 'theme')],
              [Users, '帳本與共享', () => go('settings', 'ledger')],
              [FileDown, '匯出 / 匯入', () => go('settings', 'data')],
              [fs.on ? Minimize : Maximize, fs.on ? '離開全螢幕' : '全螢幕', () => { setDrawer(false); toggleFullscreen(); }],
            ].map(([i, l, f]) => (
              <button key={l} className="menu-item" onClick={f}><span className="menu-ic"><Ico as={i} size={18} /></span><span>{l}</span></button>
            ))}
          </aside>
        </div>
      )}

      {modals.map((m, i) => (m.kind === 'category' ? (
        <CategoryDetail key={i} depth={i} isTop={i === modals.length - 1 && !form} s={s} {...m} onClose={popModal} onOpenRecord={openEdit} />
      ) : m.kind === 'range' ? (
        <RangeDetail key={i} depth={i} isTop={i === modals.length - 1 && !form} s={s} {...m} onClose={popModal} onOpenRecord={openEdit} />
      ) : (
        <RecordDetail key={i} depth={i} s={s} record={m.record} onClose={popModal}
          onEdit={(r) => setForm(r)} onDelete={deleteRecord}
          onDuplicate={(r) => setForm({ type: r.type, categoryId: r.categoryId, amount: r.amount, note: r.note, date: todayKey() })} />
      )))}

      {form && (
        <RecordForm initial={form} categories={s.categories} records={s.records}
          onSave={async (r) => { await s.saveRecord(r); toast(r.id ? '已更新' : '記好了！'); }}
          onDelete={async (id) => { if (await deleteRecord({ id })) setForm(null); }}
          onClose={() => setForm(null)}
          onManage={() => { setForm(null); go('settings', 'categories'); }} />
      )}
      {fsHelp && (
        <div className="sheet-backdrop" onClick={() => setFsHelp(false)}>
          <div className="sheet fs-help" onClick={(e) => e.stopPropagation()}>
            <div className="lock-icon"><Smartphone size={34} strokeWidth={2.4} /></div>
            <h3>用「加入主畫面」來全螢幕</h3>
            <p>這個瀏覽器（例如 iPhone 的 Safari）不支援網頁自己切換全螢幕。</p>
            <ol>
              <li>點 Safari 下方的「分享」按鈕</li>
              <li>選「加入主畫面」→ 新增</li>
              <li>之後從主畫面的天天記帳圖示打開，就沒有網址列，跟 App 一樣</li>
            </ol>
            <button className="big-btn" onClick={() => setFsHelp(false)}>知道了</button>
          </div>
        </div>
      )}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
    </DetailContext.Provider>
  );
}

function monthRange() {
  const d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1, mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${new Date(y, m, 0).getDate()}`, label: `${y}年${m}月` };
}

function defaultDate(p) {
  const t = todayKey();
  if (p.mode === 'month' && !t.startsWith(`${p.y}-${String(p.m).padStart(2, '0')}`)) return `${p.y}-${String(p.m).padStart(2, '0')}-01`;
  return t;
}

const Ico = ({ as: C, size = 20 }) => <C size={size} strokeWidth={2.3} className="ico" />;

const NavBtn = ({ on, onClick, icon, label }) => (
  <button className={`nav-btn ${on ? 'on' : ''}`} onClick={onClick}><Ico as={icon} size={23} /><small>{label}</small></button>
);

function Splash({ text = '載入中…' }) {
  return <div className="splash"><Logo size={80} className="splash-coin" /><p>{text}</p></div>;
}

function Login({ onLogin, toastMsg }) {
  return (
    <div className="login">
      <div className="login-badge"><Logo size={30} /> 天天記帳 Daily Money</div>
      <h1 className="comic-title">繽紛色彩<br />輕鬆記帳</h1>
      <div className="login-donuts"><span style={{ background: 'var(--exp)' }}><Wallet size={34} /></span><span style={{ background: 'var(--accent)' }}><Coins size={34} /></span><span style={{ background: 'var(--inc)' }}><PiggyBank size={34} /></span></div>
      <button className="big-btn google" onClick={onLogin}>
        <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
        使用 Google 登入
      </button>
      <p className="muted">登入後資料會自動同步到雲端，換裝置也不怕遺失</p>
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}

function LockScreen({ onUnlock, onForgot }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (pin.length !== 4) return;
    sha256('cm:' + pin).then((h) => {
      if (h === localStorage.getItem('cm-pin')) onUnlock();
      else { setErr(true); setTimeout(() => { setErr(false); setPin(''); }, 500); }
    });
  }, [pin]); // eslint-disable-line
  useEffect(() => {
    const h = (e) => { if (/^\d$/.test(e.key)) setPin((p) => (p.length < 4 ? p + e.key : p)); if (e.key === 'Backspace') setPin((p) => p.slice(0, -1)); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div className="lock">
      <div className="lock-icon"><Lock size={34} strokeWidth={2.4} /></div>
      <p>請輸入密碼</p>
      <div className={`dots ${err ? 'shake' : ''}`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="lock-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => (
          k ? <button key={i} aria-label={k === 'del' ? '刪除' : k} onClick={() => setPin((p) => (k === 'del' ? p.slice(0, -1) : p.length < 4 ? p + k : p))}>{k === 'del' ? <Delete size={26} /> : k}</button> : <span key={i} />
        ))}
      </div>
      {onForgot && <button className="link" onClick={() => confirm('忘記密碼：會登出並清除此裝置的密碼鎖，重新登入即可。繼續？') && onForgot()}>忘記密碼？</button>}
    </div>
  );
}
