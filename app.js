(()=>{
const $=id=>document.getElementById(id);
const KEY='lunora-v2';
const blank=()=>({tasks:[],habits:[],goals:[],books:[],events:[],stars:0});
let data;try{data={...blank(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{data=blank()}
data.events=data.events||[];
data.water=data.water||{goal:6,days:{}};
// Migrate entries from the earlier simple Lunora version.
data.habits=(data.habits||[]).map(h=>typeof h==='string'?{id:crypto.randomUUID(),title:h,checks:{}}:{...h,checks:h.checks||{}});
data.goals=(data.goals||[]).map(g=>typeof g==='string'?{id:crypto.randomUUID(),title:g.split(' – ')[0]||g,steps:g.includes(' – ')?[{id:crypto.randomUUID(),title:g.split(' – ').slice(1).join(' – '),done:false}]:[]}:{...g,steps:g.steps||[]});
data.books=(data.books||[]).map(b=>typeof b==='string'?{title:b,author:'',status:'Vill läsa'}:b);
data.tasks=(data.tasks||[]).map(t=>({...t,duration:t.duration||60}));
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
const today=()=>dateKey(new Date());
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x};
const fmt=s=>parse(s).toLocaleDateString('sv-SE',{day:'numeric',month:'long'});
const weekNames=['sön','mån','tis','ons','tors','fre','lör'];
let selected=today(), view='month', cursor=parse(today());
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2100)}
function stars(n=1){data.stars+=n;save();toast(`+${n} stjärna${n>1?'r':''} ✦`)}
function go(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('nav [data-page]').forEach(b=>b.classList.toggle('active-nav',b.dataset.page===id));render();window.scrollTo(0,0)}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
function eventOccurs(e,day){if(e.repeat==='weekly')return parse(day).getDay()===Number(e.day);return e.date===day}
function mins(t){let [h,m]=t.split(':').map(Number);return h*60+m}
function time(m){return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`}
function entries(day){let out=[];data.events.filter(e=>eventOccurs(e,day)).forEach(e=>out.push({start:e.start,end:e.end,title:e.title,type:e.type,kind:'event',id:e.id}));data.tasks.filter(t=>t.date===day).forEach(t=>out.push({start:t.start||'',end:t.end||'',title:t.title,kind:'task',done:t.done,id:t.id}));return out.sort((a,b)=>(a.start||'99:99').localeCompare(b.start||'99:99'))}
function renderAgenda(day,target){let arr=entries(day);$(target).innerHTML=arr.length?`<div class="day-list">${arr.map(x=>`<div class="day-row"><time>${x.start||'Flex'}${x.end?`<br>– ${x.end}`:''}</time><div class="event-chip ${x.kind==='task'?'task':''} ${x.done?'done':''}">${esc(x.title)}${x.kind==='task'?`<small>Uppgift ${x.done?'· klar':''}</small>`:`<small>${x.type==='school'?'Skola':x.type==='activity'?'Aktivitet':'Annat'}</small>`}</div></div>`).join('')}</div>`:'<div class="agenda-empty">Inget inlagt ännu. Här finns plats för annat också.</div>'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderCalendar(){
 $('periodTitle').textContent=view==='month'?cursor.toLocaleDateString('sv-SE',{month:'long',year:'numeric'}):view==='week'?`Vecka ${isoWeek(cursor)} · ${fmt(dateKey(startWeek(cursor)))}–${fmt(dateKey(addDays(startWeek(cursor),6)))}`:fmt(selected);
 const grid=$('calendarGrid');let html='';
 if(view==='month'){
  html='<div class="month-grid">'+['mån','tis','ons','tors','fre','lör','sön'].map(x=>`<div class="weekday">${x}</div>`).join('');
  let first=new Date(cursor.getFullYear(),cursor.getMonth(),1),offset=(first.getDay()+6)%7,start=addDays(first,-offset),count=42;
  for(let i=0;i<count;i++){let d=addDays(start,i),k=dateKey(d),has=entries(k).length;html+=`<button class="cal-cell ${d.getMonth()!==cursor.getMonth()?'muted-day':''} ${k===selected?'selected':''} ${k===today()?'today':''}" data-date="${k}">${d.getDate()}${has?'<br><span class="dot"></span>':''}</button>`}
  html+='</div>';
 }else if(view==='week'){
  let start=startWeek(parse(selected));html='<div class="month-grid">'+Array.from({length:7},(_,i)=>{let d=addDays(start,i),k=dateKey(d);return `<button class="cal-cell ${k===selected?'selected':''} ${k===today()?'today':''}" data-date="${k}"><b>${weekNames[d.getDay()]}</b><br>${d.getDate()}${entries(k).length?'<br><span class="dot"></span>':''}</button>`}).join('')+'</div>';
 }else{
  html=`<div class="day-list">${entries(selected).map(x=>`<div class="day-row"><time>${x.start||'Flex'}${x.end?`<br>–${x.end}`:''}</time><div class="event-chip ${x.kind==='task'?'task':''}">${esc(x.title)}</div></div>`).join('')||'<p class="agenda-empty">Inget inlagt den här dagen.</p>'}</div>`;
 }
 grid.innerHTML=html;grid.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{selected=b.dataset.date;cursor=parse(selected);renderCalendar();renderAgenda(selected,'dayAgenda');$('selectedDateTitle').textContent=fmt(selected)});
 $('selectedDateTitle').textContent=fmt(selected);renderAgenda(selected,'dayAgenda');
}
function startWeek(d){let x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function isoWeek(d){let x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));x.setUTCDate(x.getUTCDate()+4-(x.getUTCDay()||7));let y=new Date(Date.UTC(x.getUTCFullYear(),0,1));return Math.ceil((((x-y)/86400000)+1)/7)}
$('prevPeriod').onclick=()=>{if(view==='month')cursor=new Date(cursor.getFullYear(),cursor.getMonth()-1,1);else{selected=dateKey(addDays(parse(selected),view==='week'?-7:-1));cursor=parse(selected)}renderCalendar()};
$('nextPeriod').onclick=()=>{if(view==='month')cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);else{selected=dateKey(addDays(parse(selected),view==='week'?7:1));cursor=parse(selected)}renderCalendar()};
$('todayBtn').onclick=()=>{selected=today();cursor=parse(selected);renderCalendar()};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('selected',x===b));renderCalendar()});
$('taskDate').value=today();
$('taskForm').onsubmit=e=>{e.preventDefault();data.tasks.push({id:crypto.randomUUID(),title:$('taskTitle').value.trim(),date:$('taskDate').value,duration:Number($('taskDuration').value),deadline:$('taskDeadline').value||'',done:false});$('taskTitle').value='';$('taskDeadline').value='';save();render();toast('Uppgiften är tillagd ✦')};
$('eventRepeat').onchange=()=>{$('eventDate').disabled=$('eventRepeat').value==='weekly';$('eventDay').disabled=$('eventRepeat').value==='once'};
$('eventRepeat').onchange();
$('eventForm').onsubmit=e=>{e.preventDefault();let start=$('eventStart').value,end=$('eventEnd').value;if(mins(end)<=mins(start)){toast('Sluttiden måste vara efter starttiden');return}if($('eventRepeat').value==='once'&&!$('eventDate').value){toast('Välj ett datum');return}data.events.push({id:crypto.randomUUID(),title:$('eventTitle').value.trim(),type:$('eventType').value,repeat:$('eventRepeat').value,day:$('eventDay').value,date:$('eventDate').value,start,end});save();$('eventTitle').value='';render();toast('Schemat är sparat ✦')};
function renderEvents(){$('eventList').innerHTML=data.events.length?data.events.map(e=>`<div class="event-line"><div><b>${esc(e.title)}</b><small>${e.repeat==='weekly'?['sön','mån','tis','ons','tors','fre','lör'][Number(e.day)]+' · varje vecka':fmt(e.date)} · ${e.start}–${e.end}</small></div><span class="tag">${e.type==='school'?'Skola':e.type==='activity'?'Aktivitet':'Annat'}</span><button class="tiny-btn" data-delete-event="${e.id}">×</button></div>`).join(''):'<p class="muted">Du har inte lagt in skola eller aktiviteter ännu.</p>';$('eventList').querySelectorAll('[data-delete-event]').forEach(b=>b.onclick=()=>{data.events=data.events.filter(e=>e.id!==b.dataset.deleteEvent);save();render()})}
$('autoPlan').onclick=()=>{let start=mins($('planStart').value),end=mins($('planEnd').value);if(end<=start){$('planMessage').textContent='Sluttiden behöver vara senare än starttiden.';return}let planned=0;let tasks=data.tasks.filter(t=>!t.done&&!t.start).sort((a,b)=>(a.deadline||a.date).localeCompare(b.deadline||b.date));for(let t of tasks){let day=t.date,dayEntries=entries(day).filter(x=>x.start&&x.end).map(x=>[mins(x.start),mins(x.end)]).sort((a,b)=>a[0]-b[0]);let cursor=start,slot=null;for(let [a,b] of [...dayEntries,[end,end]].sort((a,b)=>a[0]-b[0])){if(a-cursor>=t.duration){slot=[cursor,cursor+t.duration];break}cursor=Math.max(cursor,b)}if(!slot&&end-cursor>=t.duration)slot=[cursor,cursor+t.duration];if(slot&&slot[1]<=end){t.start=time(slot[0]);t.end=time(slot[1]);planned++}}save();render();$('planMessage').textContent=planned?`Jag la in tider för ${planned} uppgift${planned===1?'':'er'}. Du kan ändra dem genom att ta bort och lägga till uppgiften igen.`:'Jag hittade ingen ledig lucka för uppgifterna på deras valda datum. Prova ett annat tidsintervall eller datum.'};
$('habitForm').onsubmit=e=>{e.preventDefault();data.habits.push({id:crypto.randomUUID(),title:$('habitTitle').value.trim(),checks:{}});$('habitTitle').value='';save();render();toast('Ny vana tillagd ✦')};
function renderHabits(){$('habitList').innerHTML=data.habits.length?data.habits.map(h=>`<article class="habit-card"><input type="checkbox" data-habit="${h.id}" ${h.checks?.[today()]?'checked':''}><span><b>${esc(h.title)}</b><small style="display:block">${Object.values(h.checks||{}).filter(Boolean).length} dagar avklarade totalt</small></span><button class="tiny-btn" data-remove-habit="${h.id}">×</button></article>`).join(''):'<p class="muted">Lägg till en vana som du vill öva på.</p>';$('habitList').querySelectorAll('[data-habit]').forEach(c=>c.onchange=()=>{let h=data.habits.find(x=>x.id===c.dataset.habit);h.checks=h.checks||{};h.checks[today()]=c.checked;if(c.checked)stars(1);else save();render()});$('habitList').querySelectorAll('[data-remove-habit]').forEach(b=>b.onclick=()=>{data.habits=data.habits.filter(h=>h.id!==b.dataset.removeHabit);save();render()})}
$('goalForm').onsubmit=e=>{e.preventDefault();let steps=$('goalStep').value.trim();data.goals.push({id:crypto.randomUUID(),title:$('goalTitle').value.trim(),steps:steps?[{id:crypto.randomUUID(),title:steps,done:false}]:[]});$('goalTitle').value='';$('goalStep').value='';save();render();toast('Målet är skapat ✦')};
function renderGoals(){$('goalList').innerHTML=data.goals.length?data.goals.map(g=>`<article class="goal-card"><div class="goal-top"><span>${esc(g.title)}</span><button class="tiny-btn" data-remove-goal="${g.id}">×</button></div>${(g.steps||[]).map(s=>`<label class="step-line"><input type="checkbox" data-goal="${g.id}" data-step="${s.id}" ${s.done?'checked':''}><span>${esc(s.title)}</span></label>`).join('')}<form class="add-step" data-add-step="${g.id}"><input name="step" required placeholder="Lägg till ett delsteg"><button class="soft">+</button></form></article>`).join(''):'<p class="muted">Dina mål och delsteg kommer att visas här.</p>';$('goalList').querySelectorAll('[data-goal]').forEach(c=>c.onchange=()=>{let g=data.goals.find(x=>x.id===c.dataset.goal),s=g.steps.find(x=>x.id===c.dataset.step);s.done=c.checked;if(c.checked)stars(2);else save();render()});$('goalList').querySelectorAll('[data-add-step]').forEach(f=>f.onsubmit=e=>{e.preventDefault();let g=data.goals.find(x=>x.id===f.dataset.addStep);g.steps.push({id:crypto.randomUUID(),title:f.elements.step.value.trim(),done:false});save();render()});$('goalList').querySelectorAll('[data-remove-goal]').forEach(b=>b.onclick=()=>{data.goals=data.goals.filter(g=>g.id!==b.dataset.removeGoal);save();render()})}
$('bookForm').onsubmit=e=>{e.preventDefault();data.books.push({title:$('bookTitle').value.trim(),author:$('bookAuthor').value.trim(),status:$('bookStatus').value});$('bookTitle').value='';$('bookAuthor').value='';save();render();toast('Boken är tillagd ✦')};
function renderBooks(){$('shelf').innerHTML=data.books.map(b=>`<div class="book" title="${esc(b.author)}">${esc(b.title)}<small>${esc(b.status)}</small></div>`).join('')||'<p class="muted">Din bokhylla är tom än så länge.</p>'}
function renderHome(){let d=today();$('todayLabel').textContent=fmt(d);renderAgenda(d,'homeAgenda');let tasks=data.tasks.filter(t=>t.date===d);$('homeTasks').innerHTML=tasks.length?tasks.map(t=>`<label class="task-line"><input type="checkbox" data-home-task="${t.id}" ${t.done?'checked':''}><span>${esc(t.title)} ${t.start?`<small>${t.start}–${t.end}</small>`:''}</span></label>`).join(''):'<p class="muted">Inga uppgifter för idag.</p>';$('homeTasks').querySelectorAll('[data-home-task]').forEach(c=>c.onchange=()=>{let t=data.tasks.find(x=>x.id===c.dataset.homeTask);t.done=c.checked;if(c.checked)stars(3);else save();render()});$('doneToday').textContent=data.tasks.filter(t=>t.date===d&&t.done).length;$('habitsToday').textContent=data.habits.filter(h=>h.checks?.[d]).length}
function renderProgress(){$('progressStars').textContent=data.stars;$('totalDone').textContent=data.tasks.filter(t=>t.done).length;let start=startWeek(new Date()),vals=Array.from({length:7},(_,i)=>{let k=dateKey(addDays(start,i));return data.tasks.filter(t=>t.date===k&&t.done).length});let max=Math.max(1,...vals);$('weeklyStats').innerHTML=vals.map((v,i)=>`<div class="bar-col"><div class="bar" style="--h:${Math.max(4,v/max*65)}px"></div>${weekNames[(i+1)%7]}<br>${v}</div>`).join('')}

function waterToday(){data.water.days=data.water.days||{};return Number(data.water.days[today()]||0)}
function renderWater(){
 const count=waterToday(),goal=Number(data.water.goal||6);
 $('waterCount').textContent=count;$('waterGoalLabel').textContent=`av ${goal} glas`;
 $('waterGoal').value=String(goal);
 $('waterGlasses').innerHTML=Array.from({length:goal},(_,i)=>`<span class="glass-icon ${i<count?'filled':''}">🥛</span>`).join('');
 $('waterProgress').textContent=count>=goal?'Du har nått ditt mål för idag! Fint jobbat. ✦':`${Math.max(0,goal-count)} glas kvar till dagens mål.`;
}
$('addGlass').onclick=()=>{data.water.days[today()]=waterToday()+1;save();renderWater();toast('Ett glas till! 💧')};
$('removeGlass').onclick=()=>{data.water.days[today()]=Math.max(0,waterToday()-1);save();renderWater()};
$('waterGoal').onchange=()=>{data.water.goal=Number($('waterGoal').value);save();renderWater()};

function render(){ $('stars').textContent=data.stars;renderHome();renderCalendar();renderEvents();renderHabits();renderWater();renderGoals();renderBooks();renderProgress();save()}
render();
})();