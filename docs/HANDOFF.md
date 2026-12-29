# drinks（飲料杯）接手紀錄

## v020 · 杯面與換飲料（定案追溯）

沿用已驗預覽版號，經使用者核准發布。恢復頂部箭頭及乾淨杯面，保留分享連結。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-drinks` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v019 R114 儲存鍵遷移（基準 v018 `cfbf341`）

- **本輪重點（`v019`）**：`app.js` 儲存鍵前綴由 `webDrinks.*` 遷至 `drinks.*`（同步更新 `tools/smoke.mjs` 斷言）；升版 `v019` 並重建 `offline.html`；`stability-lint` 達 0 error。`history/v*.html` 與 `tools/history.mjs` 既有封存前綴保留以通過 `tools/history.test.mjs`。

## v018 依 docs/REVIEW.md 完成 Top 3 體驗與傳播修繕（2026-12-26）

- **目前進度**：
  - **Top 1（`?drink=` 整人深連結＋分享帶出當前這杯）**：
    - `app.js` 啟動時解析 `?drink=<kind>`（21 款合法飲品優先開場，不破壞既有 `localStorage` 偏好機制）。
    - `#shareBtn` 與空杯 `#emptyShare` 共用 `shareCurrentDrink()`，分享連結帶出 `https://peterkuo.github.io/drinks/?drink=${kind}`，按鈕即時顯示「分享這杯 · <飲品名>」，並於主畫面新增 `popover="manual"` Top Layer `#mainToast`（R098）。
  - **Top 2（選單鍵 `#pick` 提示＋空杯拇指熱區膠囊＋桌機輕提示）**：
    - `#pick` 新增 `#pickLabel` 輕量半透明膠囊顯示目前飲品名＋微光提示（`@container (max-width:360px)` 自動隱藏文字維持 `320px` 5 鍵零重疊）；`#pickerTabs` 顯示數量 `經典 (5)`／`狂想 (16)`。
    - 新增 `#emptyActions`（`↻ 補滿`、`換一杯`、`分享這杯`，均 ≥ `44px` 熱區），於整杯倒空（含 `glass.js` 新增 `view.empty` 支援 `fairy`／`ice`）停頓 `0.4s` 後在杯身下半部拇指熱區浮現，滿杯或補滿時立即隱身。
    - 桌機端（`!touch`）初次載入於 `#notice` 顯示 `2.2s` 自動淡出輕提示；18 語系補齊 `desktopHint`、`switchDrink`、`shareDrink`。
  - **Top 3（體感短按輕敲＋`#guideBox` 瘦身與 R034 重點加粗）**：
    - `app.js` 體感模式（`enabled === true`）放行位移 `< 8px`、時間 `< 260ms` 的短按輕敲（`tap`）以觸發波紋與活物互動，同時維持封鎖長拖曳防誤觸。
    - `#guideBox` 說明改為帶 `<b>` 關鍵詞的精簡條列（R034），並將 `site.js` 動態注入的 GoatCounter 註記移至 `<footer>`。
  - 編版 **`v018`**，以 `node tools/offline.mjs` 重建 `offline.html`，同步更新 `tools/verify.mjs` 與 `tools/smoke.mjs`。
- **驗證結果**：
  - `node --test tools/verify.mjs`：**32/32 PASS**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs drinks`：**PASS（0 error, 0 warn）**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs drinks`：**PASS（5/5 gates）**。

## v017 狂想特飲「方案 A」邊喝邊滑進嘴＋活物掙扎失手（2026-12-26）

