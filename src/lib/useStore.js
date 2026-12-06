import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { backend } from './backend.js';
import { DEFAULT_CATEGORIES, todayKey, daysInMonth, pad } from './utils.js';
import { isLegacyIcon, resolveIcon } from './icons.jsx';

const LS_LEDGER = 'comic-money-ledger';

export function useStore() {
  const [user, setUser] = useState(undefined); // undefined = 載入中
  const [userDoc, setUserDoc] = useState(undefined);
  const [ledgers, setLedgers] = useState(undefined);
  const [ledger, setLedger] = useState(null);
  const [records, setRecords] = useState([]);
  const [recordsReady, setRecordsReady] = useState(false);
  const [categories, setCategories] = useState([]);
  const [recurring, setRecurring] = useState(undefined);
  const [error, setError] = useState('');
  const creating = useRef(false);

  // ---- 登入狀態 ----
  useEffect(() => backend.onAuth(setUser), []);

  // ---- 使用者文件 & 帳本清單 ----
  useEffect(() => {
    if (!user) { setUserDoc(undefined); setLedgers(undefined); return; }
    const u1 = backend.sub(`users/${user.uid}`, (d) => setUserDoc(d || {}));
    const u2 = backend.subMyLedgers(user.uid, setLedgers);
    return () => { u1(); u2(); };
  }, [user]);

  // ---- 沒有帳本就建立預設帳本 ----
  const createLedger = useCallback(async (name = '我的帳本') => {
    const lid = backend.newId();
    await backend.set(`ledgers/${lid}`, {
      name, owner: user.uid, members: [user.uid],
      memberNames: { [user.uid]: user.name || '我' }, budget: 0, createdAt: Date.now(),
    }, false);
    await backend.batchSet(DEFAULT_CATEGORIES.map((c) => ({
      path: `ledgers/${lid}/categories/${backend.newId()}`, data: c,
    })));
    await backend.set(`users/${user.uid}`, { currentLedger: lid });
    return lid;
  }, [user]);

  useEffect(() => {
    if (!user || userDoc === undefined || ledgers === undefined) return;
    if (ledgers.length === 0 && !creating.current) {
      creating.current = true;
      createLedger().catch((e) => setError(e.message)).finally(() => (creating.current = false));
    }
  }, [user, userDoc, ledgers, createLedger]);

  const currentId = useMemo(() => {
    if (!ledgers || !ledgers.length) return null;
    const want = userDoc?.currentLedger || localStorage.getItem(LS_LEDGER);
    return ledgers.find((l) => l.id === want)?.id || ledgers[0].id;
  }, [ledgers, userDoc]);

  // ---- 目前帳本資料 ----
  useEffect(() => {
    setRecordsReady(false); setRecords([]); setCategories([]); setRecurring(undefined); setLedger(null);
    if (!currentId) return;
    localStorage.setItem(LS_LEDGER, currentId);
    const base = `ledgers/${currentId}`;
    const us = [
      backend.sub(base, setLedger),
      backend.sub(`${base}/records`, (l) => { setRecords(l); setRecordsReady(true); }),
      backend.sub(`${base}/categories`, (l) => setCategories(l.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))),
      backend.sub(`${base}/recurring`, setRecurring),
    ];
    return () => us.forEach((u) => u());
  }, [currentId]);

  // ---- 舊版 emoji 分類圖示自動轉成線條圖示 ----
  useEffect(() => {
    if (!currentId) return;
    const legacy = categories.filter((c) => isLegacyIcon(c.icon));
    if (!legacy.length) return;
    backend.batchSet(legacy.map((c) => ({ path: `ledgers/${currentId}/categories/${c.id}`, data: { icon: resolveIcon(c.icon) } })))
      .catch(() => {});
  }, [currentId, categories]);

  // ---- 固定收支：自動產生到今天為止的紀錄 ----
  const genDone = useRef('');
  useEffect(() => {
    if (!currentId || !recordsReady || !recurring || !user) return;
    const today = todayKey();
    const sig = currentId + today + recurring.map((r) => r.id + r.lastGenerated + r.active + r.day + r.startMonth).join();
    if (genDone.current === sig) return;
    genDone.current = sig;
    const existing = new Set(records.map((r) => r.id));
    const items = [];
    const updates = [];
    const [ty, tm] = today.split('-').map(Number);
    const idxOf = (ym) => { const [y, m] = ym.split('-').map(Number); return y * 12 + (m - 1); };
    const todayIdx = ty * 12 + (tm - 1);
    recurring.filter((r) => r.active !== false).forEach((r) => {
      let start = idxOf(r.startMonth || today.slice(0, 7));
      if (r.lastGenerated) start = Math.max(start, idxOf(r.lastGenerated) + 1);
      let last = r.lastGenerated || null;
      for (let idx = start; idx <= todayIdx && idx - start < 240; idx++) {
        const y = Math.floor(idx / 12), m = (idx % 12) + 1;
        const d = Math.min(Number(r.day) || 1, daysInMonth(y, m));
        const date = `${y}-${pad(m)}-${pad(d)}`;
        if (date > today) break;
        const ym = `${y}-${pad(m)}`;
        const id = `rec_${r.id}_${ym}`;
        if (!existing.has(id)) {
          items.push({ path: `ledgers/${currentId}/records/${id}`, data: {
            type: r.type, amount: Number(r.amount), categoryId: r.categoryId, note: r.note || '',
            date, recurringId: r.id, createdAt: Date.now(), createdBy: user.uid,
          } });
        }
        last = ym;
      }
      if (last && last !== r.lastGenerated) updates.push([r.id, last]);
    });
    (async () => {
      if (items.length) await backend.batchSet(items);
      for (const [id, last] of updates) await backend.set(`ledgers/${currentId}/recurring/${id}`, { lastGenerated: last });
    })().catch((e) => setError(e.message));
  }, [currentId, recordsReady, recurring, records, user]);

  // ---- 動作 ----
  const base = currentId ? `ledgers/${currentId}` : '';
  const actions = useMemo(() => ({
    saveRecord: (rec) => {
      const id = rec.id || backend.newId();
      const { id: _drop, ...data } = rec;
      return backend.set(`${base}/records/${id}`, {
        ...data, amount: Number(data.amount),
        ...(rec.id ? { updatedAt: Date.now() } : { createdAt: Date.now(), createdBy: user.uid }),
      });
    },
    deleteRecord: (id) => backend.remove(`${base}/records/${id}`),
    saveCategory: (c) => {
      const id = c.id || backend.newId();
      const { id: _d, ...data } = c;
      return backend.set(`${base}/categories/${id}`, data).then(() => id);
    },
    deleteCategory: (id) => backend.remove(`${base}/categories/${id}`),
    reorderCategories: (list) => backend.batchSet(list.map((c, i) => ({ path: `${base}/categories/${c.id}`, data: { order: i } }))),
    saveRecurring: (r) => {
      const id = r.id || backend.newId();
      const { id: _d, ...data } = r;
      return backend.set(`${base}/recurring/${id}`, { ...data, amount: Number(data.amount) });
    },
    deleteRecurring: (id) => backend.remove(`${base}/recurring/${id}`),
    updateLedger: (data) => backend.set(base, data),
    switchLedger: (lid) => backend.set(`users/${user.uid}`, { currentLedger: lid }),
    setPref: (data) => backend.set(`users/${user.uid}`, data),
    createLedger: async (name) => {
      const lid = await createLedger(name);
      return lid;
    },
    joinLedger: async (lid) => {
      await backend.joinLedger(user, lid.trim());
      await backend.set(`users/${user.uid}`, { currentLedger: lid.trim() });
    },
    leaveLedger: async (lid) => {
      await backend.leaveLedger(user, lid);
      await backend.set(`users/${user.uid}`, { currentLedger: null });
    },
    deleteCurrentLedger: async (nextId) => {
      const lid = currentId;
      const paths = [
        ...records.map((r) => `ledgers/${lid}/records/${r.id}`),
        ...categories.map((c) => `ledgers/${lid}/categories/${c.id}`),
        ...(recurring || []).map((r) => `ledgers/${lid}/recurring/${r.id}`),
      ];
      await backend.batchDelete(paths);
      await backend.set(`users/${user.uid}`, { currentLedger: nextId });
      await backend.remove(`ledgers/${lid}`);
    },
    importRecords: async (plan, onProgress) => {
      // plan 來自 lib/importer.js 的 planImport()
      const catId = new Map(categories.map((c) => [`${c.type}|${c.name}`, c.id]));
      const catItems = plan.newCategories.map(({ count, ...c }) => {
        const id = backend.newId();
        catId.set(`${c.type}|${c.name}`, id);
        return { path: `${base}/categories/${id}`, data: c };
      });
      if (catItems.length) await backend.batchSet(catItems);
      const now = Date.now();
      const items = plan.toImport.map((r, i) => ({
        path: `${base}/records/${backend.newId()}`,
        data: {
          type: r.type, amount: r.amount, categoryId: catId.get(`${r.type}|${r.categoryName}`), note: r.note || '',
          date: r.date, createdAt: now - i, createdBy: user.uid, imported: plan.format,
        },
      }));
      for (let i = 0; i < items.length; i += 400) {
        await backend.batchSet(items.slice(i, i + 400));
        onProgress?.(Math.min(i + 400, items.length), items.length);
      }
      return items.length;
    },
    signIn: backend.signIn,
    signOut: backend.signOut,
  }), [base, user, categories, createLedger, currentId, records, recurring]);

  const catMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  return {
    mode: backend.mode, user, userDoc, ledgers, ledger, currentId, records, recordsReady,
    categories, catMap, recurring: recurring || [], error, setError, ...actions,
  };
}
