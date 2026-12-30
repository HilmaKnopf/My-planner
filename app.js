(() => {
  const $ = id => document.getElementById(id);
  const STORE = 'lunora-data-v1';
  const todayKey = () => dateKey(new Date());
  const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const fromKey = s => { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); };
  const safe = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const weekDays = ['Mån','Tis','Ons','Tor','Fre','Lör','Sön'];
  let state = load();
  let selected = fromKey(todayKey()), cursor = new Date(selected), view = 'week';

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE));
      return raw || {events:[],tasks:[],goals:[],habits:[],books:[],water:{date:todayKey(),count:0,goal:6}};
    } catch { return {events:[],tasks:[],goals:[],habits:[],books:[],water:{date:todayKey(),count:0,goal:6}}; }
  }
  function save() { localStorage.setItem(STORE, JSON.stringify(state)); }
  function resetWaterIfNeeded() { if(state.water.date!==todayKey()) state.water={...state.water,date:todayKey(),count:0}; }
  function eventOccurs(e,d) { return e.date===dateKey(d) || (e.repeat==='weekly' && d>=fromKey(e.date) && e.days.includes((d.getDay()+6)%7)); }
  function eventsFor(d) { return state.events.filter(e=>eventOccurs(e,d)).sort((a,b)=>a.time.localeCompare(b.time)); }
  function setPage(name) {
    document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
    document.querySelectorAll('.page').forEach(p=>p.classList.toggle('hidden',p.id!==`page-${name}`));
    render();
  }
  document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.tab)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.go)));
  $('today-label').textContent = new Date().toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
  $('event-date').value=todayKey(); $('task-date').value=todayKey();

  $('view-week').onclick=()=>{view='week';$('view-week').classList.add('selected');$('view-month').classList.remove('selected');renderCalendar();};
  $('view-month').onclick=()=>{view='month';$('view-month').classList.add('selected');$('view-week').classList.remove('selected');renderCalendar();};
  $('calendar-prev').onclick=()=>{if(view==='week')cursor.setDate(cursor.getDate()-7);else cursor.setMonth(cursor.getMonth()-1);renderCalendar();};
  $('calendar-next').onclick=()=>{if(view==='week')cursor.setDate(cursor.getDate()+7);else cursor.setMonth(cursor.getMonth()+1);renderCalendar();};
  $('event-repeat').onchange=()=> $('repeat-days').classList.toggle('hidden',$('event-repeat').value!=='weekly');
  $('weekday-checks').innerHTML=weekDays.map((d,i)=>`<label><input type="checkbox" value="${i}">${d}</label>`).join('');

  function selectDay(d) { selected=new Date(d); $('event-date').value=dateKey(selected); renderCalendar(); }
  function makeDayCell(d) {
    const key=dateKey(d), count=eventsFor(d).length+state.tasks.filter(t=>t.date===key).length;
    return `<button type="button" class="day-cell ${key===dateKey(selected)?'selected':''} ${key===todayKey()?'today':''}" data-date="${key}"><strong>${d.getDate()}</strong><span class="day-dots">${Array.from({length:Math.min(count,4)},()=>'<i></i>').join('')}</span></button>`;
  }
  function weekNo(d) { const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));x.setUTCDate(x.getUTCDate()+4-(x.getUTCDay()||7));return Math.ceil((((x-new Date(Date.UTC(x.getUTCFullYear(),0,1)))/86400000)+1)/7); }
  function renderCalendar() {
    $('calendar-period').textContent=view==='week'?`Vecka ${weekNo(cursor)} · ${cursor.toLocaleDateString('sv-SE',{day:'numeric',month:'short'})}`:cursor.toLocaleDateString('sv-SE',{month:'long',year:'numeric'});
    let html='';
    if(view==='week') {
      const start=new Date(cursor); start.setDate(start.getDate()-((start.getDay()+6)%7));
      html='<div class="week-grid">'+weekDays.map(d=>`<div class="weekday">${d}</div>`).join('');
      for(let i=0;i<7;i++){const d=new Date(start);d.setDate(start.getDate()+i);html+=makeDayCell(d);} html+='</div>';
    } else {
      const first=new Date(cursor.getFullYear(),cursor.getMonth(),1),offset=(first.getDay()+6)%7,days=new Date(cursor.getFullYear(),cursor.getMonth()+1,0).getDate();
      html='<div class="month-grid">'+weekDays.map(d=>`<div class="weekday">${d}</div>`).join('')+`<div style="grid-column:span ${offset}"></div>`;
      for(let n=1;n<=days;n++) html+=makeDayCell(new Date(cursor.getFullYear(),cursor.getMonth(),n));
      html+='</div>';
    }
    $('calendar-grid').innerHTML=html;
    $('calendar-grid').querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>selectDay(fromKey(b.dataset.date)));
    $('selected-date-title').textContent=selected.toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
    $('chosen-date-label').textContent='Du lägger till något den '+selected.toLocaleDateString('sv-SE',{day:'numeric',month:'long',year:'numeric'});
    const ev=eventsFor(selected), tasks=state.tasks.filter(t=>t.date===dateKey(selected));
    const content=[...ev.map(e=>`<div class="event-item"><div><strong>${safe(e.name)}</strong><small>${e.time} · ${safe(e.type)} · ${e.duration} min${e.repeat==='weekly'?' · varje vecka':''}</small></div><button class="remove" data-remove-event="${e.id}" aria-label="Ta bort">×</button></div>`),
      ...tasks.map(t=>`<div class="event-item"><div><strong>${safe(t.name)}</strong><small>Uppgift${t.done?' · klar':''}</small></div></div>`)];
    $('selected-events').innerHTML=content.join('')||'<div class="empty-state">Inget planerat den här dagen.</div>';
    $('selected-events').querySelectorAll('[data-remove-event]').forEach(b=>b.onclick=()=>{state.events=state.events.filter(e=>e.id!==b.dataset.removeEvent);save();render();});
  }

  $('event-form').onsubmit=e=>{
    e.preventDefault(); const name=$('event-name').value.trim(),date=$('event-date').value;
    const days=[...$('weekday-checks').querySelectorAll('input:checked')].map(x=>Number(x.value));
    if($('event-repeat').value==='weekly'&&!days.length){alert('Välj minst en veckodag.');return;}
    state.events.push({id:crypto.randomUUID(),name,date,time:$('event-time').value,duration:Number($('event-duration').value),type:$('event-type').value,repeat:$('event-repeat').value,days});
    selected=fromKey(date);cursor=new Date(selected);$('event-name').value='';$('event-repeat').value='once';$('repeat-days').classList.add('hidden');$('weekday-checks').querySelectorAll('input').forEach(x=>x.checked=false);save();render();
  };
  $('task-form').onsubmit=e=>{e.preventDefault();state.tasks.push({id:crypto.randomUUID(),name:$('task-name').value.trim(),date:$('task-date').value,duration:Number($('task-duration').value),done:false,created:todayKey()});$('task-name').value='';save();render();};
  $('goal-form').onsubmit=e=>{e.preventDefault();state.goals.push({id:crypto.randomUUID(),name:$('goal-name').value.trim(),steps:$('goal-steps').value.split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name,done:false}))});$('goal-name').value='';$('goal-steps').value='';save();render();};
  $('habit-form').onsubmit=e=>{e.preventDefault();state.habits.push({id:crypto.randomUUID(),name:$('habit-name').value.trim(),done:false});$('habit-name').value='';save();render();};
  $('book-form').onsubmit=e=>{e.preventDefault();state.books.push({id:crypto.randomUUID(),name:$('book-name').value.trim(),status:$('book-status').value});$('book-name').value='';save();render();};
  $('water-add').onclick=()=>{resetWaterIfNeeded();state.water.count++;save();render();};
  $('water-undo').onclick=()=>{resetWaterIfNeeded();state.water.count=Math.max(0,state.water.count-1);save();render();};
  $('water-save').onclick=()=>{state.water.goal=Math.max(1,Math.min(20,Number($('water-goal').value)||6));save();render();};

  function renderTasks() {
    $('task-list').innerHTML=state.tasks.length?state.tasks.map(t=>`<div class="list-item"><div><label class="step-row"><input class="check-input" type="checkbox" data-task="${t.id}" ${t.done?'checked':''}><span style="${t.done?'text-decoration:line-through;opacity:.6':''}">${safe(t.name)}</span></label><small>${t.date} · ${t.duration} min</small></div><button class="remove" data-delete-task="${t.id}">×</button></div>`).join(''):'<div class="empty-state">Inga uppgifter ännu. Lägg till en liten sak att börja med.</div>';
    $('task-list').querySelectorAll('[data-task]').forEach(x=>x.onchange=()=>{const t=state.tasks.find(t=>t.id===x.dataset.task);t.done=x.checked;save();render();});
    $('task-list').querySelectorAll('[data-delete-task]').forEach(x=>x.onclick=()=>{state.tasks=state.tasks.filter(t=>t.id!==x.dataset.deleteTask);save();render();});
  }
  function renderGoals() {
    $('goal-list').innerHTML=state.goals.map(g=>`<article class="card goal-card"><h3>${safe(g.name)}</h3>${g.steps.map((s,i)=>`<label class="step-row"><input class="check-input" type="checkbox" data-step="${g.id}:${i}" ${s.done?'checked':''}>${safe(s.name)}</label>`).join('')||'<p class="muted">Inga delsteg tillagda.</p>'}</article>`).join('');
    $('goal-list').querySelectorAll('[data-step]').forEach(x=>x.onchange=()=>{const [id,i]=x.dataset.step.split(':');state.goals.find(g=>g.id===id).steps[Number(i)].done=x.checked;save();render();});
    $('habit-list').innerHTML=state.habits.map(h=>`<label class="habit-row"><input class="check-input" type="checkbox" data-habit="${h.id}" ${h.done?'checked':''}>${safe(h.name)}</label>`).join('')||'<p class="muted">Lägg till en vana att följa.</p>';
    $('habit-list').querySelectorAll('[data-habit]').forEach(x=>x.onchange=()=>{state.habits.find(h=>h.id===x.dataset.habit).done=x.checked;save();render();});
  }
  function renderBooks() {
    $('book-list').innerHTML=state.books.length?state.books.map((b,i)=>`<div class="book-card"><div class="book-spine">▤</div><strong>${safe(b.name)}</strong><small>${safe(b.status)}</small><button class="remove" data-book="${b.id}">Ta bort</button></div>`).join(''):'Lägg till böcker du vill läsa eller redan har läst.';
    $('book-list').querySelectorAll('[data-book]').forEach(x=>x.onclick=()=>{state.books=state.books.filter(b=>b.id!==x.dataset.book);save();render();});
  }
  function renderHome() {
    $('home-events').innerHTML=eventsFor(new Date()).map(e=>`<div class="event-item"><div><strong>${safe(e.name)}</strong><small>${e.time} · ${safe(e.type)}</small></div></div>`).join('')||'<div class="empty-state">Inget inlagt för idag. Det finns plats för vila också.</div>';
    $('water-count').textContent=state.water.count;$('water-goal-label').textContent=`/ ${state.water.goal} glas`;$('water-goal').value=state.water.goal;
    const pct=Math.min(100,state.water.count/state.water.goal*100);$('water-progress').style.width=pct+'%';
  }
  function renderProgress() {
    $('stat-done').textContent=state.tasks.filter(t=>t.done).length;$('stat-habits').textContent=state.habits.length;$('stat-books').textContent=state.books.length;$('stat-events').textContent=state.events.length;
    $('stat-water').textContent=state.water.count;$('stat-water-progress').style.width=Math.min(100,state.water.count/state.water.goal*100)+'%';
    const start=new Date();start.setDate(start.getDate()-((start.getDay()+6)%7));let bars='';
    for(let i=0;i<7;i++){const d=new Date(start);d.setDate(start.getDate()+i);const count=state.tasks.filter(t=>t.done&&t.date===dateKey(d)).length;bars+=`<div class="bar-col"><div class="bar" style="height:${Math.max(3,Math.min(100,count*24))}%"></div><small>${weekDays[i]}</small></div>`;}
    $('weekly-chart').innerHTML=bars;
    $('goal-progress').innerHTML=state.goals.map(g=>{const done=g.steps.filter(s=>s.done).length;const total=g.steps.length;return `<div><strong>${safe(g.name)}</strong><p class="muted">${done}/${total} steg klara</p><div class="progress-track"><span style="width:${total?done/total*100:0}%"></span></div></div>`}).join('')||'<div class="empty-state">Skapa ett mål för att följa dina steg.</div>';
  }
  function render() { resetWaterIfNeeded();renderHome();renderCalendar();renderTasks();renderGoals();renderBooks();renderProgress();save(); }
  render();
})();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {})); }
