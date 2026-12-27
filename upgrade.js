/* My Planner v2: tracker controls, quick water amounts and decorative illustration.
   Existing planner data remains under the original storage key. */
(() => {
  const VIS_KEY = 'my2027planner-tracker-visibility-v2';
  const defaults = { water: true, sleep: true, mood: true };
  let visibility = { ...defaults };
  try { visibility = { ...defaults, ...JSON.parse(localStorage.getItem(VIS_KEY) || '{}') }; } catch {}
  const $ = id => document.getElementById(id);
  const cards = [...document.querySelectorAll('#trackers > .card')];
  const builtIn = {};
  cards.forEach(card => {
    const heading = card.querySelector('h2');
    const key = heading?.textContent.trim().toLowerCase();
    if (['vatten','sömn','humör'].includes(key)) {
      const id = key === 'vatten' ? 'water' : key === 'sömn' ? 'sleep' : 'mood';
      builtIn[id] = card;
      card.dataset.builtinTracker = id;
    }
  });

  // More convenient water quick-add buttons; the existing custom amount field still works.
  const waterCard = builtIn.water;
  if (waterCard && !waterCard.querySelector('.water-quick-add')) {
    const quick = document.createElement('div');
    quick.className = 'water-quick-add';
    quick.innerHTML = '<span>Snabbval</span><button type="button" data-ml="250">+250 ml</button><button type="button" data-ml="500">+500 ml</button>';
    const amount = $('waterAmount');
    const add = $('addWater');
    add?.parentNode.insertBefore(quick, add);
    quick.addEventListener('click', event => {
      const button = event.target.closest('button[data-ml]');
      if (!button || !amount || !add) return;
      amount.value = button.dataset.ml;
      add.click();
    });
    const label = amount?.closest('label');
    if (label) label.firstChild.textContent = 'Egen mängd (ml)';
  }

  // Tracker manager is always visible, even when individual cards are hidden.
  const manager = document.createElement('div');
  manager.className = 'card tracker-manager';
  manager.innerHTML = '<div class="tracker-manager-heading"><div><p class="eyebrow">DU BESTÄMMER</p><h2>Hantera trackers</h2></div><span aria-hidden="true">🌷</span></div><p class="muted">Välj vilka trackers som ska synas. Det du redan har registrerat finns kvar även när du döljer en tracker.</p><div class="tracker-toggles"></div>';
  const customCard = cards.find(card => card.querySelector('#customTrackers'));
  if (customCard) customCard.after(manager);
  const toggleBox = manager.querySelector('.tracker-toggles');
  const labels = {water:'💧 Vatten',sleep:'🌙 Sömn',mood:'🌸 Humör'};
  function renderVisibility() {
    Object.entries(builtIn).forEach(([key, card]) => {
      card.classList.toggle('tracker-hidden', !visibility[key]);
    });
    toggleBox.innerHTML = Object.entries(labels).map(([key,label]) =>
      `<label class="tracker-toggle"><span>${label}</span><input type="checkbox" data-visibility="${key}" ${visibility[key] ? 'checked' : ''}><i aria-hidden="true"></i></label>`
    ).join('');
  }
  toggleBox.addEventListener('change', event => {
    const key = event.target.dataset.visibility;
    if (!key) return;
    visibility[key] = event.target.checked;
    localStorage.setItem(VIS_KEY, JSON.stringify(visibility));
    renderVisibility();
  });
  renderVisibility();

  // Replace the simple dashboard doodle with a small original vector illustration.
  const mini = document.querySelector('.mini-girl');
  if (mini) {
    mini.classList.add('illustrated-girl');
    mini.innerHTML = `<svg viewBox="0 0 180 190" role="img" aria-label="Illustrerad liten flicka med rosett och rosa klänning">
      <ellipse cx="92" cy="177" rx="57" ry="8" fill="#b9879140"/>
      <path d="M47 75Q35 18 91 15Q151 14 143 84L137 137Q128 155 119 133L119 72Z" fill="#70483f"/>
      <path d="M55 76Q50 37 91 31Q130 30 134 76L127 104Q117 125 90 124Q61 119 55 76" fill="#f5d6c6"/>
      <path d="M49 73Q38 22 89 15Q140 12 145 72Q127 52 112 46Q87 67 53 60Z" fill="#70483f"/>
      <path d="M52 72Q43 102 57 128Q67 144 72 120L68 78Z" fill="#70483f"/>
      <path d="M130 67Q145 91 132 126Q124 143 117 120L121 76Z" fill="#70483f"/>
      <ellipse cx="76" cy="79" rx="3.5" ry="4.5" fill="#60413d"/><ellipse cx="106" cy="79" rx="3.5" ry="4.5" fill="#60413d"/>
      <path d="M84 94Q91 100 99 94" fill="none" stroke="#b56f76" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse cx="66" cy="91" rx="8" ry="4" fill="#ed9da5" opacity=".45"/><ellipse cx="116" cy="91" rx="8" ry="4" fill="#ed9da5" opacity=".45"/>
      <path d="M85 114Q64 111 53 131L35 172Q90 187 145 172L126 131Q116 111 96 114Z" fill="#e9aebc"/>
      <path d="M54 132Q90 148 126 132L140 174Q90 190 40 174Z" fill="#f2c5cf"/>
      <path d="M81 116L91 133L101 116" fill="#fff3f1"/>
      <path d="M90 21Q67 0 61 19Q58 35 86 39Q75 20 90 21Z" fill="#d98ea5"/>
      <path d="M91 21Q111 -1 121 18Q125 34 95 39Q105 20 91 21Z" fill="#d98ea5"/>
      <circle cx="91" cy="29" r="6" fill="#f5c5ce"/>
      <path d="M22 42q-10 -12 -18 0q8 11 18 0m0 0q10 -12 18 0q-8 11 -18 0" fill="#e9b5c1"/>
      <path d="M156 58q-10 -12 -18 0q8 11 18 0m0 0q10 -12 18 0q-8 11 -18 0" fill="#e9b5c1"/>
      <circle cx="21" cy="42" r="3" fill="#fff5ed"/><circle cx="156" cy="58" r="3" fill="#fff5ed"/>
      <path d="M25 151q-8 -15 -16 -2q-4 12 16 17q20 -5 16 -17q-8 -13 -16 2" fill="#dca3ae"/>
      <path d="M155 139q-8 -15 -16 -2q-4 12 16 17q20 -5 16 -17q-8 -13 -16 2" fill="#dca3ae"/>
    </svg>`;
  }

  // Gentle decorative details around the hero without changing the app's navigation or data.
  document.querySelector('.hero')?.classList.add('storybook-hero');
})();