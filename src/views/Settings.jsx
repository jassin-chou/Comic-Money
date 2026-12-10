import { useState } from 'react';
import { THEMES, buildCustomTheme, SWATCHES, FONT_SIZES, FONT_FAMILIES, money, sha256, toCSV, todayKey, fmt } from '../lib/utils.js';
import { CatGlyph, ICON_GROUPS } from '../lib/icons.jsx';
import { parseImport, planImport } from '../lib/importer.js';
import { useDetail } from '../lib/detailContext.js';
import { HexInput, EyeDropperButton, ImageColorPicker, eyeDropperSupported } from '../components/ColorTools.jsx';
import {
  Palette, Tags, Repeat, Target, Users, Lock, BellRing, FileDown, CircleUser, ChevronLeft, ChevronRight, ChevronUp, ChevronDown,
  Pencil, X, Check, BookOpen, Crown, Smile, Download, Upload, TriangleAlert, Cloud, Pipette, Type, Plus, Maximize, Minimize, ImagePlus, TrainFront, RefreshCw, KeyRound, ExternalLink,
} from 'lucide-react';
import { fetchTdxFares, parseFareCSV, officialFare } from '../lib/mrt.js';

const SECTIONS = [
  ['theme', Palette, '主題與字體'],
  ['categories', Tags, '分類管理'],
  ['recurring', Repeat, '固定收支'],
  ['budget', Target, '每月預算'],
  ['ledger', Users, '帳本與共享'],
  ['lock', Lock, '密碼鎖'],
  ['reminder', BellRing, '記帳提醒'],
  ['data', FileDown, '匯出 / 匯入'],
  ['mrt', TrainFront, '捷運票價資料'],
  ['account', CircleUser, '帳號'],
];

export default function Settings({ s, section, setSection, theme, setTheme, customTheme, setCustomTheme, font, setFont, toast, isDesktop, fs, onFullscreen }) {
  const current = section || (isDesktop ? 'theme' : null);
  const menu = (
    <div className="settings-menu">
      <h1 className="page-title">設定</h1>
      <div className="card menu-list">
        {SECTIONS.map(([k, I, l]) => (
          <button key={k} className={`menu-item ${isDesktop && current === k ? 'on' : ''}`} onClick={() => setSection(k)}>
            <span className="menu-ic"><I size={18} strokeWidth={2.3} /></span><span>{l}</span><span className="chev"><ChevronRight size={20} /></span>
          </button>
        ))}
      </div>
      <p className="foot-hint">{s.mode === 'local' ? <><TriangleAlert size="1em" className="inline-ico" /> 本機試用模式：資料只存在這個瀏覽器</> : <><Cloud size="1em" className="inline-ico" /> 已連線 Firebase，資料自動雲端同步</>}</p>
    </div>
  );
  if (!current) return <div className="page">{menu}</div>;
  const title = SECTIONS.find((x) => x[0] === current)?.[2];
  const Comp = { theme: ThemePanel, categories: CategoryPanel, recurring: RecurringPanel, budget: BudgetPanel, ledger: LedgerPanel, lock: LockPanel, reminder: ReminderPanel, data: DataPanel, mrt: MrtPanel, account: AccountPanel }[current];
  const panel = (
    <div className="settings-panel">
      <div className="page-head">
        {!isDesktop && <button className="icon-btn" onClick={() => setSection(null)} aria-label="返回"><ChevronLeft size={22} strokeWidth={2.6} /></button>}
        <h1 className="page-title">{title}</h1>
      </div>
      <Comp key={current} s={s} theme={theme} setTheme={setTheme} customTheme={customTheme} setCustomTheme={setCustomTheme} font={font} setFont={setFont} toast={toast} fs={fs} onFullscreen={onFullscreen} />
    </div>
  );
  return <div className="page settings-page">{isDesktop && menu}{panel}</div>;
}

