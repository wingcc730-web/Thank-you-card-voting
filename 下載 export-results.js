/* Replace old export-results.js with this file content. Existing voting UI remains unchanged. */
(() => {
  'use strict';
  const panel=document.getElementById('resultsPanel');
  const toolbar=panel?.querySelector('.toolbar');
  if(!toolbar)return;
  const btn=document.createElement('button');btn.type='button';btn.className='secondary';btn.textContent='📥 匯出 Excel';toolbar.append(btn);
  function library(){if(window.XLSX)return Promise.resolve();return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=()=>window.XLSX?resolve():reject(Error('Excel 工具未載入'));s.onerror=()=>reject(Error('Excel 工具未載入'));document.head.append(s)})}
  btn.addEventListener('click',async()=>{
    const code=prompt('管理員專用：請輸入 Excel 匯出密碼（Supabase SQL 結果顯示嘅 64 位代碼）。\n此 Excel 會包含 Committee 姓名及個別投票。');
    if(code===null)return;
    if(!/^[a-f0-9]{64}$/i.test(code.trim())){alert('請輸入有效嘅 64 位管理員匯出代碼');return}
    const cfg=window.VOTE_CONFIG||{};
    if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||!window.supabase){alert('Supabase 未連線');return}
    btn.disabled=true;const original=btn.textContent;btn.textContent='正在產生 Excel…';
    try{
      const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
      const [wresp,summary,details]=await Promise.all([fetch('works.json',{cache:'no-store'}),db.rpc('public_results'),db.rpc('admin_committee_vote_export',{p_token:code.trim()})]);
      if(!wresp.ok)throw Error('無法讀取作品資料');
      if(summary.error)throw summary.error;
      if(details.error)throw Error('管理員代碼錯誤，或未執行新 SQL');
      const works=await wresp.json(), total=Number(summary.data?.ballots||0), counts=summary.data?.counts||{};
      if(!Array.isArray(works)||works.length!==49||!Number.isSafeInteger(total)||total<0||!Array.isArray(details.data))throw Error('資料格式有誤');
      const titles=new Map(works.map(w=>[Number(w.id),String(w.title)]));
      const sorted=works.map(w=>({id:Number(w.id),title:String(w.title),n:Number(counts[w.id]||0)})).sort((a,b)=>b.n-a.n||a.id-b.id);
      const ranks=[];let prev=null,rank=0;
      sorted.forEach((w,i)=>{if(w.n!==prev)rank=i+1;prev=w.n;ranks.push([rank,w.id-1,w.title,w.n,total?w.n/total:0])});
      const personal=details.data.map(r=>{const id=Number(r.work_id);if(!titles.has(id))throw Error('作品編號錯誤');return [String(r.name||''),id-1,`#${id-1} · ${titles.get(id)}`,String(r.voted_at||'')]});
      await library();const X=window.XLSX,wb=X.utils.book_new();
      const s1=X.utils.aoa_to_sheet([['Thank You Card Design｜投票結果'],['匯出時間（香港）',new Date().toLocaleString('zh-HK',{timeZone:'Asia/Hong_Kong',hour12:false})],['已提交選票總數',total],['作品數量',works.length],['備註','每人可多選，支持率總和可以超過 100%；免登入投票以自律為本。']]);s1['!cols']=[{wch:25},{wch:65}];X.utils.book_append_sheet(wb,s1,'摘要');
      const s2=X.utils.aoa_to_sheet([['排名','作品編號','部門／投稿者','得票數','支持率'],...ranks]);s2['!cols']=[{wch:10},{wch:12},{wch:48},{wch:12},{wch:14}];s2['!autofilter']={ref:'A1:E50'};for(let i=2;i<=50;i++)if(s2['E'+i])s2['E'+i].z='0.0%';X.utils.book_append_sheet(wb,s2,'作品得票排名');
      const s3=X.utils.aoa_to_sheet([['Committee 姓名','作品編號','作品編號及名稱','投票時間（香港）'],...personal]);s3['!cols']=[{wch:25},{wch:12},{wch:54},{wch:25}];s3['!autofilter']={ref:`A1:D${personal.length+1}`};X.utils.book_append_sheet(wb,s3,'Committee 個別投票');
      X.writeFile(wb,'Thank_You_Card_Complete_Voting_Report.xlsx');
    }catch(e){alert('Excel 匯出失敗：'+(e.message||e))}finally{btn.disabled=false;btn.textContent=original}
  });
})();
