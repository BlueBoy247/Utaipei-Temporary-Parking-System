# Utaipei-Temporary-Parking-System

此為臺北市立大學資訊科學系「動態網頁設計」課程之成果。

This is the outcome of the course Dynamic Webpage Design.

# 執行方式

網站為純 HTML、CSS 與 JavaScript（ES Modules），不需安裝套件，但須透過本機伺服器開啟，例如以 VS Code Live Server 開啟 `src/`，或執行：

```
cd src
python -m http.server
```

輸入任意帳號與密碼即可登入。`admin` 為系統管理者，`general` 為總務處人員，其他帳號皆為一般使用者。登入頁下方也可點選示範帳號快速登入。

# 架構
```
Utaipei-Temporary-Parking-System/
├── src/                  網站根目錄
│   ├── index.html        對外首頁
│   ├── login/            登入
│   ├── dashboard/        申請總覽
│   ├── apply/            新增與修改申請
│   ├── view/             查看申請
│   ├── review/           審核申請
│   ├── manage/           管理頁面
│   │   ├── capacity/       停車場與每日車位（總務處）
│   │   ├── blacklist/      違規黑名單（總務處）
│   │   ├── announcements/  公告管理（總務處）
│   │   ├── accounts/       帳號與單位（系統管理者）
│   │   ├── holidays/       行事曆管理（系統管理者）
│   │   └── logs/           系統日誌（系統管理者）
│   ├── components/       可重用的 HTML 自訂元件
│   ├── scripts/          各頁面的程式與共用規則
│   ├── styles/           樣式
│   ├── mock/             以 localStorage 模擬的後端（含約 0.5 秒的模擬延遲，見 network.js）
│   ├── assets/           圖片與圖示
│   └── bridge.md         設計討論紀錄
├── plan.md
└── README.md
```

# 素材來源

- 校區地圖：© OpenStreetMap 貢獻者（ODbL）
- 圖示：Bootstrap Icons（MIT）
- 字型：Noto Sans TC（SIL OFL），由 Google Fonts 載入
- 博愛校區停車規範：臺北市立大學博愛校區停車場管理及收費要點
- 放假日：新北市政府資料開放平臺「政府行政機關辦公日曆表」
