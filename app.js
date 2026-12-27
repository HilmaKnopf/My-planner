const $ = id => document.getElementById(id);
const KEY = 'my2027planner-v1';

let data = JSON.parse(localStorage.getItem(KEY) || '{}');

data.activities ||= [];
data.water ||= [];
data.sleep ||= [];
data.moods ||= [];
data.diary ||= {};
data.exams ||= [];
data.trackers ||= [];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const rates = {
  'Plugg': 3,
  'Stickning / virkning': 2,
  'Träning': 3,
  'Läsning': 2,
  'Vara ute': 2,
  'Kreativt': 2,
  'Egen aktivitet': 2
};

const thresholds = [0,100,250,450,700,1000,1350,1750,2200,2700];

function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
  renderAll();
}

function xpTotal() {
  return data.activities.reduce((s,a) => s + (Number(a.xp)||0), 0);
}

function levelInfo(x) {
  let n = thresholds.findIndex((v,i) =>
    i === thresholds.length-1 || x < thresholds[i+1]
  );
  if (n < 0) n = thresholds.length-1;
  const start = thresholds[n];
  const end = thresholds[n+1] || start+600;
  return {
    n:n+1,
    start,
    end,
    progress:Math.min(100,(x-start)/(end-start)*100)
  };
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g,c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

function renderHome() {
  const x = xpTotal();
  const l = levelInfo(x);

  $('level').textContent = 'Nivå ' + l.n;
  $('xpbar').style.width = l.progress + '%';
  $('xptext').textContent = `${x} XP · ${Math.max(0,l.end-x)} XP till nästa nivå`;
  $('totalXp').textContent = x;
  $('totalEntries').textContent = data.activities.length;

  const todays = data.activities.filter(a => a.date === today());
  const mins = todays.reduce((s,a) => s + Number(a.minutes),0);

  $('todayMinutes').textContent = mins + ' min';
  $('entryCount').textContent = todays.length + ' poster';

  $('recentActivities').innerHTML = todays.length
    ? todays.slice().reverse().map(a => `
      <div class="entry">
        <div>
          <b>${esc(a.name)}</b>
          <small>${a.minutes} min · ${esc(a.note || 'Ingen anteckning')}</small>
        </div>
        <div>
          <b>+${a.xp} XP</b>
          <button onclick="deleteActivity('${a.id}')">Ta bort</button>
        </div>
      </div>
    `).join('')
    : '<div class="empty">Inget registrerat ännu. Lägg till din första aktivitet ovan!</div>';

  const totals = {};
  data.activities.forEach(a => {
    totals[a.name] = (totals[a.name] || 0) + Number(a.minutes);
  });

  $('activityStats').innerHTML = Object.keys(totals).length
    ? Object.entries(totals).sort((a,b) => b[1]-a[1]).map(([n,m]) => `
      <div class="entry"><b>${esc(n)}</b><span>${m} min</span></div>
    `).join('')
    : 'Registrera aktiviteter för att se statistik här.';
}

function deleteActivity(id) {
  data.activities = data.activities.filter(a => a.id !== id);
  save();
}

$('activity').addEventListener('change', () => {
  $('customWrap').classList.toggle('hidden', $('activity').value !== 'Egen aktivitet');
  preview();
});

function preview() {
  const m = Math.max(0,Number($('minutes').value)||0);
  const r = rates[$('activity').value] || 2;
  $('xpPreview').textContent = `Du får ${m*r} XP`;
}

$('minutes').addEventListener('input',preview);

$('saveActivity').onclick = () => {
  const m = Number($('minutes').value);
  const kind = $('activity').value;
  const name = kind === 'Egen aktivitet'
    ? $('customActivity').value.trim()
    : kind;

  if (!m || m < 1 || !name) {
    return alert('Fyll i aktivitet och antal minuter.');
  }

  data.activities.push({
    id:crypto.randomUUID(),
    date:today(),
    name,
    minutes:m,
    xp:m*(rates[kind]||2),
    note:$('activityNote').value.trim()
  });

  $('minutes').value = '';
  $('activityNote').value = '';
  $('customActivity').value = '';
  preview();
  save();
};

// KALENDER

let month = 0;
let selected = today();

function renderCalendar() {
  const d = new Date(2027,month,1);
  $('monthTitle').textContent =
    d.toLocaleDateString('sv-SE',{month:'long',year:'numeric'});

  const first = (d.getDay()+6)%7;
  const days = new Date(2027,month+1,0).getDate();

  let html = ['Mån','Tis','Ons','Tor','Fre','Lör','Sön']
    .map(x => `<div class="weekday">${x}</div>`).join('');

  for (let i=0;i<first;i++) html += '<button disabled></button>';

  for (let day=1;day<=days;day++) {
    const date = `2027-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const has = data.activities.some(a => a.date === date) || Boolean(data.diary[date]);

    html += `
      <button class="${selected===date?'chosen':''} ${has?'has-entry':''}"
      onclick="selectDate('${date}')">${day}</button>
    `;
  }

  $('calendarGrid').innerHTML = html;
  renderSelected();
}

function selectDate(date) {
  selected = date;
  renderCalendar();
}

function renderSelected() {
  const acts = data.activities.filter(a => a.date === selected);

  $('selectedDay').innerHTML = `
    <h3>${new Date(selected+'T12:00:00').toLocaleDateString('sv-SE',{
      weekday:'long',day:'numeric',month:'long'
    })}</h3>
    ${
      acts.map(a => `
        <div class="entry">
          <b>${esc(a.name)}</b>
          <span>${a.minutes} min</span>
        </div>
      `).join('') || '<p class="muted">Inga aktiviteter registrerade.</p>'
    }
  `;
}

$('prevMonth').onclick = () => {
  month = (month+11)%12;
  renderCalendar();
};

$('nextMonth').onclick = () => {
  month = (month+1)%12;
  renderCalendar();
};

// STUDIEPLAN

$('addExam').onclick = () => {
  const subject = $('subject').value.trim();
  const date = $('examDate').value;
  const topics = $('topics').value.split('\n').map(s=>s.trim()).filter(Boolean);
  const confidence = Number($('confidence').value);

  if (!subject || !date || !topics.length) {
    return alert('Fyll i ämne, provdatum och minst ett område.');
  }

  data.exams.push({
    id:crypto.randomUUID(),
    subject,
    date,
    topics,
    confidence,
    created:today()
  });

  $('subject').value = '';
  $('examDate').value = '';
  $('topics').value = '';
  save();
};

function renderExams() {
  $('examList').innerHTML = data.exams.length
    ? data.exams.map(e => {
      const days = Math.max(1,Math.ceil(
        (new Date(e.date+'T12:00:00')-new Date(today()+'T12:00:00'))/86400000
      ));

      const factor = e.confidence===1 ? 1.5 : e.confidence===2 ? 1 : 0.7;
      const per = Math.max(10,Math.round((e.topics.length*25*factor)/days/5)*5);

      const sessions = e.topics.map(t => `
        <div class="study-session">
          <b>${esc(t)}</b><br>
          Förslag: cirka ${per} min per dag när det passar.
        </div>
      `).join('');

      return `
        <div class="card exam">
          <b>${esc(e.subject)}</b>
          <small>Prov: ${e.date} · ${days} dagar kvar</small>
          <p>Förslag på upplägg – korta pass, med extra tid för områden du känner dig osäker på.</p>
          ${sessions}
          <button class="soft" onclick="deleteExam('${e.id}')">Ta bort plan</button>
        </div>
      `;
    }).join('')
    : '<div class="card muted">Du har inga prov inlagda ännu.</div>';
}

function deleteExam(id) {
  data.exams = data.exams.filter(e => e.id !== id);
  save();
}

// TRACKERS

$('addWater').onclick = () => {
  const n = Number($('waterAmount').value);
  if (!n || n<1) return alert('Ange mängd i ml.');

  data.water.push({date:today(),ml:n});
  $('waterAmount').value = '';
  save();
};

function renderTrackers() {
  const total = data.water
    .filter(w => w.date===today())
    .reduce((s,w) => s+w.ml,0);

  const goal = Number($('waterGoal').value)||0;

  $('waterTotal').textContent = total+' ml';
  $('waterProgress').textContent = goal
    ? `${Math.min(100,Math.round(total/goal*100))}% av ditt valda dagsmål`
    : 'Du kan lägga till ett eget dagsmål om du vill.';

  $('customTrackers').innerHTML = data.trackers.map((t,i) => `
    <div class="tracker-entry">
      <b>${esc(t)}</b>
      <button onclick="removeTracker(${i})">Ta bort</button>
    </div>
  `).join('');
}

$('waterGoal').oninput = renderTrackers;

$('saveSleep').onclick = () => {
  const b = $('bedtime').value;
  const w = $('waketime').value;

  if (!b || !w) return alert('Fyll i läggdags och uppvakning.');

  data.sleep.push({
    date:today(),
    bed:b,
    wake:w,
    quality:$('sleepQuality').value
  });

  save();
  $('sleepStatus').textContent = 'Sömnen är sparad för idag.';
};

let chosenMood = '';

$('moods').onclick = e => {
  const b = e.target.closest('button[data-mood]');
  if (!b) return;

  chosenMood = b.dataset.mood;

  document.querySelectorAll('.moods button').forEach(x => {
    x.classList.toggle('selected',x===b);
  });
};

$('saveMood').onclick = () => {
  if (!chosenMood) return alert('Välj ett humör först.');

  data.moods.push({
    date:today(),
    mood:chosenMood,
    note:$('moodNote').value
  });

  save();
  $('moodStatus').textContent = 'Ditt humör är sparat.';
};

$('addTracker').onclick = () => {
  const t = $('customTracker').value.trim();

  if (t) {
    data.trackers.push(t);
    $('customTracker').value = '';
    save();
  }
};

function removeTracker(i) {
  data.trackers.splice(i,1);
  save();
}

// SÄKERHETSKOPIA

$('exportData').onclick = () => {
  const blob = new Blob([JSON.stringify(data,null,2)],{
    type:'application/json'
  });

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'my-2027-planner-backup.json';
  a.click();
  URL.revokeObjectURL(a.href);
};

$('importData').onchange = async e => {
  try {
    const obj = JSON.parse(await e.target.files[0].text());

    if (!Array.isArray(obj.activities)) throw new Error();

    data = {
      activities:obj.activities,
      water:obj.water || [],
      sleep:obj.sleep || [],
      moods:obj.moods || [],
      diary:obj.diary || {},
      exams:obj.exams || [],
      trackers:obj.trackers || []
    };

    save();
    alert('Säkerhetskopian har importerats.');
  } catch {
    alert('Filen kunde inte läsas som en säkerhetskopia.');
  }
};

// MENY OCH SIDOR

document.querySelectorAll('nav button').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => {
      x.classList.toggle('active',x===b);
    });

    document.querySelectorAll('.page').forEach(p => {
      p.classList.toggle('active',p.id===b.dataset.tab);
    });

    if (b.dataset.tab==='calendar') renderCalendar();
    if (b.dataset.tab==='study') renderExams();
    if (b.dataset.tab==='trackers') renderTrackers();
  };
});

function renderAll() {
  renderHome();
  renderTrackers();
  renderExams();

  if ($('calendar').classList.contains('active')) {
    renderCalendar();
  }
}

$('todayLabel').textContent = new Date().toLocaleDateString('sv-SE',{
  weekday:'short',
  day:'numeric',
  month:'short'
});

renderAll();

if ('serviceWorker' in navigator) {
  window.addEventListener('load',() => {
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  });
}
