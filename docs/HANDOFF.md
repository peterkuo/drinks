# webDrinks 接手紀錄

更新於 2026-12-19。使用者已確認存檔並發布。首次推送 v001。v002 修正發布工具尋找相鄰 webapp-kit 的路徑，飲料介面與互動不變。公開儲存庫 [peterkuo/webDrinks](https://github.com/peterkuo/webDrinks)，Pages 來源為 main 根目錄，[正式入口](https://peterkuo.github.io/webDrinks/)。先讀 AGENTS.md、共用規範與 README.md。

## 已確認設計

整支手機就是透明玻璃杯，手機和平板同等優先。冰塊水為預設，另有啤酒、可樂、熱美式、珍珠奶茶。共用杯口和杯壁。所有控制集中在杯口下方一排，杯底留空。版號旁依序為單一向下箭頭（選飲料）、補滿、感應（裝置支援時）、音效、說明。半透明圖示沒有實心底，按鈕至少 44 × 44 CSS 像素。選單展開才顯示飲料縮圖和全名，矮螢幕橫放改兩欄。語言放問號，傾倒時控制列淡出。桌面以直立杯形呈現。

## 程式與保存

- index.html、style.css 負責單一杯面、選單和說明。app.js 管理操作、權限及生命週期。locales.js 有 18 語系。只以 webDrinks 前綴在本機保存上次飲料、音效、手選語言。重開預設滿杯，開說明或選單會暫停。
- physics.js 用重力方向、矩形截面面積反算、阻尼與溢流量模擬。前後傾換算為可見的側向傾倒，啟用後先拿直才開始感應。放平後可能倒空，裝置自動旋轉會改變座標。這是互動用近似模型，波峰不扣除液量。glass.js 用 Canvas 繪製玻璃、配料碰撞和流動，audio.js 用 Web Audio 即時合成。
- 網頁、主畫面首次成功快取後沿用原版。site.js 僅按問號內更新按鈕才查版，成功後下次開啟套用，避免打斷飲用。sw.js 隔離專案快取。離線 HTML 由 tools/offline.mjs 產出，下載名稱 webDrinks.html，固定版本、內含 MIT。來源見 docs/RIGHTS.md。
- 使用 webapp-kit 的 tools/common.mjs 產生快照與 .webapp-kit 基準。無新跨專案偏好，未變更共用規範。共用範本的 tools/publish.mjs 仍需另行將目錄工具的相對路徑修正為 ../../webapp-kit/tools/public-directory.mjs，這次僅修正本專案。共用測試清單已登記。18 個公開目錄名稱均為 webDrinks，GitHub 公開 webApps 目錄由發布工具在 Pages 部署完成後同步。檢查目錄與 README 各僅一列，名稱與正式版號一致。

## 可重現指令

在專案根目錄執行，細節見 README.md。

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

共用清單服務已提供 /webDrinks/。單箭頭版另用 node tools/preview.mjs 4175 預覽，避免與先前 v001 的瀏覽器快取混用。HTTP 區網預覽用拖曳，真機感應與離線快取請用支援感應的安全環境。測試不同本機檔案時，使用新連接埠或乾淨的瀏覽器設定檔，避免讀到舊的 v001 快取。

## 實際驗收

- 18 項 Node 測試通過，含截面守恆、阻尼、左右傾倒、放正、補滿、感應角度、背景時間、語系、下載、快取、更新及圖示。
- 上方選飲料按鈕只留向下箭頭。控制圖示由 22px 縮為 20px，不透明度由 72% 降至 55%，保留原觸控區與無障礙名稱。單箭頭版以 Edge 模擬 11 組尺寸、18 種語系及安全區，確認按鈕無位移、寬高至少 44px、飲料無障礙名稱會更新，選單可完整顯示。檢視 320×568 與 568×320、390×844 截圖，重測觸控、下載、斷網重開與快取。
- Windows Edge 無頭瀏覽器使用觸控與視窗模擬，320×568、390×844、768×1024、360×800、800×1280 及其橫向，另有 375×650。切換 18 語系和五種飲料無文字或控制項溢出。以 CSS 模擬八個手機平板直橫向安全區，頂部控制項至少保留 28px 額外間距。檢視五種飲料、倒出和倒空截圖。調整過杯口、杯底、啤酒泡沫和珍珠分布。
- 用合成方向與加速度事件驗證直立後傾倒、扶正、搖晃。模擬拒絕權限後以觸控拖曳仍可倒出。測試滑鼠、方向鍵、音效偏好、語言重載、自動偵測與阿拉伯文網址。區網 HTTP 清單、QR 內容及本機開啟區網連結皆已核對，感應不可用時會顯示拖曳提示。
- Ctrl+S、模擬 Meta+S 及問號下載與 offline.html 位元組相同。新瀏覽器環境斷網，以 file:// 從獨立資料夾重開，測過換飲料、倒空、補滿、切語言、重載，沒有外部請求。
- 測過瀏覽器快取斷網重載與手動查版。獨立本機伺服器模擬 v001 到 v002，重載與復線保留舊版，下載不完整保留 v001，點擊更新後保留目前液量，下次離線重開才進入 v002。未更改專案版號。

## 待辦

- 實機待測 iPhone、iPad Safari 和 Android 手機、平板 Chrome 的感應授權、傾斜方向、搖晃力道、旋轉、音量與靜音、主畫面離線冷啟動、頂端清晰度、安全區與工具列伸縮。Windows 上的模擬快捷鍵無法取代 Mac ⌘S 測試。各語系仍可請母語者校對。
- 網站地圖、canonical、hreflang 與英文 README 包含自動入口及 18 個語言。名稱及權利初查見 docs/RIGHTS.md。未指定統計站台或搜尋驗證資料，未啟用、未提交網站地圖、未確認收錄。
- 發布使用 node tools/publish.mjs。以 git rev-parse HEAD 和 git ls-remote origin refs/heads/main 比對提交。用 gh api repos/peterkuo/webDrinks/pages/builds/latest 查核建置，再用正式首頁、version.js、offline.html 和公開 webApps 清單核對實際部署。發布重試先確認遠端狀態。
