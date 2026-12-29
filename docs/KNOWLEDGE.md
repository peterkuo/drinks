# drinks 專案知識庫

> 最後壓縮日期：2026-12-25（R2 四層升級與壓縮）
> 本檔為 `drinks` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- **R034 說明重點加粗**（待使用者拍板）：「？」說明目前分段清楚，但 18 語系文案尚無 `<b>`/`<strong>` 加粗關鍵詞；是否補入待確認。
- （已決議：`R053` 分享按鈕於 `v016` 依純個人互動／保護極簡杯面原則置於「？」說明頁頂端 `help-top`。）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 定案索引 keep-drinks

**杯面與換飲料**　杯面保持乾淨，操作集中上方。選飲料只露下箭頭，品名在選單，保留可及名稱。喝完不浮出第二排操作。

v018 的杯面文字及空杯捷徑已撤回，指定飲料分享繼續保留。

儲存鍵另依交接 R114 辦理。舊 web 前綴僅作沿革，不因保留操作手感而回改鍵名或重做遷移。

回測方式　窄螢幕切長品名，說明鍵完整可點。保留指定飲料連結、說明內分享、補杯、觸控與傾倒。

依據為本層原有決議與交接。歷史對照 v017（750ccaa16d7b3588a197e62f55697aad160f1e49），僅作相關行為參考。v020 核對。回測方式是驗證建議，不能推定真人核准整版。

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 把整支手機和平板變成一只極簡透明玻璃杯，隨手傾倒、晃動與惡作劇（經典 5 款＋寫實狂想 16 款），斷網也能單檔帶著走。

### 🏛️ 不可動憲法原則
- 所有飲料共用一只盡量占滿手機和平板的透明玻璃杯，預設冰塊水，另有啤酒、可樂、熱美式、珍珠奶茶（共 5 款經典，另有 16 款狂想分頁）。
- 保留自然晃動、傾倒減量、扶正停止、補滿和靜音；感應無法使用時一律可拖曳或按方向鍵操作。
- 保留既有 `localStorage` 鍵前綴 `webDrinks.*`（`webDrinks.language`、`webDrinks.sound`、`webDrinks.drink`、`webDrinks.meta`），不可因更名為 `drinks` 而遷移，避免遺失使用者偏好。
- 嚴禁直接修改 `offline.html`；一切靜態資源由 `node tools/offline.mjs` 從原始檔同步重建。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`：「狂想類的，我希望裡面的東西像照片，因為是要惡作劇，讓人嚇一跳的。以為他真的喝到那些東西。不是現在的人工感。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-19`｜iOS 系統旋轉動畫無法由網頁關閉｜即使請求 `portrait-primary` 並加上畫面反向補償，Apple 系統仍會先旋轉工具列；需提醒使用者在控制中心開啟「直向鎖定」。
- `2026-12-20`｜雙快取與離線體積取捨｜瀏覽器分頁開啟自動查版，主畫面安裝版維持手動更新以免飲用中斷；內嵌 20 張寫實 WebP 後 `offline.html` 約 `626 KB`（換取 100% 離線零外部依賴）。
- `2026-12-21`｜路徑更名但保留舊儲存鍵｜網站已從 `/webDrinks/` 移至 `/drinks/`，但瀏覽器資料仍寫在 `webDrinks.*` 前綴（未來若真的遷移需另寫單向搬移，否則舊用戶設定會歸零）。
- `2026-12-25`｜歷史封存腳本的嚴格白名單｜`tools/history.mjs` 會強制封裝 CSP 並用 regex 把 `localStorage.(getItem|setItem|removeItem)(` 隔離成 `archive:webDrinks:vXXX:`；因此 `app.js` 不能用 `localStorage.clear()` 或把 `localStorage` 指派成變數，也不能呼叫 `fetch(` 或 `location.reload`。
- `2026-12-25`｜R053 分享鍵放在「？」頂端的代價｜優點是守住 `320px` 窄螢幕頂列 5 顆按鍵不重疊且不破壞玻璃杯惡作劇逼真度；代價是需要點一下「？」才能看到分享按鈕。未來若想拉高分享率，可考慮在倒空時或選單底部再評估次要入口。
- `2026-12-25`｜統計只記正式站線上瀏覽｜GoatCounter 僅在 `https://peterkuo.github.io/drinks/` 且無參數時送出固定路徑計數；本機預覽、離線單檔與 `file://` 不送出。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-19`｜頂列極簡化｜選飲料只留向下箭頭（`#pick`），縮圖與全名放展開選單（矮橫螢幕改兩欄）；版號旁依序為選飲料、補滿、感應、音效、說明，觸控區 ≥ `44×44`｜捨棄常駐文字標籤與底部 Dock。
- `2026-12-19`｜動作感應策略｜優先用 `DeviceMotion` 重力扣除線性加速度並直立校準；無 `DeviceMotion` 才退回 `DeviceOrientation`｜避免 v003 於 iOS 傾斜無反應。
- `2026-12-20`｜雙快取與歷史封存｜一般分頁 `browser` 快取自動查版、獨立安裝版 `manual` 快取手動更新；`history/index.json` 按需讀取且舊版 CSP 鎖死離線。
- `2026-12-25`｜狂想特飲 16 款寫實升級（v014–v015）｜以原創去背 WebP 打包為單一 `wild-assets.js`（20 張素材，約 `444 KB`），含眼球雙層追蹤、河豚雙態切換與融化時鐘；經典 5 款維持原樣｜捨棄分散 `assets/*.webp` 以相容既有白名單與離線單檔。
- `2026-12-25`｜R042 署名與目錄外連（v013）｜頁首採 `<div class="release">` 純文字 `by TaiOne`，「？」底部保留唯一外連 `https://peterkuo.github.io/webApps/`。
- `2026-12-25`｜R2 規範升級與 UI 打磨（v016）｜導入共用 Design Tokens、`--tap-min: 44px`、Open Graph（含 21 款飲料簡介）、`?` 快捷鍵開說明、R053 `help-top` 分享鍵（優先 `navigator.share`，降級複製正式網址＋1.8s 零位移 Toast）、`webDrinks.meta` `schemaVersion: 1` 安全降級、全域錯誤逃生出口（`#errorBanner`，使用 `location.replace` 避開離線檔限制）、GitHub Actions CI 與 `tools/smoke.mjs`。
- `2026-12-26`｜狂想特飲「方案 A」倒出進嘴物理（v017）｜液體狂想款（`roach`/`eyeball`/`egg`/`cilantro`/`duck`/`clock`/`galaxy`/`lava`）傾倒時靠近杯口即隨水流滑進嘴，無須等整杯見底；活物（`bee`/`scorpion`/`octopus`/`puffer`/`fairy`）先掙扎 ~1.2～1.45 秒，持續傾倒即失手滑出（`puffer` 同步解除卡口）；補滿按鈕依 `fullCount` 完整還原（含 `fairy`），經典 5 款維持原樣｜捨棄永久鎖在杯內（`stay`），讓惡作劇更有「真的喝下肚」的戲劇效果。