- **目前進度**：
  - 依使用者選定的「方案 A」升級 [glass.js](glass.js) 傾倒物理（經典 5 款完全不動）：
    - **邊喝邊滑進嘴（液體款）**：`roach`、`eyeball`、`egg`、`cilantro`、`duck`、`clock`、`galaxy`、`lava` 在傾倒有水流（`s.flow > 0.035`）且靠近杯口倒出側時，直接受水流微幅牽引並滑出杯口喝進嘴，不再需要等到整杯完全見底。
    - **活物先掙扎 ~1.2～1.45 秒 → 繼續倒即失手進嘴**：`bee`、`scorpion`、`octopus`、`puffer`（同步解除 `s.blocked` 卡口）與 `fairy` 保留原本招牌抵抗行為，但持續傾斜超過抵抗門檻即失手「啵」一聲滑出杯口；扶正即重置抵抗計時。
    - **完整補滿還原**：`glass.js` 記錄 `fullCount`，即使只喝掉部分異物或倒出 `fairy`，按補滿（`↻`，同步更新 `app.js` 允許 `fairy` 補滿）皆能完整復原。
  - 編版 **`v017`** 並以 `node tools/offline.mjs` 重建 `offline.html`。
- **驗證結果**：
  - `node --test tools/verify.mjs tools/physics.test.mjs tools/history.test.mjs`：**47/47 PASS**。
  - 無頭 Edge CDP 實測 `eyeball`、`puffer`、`octopus`、`bee`、`scorpion`、`fairy`、`roach` 持續傾倒與補滿及 `file://offline.html`：0 筆錯誤與失敗請求。

## v016 R2 規範升級、R053 分享、UI 打磨與 CI（2026-12-25）

- **目前進度**：
  - **四層知識庫**：將 `docs/KNOWLEDGE.md` 升級為 `webapp-kit` (`d6540e5`) 四層結構（願景／憲法／真人原話 → 給人看的技術真相 → 核心決策與踩坑 → 近期收件區），保留所有既有決策與真人原話，壓縮後約 65 行。
  - **穩健性底線（防禦性前端）**：
    - `app.js` 封裝 `readStore`／`remember`／`dropStore`（全包 `try/catch` 且維持字面 `localStorage.getItem/setItem/removeItem(` 以相容 `tools/history.mjs` 封存隔離），並新增 `webDrinks.meta`（`{"schemaVersion":1}`），讀到損毀 JSON 安全降級修復、不白屏。
    - 新增全域 `window` `error`／`unhandledrejection` 逃生出口（`#errorBanner`，平時 `hidden` 不影響畫面），提供 ≥ 44px 的「重設設定」與「重新載入」自救按鈕（採用 `location.replace(location.href)` 相容 `offline.html` 靜態守門）。
    - 嚴格零外部執行期 CDN 依賴。
  - **系列一致性、R053 分享與 UI 打磨**：
    - 對齊共用 CSS Design Tokens（`--bg`、`--surface`、`--surface-soft`、`--ink`、`--ink-muted`、`--accent`、`--accent-hover`、`--line`、`--radius`、`--tap-min: 44px`）、`:focus-visible`、WCAG AA 對比度（強化 `.release .byline` 與深色模式對比）與 `@media (prefers-reduced-motion: reduce)`。
    - 修復既有 UI 小缺憾：`#pickerTabs button` 觸控高度由 `40px` 升為 `44px`（`var(--tap-min)`），`sticky top` 由 `52px` 修正為 `56px` 避免捲動時重疊 `#picker form`；將 `#offline` 下載連結打磨為圓角卡片按鈕＋鍵盤提示徽章；改善 `dialog` 內標題與按鈕 hover 回饋。
    - **R053 分享按鈕（`help-top`）**：置於「？」說明頁頂端顯眼處（守住 `<header>` 5 顆按鍵測試與 `320px` 窄螢幕 0 重疊），優先呼叫 `navigator.share`，不支援時降級複製乾淨正式網址 `https://peterkuo.github.io/drinks/`（不洩漏參數／私密內容），並於 `#guideBox` 頂層顯示零位移、約 `1.8s` 自動淡出的 `#toast`；補齊 18 語系 `share`／`copied`／`shareFailed`／`errorTitle`／`errorBody`／`errorReload`／`errorReset` 文案。
    - 補齊快捷鍵 `?` 開啟說明（既有 `Esc` 關彈窗、`Ctrl/⌘+S` 下載離線單檔維持不變）。
    - 補齊 Open Graph（`og:type`、`og:title`、`og:description`、`og:url`、`og:image`）並將 `meta description` 更新為 21 款飲料（5 經典＋16 寫實狂想）。
  - **GitHub Actions CI 與封存**：
    - 封存 `v015`（`e7401ed`）至 `history/v015.html` 並更新 `history/index.json`。
    - 編為 `v016` 並以 `node tools/offline.mjs` 重建 `offline.html`。
    - `tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並加上主程式執行判斷，新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`（靜態測試＋Playwright 桌面／手機／離線煙霧測試＋公開 `main` 部署後查核）。
