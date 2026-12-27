const $ = id => document.getElementById(id);
const KEY = 'my2027planner-v1';
let data = {};
try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { data = {}; }
data.activities ||= []; data.water ||= []; data.sleep ||= []; data.moods ||= [];
data.diary ||= {}; data.exams ||= []; data.trackers ||= []; data.tasks ||= [];
data.projects ||= []; data.goals ||= [];
data.settings ||= {theme:'rose',bg:'plain',font:'soft',widgets:{tasks:true,quick:true,recent:true,upcoming:true}};
data.figure ||= {hair:'brown',dress:'rose',accessory:'bow'};
data.trackers = data.trackers.map((t,i)=>typeof t==='string'?{id:'legacy-'+i,name:t,visible:true,history:[]}:({...t,visible:t.visible!==false,history:t.history||[]}));
const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const rates = {'Plugg':3,'Stickning / virkning':2,'Träning':3,'Läsning':2,'Vara ute':2,'Kreativt':2,'Egen aktivitet':2};
const thresholds=[0,100,250,450,700,1000,1350,1750,2200,2700];
function save(){localStorage.setItem(KEY,JSON.stringify(data));renderAll();}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function xpTotal(){return data.activities.reduce((s,a)=>s+(Number(a.xp)||0),0);}
function levelInfo(x){let n=thresholds.findIndex((v,i)=>i===thresholds.length-1||x<thresholds[i+1]);if(n<0)n=thresholds.length-1;let start=thresholds[n],end=thresholds[n+1]||start+600;return {n:n+1,start,end,progress:Math.min(100,(x-start)/(end-start)*100)};}
function applySettings(){
 document.documentElement.dataset.theme=data.settings.theme||'rose';document.documentElement.dataset.bg=data.settings.bg||'plain';document.documentElement.dataset.font=data.settings.font||'soft';
 document.querySelectorAll('.theme-choice').forEach(b=>b.classList.toggle('selected',b.dataset.theme===data.settings.theme));
 document.querySelectorAll('[data-bg]').forEach(b=>b.classList.toggle('selected',b.dataset.bg===data.settings.bg));
 document.querySelectorAll('[data-font]').forEach(b=>b.classList.toggle('selected',b.dataset.font===data.settings.font));
 Object.entries(data.settings.widgets||{}).forEach(([k,v])=>{const el=$(k+'Widget');if(el)el.classList.toggle('hidden',!v);});
}
function renderHome(){
 const x=xpTotal(),l=levelInfo(x);$('level').textContent='Nivå '+l.n;$('xpbar').style.width=l.progress+'%';$('xptext').textContent=`${x} XP · ${Math.max(0,l.end-x)} XP till nästa nivå`;
 $('totalXp').textContent=x;$('totalEntries').textContent=data.activities.length;
 const acts=data.activities.filter(a=>a.date===today());$('todayMinutes').textContent=acts.reduce((s,a)=>s+Number(a.minutes),0)+' min';$('entryCount').textContent=acts.length+' poster';
 $('recentActivities').innerHTML=acts.length?acts.slice().reverse().map(a=>`<div class="entry"><div><b>${esc(a.name)}</b><small>${a.minutes} min · ${esc(a.note||'Ingen anteckning')}</small></div><div><b>+${a.xp} XP</b><button onclick="deleteActivity('${a.id}')">Ta bort</button></div></div>`).join(''):'<div class="empty">Inget registrerat ännu. Lägg till något när du vill!</div>';
 const tasks=data.tasks.filter(t=>t.date===today());$('todayTasks').innerHTML=tasks.length?tasks.slice(0,3).map(t=>`<div class="task-row"><label><input type="checkbox" ${t.done?'checked':''} onchange="toggleTask('${t.id}')"><span class="${t.done?'done':''}">${esc(t.text)}</span></label><button class="icon-btn" onclick="deleteTask('${t.id}')">×</button></div>`).join(''):'<p class="muted">Inget måste stå här. Lägg till en uppgift om du vill.</p>';
 const future=data.exams.filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);$('upcoming').innerHTML=future.length?future.map(e=>`<div class="entry"><b>${esc(e.subject)}</b><span>${e.date}</span></div>`).join(''):'<p class="muted">Inga kommande prov inlagda.</p>';
 renderFigure();
}
window.deleteActivity=id=>{data.activities=data.activities.filter(a=>a.id!==id);save();};
window.toggleTask=id=>{let t=data.tasks.find(x=>x.id===id);if(t)t.done=!t.done;save();};
window.deleteTask=id=>{data.tasks=data.tasks.filter(x=>x.id!==id);save();};
$('taskDate').value=today();$('taskDate').min='2020-01-01';
$('addTask').onclick=()=>{let text=$('taskText').value.trim();if(!text)return;data.tasks.push({id:crypto.randomUUID(),text,date:$('taskDate').value||today(),done:false});$('taskText').value='';save();};
$('activity').onchange=()=>{$('customWrap').classList.toggle('hidden',$('activity').value!=='Egen aktivitet');preview();};
function preview(){let m=Math.max(0,Number($('minutes').value)||0);$('xpPreview').textContent=`Du får ${m*(rates[$('activity').value]||2)} XP`;}
$('minutes').oninput=preview;
$('saveActivity').onclick=()=>{let m=Number($('minutes').value),kind=$('activity').value,name=kind==='Egen aktivitet'?$('customActivity').value.trim():kind;if(!m||m<1||!name)return alert('Fyll i aktivitet och antal minuter.');data.activities.push({id:crypto.randomUUID(),date:today(),name,minutes:m,xp:m*(rates[kind]||2),note:$('activityNote').value.trim()});$('minutes').value='';$('activityNote').value='';$('customActivity').value='';preview();save();};