### 踩坑與解法（防重踩）
- `2026-12-19`｜`v003` iOS 傾斜未流出且轉向跳回｜改採 `DeviceMotion` 重力校準、停頓 `450 ms` 解除傾倒、`3.5 s` 無資料提示重試。
- `2026-12-20`｜舊版 SW 缺 `versions.js`（v009）｜`activate` 與 `refresh` 補檢查並單獨補檔，不推進版號。
- `2026-12-25`｜`verify.mjs`／`history.mjs` 掃描 `offline.html` 誤擋 R042 連結與 `img.src`｜僅豁免 `#moreApps` 唯一目錄連結，圖片改用 `img.setAttribute('src', uri)`。
- `2026-12-25`｜`verify.mjs` 禁 `offline.html` 出現 `location.reload`，`history.mjs` 禁非三方法之 `localStorage`｜逃生出口改用 `location.replace(location.href)`，儲存封裝內維持字面 `localStorage.getItem/setItem/removeItem(` 呼叫。
- `2026-12-25`｜`#pickerTabs` 原 `min-height: 40px` 且 `top: 52px` 略蓋住 `#picker form`（56px）｜改為 `min-height: var(--tap-min)` 與 `top: 56px`。
- `2026-12-25`｜`<dialog>` 內 Toast 若放主頁會被 top layer `::backdrop` 模糊遮擋｜於 `#guideBox` 內採 `position: sticky; bottom: 12px; height: 0;` 零高度錨點，確保繪製於最上層且 0 版面位移。
- `2026-12-25`｜`320px` 窄螢幕頁首加 `by TaiOne` 後擁擠｜`@container (max-width:360px)` 收緊間距與 `#pick` 寬度（`44px`），維持 5 按鈕 0 重疊。
- `2026-12-26`｜外層持有單一 App 鎖時直接呼叫 `node tools/publish.mjs`，其內部 `public-directory.mjs` 要求同時鎖 `[app, 'webApps']` 會自我逾時｜解法：完成本機提交並驗收後，先釋放專案鎖再執行 `node tools/publish.mjs`（或僅由 `publish.mjs` 統一鎖定同步）。
- `2026-12-25`｜Windows 本機 Edge `--headless=new --remote-debugging-port=0` 易直接 exit 0｜改用 `--headless`＋指定空埠＋輪詢 `/json/version` 啟動 CDP 煙霧測試。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

（v016 R2 規範升級已壓縮整理完畢，目前無待壓縮項目）


## 領域與參考關係

```knowledge-links
{"app":"drinks","domain":"傾倒模擬","families":[],"links":[]}
```
