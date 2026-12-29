/* My Planner – smart planning and goals add-on
   Add this file beside index.html and load it after app.js and upgrade.js:
   <script src="planner-smart.js"></script>
*/
(() => {
  "use strict";
  if (window.__myPlannerSmartLoaded) return;
  window.__myPlannerSmartLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
    #smartPlanner{font:inherit;color:inherit;margin:18px 0}
    #smartPlanner .sp-card{background:var(--card,rgba(255,255,255,.72));border:1px solid rgba(140,120,160,.16);border-radius:20px;padding:16px;margin:12px 0}
    #smartPlanner h2,#smartPlanner h3{margin:4px 0 10px}
    #smartPlanner p{margin:6px 0;line-height:1.45}
    #smartPlanner label{display:block;font-size:.92em;margin:10px 0 5px}
    #smartPlanner input,#smartPlanner select,#smartPlanner textarea{box-sizing:border-box;width:100%;border:1px solid #d8cfe0;border-radius:12px;padding:11px;background:rgba(255,255,255,.9);color:#332b3b;font:inherit}
    #smartPlanner button{border:0;border-radius:13px;padding:10px 14px;background:#d9c9f3;color:#352747;font:inherit;font-weight:600;margin:6px 5px 2px 0}
    #smartPlanner button.secondary{background:#eee9f4}
    #smartPlanner .sp-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}
    #smartPlanner .sp-tabs button[aria-selected="true"]{background:#aa91d7;color:white}
    #smartPlanner .sp-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    #smartPlanner .sp-row>*{flex:1;min-width:110px}
    #smartPlanner .sp-muted{opacity:.72;font-size:.9em}
    #smartPlanner .sp-item{padding:10px 0;border-bottom:1px solid rgba(130,110,150,.15)}
    #smartPlanner .sp-item:last-child{border-bottom:0}
    #smartPlanner .sp-chip{display:inline-block;background:#f0e9fa;border-radius:20px;padding:4px 9px;font-size:.82em;margin:3px}
    #smartPlanner .sp-check{width:auto!important;margin-right:8px}
    #smartPlanner .sp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}
    #smartPlanner .sp-actions{display:flex;flex-wrap:wrap;gap:5px}
  `;
  document.head.appendChild(style);

  const root = document.createElement("section");
  root.id = "smartPlanner";
  root.innerHTML = `
    <div class="sp-card">
      <h2>🌷 Planera smart</h2>
      <p class="sp-muted">Dela upp saker i små steg och hitta plats för dem i veckan.</p>
      <div class="sp-tabs" role="tablist">
        <button type="button" data-tab="tasks" aria-selected="true">Schema & uppgifter</button>
        <button type="button" data-tab="goals" aria-selected="false">Mina mål</button>
        <button type="button" data-tab="habits" aria-selected="false">Vanor</button>
        <button type="button" data-tab="school" aria-selected="false">Skolschema</button>
      </div>
      <div id="spPanel"></div>
    </div>`;
  const anchor = document.querySelector("main") || document.querySelector(".app") || document.body;
  anchor.appendChild(root);

  const panel = root.querySelector("#spPanel");
  const days = ["Måndag","Tisdag","Onsdag","Torsdag","Fredag","Lördag","Söndag"];
  const dayKeys = ["mon","tue","wed","thu","fri","sat","sun"];
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const getData = () => {
    try {
      if (typeof data !== "undefined" && data) return data;
    } catch (_) {}
    return window.myPlannerSmartData || (window.myPlannerSmartData = {});
  };
  const store = getData();
  store.smartSchool ||= {};
  store.smartFixed ||= [];
  store.smartGoals ||= [];
  store.smartHabits ||= [];
  store.smartTasks ||= [];
  const persist = () => {
    try { if (typeof save === "function") save(); } catch (_) {}
    try { localStorage.setItem("myPlannerSmartExtra", JSON.stringify({
      smartSchool:store.smartSchool, smartFixed:store.smartFixed,
      smartGoals:store.smartGoals, smartHabits:store.smartHabits,
      smartTasks:store.smartTasks
    })); } catch (_) {}
  };
  try {
    const extra = JSON.parse(localStorage.getItem("myPlannerSmartExtra") || "{}");
    ["smartSchool","smartFixed","smartGoals","smartHabits","smartTasks"].forEach(k => {
      if (extra[k] && (!store[k] || !store[k].length && !Object.keys(store[k]).length)) store[k] = extra[k];
    });
  } catch (_) {}

  let activeTab = "tasks";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const field = (label,id,type="text",placeholder="") => `<label for="${id}">${label}</label><input id="${id}" type="${type}" placeholder="${placeholder}">`;
  const select = (label,id,opts) => `<label for="${id}">${label}</label><select id="${id}">${opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select>`;
  const datePlus = n => {const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
  const timeToMin = t => {if(!/^\d{2}:\d{2}$/.test(t||""))return NaN;const [h,m]=t.split(":").map(Number);return h*60+m;};
  const minToTime = n => `${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;
  const dayIndex = date => (new Date(date+"T12:00:00").getDay()+6)%7;
  const weekdayLabel = date => days[dayIndex(date)];

  function allBlocks(date) {
    const ix=dayIndex(date), key=dayKeys[ix], blocks=[];
    const school=store.smartSchool[key];
    if(school && school.start && school.end) blocks.push({start:school.start,end:school.end,label:"Skola"});
    store.smartFixed.filter(x=>x.day===key).forEach(x=>blocks.push(x));
    store.smartTasks.filter(x=>x.date===date).forEach(x=>blocks.push(x));
    try {
      if (Array.isArray(store.tasks)) store.tasks.filter(x=>x.date===date && x.startTime).forEach(x=>blocks.push({start:x.startTime,end:minToTime(timeToMin(x.startTime)+(Number(x.duration)||30)),label:x.title||"Uppgift"}));
    } catch (_) {}
    return blocks.map(b=>({...b,a:timeToMin(b.start),z:timeToMin(b.end)})).filter(b=>Number.isFinite(b.a)&&Number.isFinite(b.z));
  }
  function findSlots(duration,deadline) {
    const result=[];
    for(let offset=0;offset<14;offset++){
      const date=datePlus(offset);
      if(date>deadline) break;
      const ix=dayIndex(date), school=store.smartSchool[dayKeys[ix]];
      const startAt=school&&school.end?Math.max(timeToMin(school.end)+30,16*60):9*60;
      const endAt=ix>=5?20*60:21*60;
      const blocks=allBlocks(date).sort((a,b)=>a.a-b.a);
      let cursor=startAt;
      for(const b of blocks){
        if(b.z<=cursor || b.a>=endAt) continue;
        if(b.a-cursor>=duration){result.push({date,start:minToTime(cursor),end:minToTime(cursor+duration)});break;}
        cursor=Math.max(cursor,b.z);
      }
      if(result.length<3 && endAt-cursor>=duration) result.push({date,start:minToTime(cursor),end:minToTime(cursor+duration)});
      if(result.length>=3) break;
    }
    return result.slice(0,3);
  }
  const goalTemplates = {
    sleep: [
      ["Kvällsförberedelse","Gör i ordning kläder och väska inför nästa dag.",10,"Kväll"],
      ["Lugn stund utan skärm","Planera in en lugn aktivitet före läggdags.",15,"Kväll"],
      ["Påminnelse om kvällsrutin","Lägg in en vänlig påminnelse att börja varva ner.",5,"Kväll"]
    ],
    exercise: [
      ["Rörelsepaus","Planera in en kort promenad eller annan lätt rörelse.",15,"Rörelse"],
      ["Träningsstund","Välj en aktivitet du tycker om och planera in en lagom stund.",30,"Träning"],
      ["Förbered träningen","Lägg fram kläder eller packa det du behöver.",5,"Förberedelse"]
    ],
    custom: [
      ["Första lilla steget","Bestäm en liten sak du kan göra för att komma igång.",15,"Eget mål"],
      ["Fortsätt lite i taget","Lägg in ett kort arbetspass för att komma vidare.",20,"Eget mål"]
    ]
  };
  function addGoalSteps(goal) {
    const template=goalTemplates[goal.type]||goalTemplates.custom;
    template.forEach((t,i)=>{
      const step={id:`g${Date.now()}${i}${Math.random().toString(16).slice(2,5)}`,goalId:goal.id,title:t[0],detail:t[1],duration:t[2],kind:t[3],done:false};
      store.smartTasks.push({...step,date:"",start:""});
    });
  }
  function renderTasks() {
    const scheduled=store.smartTasks.filter(x=>x.date).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
    panel.innerHTML=`
      <h3>➕ Lägg till en uppgift</h3>
      ${field("Vad behöver du göra?","spTaskTitle","text","Till exempel läsa inför prov")}
      <div class="sp-grid">${field("Hur lång tid? (minuter)","spTaskDuration","number","30")}${field("Senast datum","spTaskDeadline","date")}</div>
      <button id="spFind">Hitta lediga tider</button>
      <div id="spSuggestions"></div>
      <div class="sp-card"><h3>📅 Planerade steg</h3>
      ${scheduled.length?scheduled.map(t=>`<div class="sp-item"><b>${esc(t.title)}</b><div class="sp-muted">${esc(t.date)} · ${esc(t.start)} · ${t.duration} min</div><button class="secondary" data-remove-task="${esc(t.id)}">Ta bort</button></div>`).join(""):`<p class="sp-muted">Inga uppgifter planerade ännu.</p>`}
      </div>`;
    panel.querySelector("#spFind").onclick=()=>{
      const title=panel.querySelector("#spTaskTitle").value.trim();
      const duration=Number(panel.querySelector("#spTaskDuration").value||30);
      const deadline=panel.querySelector("#spTaskDeadline").value||datePlus(7);
      if(!title){alert("Skriv vad du behöver göra först.");return;}
      if(!Number.isFinite(duration)||duration<5||duration>240){alert("Välj en tid mellan 5 och 240 minuter.");return;}
      const slots=findSlots(duration,deadline);
      const box=panel.querySelector("#spSuggestions");
      if(!slots.length){box.innerHTML="<p>Jag hittade ingen ledig tid före det datumet. Prova ett senare datum eller kortare uppgift.</p>";return;}
      box.innerHTML=`<div class="sp-card"><b>Förslag på tider</b><p class="sp-muted">Välj den tid som passar bäst. Inget läggs in förrän du väljer.</p>${slots.map((s,i)=>`<button data-slot="${i}">${esc(weekdayLabel(s.date))} ${esc(s.date)} · ${s.start}–${s.end}</button>`).join("")}</div>`;
      box.querySelectorAll("[data-slot]").forEach(btn=>btn.onclick=()=>{
        const s=slots[Number(btn.dataset.slot)];
        store.smartTasks.push({id:`t${Date.now()}`,title,duration,date:s.date,start:s.start,kind:"Uppgift"});
        persist();renderTasks();
      });
    };
    panel.querySelectorAll("[data-remove-task]").forEach(b=>b.onclick=()=>{store.smartTasks=store.smartTasks.filter(x=>x.id!==b.dataset.removeTask);persist();renderTasks();});
  }
  function renderGoals() {
    panel.innerHTML=`
      <h3>✨ Mina mål</h3>
      <p class="sp-muted">Skriv ett mål. My Planner föreslår små steg som du kan välja att planera in.</p>
      ${field("Mitt mål","spGoalTitle","text","Till exempel få en lugnare kvällsrutin")}
      ${select("Vilken typ av mål?","spGoalType",[["sleep","Sova bättre / få en lugnare kväll"],["exercise","Röra på mig eller träna mer"],["custom","Annat mål"]])}
      <button id="spAddGoal">Skapa små steg</button>
      <div id="spGoalPreview"></div>
      <div class="sp-card"><h3>Sparade mål</h3>
      ${store.smartGoals.length?store.smartGoals.map(g=>`<div class="sp-item"><b>${esc(g.title)}</b><div class="sp-muted">${g.steps||0} små steg skapade</div><button class="secondary" data-goal-remove="${esc(g.id)}">Ta bort mål</button></div>`).join(""):`<p class="sp-muted">Du har inte lagt till något mål ännu.</p>`}
      </div>`;
    panel.querySelector("#spAddGoal").onclick=()=>{
      const title=panel.querySelector("#spGoalTitle").value.trim(),type=panel.querySelector("#spGoalType").value;
      if(!title){alert("Skriv ditt mål först.");return;}
      const goal={id:`goal${Date.now()}`,title,type,steps:(goalTemplates[type]||goalTemplates.custom).length};
      store.smartGoals.push(goal);addGoalSteps(goal);persist();
      const steps=store.smartTasks.filter(x=>x.goalId===goal.id);
      panel.querySelector("#spGoalPreview").innerHTML=`<div class="sp-card"><b>Små steg för: ${esc(title)}</b>${steps.map(s=>`<div class="sp-item"><b>${esc(s.title)}</b><p class="sp-muted">${esc(s.detail)} · cirka ${s.duration} min</p><button data-plan-step="${esc(s.id)}">Hitta tid i schemat</button></div>`).join("")}<p class="sp-muted">Du väljer själv när stegen ska läggas in.</p></div>`;
      panel.querySelectorAll("[data-plan-step]").forEach(b=>b.onclick=()=>{
        const step=store.smartTasks.find(x=>x.id===b.dataset.planStep); if(!step)return;
        const slots=findSlots(step.duration,datePlus(14));
        if(!slots.length){alert("Ingen ledig tid hittades just nu.");return;}
        const choice=prompt("Välj ett förslag:\n"+slots.map((s,i)=>`${i+1}. ${weekdayLabel(s.date)} ${s.date} kl. ${s.start}`).join("\n")+"\nSkriv 1, 2 eller 3.");
        const ix=Number(choice)-1;if(!Number.isInteger(ix)||!slots[ix])return;
        step.date=slots[ix].date;step.start=slots[ix].start;persist();renderGoals();
      });
      renderGoals();
    };
    panel.querySelectorAll("[data-goal-remove]").forEach(b=>b.onclick=()=>{
      const id=b.dataset.goalRemove;store.smartGoals=store.smartGoals.filter(g=>g.id!==id);
      store.smartTasks=store.smartTasks.filter(t=>t.goalId!==id);persist();renderGoals();
    });
  }
  function renderHabits() {
    panel.innerHTML=`<h3>🌱 Små vanor</h3>
      ${field("Ny vana","spHabitTitle","text","Till exempel förbereda väskan")}
      <button id="spAddHabit">Lägg till vana</button>
      <div class="sp-card">${store.smartHabits.length?store.smartHabits.map(h=>`<div class="sp-item"><label><input class="sp-check" type="checkbox" data-habit="${esc(h.id)}" ${h.checked===todayKey()?"checked":""}>${esc(h.title)}</label><button class="secondary" data-habit-remove="${esc(h.id)}">Ta bort</button></div>`).join(""):`<p class="sp-muted">Lägg till vanor som du vill öva på i din egen takt.</p>`}</div>`;
    panel.querySelector("#spAddHabit").onclick=()=>{const v=panel.querySelector("#spHabitTitle").value.trim();if(!v)return;store.smartHabits.push({id:`h${Date.now()}`,title:v,checked:""});persist();renderHabits();};
    panel.querySelectorAll("[data-habit]").forEach(c=>c.onchange=()=>{const h=store.smartHabits.find(x=>x.id===c.dataset.habit);if(h)h.checked=c.checked?todayKey():"";persist();});
    panel.querySelectorAll("[data-habit-remove]").forEach(b=>b.onclick=()=>{store.smartHabits=store.smartHabits.filter(h=>h.id!==b.dataset.habitRemove);persist();renderHabits();});
  }
  function renderSchool() {
    panel.innerHTML=`<h3>🏫 Skolschema</h3><p class="sp-muted">Lägg in ungefärliga skol- och aktivitetstider. De används för att undvika att föreslå krockar.</p>
      <div class="sp-card"><b>Skola</b>${days.map((d,i)=>{const s=store.smartSchool[dayKeys[i]]||{};return `<div class="sp-item"><b>${d}</b><div class="sp-row"><input aria-label="${d} börjar" type="time" data-school-start="${dayKeys[i]}" value="${esc(s.start||"")}"><input aria-label="${d} slutar" type="time" data-school-end="${dayKeys[i]}" value="${esc(s.end||"")}"></div></div>`;}).join("")}<button id="spSaveSchool">Spara skolschema</button></div>
      <div class="sp-card"><b>Återkommande aktiviteter</b>${field("Aktivitet","spFixedTitle","text","Till exempel musikskola")}${select("Dag","spFixedDay",dayKeys.map((k,i)=>[k,days[i]]))}<div class="sp-row"><div>${field("Börjar","spFixedStart","time")}</div><div>${field("Slutar","spFixedEnd","time")}</div></div><button id="spAddFixed">Lägg till aktivitet</button>
      ${store.smartFixed.map(a=>`<div class="sp-item">${esc(a.title)} · ${esc(days[dayKeys.indexOf(a.day)])} ${esc(a.start)}–${esc(a.end)} <button class="secondary" data-fixed-remove="${esc(a.id)}">Ta bort</button></div>`).join("")}</div>`;
    panel.querySelector("#spSaveSchool").onclick=()=>{
      const next={};
      for(const k of dayKeys){
        const start=panel.querySelector(`[data-school-start="${k}"]`).value,end=panel.querySelector(`[data-school-end="${k}"]`).value;
        if(start&&end&&timeToMin(end)<=timeToMin(start)){alert("Sluttiden måste vara efter starttiden.");return;}
        if(start&&end)next[k]={start,end};
      }
      store.smartSchool=next;persist();alert("Skolschemat är sparat!");
    };
    panel.querySelector("#spAddFixed").onclick=()=>{
      const title=panel.querySelector("#spFixedTitle").value.trim(),day=panel.querySelector("#spFixedDay").value,start=panel.querySelector("#spFixedStart").value,end=panel.querySelector("#spFixedEnd").value;
      if(!title||!start||!end||timeToMin(end)<=timeToMin(start)){alert("Fyll i aktivitet, start och en sluttid efter starttiden.");return;}
      store.smartFixed.push({id:`f${Date.now()}`,title,day,start,end});persist();renderSchool();
    };
    panel.querySelectorAll("[data-fixed-remove]").forEach(b=>b.onclick=()=>{store.smartFixed=store.smartFixed.filter(x=>x.id!==b.dataset.fixedRemove);persist();renderSchool();});
  }
  function render() {
    root.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===activeTab)));
    ({tasks:renderTasks,goals:renderGoals,habits:renderHabits,school:renderSchool}[activeTab]||renderTasks)();
  }
  root.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;render();});
  render();
})();