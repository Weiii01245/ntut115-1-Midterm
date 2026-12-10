# 草台班子咖啡館網站

純 HTML、CSS、JavaScript 的靜態網站，不需安裝套件。

## 招募表單本機收件

使用 Node.js 24 或更新版本。在本專案根目錄執行 `node cafe-site/recruit-server.mjs`，再開啟終端顯示的本機招募網址。直接開啟 HTML 或透過 Live Server 可以預覽表單，送出功能由招募服務提供。

收件成功後，資料存入使用者家目錄的 `.caotai-recruit/applications.sqlite`。在本機執行 `node cafe-site/recruit-server.mjs --list` 可查看資料。服務只監聽本機，網站頁面沒有查詢應徵資料的介面。

若要對外開放，需另確認部署平台與收件負責人，設定 HTTPS、限制收件資料的存取，並提供招募資料告知內容及保存期限。

## 在 VS Code 開啟

在 VS Code 開啟整個 `cafe-site` 資料夾，直接預覽 `index.html`。如已安裝 Live Server，可在 `index.html` 按右鍵選擇 **Open with Live Server**。

## 頁面與功能

- `index.html`：首頁首屏有本店介紹及手動輪播，第一張為本機 MP4，預設靜音，可切換聲音與播放狀態。下方有招牌餐點、僕人名冊及來店須知入口。
- `visit.html`：獨立的來店須知頁，提供來店資訊摘要與區段連結，下方包含店長楊口毛的肖像、介紹與招募文案。
- `recruit.html`：店員招募初版，從首頁或來店須知進入，包含工作方向及來店洽詢資訊。
- `menu.html`：菜單頁可依甜點、鹹食、飲品與其他分類篩選；今日菜單與菜單小目錄之間有 TextLoop 波浪緞帶；十一個品項使用本機圖片，點擊可看完整故事。
- `staff.html`：僕人名冊以橫向拍立得呈現，點左右箭頭或按鍵盤左右鍵切換。點擊卡片可開啟詳情，並從詳情查看全身立繪。
- `assets/styles.css`：共用版型、`#e4aafb`、`#fb3eb4`、`#fdd6ef`、`#c4fabb` 色系、粉色斜紋主視覺、粗框、貼紙拼貼與手機版樣式。
- `assets/site.js`：輪播、菜單篩選、AnimatedContent 捲動進場、原生 SVG TextLoop 與 BubbleMenu 導覽。
- `assets/fonts/宅在家麥克筆20260121.ttf`：提供的手寫字型。
- `assets/images/`：Figma 標誌/裝飾與 `staff/` 店員立繪。
- 三個頁面使用 CSS 製作的淡紫大格紋背景；左上 MENU 貼紙展開 BubbleMenu 風格的粉色半透明導覽；各頁大標題有輕量進場動畫，支援減少動態效果偏好。
- 三個頁面的頁尾資訊欄皆含《蘭亭集序》節選；電話標籤使用圓角粗框與偏移陰影。
- 桌機版導覽位於右上方；手機版使用右上 MENU 展開導覽，電話聯絡標籤放在頁尾資訊欄。首頁頁首另有一句貼紙式短標語。
- 頁尾的 IG、FB 按鈕可開啟用戶指定的 Instagram 帳號與 Facebook 社團連結。
- 三個頁面點擊或觸控時會出現粉紫色星芒 ClickSpark 效果；偏好減少動態效果時停用。
- 首次開啟網站時播放一次霓虹 LOGO 開燈開場，可略過；同一分頁工作階段切頁不重播，減少動態效果設定會跳過。
- React Bits 效果依純 HTML/CSS/JavaScript 架構改寫為原生 Canvas/CSS/JavaScript，未加入 React、GSAP 或 vgpu 套件。
- 餐點價格與營業資訊以店家公告為準。

## 待提供的參考資料

目前初版依照你提供的 Figma 頁面、風格說明、截圖與字型建置。僕人名冊收錄店員與吉祥物草阿貴的立繪及介紹。字型、Figma 裝飾、店員立繪與菜單品項圖片由本機檔案載入。BubbleMenu 與 AnimatedContent 參考效果已用原生前端方式套用，細節可再依預覽調整。
