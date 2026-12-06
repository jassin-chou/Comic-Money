// 資料層：有設定 Firebase 時使用 Firestore + Google 登入；否則使用 localStorage（本機試用模式）
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, getDoc, query, where,
  writeBatch, arrayUnion, arrayRemove, deleteField,
} from 'firebase/firestore';
import { uid as genId } from './utils.js';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isCloud = Boolean(cfg.apiKey && cfg.projectId);

// ============ Firebase 實作 ============
function makeFirebase() {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  const ref = (path) => {
    const parts = path.split('/');
    return parts.length % 2 === 0 ? doc(db, path) : collection(db, path);
  };
  const snapToList = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));

  return {
    mode: 'cloud',
    onAuth: (cb) => onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, name: u.displayName || u.email, email: u.email, photo: u.photoURL } : null)),
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => fbSignOut(auth),
    sub(path, cb, onErr) {
      const r = ref(path);
      return onSnapshot(r, (s) => cb(s.docs ? snapToList(s) : s.exists() ? { id: s.id, ...s.data() } : null), onErr || console.error);
    },
    subMyLedgers(userId, cb) {
      return onSnapshot(query(collection(db, 'ledgers'), where('members', 'array-contains', userId)), (s) => cb(snapToList(s)), console.error);
    },
    async get(path) {
      const s = await getDoc(doc(db, path));
      return s.exists() ? { id: s.id, ...s.data() } : null;
    },
    newId: () => doc(collection(db, '_')).id,
    set: (path, data, merge = true) => setDoc(doc(db, path), data, { merge }),
    update: (path, data) => updateDoc(doc(db, path), data),
    remove: (path) => deleteDoc(doc(db, path)),
    async batchSet(items) {
      // items: [{path, data}]
      for (let i = 0; i < items.length; i += 400) {
        const b = writeBatch(db);
        items.slice(i, i + 400).forEach(({ path, data }) => b.set(doc(db, path), data, { merge: true }));
        await b.commit();
      }
    },
    async batchDelete(paths) {
      for (let i = 0; i < paths.length; i += 400) {
        const b = writeBatch(db);
        paths.slice(i, i + 400).forEach((p) => b.delete(doc(db, p)));
        await b.commit();
      }
    },
    async joinLedger(user, lid) {
      await updateDoc(doc(db, 'ledgers', lid), {
        members: arrayUnion(user.uid),
        [`memberNames.${user.uid}`]: user.name || '成員',
      });
    },
    async leaveLedger(user, lid) {
      await updateDoc(doc(db, 'ledgers', lid), {
        members: arrayRemove(user.uid),
        [`memberNames.${user.uid}`]: deleteField(),
      });
    },
  };
}

// ============ localStorage 實作 ============
function makeLocal() {
  const KEY = 'comic-money-local-db';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { store = {}; }
  const listeners = new Set();
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(store));
    queueMicrotask(() => listeners.forEach((l) => l()));
  };
  const isDoc = (p) => p.split('/').length % 2 === 0;
  const read = (path) => {
    if (isDoc(path)) return store[path] ? { id: path.split('/').pop(), ...store[path] } : null;
    const depth = path.split('/').length + 1;
    return Object.keys(store)
      .filter((k) => k.startsWith(path + '/') && k.split('/').length === depth)
      .map((k) => ({ id: k.split('/').pop(), ...store[k] }));
  };
  const LOCAL_USER = { uid: 'local-user', name: '我', email: '', photo: '' };

  return {
    mode: 'local',
    onAuth(cb) { setTimeout(() => cb(LOCAL_USER), 0); return () => {}; },
    signIn: async () => {},
    signOut: async () => {},
    sub(path, cb) {
      const l = () => cb(read(path));
      listeners.add(l); l();
      return () => listeners.delete(l);
    },
    subMyLedgers(userId, cb) {
      const l = () => cb(read('ledgers').filter((x) => (x.members || []).includes(userId)));
      listeners.add(l); l();
      return () => listeners.delete(l);
    },
    get: async (path) => read(path),
    newId: genId,
    async set(path, data, merge = true) {
      store[path] = merge ? { ...(store[path] || {}), ...data } : { ...data };
      save();
    },
    async update(path, data) {
      if (!store[path]) throw new Error('not found');
      store[path] = { ...store[path], ...data };
      save();
    },
    async remove(path) {
      // 一併刪除子集合
      Object.keys(store).forEach((k) => (k === path || k.startsWith(path + '/')) && delete store[k]);
      save();
    },
    async batchSet(items) {
      items.forEach(({ path, data }) => (store[path] = { ...(store[path] || {}), ...data }));
      save();
    },
    async batchDelete(paths) {
      paths.forEach((p) => delete store[p]);
      save();
    },
    async joinLedger() { throw new Error('本機模式無法加入共享帳本，請先設定 Firebase'); },
    async leaveLedger() {},
  };
}

export const backend = isCloud ? makeFirebase() : makeLocal();