// ---------------- 主題 ----------------
function ThemePanel({ theme, setTheme, customTheme, setCustomTheme, font, setFont, fs, onFullscreen }) {
  return (
    <>
    <div className="card fs-card">
      <div className="grow">
        <b>全螢幕模式</b>
        <small className="muted">{fs.standalone ? '目前已用主畫面 App 模式開啟' : fs.supported ? '隱藏瀏覽器的分頁與網址列，按 Esc 可離開' : '此瀏覽器不支援，請改用「加入主畫面」'}</small>
      </div>
      <button className={`switch ${fs.on ? 'on' : ''}`} role="switch" aria-checked={fs.on} onClick={onFullscreen}>
        {fs.on ? <Minimize size={16} strokeWidth={2.6} /> : <Maximize size={16} strokeWidth={2.6} />}
        {fs.on ? '離開' : '開啟'}
      </button>
    </div>
    <div className="card font-card">
      <h3 className="card-title"><Type size="1em" className="inline-ico" /> 字體大小</h3>
      <div className="font-sizes">
        {Object.entries(FONT_SIZES).map(([k, [label, px]]) => (
          <button key={k} className={`font-size-btn ${font.size === k ? 'on' : ''}`} onClick={() => setFont({ size: k })}>
            <span style={{ fontSize: px * 1.25 }}>字</span><small>{label}</small>
          </button>
        ))}
      </div>
      <h3 className="card-title">字型</h3>
      <div className="font-families">
        {Object.entries(FONT_FAMILIES).map(([k, f]) => (
          <button key={k} className={`font-family-btn ${font.family === k ? 'on' : ''}`} onClick={() => setFont({ family: k })} style={{ fontFamily: `${f.css}, sans-serif` }}>
            <b>{f.name}</b><span>記帳好簡單 $1,234</span>{font.family === k && <Check size={18} strokeWidth={3} className="font-check" />}
          </button>
        ))}
      </div>
    </div>
    <h3 className="section-title">繽紛配色</h3>
    <ThemeGrid list={Object.entries(THEMES).filter(([, t]) => !t.muted)} theme={theme} setTheme={setTheme} />
    <h3 className="section-title">素色配色</h3>
    <ThemeGrid list={Object.entries(THEMES).filter(([, t]) => t.muted)} theme={theme} setTheme={setTheme} />
    <h3 className="section-title">自訂配色</h3>
    <CustomThemeEditor value={customTheme} active={theme === 'custom'} onSave={setCustomTheme} />
    </>
  );
}

function ThemeGrid({ list, theme, setTheme }) {
  return (
    <div className="theme-grid">
      {list.map(([k, t]) => (
        <button key={k} className={`theme-card ${theme === k ? 'on' : ''}`} onClick={() => setTheme(k)} style={{ background: t.bg }}>
          <span className="theme-preview" style={{ background: t.paper }}>
            <i style={{ background: t.exp }} /><i style={{ background: t.inc }} /><i style={{ background: t.accent }} />
          </span>
          <b style={{ color: t.dark ? '#fff' : '#1f1f1f' }}>{t.name}{theme === k && <Check size={16} strokeWidth={3.2} className="inline-ico" />}</b>
        </button>
      ))}
    </div>
  );
}

const CUSTOM_FIELDS = [['bg', '背景'], ['exp', '支出'], ['inc', '收入'], ['accent', '強調色']];

