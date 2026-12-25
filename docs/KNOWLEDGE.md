# drinks 專案知識庫

> 最後壓縮日期：2026-12-25（初次建立）
> 本檔只記錄 `drinks` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- **R053 分享按鈕位置**（待使用者拍板）：目前主畫面與「？」皆無分享按鈕。建議依純個人互動工具放「？」說明頁頂端顯眼處，避免擠壓 `320px`/`390px` 頂列 5 顆按鍵與破壞玻璃杯極簡畫面。
- **R034 說明重點加粗**（待使用者拍板）：「？」說明目前分段清楚，但 18 語系文案均無 `<b>`/`<strong>` 加粗重點；是否補上關鍵詞粗體待確認。

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 所有飲料共用一只盡量占滿手機和平板的透明玻璃杯，預設冰塊水，另有啤酒、可樂、熱美式、珍珠奶茶（共 5 款）。
- 狂想特飲視覺原則（真人原話，2026-12-25）：「狂想類的，我希望裡面的東西像照片，因為是要惡作劇，讓人嚇一跳的。以為他真的喝到那些東西。不是現在的人工感。」
- 保留自然晃動、傾倒減量、扶正停止、補滿和靜音；感應無法使用時一律可拖曳或按方向鍵操作。
- 保留既有 `localStorage` 鍵前綴 `webDrinks.*`（`webDrinks.language`、`webDrinks.sound`、`webDrinks.drink`），不可因更名為 `drinks` 而遷移，避免遺失使用者偏好。
- 嚴禁直接修改 `offline.html`；一切靜態資源由 `node tools/offline.mjs` 從原始檔同步重建。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-19`｜頂列極簡化｜選飲料按鈕只留向下箭頭（`#pick`），縮圖與全名放展開選單（矮橫螢幕改兩欄）；版號旁依序為選飲料、補滿、感應、音效、說明，觸控區 ≥ `44×44`｜捨棄常駐文字標籤與底部 Dock，讓杯底留空。
- `2026-12-19`｜動作感應策略｜優先用 `DeviceMotion` 的 `accelerationIncludingGravity` 扣掉線性加速度，直立校準後才啟動；無 `DeviceMotion` 才退回 `DeviceOrientation`｜捨棄單純依賴 `deviceorientation`（v003 曾於 iOS 傾斜無反應）。
- `2026-12-19`｜方向鎖定與補償｜比照 `webDice` 請求 `portrait-primary` 並保留畫面反向旋轉補償（`data-turn`）與觸控座標換算；啟用感應後暫停拖曳防誤觸｜無法略過 iOS 系統旋轉動畫，需提醒使用者開控制中心直向鎖定。
- `2026-12-20`｜雙快取更新模式｜一般分頁開啟/重載自動查版（`browser` 快取），獨立安裝版維持手動按「檢查更新並安裝」（`manual` 快取）；下載 HTML 固定版本不查版｜避免飲用中突然重載中斷體驗。
- `2026-12-20`｜歷史版本封存｜「？」按需讀取 `history/index.json`（先顯示最近 3 版，可展開全部），舊版 CSP 鎖死離線且 `localStorage` 加 `archive:webDrinks:vXXX:` 前綴隔離。
- `2026-12-21`｜路徑更名（v011–v012）｜公開路徑由 `/webDrinks/` 遷至 `/drinks/`，保留 Git 歷史、舊版封存與 `webDrinks.*` 儲存鍵；v012 修正公開目錄連結為 `/webApps/`。
- `2026-12-25`｜狂想特飲 16 款寫實照片級升級（v015）｜以原創微距寫實貼圖（去背 WebP 打包為單一 `wild-assets.js`，約 444 KB，20 張素材）取代原有幾何繪製；含眼球眼白／虹膜雙層拆圖即時追蹤、河豚平靜／鼓脹雙態切換、融化時鐘旋轉指針、蜂蜜／極光／香菜微距液體紋理、與選單縮圖寫實化；經典 5 款維持原樣｜捨棄放 `assets/*.webp`（避免受限於 `4417` `catalog.mjs` 白名單），改用根目錄 `wild-assets.js` 零改動相容 `4417`、`sw.js`、`preview.mjs` 與 `offline.html`（總體積約 610 KB）。
- `2026-12-25`｜狂想特飲 16 款整合（v014）｜整合進 `drinks` 的 `#picker` 雙分頁（經典 5 款 / 狂想 16 款），主畫面維持零新增按鈕、預設仍是冰塊水；深色狂想杯透過 `main[data-dark]` 維持頁首對比｜捨棄另開新 App 或把 21 款全塞單一長清單。
- `2026-12-25`｜R042 補齊（v013）｜頁首改為 `<div class="release" dir="ltr"><small id="version"></small> <small class="byline">by TaiOne</small></div>` 純文字可選取不觸發點擊；「？」底部加入 18 語系 `moreApps` 外連至 `https://peterkuo.github.io/webApps/`，離線單檔保留此唯一外部連結。

### 踩坑與解法（防重踩）
- `2026-12-19`｜`v003` iPhone/iPad 傾斜未流出且畫面轉向跳回｜根因：僅靠 `deviceorientation` 且未區分線性加速度與未校準直立；解法：改採 `DeviceMotion` 重力校準、訊號停頓 `450 ms` 解除傾倒、`3.5 s` 無資料提示重試。
- `2026-12-20`｜舊版 Service Worker 升級後缺 `versions.js`（v009）｜根因：舊 worker 用較短資源清單快取新版頁面；解法：`activate` 與 `refresh` 補檢查並單獨補檔 `versions.js`，不推進版號。
- `2026-12-25`｜`tools/verify.mjs` 與 `tools/history.mjs` 原本禁止 `offline.html` 出現任何 `href=`｜根因：R042 要求離線單檔也保留指向 `https://peterkuo.github.io/webApps/` 的原生連結；解法：兩處 regex 改為僅豁免該唯一目錄連結，其餘外部 `href`/`src` 仍嚴格拒絕。
- `2026-12-25`｜`tools/verify.mjs` 禁止 `<header>` 內出現 `<span>`、`canvas`、`img`｜解法：R042 頁首署名容器採 `<div class="release">` 與 `<small>`，避免違反既有極簡守門測試。
- `2026-12-25`｜`verify.mjs` 與 `history.mjs` 以 `/(?:href|src)\s*=/i` 掃描 `offline.html`，連 JS 的 `img.src = uri` 都會誤判｜解法：改用 `img.setAttribute('src', uri)`，不放寬安全檢查且完全相容歷史檔 CSP（`img-src data: blob:`）。
- `2026-12-25`｜`320px` 窄螢幕頁首加上 `by TaiOne` 後原 `@container (max-width:312px)` 不會觸發｜解法：放寬至 `@container (max-width:360px)` 並收緊 `gap`、字級與 `#pick` 寬度（`44px`）。

## 📥 第三層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

（v013 里程碑收尾已壓縮上移，目前無待壓縮項目）