- **公開清單同步狀態**：本輪依指示**未修改 `webApps`**，待協調者統一批次同步版號至 `v016`。
- **驗證結果**：
  - `node --test tools/verify.mjs`：**32/32 PASS**（涵蓋 `history.test.mjs`、`physics.test.mjs` 與新增 R2 規範測試）。
  - 無頭 Edge CDP 實測（暫存腳本已刪除）：`1280×800`、`390×844`（`zh-TW`）、`320×568`（`ar` RTL）與 `file:///.../offline.html` 全數通過 — 0 `console.error`／`pageerror`／HTTP ≥ 400／水平溢位／頂列重疊／離線外連；所有觸控按鍵 ≥ 44px；`#pickerTabs` 不重疊表單；`roach` 重整還原、`schemaVersion: 1`、`?` 開說明、分享複製＋零位移 1.8s 淡出 Toast、`Esc` 關彈窗、損毀 JSON 降級修復與逃生出口自救皆 PASS。
  - 待實機／後續：iPhone/iPad 與 Android 實機感應與原生 `navigator.share` 面板、Mac `⌘S`、GitHub Actions 首次執行結果、以及 18 語系新增文案母語者校對。

## v015 狂想特飲 16 款寫實照片級升級（2026-12-25）

- **目前進度**：
  - 全數 16 款狂想特飲（主畫面＋選單縮圖）由幾何向量繪製全面升級為**微距寫實照片級 WebP 貼圖**（新增 `wild-assets.js`，含 20 張原創去背／微距液體 WebP Data URI，總大小 `443.5 KB`；`offline.html` 約 `610 KB`），**經典 5 款維持原樣**。
  - 保留所有原有物理晃動、傾斜傾倒與專屬互動，並強化光學融合：
    - `eyeball` 拆為眼白血絲底＋獨立虹膜瞳孔層，傾斜時實時追蹤拿手機者且無重影；
    - `puffer` 以平靜／鼓脹刺球雙態實拍交叉淡入並卡死杯口；
    - `roach`、`scorpion`、`bee`、`octopus`、`cilantro` 依浸沒深度自然柔化融入液體；
    - `bee`/`scorpion`/`galaxy`/`cilantro` 搭配實拍微距液體底紋與圓柱玻璃光影；
    - `fairy`/`lava` 以 `screen` 混合呈現純粹發光質感；`storm` 換為真實積雨雲＋閃電照亮；`clock` 換為真實融化懷錶＋倒轉指針；`ice` 換為真實透光冰塊。
  - `index.html`、`sw.js`、`tools/preview.mjs` 均已納管 `wild-assets.js`，零改動相容 `4417` 本機預覽與離線單檔；以 `img.setAttribute('src', uri)` 通過 `verify.mjs` 與 `history.mjs` 靜態安全檢查。
- **驗證結果**：
  - `node tools/offline.mjs` 與 `node --test tools/verify.mjs tools/physics.test.mjs tools/history.test.mjs`：**46/46 PASS**。
  - 無頭 Edge CDP 實測 `1280×800`、`390×844`、全 16 款狂想切換與 `file://offline.html`：0 筆 `console.error`/`pageerror`/失敗請求、0 水平溢位、20 張寫實素材全數載入，並以實拍截圖目視檢核選單、小強珍奶與眼球追蹤效果。

## v014 狂想特飲 16 款全上（2026-12-25）

