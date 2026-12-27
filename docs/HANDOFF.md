# ch-kuendigung 接手紀錄

## 專案定位與地區標記
- **產品名稱**：CH Notice & Lease Dates（中文：瑞士勞動與租約解約日曆）
- **Slug / 預期 Repo**：`ch-kuendigung` / `peterkuo/ch-kuendigung`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`CH`**（公開清單 `webApps` 標記 `data-region="CH"`）。
- **語系政策**：Beta 期產品內文 UI 提供 `de` + `en`（其餘首選語系回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並註明適用瑞士（Switzerland / CH）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 檔案分工、雙導流與離線單檔
- `calc.js`：純 UTC 曆法日期計算引擎（無時區／夏令時間偏移），涵蓋 OR Art. 335b 試用期 7 日、OR Art. 335c 1/2/3 個月月底制、Zugangsprinzip（收件日原則與週末郵務提醒）、OR Art. 266c 租約 3/4/6 個月及五大州／約定移居期程（Stadt ZH / TI、Kt. ZH/AG/LU/SG/TG/ZG/SZ/VD、Stadt BE、BS/BL 不含 12/31、全月底含 12/31）。
- `app.js`、`index.html`、`style.css`、`locales.js`：純本地運算與互動，`localStorage` 鍵為 `ch-kuendigung.language` 與 `ch-kuendigung.state.v1`（支援 Reset + Undo）。
- 雙導流：`id="moreApps"`（`https://peterkuo.github.io/webApps/`）僅置於「？」彈窗底部；`id="share"` 依 R053 置於「？」彈窗頂端。
- `offline.html`：由 `node tools/prepare-preview.mjs` 建置，零外部 CDN，保留 `#moreApps` 與 `#feedback` 精確白名單並內嵌完整 MIT License。

## 本機預覽、測試與驗收指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs ch-kuendigung --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs ch-kuendigung
```

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）。
- `node tools/prepare-preview.mjs`：PASS（確認 `v001`，同步產出 `offline.html`）。
- `node --test tools/verify.mjs`：20/20 PASS（涵蓋 OR 勞動法 7d/1m/2m/3m、閏年 2/29 vs 2/28、週末郵務提醒、蘇黎世 3/31 與 9/30 跳期、伯恩 4/30 與 10/31、巴塞爾排除 12/31、`(A)` 類 `de+en` 語系回退、18 語 `directory-names.json`、雙導流白名單、`offline.html` 一致性、SW 雙快取與無孤兒控件）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs ch-kuendigung --strict`：PASS（0 error, 0 warn）。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs ch-kuendigung --no-slot`（於 `concurrency-gate` 槽位保護下執行）：PASS（5/5 gates：clean-load、corrupt-storage、3 viewports overflow、offline-mode、rapid-clicks）。
- 無頭 Edge CDP 手機 `390x844` 與 `file://offline.html` 深度檢查：PASS（0 個小於 44×44px 按鈕、0 遮擋、德文最長字無水平溢位、點擊近期官方日期列切換 `toTarget`、Reset+Undo 正常、「？」彈窗內 `#share` 與 `#moreApps` 正常、`offline.html` 互動正常）。

## GitHub 與公開目錄狀態
- **本機 Git**：獨立儲存庫 `main` 分支，已完成本機驗證與提交，工作區乾淨。
- **Local 測試清單**：已透過 `catalog.mjs --add ch-kuendigung "CH Notice & Lease Dates"` 登記。
- **遠端發布狀態**：**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依新 App 首發 GH 單線解耦規範，本對話不執行 `gh repo create`、`git push` 或 `gh-throttle.mjs`）。
- **預期正式網址**：`https://peterkuo.github.io/ch-kuendigung/`（公開清單須標記 `data-region="CH"` 與 `Beta` 標籤）。

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律意見」。
- 法規依據（2025–2026）：Swiss Code of Obligations（OR Art. 335a–335c、Art. 266a–266c）、*Zugangsprinzip*（收件原則，非郵戳日）及 Mieterverband / Schlichtungsbehörden 公布之各州 *Ortsübliche Kündigungstermine*。

## 已知限制與下一步
- 各州偏遠市鎮或個別書面租約／GAV（集體勞動協議）可能另有特定解約日或較長預告期，已於介面及免責聲明提醒以書面契約為準。
- 轉正（移除 `Beta`）前須補齊全 18 語系 UI 翻譯並通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T21:51:32.091Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ch-kuendigung（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ch-kuendigung/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ch-kuendigung --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