// Multi-year calendar
let viewDate=new Date();viewDate.setDate(1);let selected=today();
function renderCalendar(){
 const y=viewDate.getFullYear(),m=viewDate.getMonth();$('monthTitle').textContent=viewDate.toLocaleDateString('sv-SE',{month:'long',year:'numeric'});
 $('yearSelect').innerHTML=Array.from({length:31},(_,i)=>2020+i).map(v=>`<option value="${v}" ${v===y?'selected':''}>${v}</option>`).join('');
 const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();let html=['Mån','Tis','Ons','Tor','Fre','Lör','Sön'].map(x=>`<div class="weekday">${x}</div>`).join('');
 for(let i=0;i<first;i++)html+='<span></span>';
 for(let day=1;day<=days;day++){let date=`${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,has=data.activities.some(a=>a.date===date),busy=data.tasks.some(t=>t.date===date)||data.exams.some(e=>e.date===date);html+=`<button class="${selected===date?'chosen':''} ${has?'has-entry':''} ${busy?'has-task':''}" onclick="selectDate('${date}')">${day}</button>`;}
 $('calendarGrid').innerHTML=html;renderSelected();
}
window.selectDate=date=>{selected=date;viewDate=new Date(date+'T12:00:00');renderCalendar();};
function renderSelected(){let acts=data.activities.filter(a=>a.date===selected),tasks=data.tasks.filter(t=>t.date===selected),exams=data.exams.filter(e=>e.date===selected);$('selectedDay').innerHTML=`<h3>${new Date(selected+'T12:00:00').toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h3>${tasks.map(t=>`<div class="entry">☐ ${esc(t.text)}</div>`).join('')}${exams.map(e=>`<div class="entry">✎ Prov: ${esc(e.subject)}</div>`).join('')}${acts.map(a=>`<div class="entry"><b>${esc(a.name)}</b><span>${a.minutes} min</span></div>`).join('')||(!tasks.length&&!exams.length?'<p class="muted">Inget planerat den här dagen.</p>':'')}`;}
$('prevMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()-1);renderCalendar();};$('nextMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()+1);renderCalendar();};$('yearSelect').onchange=()=>{viewDate.setFullYear(Number($('yearSelect').value));renderCalendar();};

// Study plans
$('addExam').onclick=()=>{let subject=$('subject').value.trim(),date=$('examDate').value,topics=$('topics').value.split('\n').map(s=>s.trim()).filter(Boolean),confidence=Number($('confidence').value);if(!subject||!date||!topics.length)return alert('Fyll i ämne, provdatum och minst ett område.');data.exams.push({id:crypto.randomUUID(),subject,date,topics,confidence,created:today()});$('subject').value='';$('examDate').value='';$('topics').value='';save();};
window.deleteExam=id=>{data.exams=data.exams.filter(e=>e.id!==id);save();};
function renderExams(){$('examList').innerHTML=data.exams.length?data.exams.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(e=>{let days=Math.max(1,Math.ceil((new Date(e.date+'T12:00:00')-new Date(today()+'T12:00:00'))/86400000)),factor=e.confidence===1?1.5:e.confidence===2?1:.7,per=Math.max(10,Math.round((e.topics.length*25*factor)/days/5)*5);return `<div class="card exam"><b>${esc(e.subject)}</b><small>Prov: ${e.date} · ${days} dagar kvar</small><p class="muted">Förslag på korta pass, som du kan anpassa efter din vecka:</p>${e.topics.map(t=>`<div class="study-session"><b>${esc(t)}</b><br>Cirka ${per} min per dag när det passar.</div>`).join('')}<button class="soft" onclick="deleteExam('${e.id}')">Ta bort plan</button></div>`;}).join(''):'<div class="card muted">Du har inga prov inlagda ännu.</div>';}

// Trackers
$('addWater').onclick=()=>{let n=Number($('waterAmount').value);if(!n||n<1)return alert('Ange mängd i ml.');data.water.push({date:today(),ml:n});$('waterAmount').value='';save();};
$('waterGoal').oninput=renderTrackers;
function renderTrackers(){let total=data.water.filter(w=>w.date===today()).reduce((s,w)=>s+w.ml,0),goal=Number($('waterGoal').value)||0;$('waterTotal').textContent=total+' ml';$('waterProgress').textContent=goal?`${Math.min(100,Math.round(total/goal*100))}% av ditt valda dagsmål`:'Du kan lägga till ett eget dagsmål om du vill.';$('customTrackers').innerHTML=data.trackers.map(t=>`<div class="tracker-entry"><b>${esc(t.name)}</b><div><button class="soft" onclick="toggleTracker('${t.id}')">${t.visible?'Dölj':'Visa'}</button><button class="icon-btn" onclick="removeTracker('${t.id}')">×</button></div></div>`).join('');}
$('saveSleep').onclick=()=>{let b=$('bedtime').value,w=$('waketime').value;if(!b||!w)return alert('Fyll i läggdags och uppvakning.');data.sleep.push({date:today(),bed:b,wake:w,quality:$('sleepQuality').value});save();$('sleepStatus').textContent='Sömnen är sparad för idag.';};
let chosenMood='';$('moods').onclick=e=>{let b=e.target.closest('button[data-mood]');if(!b)return;chosenMood=b.dataset.mood;document.querySelectorAll('.moods button').forEach(x=>x.classList.toggle('selected',x===b));};
$('saveMood').onclick=()=>{if(!chosenMood)return alert('Välj ett humör först.');data.moods.push({date:today(),mood:chosenMood,note:$('moodNote').value});save();$('moodStatus').textContent='Ditt humör är sparat.';};
$('addTracker').onclick=()=>{let name=$('customTracker').value.trim();if(!name)return;data.trackers.push({id:crypto.randomUUID(),name,visible:true,history:[]});$('customTracker').value='';save();};
window.toggleTracker=id=>{let t=data.trackers.find(x=>x.id===id);if(t)t.visible=!t.visible;save();};window.removeTracker=id=>{let t=data.trackers.find(x=>x.id===id);if(t)t.visible=false;save();};

// Figure customization
function renderFigure(){let f=data.figure,x=xpTotal(),l=levelInfo(x);$('avatar').dataset.hair=f.hair;$('avatar').dataset.dress=f.dress;$('avatar').dataset.accessory=f.accessory;$('figureLevel').textContent='Nivå '+l.n;$('figureXP').textContent=x+' XP';$('figureBar').style.width=l.progress+'%';document.querySelectorAll('#hairChoices button').forEach(b=>b.classList.toggle('selected',b.dataset.value===f.hair));document.querySelectorAll('#dressChoices button').forEach(b=>b.classList.toggle('selected',b.dataset.value===f.dress));document.querySelectorAll('#accessoryChoices button').forEach(b=>b.classList.toggle('selected',b.dataset.value===f.accessory));let items=[['♡','Litet hjärta',0],['☁','Molnkudde',100],['✿','Blomkruka',250],['☆','Stjärnlampa',450],['♧','Grön växt',700]];$('roomItems').innerHTML=items.map(([ico,n,need])=>`<div class="room-item ${x>=need?'unlocked':'locked'}"><span>${x>=need?ico:'🔒'}</span><small>${n}${x<need?' · '+need+' XP':''}</small></div>`).join('');}
function choiceGroup(id,key){$(id).onclick=e=>{let b=e.target.closest('button[data-value]');if(!b)return;data.figure[key]=b.dataset.value;save();};}
choiceGroup('hairChoices','hair');choiceGroup('dressChoices','dress');choiceGroup('accessoryChoices','accessory');

// Projects and goals
let projectKind='project';document.querySelectorAll('.segmented button').forEach(b=>b.onclick=()=>{projectKind=b.dataset.kind;document.querySelectorAll('.segmented button').forEach(x=>x.classList.toggle('active',x===b));});
$('addProject').onclick=()=>{let name=$('projectName').value.trim();if(!name)return;let item={id:crypto.randomUUID(),name,note:$('projectNote').value.trim(),done:false};(projectKind==='project'?data.projects:data.goals).push(item);$('projectName').value='';$('projectNote').value='';save();};
window.toggleProject=(kind,id)=>{let arr=kind==='project'?data.projects:data.goals,item=arr.find(x=>x.id===id);if(item)item.done=!item.done;save();};window.deleteProject=(kind,id)=>{let arr=kind==='project'?data.projects:data.goals;if(kind==='project')data.projects=arr.filter(x=>x.id!==id);else data.goals=arr.filter(x=>x.id!==id);save();};
function renderProjects(){let arr=projectKind==='project'?data.projects:data.goals;$('projectList').innerHTML=arr.length?arr.map(p=>`<div class="card project-row"><label><input type="checkbox" ${p.done?'checked':''} onchange="toggleProject('${projectKind}','${p.id}')"><span class="${p.done?'done':''}"><b>${esc(p.name)}</b><small>${esc(p.note||'')}</small></span></label><button class="icon-btn" onclick="deleteProject('${projectKind}','${p.id}')">×</button></div>`).join(''):'<div class="card muted">Inget här ännu. Du kan lägga till något ovan när du vill.</div>';}

// Settings
$('themeChoices').onclick=e=>{let b=e.target.closest('[data-theme]');if(!b)return;data.settings.theme=b.dataset.theme;save();};
$('backgroundChoices').onclick=e=>{let b=e.target.closest('[data-bg]');if(!b)return;data.settings.bg=b.dataset.bg;save();};
$('fontChoices').onclick=e=>{let b=e.target.closest('[data-font]');if(!b)return;data.settings.font=b.dataset.font;save();};
const widgetNames={tasks:'Dagens planering',quick:'Snabbregistrera',recent:'Aktiviteter',upcoming:'På gång'};
function renderSettings(){applySettings();$('widgetSettings').innerHTML=Object.entries(widgetNames).map(([k,n])=>`<label class="setting-row">${n}<input type="checkbox" data-widget="${k}" ${data.settings.widgets[k]!==false?'checked':''}></label>`).join('');}
$('widgetSettings').onchange=e=>{let k=e.target.dataset.widget;if(!k)return;data.settings.widgets[k]=e.target.checked;save();};
$('resetTheme').onclick=()=>{data.settings={theme:'rose',bg:'plain',font:'soft',widgets:{tasks:true,quick:true,recent:true,upcoming:true}};save();};

// Statistics and backup
function renderStats(){let year=$('statsYear').value||'all',list=data.activities.filter(a=>year==='all'||a.date?.startsWith(year)),totals={};list.forEach(a=>totals[a.name]=(totals[a.name]||0)+Number(a.minutes));$('totalEntries').textContent=list.length;$('activityStats').innerHTML=Object.entries(totals).length?Object.entries(totals).sort((a,b)=>b[1]-a[1]).map(([n,m])=>`<div class="entry"><b>${esc(n)}</b><span>${m} min</span></div>`).join(''):'Inga aktiviteter för den valda perioden.';}
$('statsYear').onchange=renderStats;
function fillStatsYears(){let years=[...new Set(data.activities.map(a=>a.date?.slice(0,4)).filter(Boolean))].sort().reverse();$('statsYear').innerHTML='<option value="all">Alla år</option>'+years.map(y=>`<option>${y}</option>`).join('');}
$('exportData').onclick=()=>{let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='my-planner-backup.json';a.click();URL.revokeObjectURL(a.href);};
$('importData').onchange=async e=>{try{let obj=JSON.parse(await e.target.files[0].text());if(!Array.isArray(obj.activities))throw Error();data={...data,...obj};data.settings||={theme:'rose',bg:'plain',font:'soft',widgets:{}};save();alert('Säkerhetskopian har importerats.');}catch{alert('Filen kunde inte läsas som en säkerhetskopia.');}};

// Navigation
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===b.dataset.tab));if(b.dataset.tab==='calendar')renderCalendar();if(b.dataset.tab==='study')renderExams();if(b.dataset.tab==='trackers')renderTrackers();if(b.dataset.tab==='figure')renderFigure();if(b.dataset.tab==='projects')renderProjects();if(b.dataset.tab==='settings')renderSettings();if(b.dataset.tab==='stats'){fillStatsYears();renderStats();}});
function renderAll(){applySettings();renderHome();renderTrackers();renderExams();renderProjects();renderFigure();renderStats();}
$('todayLabel').textContent=new Date().toLocaleDateString('sv-SE',{weekday:'short',day:'numeric',month:'short'});
renderAll();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));