Thank You Card Design Committee 投票網站

內容：PPT 第 2 至 50 頁共 49 個作品展示頁，完整保留原簡報不作修改。

部署步驟：
1. 建立 Supabase project，在 SQL Editor 執行 supabase.sql。
2. 於 committee_allowlist 加入所有委員公司電郵（建議使用小寫）。例如：insert into public.committee_allowlist(email) values ('person@company.com');
3. Supabase Authentication > Providers 啟用 Email OTP / Magic Link，設定 Site URL 及 Redirect URLs 為實際網站網址。視需要關閉公開註冊或限制郵件網域；真正投票權限仍由 allowlist 控制。
4. 將 config.js 中 supabaseUrl 和 supabaseAnonKey 設為 Supabase Project URL 與 publishable/anon key。不要使用 service_role secret key。
5. 將 index.html、config.js、works.json、assets 資料夾一起部署到公司批准的 HTTPS 靜態網站，例如 Azure Static Web Apps 或 GitHub Pages（需留意公司資訊保安及作品公開範圍）。
6. 正式網址確定後，用該網址產生 QR Code（可用公司批准的 QR 工具），印在委員會通知。
7. 先用兩個測試委員帳戶驗證：一人只能提交一次、多選、即時票數、手機登入；測試後清除測試選票再正式開始。

注意：結果即時公開，任何取得網站連結的人可查看聚合票數；個人選票不公開。需要只限委員看結果，請將 public_results 函數權限改為 authenticated 並加入 allowlist 檢查。

影片：PPT 封裝內只有 3 個約 500 bytes 的 MP4 物件，並非可正常播放的完整影片。原始影片需另行提供。收到後把影片放入 assets/，並在 works.json 對應項目的 video 欄位填入相對路徑（例如 assets/video-09.mp4）。網頁就會顯示影片播放器。

同一人如以不同授權電郵登入，會被視為不同身份；請確保名單每人只列一個電郵。Supabase 專案及網址需由你或 IT 管理，本站不會自行建立雲端服務或網址。
