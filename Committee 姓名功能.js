/* Adds a required name field and replaces the original submit click handler.
   Original artwork, vote selections, layout and public results remain unchanged. */
(() => {
  'use strict';
  const vote = document.getElementById('vote');
  const oldSubmit = document.getElementById('submit');
  if (!vote || !oldSubmit || document.getElementById('committeeName')) return;
  const field = document.createElement('div');
  field.style.margin = '16px 0';
  const label = document.createElement('label');
  label.htmlFor = 'committeeName';
  label.textContent = 'Committee 姓名（必填）';
  label.style.display = 'block';
  label.style.fontWeight = 'bold';
  const input = document.createElement('input');
  input.id = 'committeeName';
  input.type = 'text';
  input.maxLength = 80;
  input.autocomplete = 'name';
  input.placeholder = '請輸入姓名';
  input.style.cssText = 'display:block;margin-top:7px;padding:10px;width:min(100%,360px);border:1px solid #aab4c7;border-radius:8px;font:inherit';
  const note = document.createElement('small');
  note.textContent = '姓名只供活動管理員核對投票，請勿代其他人填寫。';
  note.style.display = 'block';
  note.style.marginTop = '5px';
  field.append(label,input,note);
  oldSubmit.parentNode.insertBefore(field,oldSubmit);
  let sending = false;
  oldSubmit.addEventListener('click', async e => {
    // Intercept original anonymous submission, which would otherwise omit the name.
    e.preventDefault();
    e.stopImmediatePropagation();
    const name = input.value.trim();
    if (name.length < 2) { alert('請輸入 Committee 姓名（最少 2 個字元）'); input.focus(); return; }
    if (sending || localStorage.getItem('thankyou_card_vote_completed_v2')==='yes') return;
    const checked = [...document.querySelectorAll('#grid input[type="checkbox"]:checked')];
    if (!checked.length) { alert('請先選擇作品'); return; }
    const ids = checked.map(el => Number(el.closest('.card')?.querySelector('h3')?.textContent.match(/^#(\d+)/)?.[1])+1);
    if (ids.some(x => !Number.isInteger(x) || x<2 || x>50)) { alert('作品編號讀取失敗'); return; }
    if (!confirm(`Committee：${name}\n確認提交 ${ids.length} 個作品？提交後不可修改。`)) return;
    const cfg = window.VOTE_CONFIG || {};
    if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) { alert('資料庫未連接'); return; }
    sending = true; oldSubmit.disabled = true;
    try {
      let token = localStorage.getItem('thankyou_card_voter_token_v2');
      if (!token) { token=crypto.randomUUID();localStorage.setItem('thankyou_card_voter_token_v2',token); }
      const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
      const {error}=await db.rpc('submit_named_public_ballot',{voter_token:token,selected_ids:ids,p_committee_name:name});
      if(error) throw error;
      localStorage.setItem('thankyou_card_vote_completed_v2','yes');
      const status=document.getElementById('status');
      if(status) status.textContent='✅ 投票成功！Committee：'+name;
      document.querySelectorAll('#grid input[type="checkbox"]').forEach(x=>x.disabled=true);
      input.disabled=true;
      const refresh=document.getElementById('refresh'); if(refresh)refresh.click();
    } catch(err) { alert('投票未成功：'+(err.message||err)); oldSubmit.disabled=false; }
    finally { sending=false; }
  }, true);
})();
