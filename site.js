/* Sample dental clinic site. ?clinic=<name>&lang=en|bn|hi, or #for-clinic-name. Booking panel = ../clinic-demo/. Sends and saves nothing. */
(() => {
  const $ = (i) => document.getElementById(i), P = new URLSearchParams(location.search), tag = location.hash.match(/^#for-([\w-]{2,60})$/);
  const name = (tag ? tag[1].split('-').filter(Boolean).map((w) => w === 'dr' ? 'Dr.' : w === 'and' ? '&' : w[0].toUpperCase() + w.slice(1)).join(' ') : (P.get('clinic') || '').trim()).slice(0, 40) || 'Smile Dental Clinic';
  document.title = name + ': dental clinic (sample)';
  document.querySelectorAll('[data-name]').forEach((e) => { e.textContent = name; });

  const T = [
    ['smile', 'Teeth whitening', 'Shade checked before and after', '1677026010083-78ec7f1b84ed', '70% 45%', 1],
    ['new', 'Implant', 'A new root and a new tooth', '1777444270707-850bfe730c10', '45% 50%'],
    ['care', 'Root canal', 'Save your own tooth', '1777793389944-f7165259a05c', '45% 50%'],
    ['care', 'Cleaning', 'Tartar and stains taken off', '1771442873038-dda05b6ca447', '60% 50%'],
    ['smile', 'Braces and aligners', 'Teeth brought into line, step by step', '1777446899714-c26de766dffd', '30% 50%'],
    ['scan', '3D scan and X-ray', 'See the problem on the screen', '1755526739866-c73f65b82f8e', '40% 50%', 1],
    ['new', 'Crowns and bridges', 'Made to match your own teeth', '1777445826358-f95518f49b44', '45% 50%'],
    ['care', 'Fillings and tooth pain', 'Find the cause, then repair', '1606811971618-4486d14f3f99', '60% 45%'],
    ['smile', 'Smile design', 'Talk about what you want to change', '1785860817740-c95735ba03b1', '60% 30%'],
    ['scan', 'Full check-up', 'Teeth, gums and bite', '1777331903190-341a3dd0441b', '45% 40%'],
  ];
  const kinds = { all: 'All', care: 'Pain and care', smile: 'Smile', new: 'Missing teeth', scan: 'Scans and check-up' }; let kind = 'all';
  const about = {
    care: ['Find the cause first, then treat it', 'Pain can come from a cavity, a crack or the gums. The dentist checks and shows you the tooth on the screen before anything starts.', [['At the first visit', 'A check of the tooth and an X-ray if it is needed'], ['Before treatment', 'Your choices, the number of visits and the cost, in writing'], ['After it', 'What to eat, what to avoid and when to call']], 'Book a check-up', 'Tooth pain'],
    smile: ['Say what you would like to change', 'Whiter, straighter or just a small repair. You talk first, see your choices and take your time to decide.', [['At the first visit', 'A look at your teeth and gums, and a talk about what you want'], ['Your plan', 'The steps, the time it takes and the cost of each choice'], ['Good to bring', 'An older photo of your smile, if you like']], 'Book a smile visit', 'Smile design'],
    new: ['A gap can be filled in more than one way', 'An implant, a bridge or a denture. Which one suits you depends on your bone, your health and your budget.', [['At the first visit', 'A scan or X-ray, and a talk about your health'], ['Your choices', 'Each one explained with a model in your hand'], ['Tell the dentist', 'About diabetes, blood thinners and bone medicines']], 'Book a visit', 'Implant'],
    scan: ['See what the dentist sees', 'A scan or X-ray goes up on the screen beside your chair. The dentist points to the problem and explains it in your language.', [['At the visit', 'Teeth, gums and bite are checked one by one'], ['On the screen', 'You see the picture and ask about it'], ['You take home', 'A short written plan, with the cost of each step']], 'Book a check-up', 'Full check-up'],
  };
  const treat = () => {
    $('chips').innerHTML = Object.entries(kinds).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${v}</button>`).join('');
    $('treat').className = 'treat ' + (kind === 'all' ? 'all' : 'split');
    $('treat').innerHTML = T.filter((t) => kind === 'all' || t[0] === kind).map((t) => `<button type="button" class="${t[5] ? 'big' : ''}" data-chat="${t[1]}"><img loading="lazy" src="https://images.unsplash.com/photo-${t[3]}?w=${t[5] ? 1000 : 700}&q=78&auto=format" alt="" style="object-position:${t[4]}"><span><b>${t[1]}</b><small>${t[2]}</small><em>Book this</em></span></button>`).join('');
    if (about[kind]) { const [h, lead, points, label, want] = about[kind]; $('treat').innerHTML = `<div class="blocks n${$('treat').children.length}">${$('treat').innerHTML}</div><div class="about"><h3>${h}</h3><p>${lead}</p><dl>${points.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button type="button" class="btn" data-chat="${want}">${label}</button></div>`; }
  };
  $('chips').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { kind = b.dataset.k; treat(); $('chips').querySelector('[aria-pressed=true]').focus(); } };
  treat();

  /* top section: photo, heading and booking button move through the treatments */
  const H = [
    ['Implant', 'A missing tooth, filled from the root up', 'See each step in 3D first, then meet the dentist.', '1771442873035-474765b40ac6', '50% 40%', 24],
    ['3D scan and X-ray', 'See your teeth the way your dentist does', 'The scan opens on the screen and the problem is explained to you.', '1777443726993-8f9c8e96e46e', '50% 45%', 26],
    ['Teeth whitening', 'A brighter smile, one shade at a time', 'Your shade is checked before and after. Pick a day that suits you.', '', '50% 40%', 24],
    ['Full check-up', 'Know what will be done before it starts', 'The dentist shows you the problem and tells you the cost first.', '', '50% 40%', 22],
    ['Braces and aligners', 'Straighter teeth, a little at every visit', 'Wires or clear aligners. See which one suits your day.', '1609840113929-b130355987e1', '50% 30%', 34],
    ['Root canal', 'Tooth pain at night? Book before you sleep', 'Choose the first free time. The dentist finds the cause first.', '', '50% 45%', 26],
  ].map((s) => ({ name: s[0], head: s[1], sub: s[2], t: T.find((t) => t[1] === s[0]), pic: s[3], pos: s[4], shift: s[5] || 0 }));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let at = 0, asked = 0, miss = 0, held = still;
  H.forEach((s, i) => { if (i) { [['hh', s.head], ['hp', s.sub]].forEach(([id, x]) => { const e = document.createElement('span'); e.textContent = x; $(id).append(e); }); } else s.img = $('hf').querySelector('img'); });
  $('hs').innerHTML = H.map((s, i) => `<button type="button" data-s="${i}" aria-label="${s.name}" aria-pressed="${!i}"></button>`).join('');
  const photo = (i) => { const s = H[i]; if (!s.img) { s.img = new Image(); s.img.alt = s.name; s.img.style.objectPosition = s.pos || s.t[4]; s.img.style.setProperty('--s', s.shift + '%'); s.img.src = 'https://images.unsplash.com/photo-' + (s.pic || s.t[3]) + '?w=' + (innerWidth < 760 ? 1100 : 2200) + '&q=78&auto=format'; $('hf').prepend(s.img); } return s.img.decode(); };
  let runs = [];
  const move = (e, from, to) => { if (e && !still) runs.push(e.animate([{ transform: `translateX(${from}px)`, visibility: 'visible' }, { transform: `translateX(${to}px)`, visibility: 'visible' }], { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)' })); };
  const slide = async (i, way = 1) => {
    const mine = ++asked; try { await photo(i); } catch { if (H[i].img) { H[i].img.remove(); H[i].img = null; } miss++; return; }
    if (mine !== asked) return; const old = at; at = i; miss = 0; if (old === i) return;
    runs.forEach((a) => a.cancel()); runs = [];
    H.forEach((s, k) => { s.img?.classList.toggle('on', k === i); $('hh').children[k].classList.toggle('on', k === i); $('hp').children[k].classList.toggle('on', k === i); $('hs').children[k].setAttribute('aria-pressed', k === i); });
    $('hn').textContent = H[i].name; $('hb').dataset.chat = H[i].name; photo((i + 1) % H.length).catch(() => {});
    const pw = $('hf').offsetWidth * way, tw = pw;
    move(H[old].img, 0, -pw); move(H[i].img, pw, 0); ['hh', 'hp'].forEach((id) => { move($(id).children[old], 0, -tw); move($(id).children[i], tw, 0); });
  };
  const label = () => { $('hold').textContent = held ? 'Play' : 'Pause'; }; label();
  $('hold').onclick = () => { held = !held; label(); if (!held) slide((at + 1) % H.length); };
  $('hs').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { held = true; label(); const i = +b.dataset.s; slide(i, i < at ? -1 : 1); } };
  const top = $('hf').parentElement; let x0 = null; top.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  top.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (x0 === null || Math.abs(d) < 45) return; x0 = null; held = true; label(); const way = d < 0 ? 1 : -1; slide((at + way + H.length) % H.length, way); });
  const tick = async () => { if (!(held || document.hidden || document.querySelector('dialog[open]') || $('hf').closest('.hero').getBoundingClientRect().bottom < 80)) await slide((at + 1 + miss) % H.length); setTimeout(tick, 3000); };
  if (H[+P.get('slide') - 1]) { held = true; label(); slide(P.get('slide') - 1); } /* ?slide=3 opens on that photo and stays */
  setTimeout(tick, 2000);
  if (!still) addEventListener("load", async () => { for (let i = 1; i < H.length; i++) await photo(i).catch(() => {}); });

  /* booking panel, the same one as the other clinic samples */
  const L = { en: 'English', bn: 'বাংলা', hi: 'हिन्दी' }; let lang = L[P.get('lang')] ? P.get('lang') : 'en';
  const frame = (service) => { const f = document.createElement('iframe'); f.title = 'Booking sample: patient and clinic side by side'; f.src = '../clinic-demo/?' + new URLSearchParams({ embed: 1, type: 'dental', name, lang, ...(service ? { service } : {}) }); return f; };
  let inline;
  const panel = () => { inline = frame(); inline.loading = 'lazy'; $('panel').replaceChildren(inline); $('lang').innerHTML = Object.entries(L).map(([k, v]) => `<button type="button" lang="${k}" data-l="${k}" aria-pressed="${k === lang}">${v}</button>`).join(''); };
  $('lang').onclick = (e) => { const b = e.target.closest('[data-l]'); if (b) { lang = b.dataset.l; panel(); $('lang').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } };
  panel();
  addEventListener('message', (e) => { const h = e.source === inline.contentWindow && e.origin === location.origin && Number(e.data && e.data.clinicPanel); if (h > 300 && h < 4000) inline.style.height = h + 'px'; });
  const pop = document.createElement('dialog'); pop.className = 'pop'; pop.setAttribute('aria-label', 'Booking sample'); pop.innerHTML = '<div class="pbar"><strong></strong><button type="button">Close</button></div>'; document.body.append(pop);
  pop.querySelector('strong').textContent = 'Booking at ' + name; pop.querySelector('button').onclick = () => pop.close();
  pop.addEventListener('close', () => { if (pop.open) return; pop.querySelector('iframe')?.remove(); document.documentElement.style.overflow = ''; });
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { $(g.dataset.go).scrollIntoView(); return; }
    const c = e.target.closest('[data-chat]'); if (!c) return;
    pop.querySelector('iframe')?.remove(); pop.append(frame(c.dataset.chat)); document.documentElement.style.overflow = 'hidden'; pop.showModal();
  });

  /* the 3D treatment player */
  const draw = (i, a, f) => { $(i).innerHTML = a.map(f).join(''); };
const CARE = {
  clean: ['Cleaning', 'Tartar and stains that a brush cannot remove are lifted off, then the tooth is polished.', 'One visit, about 30 to 45 minutes', 'Some tickling; sensitive teeth may tingle'],
  braces: ['Braces', 'A light wire pulls crooked teeth into line, a little at every visit.', 'About 1 to 2 years, a visit each month', 'Tight for a few days after each visit'],
  implant: ['Implant', 'A small screw replaces the lost root. A post and a new tooth are fixed on top.', 'About 3 to 6 months, with healing time', 'Done under numbing; sore for a few days'],
  root: ['Root canal', 'The infected part inside the tooth is cleaned, filled and covered with a cap, so your own tooth stays.', 'Usually 1 to 3 visits', 'Done under numbing; tender for a few days'],
};
draw('tabs', Object.entries(CARE), ([k, c]) => `<button role="tab" data-k="${k}">${c[0]}</button>`);
const ui = window.clinic3d = { tab: 'clean', v: 0, play: !matchMedia('(prefers-reduced-motion: reduce)').matches }, step = $('step'), play = $('play');
const icon = () => { play.innerHTML = ui.play ? '<svg width="18" height="18" fill="#fff"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' : '<svg width="18" height="18" fill="#fff"><path d="M4 1l13 8-13 8z"/></svg>'; play.setAttribute('aria-label', ui.play ? 'Pause' : 'Play'); };
ui.show = () => { step.value = ui.v * 100; step.style.setProperty('--p', ui.v * 100 + '%'); };
const pick = (k) => { ui.tab = k; ui.v = 0; ui.show(); const c = CARE[k]; $('cT').textContent = c[0]; $('cP').textContent = c[1]; $('cW').textContent = c[2]; $('cF').textContent = c[3]; $('cB').textContent = `Book for ${c[0].toLowerCase()}`; $('cB').dataset.chat = c[0]; document.querySelectorAll('#tabs button').forEach((b) => { b.setAttribute('aria-selected', b.dataset.k === k); }); };
$('tabs').onclick = (e) => { const k = e.target.dataset.k; if (k) { pick(k); ui.play = !matchMedia('(prefers-reduced-motion: reduce)').matches; icon(); } };
$('tabs').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('tabs').children], n = l[(l.indexOf(document.activeElement) + d + l.length) % l.length]; n.focus(); n.click(); };
step.oninput = () => { ui.play = false; ui.v = step.value / 100; ui.show(); icon(); }; play.onclick = () => { ui.play = !ui.play; if (ui.play && ui.v >= 1) ui.v = 0; icon(); };
  pick('clean'); icon();
  const byName = { Implant: 'implant', 'Braces and aligners': 'braces', 'Root canal': 'root' };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go=care]') && byName[H[at].name]) { pick(byName[H[at].name]); icon(); } }, true);

  /* the talking doctor: moves silently while on screen; a tap plays him with sound, another tap stops */
  {
const b = document.getElementById('hear'), t = b.querySelector('span'), c = document.getElementById('says'), v = document.getElementById('doc-video'), face = b.closest('.face'), label = c.textContent;
const lines = [[0, 'Hello! Welcome to Smile Dental Clinic.'], [3.5, 'First, I\'ll show you the problem.'], [5.65, 'Then I\'ll explain your choices,'], [7.45, 'and tell you the cost, before we begin.']];
/* he says the sample clinic's name first; for any other name he starts after it */
const own = name === 'Smile Dental Clinic', from = own ? 0 : 3.45;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let on = false, since = 0, seen = false;
const text = (s) => { if (c.textContent !== s) c.textContent = s; };
const quiet = () => { v.muted = true; v.loop = true; if (seen && !calm) v.play().catch(() => {}); else v.pause(); };
const off = (msg) => { on = false; face.classList.remove('talking'); t.textContent = msg || 'Hear the doctor'; text(label); quiet(); };
const start = async () => {
  on = true; since = Date.now(); t.textContent = 'Starting...'; v.loop = false; v.muted = false; v.volume = 1;
  for (let n = 0; n < 2 && on; n++) { /* one quiet second try if the network drops the file */
    try { if (n) v.load(); v.currentTime = from; await v.play(); if (on) { face.classList.add('talking'); t.textContent = 'Stop'; } return; }
    catch (e) { if (e.name === 'AbortError' && !on) return; }
  }
  if (on) off('Tap once more');
};
b.onclick = () => { if (!on) start(); else if (Date.now() - since > 700) off(); }; /* a double tap must not stop it */
v.ontimeupdate = () => { if (on && !v.paused) text(lines.filter((l) => l[0] <= v.currentTime + .1).pop()[1]); };
v.onended = () => off();
new IntersectionObserver((l, o) => { if (l.at(-1).isIntersecting) { v.preload = 'auto'; o.disconnect(); } }, { rootMargin: '900px' }).observe(face); /* ready before the tap */
new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; if (on) { if (!seen) off(); } else quiet(); }, { threshold: .15 }).observe(face);
  }
})();
