# 學員點名系統 POC

Vue 3、TypeScript、Tailwind CSS、Pinia。資料存在瀏覽器 localStorage（假資料）。

## 指令
- `npm install`
- `npm run dev`　開發
- `npm run build`　型別檢查與建置
- `npm test`　規則測試
- `npm run lint`　ESLint（含無障礙檢查）

## 示範帳號
admin / admin123（管理員）、staff / staff123（工作人員）

## 結構
- `src/services`：資料存取，之後接 Supabase 或 .NET Core 只換這層
- `src/lib`：點名規則、CSV 匯入
- `src/stores`：Pinia 狀態
- `src/views`：畫面（元件與 Vue、Pinia 語法自動引入）

## 限制
登入與權限只在前端模擬，不可放真實個資或公開部署。清除瀏覽器資料即重置。
尚未做：Excel、資料匯出、每月統計、手動結案、刪除專案。
