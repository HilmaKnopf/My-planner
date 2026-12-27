/* My Planner – blob companion and glass-based water tracker.
   Keeps all planner data in the original my2027planner-v1 storage key. */
(() => {
  const $ = id => document.getElementById(id);
  const style = document.createElement('style');
  style.textContent = `
    .mini-girl.blob-host { width:150px!important;height:150px!important;display:grid!important;place-items:center; }
    .blob-companion { width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 8px #b9879140); }
    #avatar.blob-avatar { width:190px!important;height:190px!important;position:relative!important;background:transparent!important;box-shadow:none!important;border:0!important; }
    #avatar.blob-avatar > *:not(svg) { display:none!important; }
    .blob-water-actions {display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
    .blob-water-actions button {border:0;border-radius:22px;padding:12px 18px;background:#f2dce7;color:#714c60;font-weight:700;font-size:15px}
    .blob-water-actions button:active {transform:scale(.97)}
    .tracker-manager {margin-top:14px}
    .tracker-toggles {display:flex;gap:10px;flex-wrap:wrap}
    .tracker-toggle {display:flex;align-items:center;gap:8px;padding:10px 13px;border-radius:18px;background:#f7eaf0}
    .tracker-hidden {display:none!important}
    .glass-total {font-size:clamp(28px,7vw,42px);font-weight:800;color:#9a6682}
    .blob-color-choices {display:flex;gap:9px;flex-wrap:wrap;margin-top:8px}
    .blob-color-choices button {width:35px;height:35px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 1px #d8b8c8}
    .blob-color-choices button[aria-pressed="true"] {box-shadow:0 0 0 3px #a96f91}
  `;
  document.head.appendChild(style);

  const blobSvg = (color='#e9b5c8') => `
    <svg class="blob-companion" viewBox="0 0 180 180" role="img" aria-label="Rund liten kompis med stora ögon">
      <ellipse cx="90" cy="158" rx="53" ry="8" fill="#b9879140"/>
      <path d="M90 24 C50 17 24 48 27 91 C29 132 55 151 90 151 C126 151 152 128 153 91 C155 49 129 17 90 24Z" fill="${color}"/>
      <path d="M48 54 Q34 29 55 24 Q68 22 75 40 Q90 28 105 40 Q119 21 133 31 Q145 43 128 59" fill="${color}"/>
      <ellipse cx="67" cy="83" rx="10" ry="15" fill="white"/><ellipse cx="112" cy="83" rx="10" ry="15" fill="white"/>
      <ellipse cx="69" cy="86" rx="5" ry="9" fill="#493b4b"/><ellipse cx="114" cy="86" rx="5" ry="9" fill="#493b4b"/>
      <circle cx="71" cy="81" r="2.8" fill="white"/><circle cx="116" cy="81" r="2.8" fill="white"/>
      <path d="M82 108 Q90 116 99 108" fill="none" stroke="#925d76" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="51" cy="105" rx="10" ry="5" fill="#e88fa9" opacity=".55"/><ellipse cx="129" cy="105" rx="10" ry="5" fill="#e88fa9" opacity=".55"/>
      <path d="M30 116 Q13 124 18 139 Q29 144 40 127 M150 116 Q167 124 162 139 Q151 144 140 127" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"/>
      <path d="M90 18 Q75 2 68 14 Q65 27 88 31 Q83 19 90 18Z" fill="#f3d9a8"/>
      <path d="M91 18 Q106 2 113 14 Q116 27 93 31 Q98 19 91 18Z" fill="#f3d9a8"/>
      <circle cx="90" cy="23" r="5" fill="#fff0d6"/>
    </svg>`;

  // Replace the small dashboard character and the customizable avatar preview.
  const mini = document.querySelector('.mini-girl');
  if (mini) { mini.classList.add('blob-host'); mini.innerHTML = blobSvg(); }
  const avatar = $('avatar');
  if (avatar) { avatar.classList.add('blob-avatar'); avatar.innerHTML = blobSvg(); }

  // Reuse the existing colour choices, but present them as blob colours.
  const hair = $('hairChoices');
  if (hair) {
    const group = hair.closest('.choice-group');
    const heading = group?.querySelector('b');
    if (heading) heading.textContent = 'Färg på kompisen';
    const colors = [
      ['#e9b5c8','Rosa'],['#c7b5e5','Lavendel'],['#b9d8ce','Mint'],['#f0d7a8','Vanilj']
    ];
    hair.innerHTML = '<div class="blob-color-choices">'+colors.map(([c,n],i)=>
      `<button type="button" data-blob-color="${c}" aria-label="${n}" title="${n}" style="background:${c}" aria-pressed="${i===0}"></button>`
    ).join('')+'</div>';
    hair.addEventListener('click', e => {
      const b=e.target.closest('[data-blob-color]'); if(!b)return;
      const svg=blobSvg(b.dataset.blobColor);
      if(avatar) avatar.innerHTML=svg;
      if(mini) mini.innerHTML=blobSvg(b.dataset.blobColor);
      hair.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    });
  }
  const dress = $('dressChoices')?.closest('.choice-group');
  if (dress) dress.classList.add('tracker-hidden');
  const accessory = $('accessoryChoices')?.closest('.choice-group');
  if (accessory) accessory.classList.add('tracker-hidden');

  // Glass-based water controls; internal storage remains in ml for compatibility.
  const waterCard = $('waterTotal')?.closest('.card');
  const amount = $('waterAmount'), goal = $('waterGoal'), add = $('addWater');
  if (waterCard && amount && add && !waterCard.querySelector('.blob-water-actions')) {
    amount.closest('label')?.classList.add('tracker-hidden');
    goal?.closest('label')?.classList.add('tracker-hidden');
    if (goal) goal.value = '';
    add.classList.add('tracker-hidden');
    const total = $('waterTotal');
    total.classList.add('glass-total');
    total.textContent = '0 glas';
    const actions = document.createElement('div');
    actions.className='blob-water-actions';
    actions.innerHTML='<button type="button" data-glasses="1">＋ 1 glas</button><button type="button" data-glasses="2">＋ 2 glas</button>';
    total.after(actions);
    actions.addEventListener('click',e=>{
      const b=e.target.closest('[data-glasses]'); if(!b)return;
      amount.value=String(Number(b.dataset.glasses)*250);
      add.click();
    });
    const observer = new MutationObserver(()=>{
      const ml=Number((total.textContent||'').replace(/[^\d]/g,''))||0;
      const display=`${Math.floor(ml/250)} glas`;
      if(total.textContent!==display) total.textContent=display;
    });
    observer.observe(total,{childList:true,characterData:true,subtree:true});
    const progress=$('waterProgress'); if(progress) progress.textContent='Ett glas räknas som ungefär 250 ml.';
  }

  // Show/hide the built-in trackers without deleting their history.
  const cards=[...document.querySelectorAll('#trackers > .card')];
  const builtIn={};
  cards.forEach(card=>{
    const key=card.querySelector('h2')?.textContent.trim().toLowerCase();
    if(key==='vatten')builtIn.water=card;
    if(key==='sömn')builtIn.sleep=card;
    if(key==='humör')builtIn.mood=card;
  });
  const visibilityKey='my2027planner-tracker-visibility-v3';
  const defaults={water:true,sleep:true,mood:true};
  let visibility={...defaults};
  try{visibility={...defaults,...JSON.parse(localStorage.getItem(visibilityKey)||'{}')}}catch{}
  const manager=document.createElement('div');
  manager.className='card tracker-manager';
  manager.innerHTML='<p class="eyebrow">DU BESTÄMMER</p><h2>Visa eller dölj trackers</h2><p class="muted">Dina tidigare registreringar finns kvar även när du döljer en tracker.</p><div class="tracker-toggles"></div>';
  const custom=cards.find(c=>c.querySelector('#customTrackers'));
  if(custom)custom.after(manager);
  const toggles=manager.querySelector('.tracker-toggles');
  const labels={water:'💧 Vatten',sleep:'🌙 Sömn',mood:'🌸 Humör'};
  function render(){
    Object.entries(builtIn).forEach(([k,card])=>card.classList.toggle('tracker-hidden',!visibility[k]));
    toggles.innerHTML=Object.entries(labels).map(([k,label])=>`<label class="tracker-toggle">${label}<input type="checkbox" data-key="${k}" ${visibility[k]?'checked':''}></label>`).join('');
  }
  toggles.addEventListener('change',e=>{
    const k=e.target.dataset.key;if(!k)return;
    visibility[k]=e.target.checked;
    localStorage.setItem(visibilityKey,JSON.stringify(visibility));render();
  });
  render();
  document.querySelector('.hero')?.classList.add('storybook-hero');
})();
