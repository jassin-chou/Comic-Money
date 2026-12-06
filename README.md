# 💰 漫畫記帳 Comic Money

仿「簡單記帳 SMoney」美漫風格的個人記帳網頁：粗黑框、鮮豔色塊、甜甜圈圖，React + Vite 前端，Firebase（Google 登入 + Firestore）雲端同步，可部署到 GitHub Pages 或 Vercel。

## 功能

| 功能 | 說明 |
|---|---|
| 快速記帳 | 按 ＋ → 選分類 → 輸入金額 → OK，內建計算機（+ − × ÷），電腦可直接用鍵盤輸入 |
| 智能備註 | 依過去紀錄推薦常用「備註＋分類＋金額」，點一下全部帶入 |
| 首頁總覽 | 月／年切換、月支出／月收入、三個甜甜圈圖（支出分類／收支比例／收入分類） |
| 結餘累積 | 點中間切換「總結餘 ⇆ 月結餘」，👁 可隱藏金額 |
| 日曆檢視 | 每日支出／收入、🔥 連續記帳天數、本月記帳天數 |
| 帳務報表 | 本月／上月／近半年／今年／自訂區間，分類排行、占比、收支趨勢圖，點分類看明細 |
| 分類管理 | 新增／編輯／刪除／排序，自訂 emoji 圖示與顏色 |
| 固定收支 | 每月固定日期自動新增（房租、薪水、訂閱） |
| 每月預算 | 首頁預算進度條，超支變紅 |
| 共享帳本 | 多帳本，傳「帳本代碼」給家人／伴侶即可一起記，紀錄會顯示是誰記的 |
| 多款主題 | 糖果、夕陽、薄荷、葡萄、檸檬、暗夜，雲端同步 |
| 密碼鎖 | 4 位數 PIN（每台裝置各自設定），離開 3 分鐘自動上鎖 |
| 記帳提醒 | 網頁開著時到點還沒記帳就跳通知 |
| 搜尋 | 備註／分類／金額／日期，加類型、分類、金額區間篩選 |
| 匯出／匯入 | CSV（Excel 可開），匯入時自動建立缺少的分類 |
| PWA | 可「加到主畫面」當 App 用；Firestore 離線快取，沒網路也能記 |

> SMoney 的「發票載具自動記帳」「桌面小工具」「多幣別」需要原生 App 或財政部 API，網頁版沒有做。

## 本機開發

```bash
npm install
npm run dev
```

沒有填 `.env.local` 時會進入**本機試用模式**（資料存在瀏覽器 localStorage），可以先看介面。

## 設定 Firebase

1. 到 [Firebase Console](https://console.firebase.google.com/) 建立專案
2. **Authentication** → 登入方式 → 啟用 **Google**
3. **Firestore Database** → 建立資料庫（正式版模式，區域建議 `asia-east1` 台灣）
4. 專案設定 → 一般 → 新增 **網頁應用程式** → 複製 SDK 設定
5. `cp .env.example .env.local`，把設定填進去
6. 部署安全規則（擇一）：
   - 手動：`npx firebase-tools login` → `cp .firebaserc.example .firebaserc`（填專案 ID）→ `npx firebase-tools deploy --only firestore`
   - 或直接把 `firestore.rules` 內容貼到 Console → Firestore → 規則
7. **Authentication → 設定 → 授權網域**：加入你的網域，例如 `你的帳號.github.io`、`xxx.vercel.app`

> Firebase 的 Web API Key 不是機密，資料安全由 `firestore.rules` 保護（只有帳本成員能讀寫）。

## 部署：GitHub Pages（含 CI/CD）

1. 推到 GitHub 的 `main` 分支
2. Repo → **Settings → Pages → Source** 選 **GitHub Actions**
3. Repo → **Settings → Secrets and variables → Actions** 新增：
   - `VITE_FIREBASE_API_KEY`、`VITE_FIREBASE_AUTH_DOMAIN`、`VITE_FIREBASE_PROJECT_ID`、`VITE_FIREBASE_STORAGE_BUCKET`、`VITE_FIREBASE_MESSAGING_SENDER_ID`、`VITE_FIREBASE_APP_ID`
   - （選用）`FIREBASE_SERVICE_ACCOUNT`：Firebase 專案設定 → 服務帳戶 → 產生新的私密金鑰，把整個 JSON 貼上。設定後每次 push 會自動部署 Firestore 規則
4. 之後每次 push 到 `main` 就會自動 build + 部署（`.github/workflows/deploy.yml`）

## 部署：Vercel

1. Vercel → Add New Project → 匯入這個 GitHub repo（會自動偵測 Vite，`vercel.json` 已設定好）
2. Settings → Environment Variables 加上同樣 6 個 `VITE_FIREBASE_*`
3. 之後 push 自動部署，PR 會有預覽網址
4. 記得把 `xxx.vercel.app` 加進 Firebase 授權網域

## 資料結構

```
users/{uid}                     { currentLedger, theme }
ledgers/{ledgerId}              { name, owner, members[], memberNames{}, budget }
  ├ records/{id}                { type, amount, categoryId, note, date:'YYYY-MM-DD', createdBy, recurringId? }
  ├ categories/{id}             { type, name, icon, color, order }
  └ recurring/{id}              { type, amount, categoryId, note, day, startMonth, active, lastGenerated }
```

## 專案結構

```
src/
  lib/backend.js     Firebase / localStorage 兩種資料層
  lib/useStore.js    狀態、帳本、固定收支自動產生
  lib/utils.js       日期、金額、計算機、主題、CSV
  components/        甜甜圈圖、記帳面板、明細列表
  views/             首頁、日曆、報表、搜尋、設定
```
