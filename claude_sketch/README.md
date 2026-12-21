# 旅行速寫練習
手機版速寫練習：選景點或用自己的照片 → 六個步驟畫在紙上 → 拍照拼接。

- `index.html` 版面樣式、`app.js` 流程、`pen.js` 共用畫筆、`torii.js` 千本鳥居、`flinders.js` 弗林德斯街車站示範圖
- 新增關卡：仿照 `torii.js` 寫 `window.LEVELS.<id> = { render(step), colors, focus, tips }`，在 `index.html` 引入即會開放（id 對應 `app.js` 的 `PLACES` 與 `img/<id>.jpg`）
- 照片來自 Wikimedia Commons，作者與授權列在首頁最下方，不可移除
- 使用者照片與作品只存在瀏覽器 IndexedDB
- 本機預覽：launch.json 的 `sketch`（8771）