function CustomThemeEditor({ value, active, onSave }) {
  const [v, setV] = useState(value);
  const [slot, setSlot] = useState('bg');
  const [imgOpen, setImgOpen] = useState(false);
  const t = buildCustomTheme(v);
  const changed = JSON.stringify(v) !== JSON.stringify(value);
  const set = (k, hex) => setV((x) => ({ ...x, [k]: hex }));
  const slotLabel = CUSTOM_FIELDS.find(([k]) => k === slot)[1];
  return (
    <div className={`card custom-theme ${active ? 'active' : ''}`}>
      <div className="custom-preview" style={{ background: t.bg, borderColor: t.dark ? '#0E0F18' : '#1F1F1F' }}>
        <div className="custom-mini" style={{ background: t.paper, color: t.ink }}>
          <span className="cm-row"><b>月支出</b><b style={{ color: t.expInk }}>$-1,234</b></span>
          <span className="cm-row"><b>月收入</b><b style={{ color: t.incInk }}>$5,678</b></span>
          <span className="cm-chips"><i style={{ background: t.exp }}>支出</i><i style={{ background: t.inc }}>收入</i><i style={{ background: t.accent }}>按鈕</i></span>
        </div>
      </div>
      <div className="custom-fields">
        {CUSTOM_FIELDS.map(([k, label]) => (
          <div key={k} className={`custom-field ${slot === k ? 'on' : ''}`} onClick={() => setSlot(k)}>
            <label className="custom-swatch" style={{ background: v[k] }} title="點選調色盤">
              <input type="color" value={v[k]} onChange={(e) => set(k, e.target.value)} />
            </label>
            <small>{label}</small>
            <div className="custom-tools">
              <HexInput value={v[k]} onChange={(h) => set(k, h)} />
              <EyeDropperButton onPick={(h) => set(k, h)} />
            </div>
          </div>
        ))}
      </div>
      {eyeDropperSupported()
        ? <p className="muted tool-hint"><Pipette size="1em" className="inline-ico" /> 滴管：點一下後可吸取螢幕上任何地方的顏色（按 Esc 取消）</p>
        : <p className="muted tool-hint">這個瀏覽器不支援螢幕滴管，可改用「從圖片取色」，先截圖再選</p>}
      {imgOpen ? (
        <ImageColorPicker slotLabel={slotLabel} onPick={(h) => set(slot, h)} onClose={() => setImgOpen(false)} />
      ) : (
        <button className="outline-btn" onClick={() => setImgOpen(true)}><ImagePlus size={18} strokeWidth={2.4} /> 從圖片取色</button>
      )}
      <label className="check-row">
        <input type="checkbox" checked={!!v.dark} onChange={(e) => setV({ ...v, dark: e.target.checked })} /> 深色底（卡片用深色、文字用淺色）
      </label>
      <div className="custom-actions">
        <button className="big-btn" onClick={() => onSave(v)}>{active ? (changed ? '套用變更' : '使用中') : '使用自訂配色'}{active && !changed && <Check size={18} strokeWidth={3} />}</button>
      </div>
    </div>
  );
}

