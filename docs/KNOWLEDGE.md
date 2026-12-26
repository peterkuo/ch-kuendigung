# ch-kuendigung 專案知識庫

## 🎯 願景、憲法與真人原話（不可擅改）
- **產品定位**：瑞士勞動與租約解約日曆（CH Notice & Lease Dates），屬於 **(A) 類硬法規／硬格式地區限定 App**，ISO 地區代碼 `CH`（Switzerland）。
- **品味底線**：遵循 `webapp-kit/docs/TASTE.md`，極簡瑞士風格、零外部 CDN、零上傳、數字與日期採 `tabular-nums` 不抖動、手機單手按鈕 ≥ 44×44px。
- **導流與版號原則**：首版標記 `v001 · Beta`（頁首純文字 `v001 · Beta by TaiOne`）；`#moreApps` 僅放「？」彈窗底部，`#share` 依 R053 放「？」彈窗頂端。

## 💡 給人看的技術真相與決策依據
- **純 UTC 曆法計算避免跨時區誤差**：`calc.js` 全面以 `Date.UTC(y, m - 1, d)` 處理民事日期加減，不依賴本機時區或日光節約時間，確保 2 月底（平年 28 日／閏年 29 日）與月底截點在任何裝置結果一致。
- **Zugangsprinzip 與週末警示**：瑞士私法終止通知以「收件日（到達對方信箱／手上）」為準而非郵戳日，且月底遇週六／週日**不順延**；瑞士郵政週日不投遞掛號信（*Einschreiben*），故遇到週末截點時主動提示最後郵務工作日（週五）及建議提前 3 個工作天寄出。
- **蘇黎世跳期陷阱可視化**：在蘇黎世市（3/31、9/30）若錯過 6/30 收件，最快解約日會直接跳到隔年 3/31；介面於 `fromNotice` 方向直接顯示「晚 1 天收件將順延至 {date}」，並提供未來 4 個官方解約日點擊跳轉。

## ⭐ 核心決策與踩坑解法
- `style.css` 需明確提供 `[hidden] { display: none !important }` 與 `#update[hidden] { display: none }`，避免彈性／格線佈局覆寫原生 `[hidden]` 屬性並通過 `verify.mjs` 檢查。
- 避免於 `tools/preview.mjs` 誤寫 `fileToPath`（應為 `fileURLToPath`）。

## 📥 近期收件區
- 2026-12-27：由國家特化 App 發想員（第二期）完成 `v001 · Beta` 首發實作、單元與無頭煙霧驗收，待 GH 發布員統一建倉與公開。