- **目前進度**：
  - 選飲料選單（`#picker`）新增「**經典（5）**」與「**狂想（16）**」雙分頁（`#pickerTabs`），主畫面維持零新增按鈕、預設仍是冰塊水，不干擾原版清爽體驗。
  - 新增 16 款混搭風格狂想特飲，均具專屬物理互動、視覺特效、迷你縮圖與 Web Audio 合成音效：
    - 整人／活物：`bee`（蜂蜜困蜂，倒空死扒杯壁）、`scorpion`（活蠍子藥酒，搖晃或低液量彈起夾壁）、`egg`（黏稠生雞蛋拉絲變形）、`octopus`（扒玻璃噴墨小章魚，補滿洗清）、`eyeball`（瞳孔恆盯拿手機者的眼球）、`roach`（小強珍奶彩蛋）、`puffer`（氣噗噗河豚膨脹卡死杯口 `s.blocked` 暫時擋水）、`duck`（泡澡黃色小鴨搖晃呱呱叫）。
    - 迷幻／奇幻／無厘頭：`clock`（達利融化時鐘倒轉滴答）、`galaxy`（液態極光銀河）、`lava`（霓虹熔岩燈）、`glitch`（Glitch 雜訊汁 RGB 閃爍）、`fairy`（瓶中發光小精靈傾斜拍壁求饒／搖暈冒星）、`storm`（迷你暴風雨雲搖晃劈閃電打雷）、`cilantro`（純香菜汁葉片貼壁）、`ice`（全是冰塊無液體喀啦碰撞）。
  - 深色主題（`galaxy`/`lava`/`glitch`/`fairy`/`storm`）自動切換 `main[data-dark]`，維持頁首版號署名與 5 顆按鍵高對比。
  - 18 語系補齊全部 16 款名稱與雙分頁標籤；`version.js` 編為 `v014` 並重建 `offline.html`。

## v013 規範檢查與修補（2026-12-25）

- **目前進度**：
  - 依 `publishing.md` 預覽先編號：由 `v012` 編為 `v013`，並以 `node tools/offline.mjs` 重建 `offline.html`。
  - **R042 署名與說明底部連結**：頂列 `<div class="release" dir="ltr"><small id="version"></small> <small class="byline">by TaiOne</small></div>` 為可選取複製純文字，無互動/焦點；「？」底部加入 18 語系 `moreApps` / `moreAppsLabel` 原生連結指向 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`），離線單檔保留此唯一外連。同步調整 `tools/verify.mjs`、`tools/history.mjs`、`tools/history.test.mjs` 僅豁免該連結。
  - **防截字與窄螢幕**：`#language` 加 `min-width: min(7.4rem, 100%); white-space: nowrap`；`@container (max-width:360px)` 調整緊湊模式並在 `max-width:330px` 放寬左右邊距至 `2%`，維持 5 顆 `44px` 按鈕在 `320px`（含 RTL）留 `7px` 間距、0 重疊。
  - **專案知識庫與文件**：依範本建立 `docs/KNOWLEDGE.md`，更新本交接與 `docs/RIGHTS.md` 路徑註記（保留 `webDrinks.*` 儲存鍵不動）。
- **怎麼測試**：
  - 單元與規範測試：`node --test tools/verify.mjs tools/physics.test.mjs tools/history.test.mjs`（46/46 PASS，含新增 R042 與 `history.mjs` 外連拒絕測試）。
  - 本機預覽：`node tools/preview.mjs`（或傳入其他埠號避免舊快取）。
  - 無頭 Edge（CDP）已驗證 `1280×800`、`390×844`、`320×568`（含 5 按鈕與 `ar` RTL）、`667×375`、`zh-TW`/`ar`/`ja` 說明與歷史版本、重整 `localStorage` 還原、`file://offline.html` 離線互動：0 筆 `console.error`/`pageerror`/失敗請求/離線外連，0 水平溢位，0 頂列重疊。
- **已知限制與待實機**：
  - iPhone/iPad Safari 與 Android 手機平板實機感應授權、直向鎖定、旋轉補償、音量靜音、主畫面離線冷啟動、iPhone SE 實際系統字型寬度待實測。
  - Mac `⌘S` 快捷鍵、正式站 GoatCounter 後台收件與 18 語系新增文案（`moreApps`/`moreAppsLabel`）母語者校對待確認。