// ---------------- 分類 ----------------
function CategoryPanel({ s, toast }) {
  const [type, setType] = useState('expense');
  const [edit, setEdit] = useState(null);
  const list = s.categories.filter((c) => c.type === type);
  const { openCategory } = useDetail();
  const thisMonth = () => { const d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1, mm = String(m).padStart(2, '0'); return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${new Date(y, m, 0).getDate()}`, label: `${y}年${m}月` }; };
  const counts = {};
  s.records.forEach((r) => (counts[r.categoryId] = (counts[r.categoryId] || 0) + 1));

  const move = (i, d) => {
    const arr = [...list];
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    const others = s.categories.filter((c) => c.type !== type);
    s.reorderCategories(type === 'expense' ? [...arr, ...others] : [...others, ...arr]);
  };
  const del = async (c) => {
    const n = counts[c.id] || 0;
    if (!confirm(n ? `「${c.name}」有 ${n} 筆紀錄，刪除後這些紀錄會顯示為「未分類」。確定刪除？` : `刪除分類「${c.name}」？`)) return;
    await s.deleteCategory(c.id);
    toast('已刪除分類');
  };

  return (
    <>
      <div className="seg wide">
        <button className={type === 'expense' ? 'on exp' : ''} onClick={() => setType('expense')}>支出</button>
        <button className={type === 'income' ? 'on inc' : ''} onClick={() => setType('income')}>收入</button>
      </div>
      <div className="card list-card">
        {list.map((c, i) => (
          <div className="row" key={c.id}>
            <button className="cat-open" onClick={() => openCategory({ categoryId: c.id, type: c.type, ...thisMonth() })}>
              <span className="cat-icon" style={{ background: c.color }}><CatGlyph icon={c.icon} /></span>
              <span className="grow">{c.name} <small className="muted">{counts[c.id] || 0} 筆</small></span>
            </button>
            <button className="mini" aria-label="上移" onClick={() => move(i, -1)} disabled={i === 0}><ChevronUp size={16} strokeWidth={3} /></button>
            <button className="mini" aria-label="下移" onClick={() => move(i, 1)} disabled={i === list.length - 1}><ChevronDown size={16} strokeWidth={3} /></button>
            <button className="mini" aria-label="編輯" onClick={() => setEdit(c)}><Pencil size={14} strokeWidth={2.6} /></button>
            <button className="mini danger" aria-label="刪除" onClick={() => del(c)}><X size={16} strokeWidth={3} /></button>
          </div>
        ))}
      </div>
      <button className="big-btn" onClick={() => setEdit({ type, name: '', icon: 'tag', color: SWATCHES[list.length % SWATCHES.length], order: s.categories.length })}><Plus size={20} strokeWidth={3} /> 新增{type === 'expense' ? '支出' : '收入'}分類</button>
      {edit && <CategoryEditor c={edit} onClose={() => setEdit(null)} onSave={async (c) => { await s.saveCategory(c); setEdit(null); toast('已儲存分類'); }} />}
    </>
  );
}

function CategoryEditor({ c, onClose, onSave }) {
  const [v, setV] = useState(c);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <button className="icon-btn" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
          <b>{c.id ? '編輯分類' : '新增分類'}</b>
          <button className="pill" disabled={!v.name.trim()} onClick={() => onSave({ ...v, name: v.name.trim() })}>儲存</button>
        </div>
        <div className="cat-preview">
          <span className="cat-icon lg" style={{ background: v.color }}><CatGlyph icon={v.icon} size="1.1em" /></span>
          <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="分類名稱" maxLength={8} autoFocus />
        </div>
        <p className="label">顏色</p>
        <div className="swatches">
          {SWATCHES.map((col) => <button key={col} className={v.color === col ? 'on' : ''} style={{ background: col }} onClick={() => setV({ ...v, color: col })} />)}
          <label className="swatch-custom" style={{ background: v.color }}><Pipette size={15} strokeWidth={2.6} /><input type="color" value={v.color} onChange={(e) => setV({ ...v, color: e.target.value })} /></label>
        </div>
        <p className="label">圖示</p>
        <div className="icon-picker">
          {ICON_GROUPS.map(([g, names]) => (
            <div key={g}>
              <small className="icon-group">{g}</small>
              <div className="emoji-grid">
                {names.map((n) => <button key={n} aria-label={n} className={v.icon === n ? 'on' : ''} onClick={() => setV({ ...v, icon: n })}><CatGlyph icon={n} size={22} /></button>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------- 固定收支 ----------------
function RecurringPanel({ s, toast }) {
  const [edit, setEdit] = useState(null);
  const firstCat = (t) => s.categories.find((c) => c.type === t)?.id || '';
  return (
    <>
      <p className="muted">每月到了指定日期，會自動幫你新增一筆紀錄（打開網頁時補上）。</p>
      <div className="card list-card">
        {s.recurring.length === 0 && <p className="muted center">還沒有固定收支，例如房租、薪水、訂閱費</p>}
        {s.recurring.map((r) => {
          const c = s.catMap[r.categoryId];
          return (
            <div className="row" key={r.id} style={{ opacity: r.active === false ? 0.5 : 1 }}>
              <span className="cat-icon" style={{ background: c?.color }}><CatGlyph icon={c?.icon || 'tag'} /></span>
              <span className="grow">{r.note || c?.name}<br /><small className="muted">每月 {r.day} 號 · {r.startMonth} 起{r.active === false ? ' · 暫停' : ''}</small></span>
              <b className={r.type === 'expense' ? 'neg' : 'pos'}>{r.type === 'expense' ? '-' : '+'}{money(r.amount)}</b>
              <button className="mini" aria-label="編輯" onClick={() => setEdit(r)}><Pencil size={14} strokeWidth={2.6} /></button>
            </div>
          );
        })}
      </div>
      <button className="big-btn" onClick={() => setEdit({ type: 'expense', categoryId: firstCat('expense'), amount: '', note: '', day: new Date().getDate(), startMonth: todayKey().slice(0, 7), active: true })}><Plus size={20} strokeWidth={3} /> 新增固定收支</button>
      {edit && (
        <div className="sheet-backdrop" onClick={() => setEdit(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <button className="icon-btn" onClick={() => setEdit(null)} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
              <b>{edit.id ? '編輯固定收支' : '新增固定收支'}</b>
              <button className="pill" disabled={!(Number(edit.amount) > 0) || !edit.categoryId} onClick={async () => { await s.saveRecurring(edit); setEdit(null); toast('已儲存，會自動產生紀錄'); }}>儲存</button>
            </div>
            <div className="seg wide">
              <button className={edit.type === 'expense' ? 'on exp' : ''} onClick={() => setEdit({ ...edit, type: 'expense', categoryId: firstCat('expense') })}>支出</button>
              <button className={edit.type === 'income' ? 'on inc' : ''} onClick={() => setEdit({ ...edit, type: 'income', categoryId: firstCat('income') })}>收入</button>
            </div>
            <div className="form">
              <label>分類<select value={edit.categoryId} onChange={(e) => setEdit({ ...edit, categoryId: e.target.value })}>
                {s.categories.filter((c) => c.type === edit.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
              <label>金額<input type="number" inputMode="decimal" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} placeholder="0" /></label>
              <label>備註<input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} placeholder="例如：房租、Netflix" /></label>
              <label>每月幾號<input type="number" min="1" max="31" value={edit.day} onChange={(e) => setEdit({ ...edit, day: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} /></label>
              <label>從哪個月開始<input type="month" value={edit.startMonth} onChange={(e) => setEdit({ ...edit, startMonth: e.target.value, lastGenerated: null })} /></label>
              <label className="check"><input type="checkbox" checked={edit.active !== false} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> 啟用</label>
            </div>
            {edit.id && <button className="big-btn danger" onClick={async () => { if (confirm('刪除此固定收支？（已產生的紀錄會保留）')) { await s.deleteRecurring(edit.id); setEdit(null); } }}>刪除</button>}
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- 預算 ----------------
function BudgetPanel({ s, toast }) {
  const [v, setV] = useState(s.ledger?.budget || '');
  return (
    <div className="card form">
      <label>每月支出預算<input type="number" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0 = 不設定" /></label>
      <p className="muted">設定後首頁會顯示預算進度條，年檢視會自動 ×12。</p>
      <button className="big-btn" onClick={async () => { await s.updateLedger({ budget: Number(v) || 0 }); toast('預算已更新'); }}>儲存</button>
    </div>
  );
}

// ---------------- 帳本 / 共享 ----------------
function LedgerPanel({ s, toast }) {
  const [name, setName] = useState(s.ledger?.name || '');
  const [newName, setNewName] = useState('');
  const [joinId, setJoinId] = useState('');
  const isOwner = s.ledger?.owner === s.user?.uid;
  const members = s.ledger?.memberNames || {};
  return (
    <>
      <div className="card form">
        <label>目前帳本名稱<input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="pill" onClick={async () => { await s.updateLedger({ name }); toast('已改名'); }}>更新名稱</button>
      </div>
      <div className="card list-card">
        <h3 className="card-title">切換帳本</h3>
        {(s.ledgers || []).map((l) => (
          <button key={l.id} className={`row ledger-row ${l.id === s.currentId ? 'on' : ''}`} onClick={() => s.switchLedger(l.id)}>
            <BookOpen size={20} strokeWidth={2.3} /><span className="grow">{l.name}<br /><small className="muted">{(l.members || []).length} 位成員</small></span>
            {l.id === s.currentId && <b>使用中</b>}
          </button>
        ))}
        <div className="row">
          <input className="grow" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="新帳本名稱，例如：旅遊、家庭" />
          <button className="pill" onClick={async () => { if (!newName.trim()) return; const id = await s.createLedger(newName.trim()); await s.switchLedger(id); setNewName(''); toast('已建立新帳本'); }}>建立</button>
        </div>
      </div>
      <div className="card">
        <h3 className="card-title">共享帳本</h3>
        {s.mode === 'local' ? <p className="muted">共享需要設定 Firebase 並登入才能使用。</p> : (
          <>
            <p className="muted">把下面的帳本代碼傳給家人／伴侶，對方登入後在「加入帳本」貼上即可一起記帳。</p>
            <div className="row">
              <code className="grow code">{s.currentId}</code>
              <button className="pill" onClick={() => { navigator.clipboard?.writeText(s.currentId); toast('已複製帳本代碼'); }}>複製</button>
            </div>
            <p className="label">成員</p>
            <div className="members">{Object.entries(members).map(([id, n]) => <span key={id} className="chip">{id === s.ledger?.owner ? <Crown size="1em" className="inline-ico" /> : <Smile size="1em" className="inline-ico" />} {n}</span>)}</div>
            <div className="row">
              <input className="grow" value={joinId} onChange={(e) => setJoinId(e.target.value)} placeholder="貼上別人的帳本代碼" />
              <button className="pill" onClick={async () => { try { await s.joinLedger(joinId); setJoinId(''); toast('已加入帳本'); } catch (e) { toast('加入失敗：' + e.message); } }}>加入帳本</button>
            </div>
          </>
        )}
      </div>
      {(s.ledgers || []).length > 1 && (
        isOwner ? (
          <button className="big-btn danger" onClick={async () => {
            const t = prompt(`會永久刪除這個帳本與裡面全部 ${s.records.length} 筆紀錄，無法復原。請輸入帳本名稱「${s.ledger.name}」確認：`);
            if (t === s.ledger.name) { await s.deleteCurrentLedger(s.ledgers.find((l) => l.id !== s.currentId).id); toast('已刪除帳本'); }
          }}>刪除此帳本</button>
        ) : (
          <button className="big-btn danger" onClick={async () => { if (confirm('離開這個共享帳本？')) { await s.leaveLedger(s.currentId); toast('已離開'); } }}>離開此帳本</button>
        )
      )}
    </>
  );
}

// ---------------- 密碼鎖 ----------------
function LockPanel({ toast }) {
  const [has, setHas] = useState(Boolean(localStorage.getItem('cm-pin')));
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  return (
    <div className="card form">
      <p className="muted">密碼鎖存在「這台裝置的瀏覽器」，每台裝置可各自設定。開啟網頁或離開超過 3 分鐘後回來都需要輸入密碼。</p>
      {has ? (
        <button className="big-btn danger" onClick={() => { localStorage.removeItem('cm-pin'); setHas(false); toast('已關閉密碼鎖'); }}>關閉密碼鎖</button>
      ) : (
        <>
          <label>設定 4 位數密碼<input type="password" inputMode="numeric" maxLength={4} value={p1} onChange={(e) => setP1(e.target.value.replace(/\D/g, ''))} /></label>
          <label>再輸入一次<input type="password" inputMode="numeric" maxLength={4} value={p2} onChange={(e) => setP2(e.target.value.replace(/\D/g, ''))} /></label>
          <button className="big-btn" disabled={p1.length !== 4 || p1 !== p2} onClick={async () => { localStorage.setItem('cm-pin', await sha256('cm:' + p1)); setHas(true); setP1(''); setP2(''); toast('密碼鎖已開啟'); }}>開啟密碼鎖</button>
        </>
      )}
    </div>
  );
}

// ---------------- 提醒 ----------------
function ReminderPanel({ toast }) {
  const [time, setTime] = useState(localStorage.getItem('cm-remind') || '');
  const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  return (
    <div className="card form">
      <p className="muted">網頁版限制：只有在網頁（或加到主畫面的 App）開著時才會提醒；到了設定時間如果今天還沒記帳，就會跳出通知。</p>
      <label>提醒時間<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <p className="muted">通知權限：{perm === 'granted' ? '已允許' : perm === 'denied' ? '已封鎖（請到瀏覽器設定開啟）' : perm === 'unsupported' ? '此瀏覽器不支援' : '尚未允許'}</p>
      <button className="big-btn" onClick={async () => {
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission();
        if (time) localStorage.setItem('cm-remind', time); else localStorage.removeItem('cm-remind');
        toast(time ? `每天 ${time} 提醒你記帳` : '已關閉提醒');
      }}>儲存</button>
    </div>
  );
}

// ---------------- 匯出匯入 ----------------
function DataPanel({ s, toast }) {
  const exportCSV = () => {
    const rows = [['日期', '類型', '分類', '金額', '備註']];
    [...s.records].sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((r) => rows.push([r.date, r.type === 'expense' ? '支出' : '收入', s.catMap[r.categoryId]?.name || '', r.amount, r.note || '']));
    const blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `記帳-${s.ledger?.name || 'ledger'}-${todayKey()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const [plan, setPlan] = useState(null);
  const [progress, setProgress] = useState(null);
  const pickFile = async (file) => {
    const parsed = parseImport(await file.text());
    if (!parsed.rows.length) return toast('沒有可匯入的資料，請確認格式');
    setPlan(planImport(parsed, s.categories, s.records, s.catMap));
  };
  const doImport = async () => {
    setProgress([0, plan.toImport.length]);
    try {
      const n = await s.importRecords(plan, (a, b) => setProgress([a, b]));
      toast(`已匯入 ${n} 筆`);
      setPlan(null);
    } catch (e) {
      toast('匯入失敗：' + e.message);
    } finally { setProgress(null); }
  };
  return (
    <>
      <div className="card form">
        <p>目前帳本共 <b>{s.records.length}</b> 筆紀錄，支出合計 {money(s.records.filter((r) => r.type === 'expense').reduce((a, r) => a + r.amount, 0))}</p>
        <button className="big-btn" onClick={exportCSV}><Download size={20} strokeWidth={2.6} /> 匯出 CSV（可用 Excel 開啟）</button>
      </div>
      <div className="card form">
        <p className="muted">支援兩種格式，會自動辨識：<br />・本 App 匯出的 CSV（日期, 類型, 分類, 金額, 備註）<br />・「簡單記帳 SMoney」匯出的 CSV（以次分類作為分類）<br />找不到的分類會自動建立並配好圖示；已經存在的相同紀錄會自動略過，重複匯入也不會變兩筆。</p>
        <label className="big-btn file"><Upload size={20} strokeWidth={2.6} /> 選擇 CSV 匯入<input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files[0] && pickFile(e.target.files[0]).finally(() => (e.target.value = ''))} /></label>
      </div>
      {plan && (
        <div className="sheet-backdrop" onClick={() => !progress && setPlan(null)}>
          <div className="sheet import-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <button className="icon-btn" disabled={!!progress} onClick={() => setPlan(null)} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
              <b>匯入預覽</b>
              <span style={{ width: 36 }} />
            </div>
            <div className="import-format">{plan.format === 'smoney' ? '偵測到：簡單記帳 SMoney 格式' : '偵測到：本 App 格式'}</div>
            <div className="import-stats">
              <div><small>將匯入</small><b>{plan.toImport.length}</b></div>
              <div className="exp"><small>支出</small><b>{plan.expense}</b></div>
              <div className="inc"><small>收入</small><b>{plan.income}</b></div>
            </div>
            {plan.from && <p className="muted center">{plan.from.replace(/-/g, '/')} ～ {plan.to.replace(/-/g, '/')}　匯入到「{s.ledger?.name}」</p>}
            {(plan.duplicates > 0 || plan.invalid > 0) && (
              <p className="import-skip">
                {plan.duplicates > 0 && <span>略過 {plan.duplicates} 筆已存在的紀錄</span>}
                {plan.invalid > 0 && <span>略過 {plan.invalid} 筆金額為 0 或日期無效</span>}
              </p>
            )}
            {plan.newCategories.length > 0 && (
              <>
                <p className="label">會新增 {plan.newCategories.length} 個分類</p>
                <div className="import-cats">
                  {plan.newCategories.map((c) => (
                    <span key={c.type + c.name} className="cat-chip">
                      <span className="chip-dot" style={{ background: c.color }}><CatGlyph icon={c.icon} /></span>
                      {c.name}<small className={c.type === 'expense' ? 'neg' : 'pos'}>{c.type === 'expense' ? '支' : '收'} {c.count}</small>
                    </span>
                  ))}
                </div>
                <p className="muted">圖示與顏色之後可以在「分類管理」修改。</p>
              </>
            )}
            {plan.toImport.length === 0 ? (
              <button className="big-btn" onClick={() => setPlan(null)}>沒有新資料，關閉</button>
            ) : (
              <button className="big-btn" disabled={!!progress} onClick={doImport}>
                {progress ? `匯入中… ${progress[0]} / ${progress[1]}` : `匯入 ${plan.toImport.length} 筆`}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- 捷運票價資料 ----------------
function MrtPanel({ s, toast }) {
  const t = s.userDoc?.mrtFares;
  const [id, setId] = useState(s.userDoc?.tdx?.id || '');
  const [secret, setSecret] = useState(s.userDoc?.tdx?.secret || '');
  const [busy, setBusy] = useState('');
  const [report, setReport] = useState(null);
  const count = t?.fares ? t.fares.filter((x) => x > 0).length : 0;

  const save = async (res) => {
    await s.setPref({ mrtFares: res.table });
    setReport(res);
    toast(`已載入 ${res.filled} 組站點票價`);
  };
  const fromTdx = async () => {
    if (!id.trim() || !secret.trim()) return toast('請先填 Client ID 與 Client Secret');
    setBusy('tdx');
    try {
      await s.setPref({ tdx: { id: id.trim(), secret: secret.trim() } });
      await save(await fetchTdxFares(id, secret));
    } catch (e) {
      toast(e.message === 'Failed to fetch' ? '連不到 TDX（網路或瀏覽器擋下了請求）' : e.message);
    } finally { setBusy(''); }
  };
  const fromCsv = async (file) => {
    setBusy('csv');
    try { await save(parseFareCSV(new Uint8Array(await file.arrayBuffer()))); } catch (e) { toast('匯入失敗：' + e.message); } finally { setBusy(''); }
  };
  const sample = t ? officialFare(t, '台北車站', '市政府') : null;

  return (
    <>
      <div className={`card mrt-status ${t ? 'ok' : ''}`}>
        <TrainFront size={28} strokeWidth={2.3} />
        <div className="grow">
          {t ? (
            <>
              <b>已載入官方票價：{count.toLocaleString()} 組站點</b>
              <small className="muted">{t.source} · {t.updated} 更新{sample ? ` · 例：台北車站→市政府 $${sample}` : ''}</small>
            </>
          ) : (
            <>
              <b>還沒有票價資料</b>
              <small className="muted">用下面任一種方式載入一次，之後所有裝置都能用；票價調整時再更新即可。</small>
            </>
          )}
        </div>
      </div>
      {report?.unknown?.length > 0 && <p className="muted">有 {report.unknown.length} 個站名對不到（已略過）：{report.unknown.slice(0, 12).join('、')}</p>}

      <h3 className="section-title">方式一：TDX 官方 API（推薦，一鍵更新）</h3>
      <div className="card form">
        <p className="muted">
          交通部「運輸資料流通服務平臺 TDX」提供臺北捷運起訖站票價。免費註冊會員後，在「會員中心 → API 金鑰」可拿到 Client ID 與 Client Secret。
          金鑰會存在你的帳號資料裡，只有你看得到。
        </p>
        <a className="link ext-link" href="https://tdx.transportdata.tw/" target="_blank" rel="noreferrer">前往 TDX 網站（右上角註冊／登入） <ExternalLink size="1em" className="inline-ico" /></a>
        <label>Client ID<input value={id} onChange={(e) => setId(e.target.value)} autoComplete="off" spellCheck={false} /></label>
        <label>Client Secret<input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="off" spellCheck={false} /></label>
        <button className="big-btn" disabled={!!busy} onClick={fromTdx}>
          {busy === 'tdx' ? <><RefreshCw size={18} strokeWidth={2.6} className="spin" /> 下載中…</> : <><KeyRound size={18} strokeWidth={2.6} /> {t ? '從 TDX 更新票價' : '從 TDX 載入票價'}</>}
        </button>
      </div>

      <h3 className="section-title">方式二：匯入官方 CSV（免註冊）</h3>
      <div className="card form">
        <p className="muted">到「政府資料開放平臺」搜尋「臺北捷運系統票價」，下載 CSV 檔後在這裡選擇。（不含環狀線時，環狀線的站點會查不到票價）</p>
        <a className="link ext-link" href="https://data.gov.tw/" target="_blank" rel="noreferrer">前往政府資料開放平臺 <ExternalLink size="1em" className="inline-ico" /></a>
        <label className="big-btn file alt">{busy === 'csv' ? '匯入中…' : <><Upload size={20} strokeWidth={2.6} /> 選擇票價 CSV</>}
          <input type="file" accept=".csv,text/csv" disabled={!!busy} onChange={(e) => e.target.files[0] && fromCsv(e.target.files[0]).finally(() => (e.target.value = ''))} />
        </label>
      </div>
    </>
  );
}

// ---------------- 帳號 ----------------
function AccountPanel({ s }) {
  if (s.mode === 'local') {
    return (
      <div className="card form">
        <p>目前是 <b>本機試用模式</b>，資料存在這個瀏覽器的 localStorage。</p>
        <p className="muted">在 .env 填入 Firebase 設定並重新部署後，就會改用 Google 登入 + Firestore 雲端同步。本機資料可以先用「匯出 CSV」備份，之後再匯入雲端帳本。</p>
      </div>
    );
  }
  return (
    <div className="card form">
      <div className="row">
        {s.user.photo ? <img className="avatar" src={s.user.photo} alt="" referrerPolicy="no-referrer" /> : <span className="avatar"><Smile size={26} /></span>}
        <span className="grow"><b>{s.user.name}</b><br /><small className="muted">{s.user.email}</small></span>
      </div>
      <p className="muted">共 {fmt(s.records.length)} 筆紀錄已同步到雲端。</p>
      <button className="big-btn danger" onClick={() => confirm('確定登出？') && s.signOut()}>登出</button>
    </div>
  );
}
