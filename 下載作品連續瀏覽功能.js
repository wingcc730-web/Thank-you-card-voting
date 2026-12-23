/* Thank You Card Design: artwork viewer with previous/next and in-view voting.
   Standalone add-on. Does not change Supabase, the ballot, or Excel export. */
(() => {
  'use strict';
  const dialog = document.getElementById('preview');
  const body = document.getElementById('previewBody');
  const grid = document.getElementById('grid');
  if (!dialog || !body || !grid || document.getElementById('workPreviewNavStyles')) return;
  const css = document.createElement('style');
  css.id = 'workPreviewNavStyles';
  css.textContent = `
    #preview{width:min(96vw,1050px);max-height:94vh;overflow:auto;padding:14px 18px}
    #preview .wp-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0}
    #preview .wp-title{font-size:clamp(16px,2.4vw,22px);font-weight:700;overflow-wrap:anywhere;margin:8px 0}
    #preview .wp-counter{color:#66718a;font-size:14px;white-space:nowrap}
    #preview .wp-media{min-height:120px;display:flex;align-items:center;justify-content:center;background:#f8f8fc;border-radius:10px;overflow:hidden}
    #preview .wp-media img{display:block;max-width:100%;max-height:66vh;object-fit:contain}
    #preview .wp-media video{display:block;max-width:100%;max-height:66vh}
    #preview .wp-bottom{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:14px 0 3px}
    #preview .wp-controls{display:flex;gap:8px;flex-wrap:wrap}
    #preview .wp-controls button{min-height:43px}
    #preview .wp-vote{display:flex;align-items:center;gap:9px;font-weight:700;padding:9px 12px;background:#f0edff;border-radius:9px;cursor:pointer}
    #preview .wp-vote input{width:21px;height:21px;accent-color:#624fc2}
    #preview .wp-hint{color:#65718b;font-size:12px;margin:7px 0}
    @media(max-width:480px){#preview{padding:10px}#preview .wp-bottom{align-items:stretch}#preview .wp-controls{width:100%;justify-content:space-between}#preview .wp-controls button{flex:1}}
  `;
  document.head.append(css);
  let current = -1;
  const cards = () => [...grid.querySelectorAll('.card')];
  const completed = () => localStorage.getItem('thankyou_card_vote_completed_v2') === 'yes';
  const nameOf = card => card.querySelector('h3')?.textContent || '參選作品';
  const imageOf = card => card.querySelector('img')?.getAttribute('src') || '';
  const videoOf = card => {
    const img = imageOf(card);
    const m = img.match(/slide-(\d+)\.jpg(?:\?.*)?$/i);
    const n = m ? Number(m[1]) : 0;
    return [9,36,49].includes(n) ? `assets/video-${String(n).padStart(2,'0')}.mp4` : null;
  };
  function openAt(index) {
    const all = cards();
    if (index < 0 || index >= all.length) return;
    current = index;
    const card = all[index];
    const oldMedia = body.querySelector('video');
    if (oldMedia) oldMedia.pause();
    body.replaceChildren();
    const top = document.createElement('div');top.className='wp-top';
    const title = document.createElement('div');title.className='wp-title';title.textContent=nameOf(card);
    const count = document.createElement('span');count.className='wp-counter';count.textContent=`作品 ${index+1} / ${all.length}`;
    top.append(title,count);
    const media = document.createElement('div');media.className='wp-media';
    const video = videoOf(card);
    if(video){const el=document.createElement('video');el.src=video;el.controls=true;el.preload='metadata';el.playsInline=true;media.append(el)}
    else{const el=document.createElement('img');el.src=imageOf(card);el.alt=nameOf(card);media.append(el)}
    const bottom=document.createElement('div');bottom.className='wp-bottom';
    const controls=document.createElement('div');controls.className='wp-controls';
    const prev=document.createElement('button');prev.type='button';prev.className='secondary';prev.textContent='← 上一個作品';prev.disabled=index===0;prev.onclick=()=>openAt(current-1);
    const next=document.createElement('button');next.type='button';next.className='secondary';next.textContent='下一個作品 →';next.disabled=index===all.length-1;next.onclick=()=>openAt(current+1);
    controls.append(prev,next);
    const label=document.createElement('label');label.className='wp-vote';
    const box=document.createElement('input');box.type='checkbox';
    const original=card.querySelector('input[type="checkbox"]');
    box.checked=!!original?.checked;box.disabled=!original || original.disabled || completed();
    box.addEventListener('change',()=>{
      if(!original || original.disabled || completed()){box.checked=!!original?.checked;return}
      if(original.checked!==box.checked)original.click();
      box.checked=original.checked;
    });
    label.append(box,document.createTextNode(box.disabled?'已提交選票／不可修改':'投選呢個作品'));
    bottom.append(controls,label);
    const hint=document.createElement('p');hint.className='wp-hint';hint.textContent='可逐個欣賞及勾選作品，最後返回頁面下方一次過確認提交。電腦亦可用左右方向鍵切換。';
    body.append(top,media,bottom,hint);
    if(!dialog.open)dialog.showModal();
  }
  // Capture artwork clicks before the original preview handler, preserving original grid.
  grid.addEventListener('click', e => {
    const target=e.target;
    if(!(target instanceof Element))return;
    if(!target.matches('.card img, .card button'))return;
    const card=target.closest('.card');const index=cards().indexOf(card);
    if(index<0)return;
    e.preventDefault();e.stopImmediatePropagation();openAt(index);
  },true);
  dialog.addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement)return;
    if(e.key==='ArrowLeft' && current>0){e.preventDefault();openAt(current-1)}
    if(e.key==='ArrowRight' && current<cards().length-1){e.preventDefault();openAt(current+1)}
  });
  dialog.addEventListener('close',()=>{const v=body.querySelector('video');if(v)v.pause();current=-1});
})();
