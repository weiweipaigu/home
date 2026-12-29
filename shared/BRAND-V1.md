# 共用品牌元件 v1｜山林 × 溪流

來源：已合併的 Explore PR #16（2026-12-24）；#17 的路線日期資訊原樣保留。此版只新增可選用的共用元件與測試，不更新任何正式頁面、後端或舊版 navbar.js / navbar.css。各站須逐頁驗收才切換。Home 原設計與插畫、互動小遊戲不重做，未合併的 Home PR #22 不採用。

## 視覺規範

| 用途 | 日間 | 夜間 |
| --- | --- | --- |
| 主品牌 | #183D36 森林 | #183D36 森林 |
| 次品牌 | #377F83 溪流 | #377F83 溪流 |
| 頁底 | #F3F6F5 霧白 | #142832 午夜藍 |
| 內容面 | #FFFFFF | #1D353E |
| 內文 | #18332D | #E8F2EE |
| 次要文字 | #47625C | #B3CBC6 |
| 互動連結 | #17666B | #9DE2DC |
| CTA 底／字 | #126B70 / #FFFFFF | #9DE2DC / #142832 |
| 品牌點綴 | #C4773D；亮琥珀 #FFD478 | 同左 |

字體沿用 Explore 系統繁中字型堆疊，不下載外部字型。正文約 16px / 1.65、標題階層清楚，主要內容寬 1200px。採 8px 間距節奏、控制元件 5px 圓角、一般面板 8px；避免大量圓角膠囊、模板式漸層和裝飾。實際生態照片與已驗收插畫依頁面保留。按鈕、導覽連結以 44px 可觸控尺寸和可見鍵盤焦點為目標。狀態不只靠色彩表達。

## 共用元件啟用方式

正式站 Home 提供下列版本化檔案（後續階段合併後才引用；勿直接熱換舊檔）：

```html
<link rel="icon" type="image/png" href="https://www.weiweipaigu.com/assets/07_Logo/favicon.png">
<link rel="stylesheet" href="https://www.weiweipaigu.com/shared/brand-v1.css">
<script src="https://www.weiweipaigu.com/shared/brand-v1.js" defer></script>
```

將下列標記放在頁首。使用自己的頁面 key：home/explore/calendar/booking/about/shopping/privacy/terms。獨立路線頁用 explore；booking/privacy/terms 沒有對應主選單項，不要假裝是另一頁的目前頁面。保留靜態連結以支援無 JS、載入失敗、爬蟲和預覽；JS 會依共用清單更新中英標籤、排序及目前頁面，避免各 repo 逐一維護兩套導覽。

```html
<header class="ww-header" data-ww-page="explore">
  <div class="ww-header-inner">
    <a class="ww-brand" href="https://www.weiweipaigu.com/">
      <img src="https://www.weiweipaigu.com/assets/07_Logo/logo.webp" alt="" width="38" height="38">
      <span>瑋瑋老師的撒野記事錄</span>
    </a>
    <nav class="ww-nav" aria-label="主選單">
      <a data-ww-link="home" href="https://www.weiweipaigu.com/"><span>首頁</span><small>HOME</small></a>
      <a data-ww-link="explore" href="https://explore.weiweipaigu.com/" aria-current="page"><span>找活動</span><small>EXPLORE</small></a>
      <a data-ww-link="calendar" href="https://calendar.weiweipaigu.com/"><span>找日子</span><small>CALENDAR</small></a>
      <a data-ww-link="shopping" href="https://shopping.weiweipaigu.com/"><span>撒野好物</span><small>SHOPPING</small></a>
      <a data-ww-link="about" href="https://about.weiweipaigu.com/"><span>瑋瑋老師</span><small>ABOUT</small></a>
    </nav>
    <label class="ww-theme-control">
      <select data-ww-theme-control aria-label="日夜模式" disabled>
        <option value="auto">日夜自動</option><option value="day">日間</option><option value="night">夜間</option>
      </select>
    </label>
  </div>
</header>
```

HOME 使用相同 CSS／JS、data-ww-page="home"，靜態 fallback 不列 Shopping；保留既有 CMS 的 nav 標籤、URL 和 data-site-link／data-site-text 屬性。Home 不需要日夜選單或 opt-in page theme；原有遊戲日夜按鈕繼續獨立運作。其他頁面導覽顯示 Shopping。窄螢幕為兩列導覽，非隱藏式選單；避免重要入口被藏起來。

頁面如需整體日夜底色，可在 html 加 data-ww-theme-page；元件 CSS 使用 --ww-* 語意色票，不覆蓋原頁通用 class。共用 JS 依台北時間 06:00–17:59 自動日間，其他夜間，亦支援手動切換，偏好只儲存在各站當前分頁 sessionStorage（不跨子網域、不收集個資）。原有日夜控制器遷移時需移除重複的根節點控制，不干擾遊戲場景。無 JS 時維持可讀日間基本樣式。未 opt-in 的頁面不改全頁主題。元件不含動畫，也不新增外部依賴。

Footer 使用：

```html
<footer class="ww-footer" data-ww-page="explore">
  <div class="ww-footer-inner">
    <span>© 瑋瑋老師的撒野記事錄 · Explore</span>
    <nav class="ww-footer-links" data-ww-footer-links aria-label="頁尾連結">
      <a href="https://privacy.weiweipaigu.com/">隱私權政策</a>
      <a href="https://terms.weiweipaigu.com/">服務條款</a>
    </nav>
  </div>
</footer>
```

HOME 靜態 footer 另列 Shopping（原有「合作商品」連結可保留作為 fallback），共用 JS 同樣於 Home 頁尾提供 Shopping。頁面其餘專有連結不放入 data-ww-footer-links 受管理容器，以保留原有連結。頁名及版權文字保持頁面原有值。共用按鈕樣式是 .ww-button、.ww-button--secondary；.ww-surface 為通用內容面板。不得全站批次改寫無關的 CSS 或元件類名。

## 遷移與驗收

1. 先合併本 PR，只發布共用檔案。
2. Privacy / Terms：只套樣式、Logo、導覽、頁尾，不改正文。
3. Calendar / Booking：先驗證全部報名、查詢、候補、付款狀態及真實資料不被寫入，再套樣式。
4. About / Shopping：保留 CMS、內容、照片比例、導購及既有其他 Footer 連結。
5. Home / Explore：只替換已核可的共用部分；既有版型、互動、路線資料與關聯、SEO 不重做。
6. 檢查 Admin CRM 是否可隱藏，保留核心管理及資料。
7. 各站桌機／手機日夜、鍵盤、主選單、回首頁、頁尾連結、favicon、canonical、sitemap、結構化資料及既有互動回歸；每次獨立 PR 等候使用者合併。

`node tests/brand-v1.mjs` 以 Chrome 驗證預覽 fixture（不測正式站、不使用外部網路）。可設定 CHROME_BIN。公開站尚未採用此元件前，不應聲稱已更新任何頁面。測試生成的 PNG 為審閱附件，不提交正式站。
