/* Thank You Card Design: Excel export add-on. Does not modify voting behavior. */
(() => {
  'use strict';
  const resultsPanel = document.getElementById('resultsPanel');
  if (!resultsPanel || document.getElementById('exportExcelButton')) return;
  const toolbar = resultsPanel.querySelector('.toolbar');
  if (!toolbar) return;
  const button = document.createElement('button');
  button.id = 'exportExcelButton';
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = '📥 匯出 Excel';
  button.style.marginLeft = '8px';
  button.style.cursor = 'pointer';
  button.title = '下載目前的作品排名、票數及支持率（Excel .xlsx）';
  toolbar.appendChild(button);

  function loadSheetJS() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      script.onload = () => window.XLSX ? resolve() : reject(new Error('Excel 工具載入失敗'));
      script.onerror = () => reject(new Error('無法載入 Excel 工具，請檢查網絡'));
      document.head.appendChild(script);
    });
  }

  button.addEventListener('click', async () => {
    button.disabled = true;
    const oldText = button.textContent;
    button.textContent = '正在產生 Excel…';
    try {
      const conf = window.VOTE_CONFIG || {};
      if (!conf.supabaseUrl || !conf.supabaseAnonKey || !window.supabase) {
        throw new Error('Supabase 連線未設定');
      }
      const db = window.supabase.createClient(conf.supabaseUrl, conf.supabaseAnonKey);
      const [workResponse, resultResponse] = await Promise.all([
        fetch('works.json', {cache: 'no-store'}),
        db.rpc('public_results')
      ]);
      if (!workResponse.ok) throw new Error('無法取得作品名單');
      if (resultResponse.error) throw resultResponse.error;
      const works = await workResponse.json();
      if (!Array.isArray(works) || works.length !== 49) throw new Error('作品資料不完整');
      const payload = resultResponse.data;
      if (!payload || typeof payload !== 'object') throw new Error('投票結果無效');
      const total = Number(payload.ballots);
      if (!Number.isSafeInteger(total) || total < 0) throw new Error('選票總數無效');
      const counts = payload.counts || {};
      const ranking = works.map(w => {
        const votes = Number(counts[w.id] || 0);
        if (!Number.isSafeInteger(votes) || votes < 0 || votes > total) throw new Error('作品票數無效');
        return {number: Number(w.id) - 1, title: String(w.title), votes};
      }).sort((a,b) => b.votes - a.votes || a.number - b.number);
      // Equal vote counts share the same competition rank.
      let previousVotes = null, rank = 0;
      const rows = ranking.map((w, i) => {
        if (w.votes !== previousVotes) rank = i + 1;
        previousVotes = w.votes;
        return [rank, w.number, w.title, w.votes, total ? w.votes / total : 0];
      });
      await loadSheetJS();
      const XLSX = window.XLSX;
      const now = new Date();
      const date = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
      const time = now.toLocaleString('zh-HK', {hour12:false});
      const summary = XLSX.utils.aoa_to_sheet([
        ['Thank You Card Design｜投票結果'],
        ['匯出時間', time],
        ['已提交選票總數', total],
        ['參選作品數', works.length],
        ['說明', '每張選票可選多個作品，支持率總和可以超過 100%。'],
        ['備註', '免登入自律投票，不能可靠驗證每人只投一次。']
      ]);
      summary['!cols'] = [{wch:24},{wch:66}];
      const sheet = XLSX.utils.aoa_to_sheet([['排名','作品編號','部門／投稿者','得票數','支持率'], ...rows]);
      sheet['!cols'] = [{wch:10},{wch:12},{wch:48},{wch:12},{wch:14}];
      sheet['!autofilter'] = {ref:`A1:E${rows.length + 1}`};
      for (let i=2;i<=rows.length+1;i++) {
        const cell = sheet['E'+i];
        if (cell) { cell.t = 'n'; cell.z = '0.0%'; }
      }
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, summary, '摘要');
      XLSX.utils.book_append_sheet(book, sheet, '作品得票排名');
      XLSX.writeFile(book, `Thank_You_Card_Voting_Results_${date}.xlsx`);
    } catch (err) {
      alert('匯出未成功：' + (err && err.message ? err.message : String(err)));
    } finally {
      button.disabled = false;
      button.textContent = oldText;
    }
  });
})();