- **下一步（待使用者拍板後再實作）**：
  - **R053 分享按鈕**：目前無分享鍵。建議依純個人互動工具歸類放「？」說明頁頂端顯眼處，不增加主頁按鈕以守住 80/20 與 `320px` 頂列空間。
  - **R034 說明重點加粗**：目前「？」說明已分段但無 `<b>`/`<strong>` 標記關鍵動作，待確認是否補入 18 語系粗體重點。

## v010 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v007 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webDrinks/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v006 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 25 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v005，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「飲料杯」。Node 測試 35 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v005，沿用 https://peterkuo.github.io/webDrinks/ 的 main 根目錄部署。

更新於 2026-12-19。v004 的感應修正已獲同意存檔並發布。首次推送 v001。v002 修正發布工具尋找相鄰 webapp-kit 的路徑，v003 加入畫面反向補償，並補齊公開清單名稱。公開儲存庫 [peterkuo/webDrinks](https://github.com/peterkuo/webDrinks)，Pages 來源為 main 根目錄，[正式入口](https://peterkuo.github.io/webDrinks/)。先讀 AGENTS.md、共用規範與 README.md。

## 已確認設計

整支手機就是透明玻璃杯，行動裝置依 iPhone → iPad → Android 手機 → Android 平板的順序設計與驗收。冰塊水為預設，另有啤酒、可樂、熱美式、珍珠奶茶。共用杯口和杯壁。啟用感應前顯示一次引導，平時控制集中在杯口下方一排，杯底留空。版號旁依序為單一向下箭頭（選飲料）、補滿、感應（裝置支援時）、音效、說明。半透明圖示沒有實心底，按鈕至少 44 × 44 CSS 像素。選單展開才顯示飲料縮圖和全名，矮螢幕橫放改兩欄。語言放問號，傾倒時控制列淡出。桌面以直立杯形呈現。

## 感應與表演

- 使用者回報 iPhone 或 iPad 主畫面版 v003 傾斜未流出、畫面先轉後跳回。原版本只以 deviceorientation 判斷角度，無法從回報判斷當時的權限及訊號。新版比照 webDice，按「啟用感應」才請求 DeviceMotion 權限。以 accelerationIncludingGravity 扣掉有效線性加速度，拿直校準正負方向，收到有效重力才顯示啟用。裝置沒有 DeviceMotion 時才改用角度事件。
- 支援時請求 portrait-primary，不強制進入全螢幕。網頁無法略過系統轉場或讀取控制中心鎖定狀態。Apple 裝置表演前需直立拿好，在控制中心開啟直向鎖定或旋轉鎖定。畫面補償只作後備。啟用後暫停拖曳，避免手握杯身誤觸。感應失敗可按頂端圖示重試或拖曳。訊號停頓超過 450 ms 解除傾倒，約 3.5 秒無資料提示重試。
- 另在 webapp-kit 本機提交 8aa7ee2 補上 18 語系公開清單名稱的發布檢查。本專案已填妥 18 語系，保留既有發布工具。

## 程式與保存

- index.html、style.css 負責單一杯面、選單和說明。app.js 管理操作、權限及生命週期。locales.js 有 18 語系。只以 webDrinks 前綴在本機保存上次飲料、音效、手選語言。重開預設滿杯，開說明或選單會暫停。
- physics.js 用重力方向、矩形截面面積反算、阻尼與溢流量模擬。前後傾換算為可見的側向傾倒，啟用後先拿直才開始感應。放平後可能倒空。沿用 webDice 的方向補償，manifest 偏好 portrait-primary，液體依機身直向計算重力。瀏覽器轉向時只反轉杯面、選單、說明與安全區，同步換算觸控座標。瀏覽器工具列仍可能旋轉，未回報方向時無法補償。這是互動用近似模型，波峰不扣除液量。glass.js 用 Canvas 繪製玻璃、配料碰撞和流動，audio.js 用 Web Audio 即時合成。
- 一般分頁開啟或重載時自動查版，安裝版由問號手動更新，成功後下次開啟套用，避免打斷飲用。sw.js 隔離專案快取。離線 HTML 由 tools/offline.mjs 產出，下載名稱 drinks.html（舊稱 webDrinks.html），固定版本、內含 MIT。來源見 docs/RIGHTS.md。
- 使用 webapp-kit 的 tools/common.mjs 產生快照與 .webapp-kit 基準。無新跨專案偏好，未變更共用規範。共用範本的發布路徑已在 webapp-kit 0953b28 修正。共用測試清單已登記。tools/directory-names.json 的 18 語系包含飲料杯、饮料杯、Drinking Glass，公開 webApps 目錄由發布工具在 Pages 部署完成後同步。檢查目錄與 README 各僅一列，名稱與正式版號一致。

## 可重現指令

在專案根目錄執行，細節見 README.md。

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

共用清單服務目前路徑為 `/drinks/`（舊稱 `/webDrinks/`）。感應修正版用 node tools/preview.mjs 4177 預覽，與既有快取隔離。HTTP 區網預覽用拖曳，真機感應與離線快取請用支援感應的安全環境。測試不同本機檔案時，使用新連接埠或乾淨的瀏覽器設定檔，避免讀到舊版快取。

## 實際驗收

- 23 項 Node 測試通過，含截面守恆、阻尼、左右傾倒、放正、補滿、感應角度、背景時間、語系、下載、快取、更新及圖示。
- 上方選飲料按鈕只留向下箭頭。控制圖示由 22px 縮為 20px，不透明度由 72% 降至 55%，保留原觸控區與無障礙名稱。方向補償版以 Edge 模擬 320×568、390×844、768×1024、360×800、800×1280、375×650，分別測 0°、90°、180°、270° 的安全區、18 語系與五種飲料。控制區不跳動，選單未溢出。合成事件覆蓋原生直向手機與兩種原生橫向平板，左右橫轉和倒置均減量，扶正會停止，已檢視傾倒、選單與說明截圖。
- Edge 合成動作資料，測試平放不啟用、直立校準、慢慢前傾至 75° 再扶正（液量約從 80% 降至 51% 並穩定）、側倒至空、停止訊號、重試、拒絕感應與方向鎖定成功或失敗。檢視冰水與啤酒的杯口水流。無法模擬 Apple 系統轉場。
- 用合成方向與加速度事件驗證直立後傾倒、扶正、搖晃。模擬拒絕權限後以觸控拖曳仍可倒出。測試滑鼠、方向鍵、音效偏好、語言重載、自動偵測與阿拉伯文網址。區網 HTTP 清單、QR 內容及本機開啟區網連結皆已核對，感應不可用時會顯示拖曳提示。
- Ctrl+S、模擬 Meta+S 及問號下載與 offline.html 位元組相同。新瀏覽器環境斷網，以 file:// 從獨立資料夾重開，測過換飲料、倒空、補滿、切語言、重載，沒有外部請求。
- 測過瀏覽器快取斷網重載與手動查版。獨立本機伺服器模擬 v001 到 v002，重載與復線保留舊版，下載不完整保留 v001，點擊更新後保留目前液量，下次離線重開才進入 v002。未更改專案版號。

## 待辦

- 實機待測 iPhone、iPad Safari 和 Android 手機、平板 Chrome 的感應授權、傾斜方向、搖晃力道、旋轉、音量與靜音、主畫面離線冷啟動、頂端清晰度、安全區與工具列伸縮。Windows 上的模擬快捷鍵無法取代 Mac ⌘S 測試。各語系仍可請母語者校對。
- 網站地圖、canonical、hreflang 與英文 README 包含自動入口及 18 個語言。名稱及權利初查見 docs/RIGHTS.md。未指定統計站台或搜尋驗證資料，未啟用、未提交網站地圖、未確認收錄。
- 發布使用 node tools/publish.mjs。以 git rev-parse HEAD 和 git ls-remote origin refs/heads/main 比對提交。用 gh api repos/peterkuo/drinks/pages/builds/latest 查核建置（舊庫 webDrinks），再用正式首頁、version.js、offline.html 和公開 webApps 清單核對實際部署。發布重試先確認遠端狀態。

## v011 · 直接更名

- webDrinks 移至 [drinks](https://peterkuo.github.io/drinks/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
