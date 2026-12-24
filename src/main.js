import '@fontsource-variable/figtree';
import './stijl.css';
import { FocusTimer } from './kern/timer.js';
import { Geluid } from './kern/geluid.js';
import { Podium } from './kern/podium.js';
import { slijp } from './kern/glas.js';
import { werelden } from './werelden/index.js';

const $ = id => document.getElementById(id);
const rustig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const timer = new FocusTimer(10), geluid = new Geluid();

/* --- onthouden: voorkeuren blijven, een lopende timer overleeft een herlaadbeurt --- */
const opslag = (plek, sleutel) => ({
  lees() { try { return JSON.parse(plek().getItem(sleutel)) || {}; } catch { return {}; } },
  schrijf(o) { try { plek().setItem(sleutel, JSON.stringify(o)); } catch { /* privévenster: niets bewaren */ } },
});
const voorkeur = opslag(() => localStorage, 'klastimer'), sessie = opslag(() => sessionStorage, 'klastimer-loopt');
const bewaar = o => voorkeur.schrijf({ ...voorkeur.lees(), ...o });
const begin = voorkeur.lees(), liep = sessie.lees(); // eerst lezen: elke timermelding overschrijft de sessie

let podium;
try { podium = new Podium(document.body); } catch (e) {
  $('sluier').textContent = 'Deze browser kan de werelden niet tonen, omdat WebGL uitstaat.';
  throw e;
}

/* --- werelden --- */
const gebouwd = {};
let info, wereld, beurt = 0;
const beeldVan = id => `${import.meta.env.BASE_URL}beeld/${id}.jpg`;
const wacht = ms => new Promise(r => setTimeout(r, ms));

async function kies(id) {
  const nieuw = werelden.find(w => w.id === id) || werelden[0], ik = ++beurt;
  $('sluier').classList.remove('weg');
  if (wereld) await wacht(rustig ? 0 : 450);
  try {
    if (!gebouwd[nieuw.id]) { const m = await nieuw.laad(); await wacht(30); gebouwd[nieuw.id] ??= m.default(podium.r); }
  } catch (e) {
    console.error(e);
    if (ik === beurt) $('sluier').textContent = 'Deze wereld kon niet laden. Controleer de internetverbinding en herlaad de pagina.';
    return;
  }
  if (ik !== beurt) return;
  info = nieuw; wereld = gebouwd[nieuw.id];
  podium.toon(wereld); geluid.sfeer(info.id); bewaar({ wereld: info.id });
  $('bWereld').querySelector('img').src = beeldVan(info.id);
  $('bWereld').querySelector('span').textContent = info.naam;
  $('bWereld').setAttribute('aria-label', `Wereld kiezen, nu ${info.naam}`);
  document.querySelectorAll('.kaart').forEach(k => k.setAttribute('aria-pressed', k.dataset.id === info.id));
  toon(); beeld(0);
  $('sluier').classList.add('weg');
}

for (const w of werelden) {
  const k = document.createElement('button');
  k.className = 'kaart'; k.dataset.id = w.id;
  k.innerHTML = `<img alt="" src="${beeldVan(w.id)}"><div><span>${w.graad}, ${w.leeftijd}</span><b>${w.naam}</b><span>${w.zin}</span></div>`;
  k.onclick = () => { sluit(); if (w.id !== info?.id) kies(w.id); };
  $('kaarten').append(k);
}

/* --- zwevende panelen --- */
const panelen = [['bWereld', 'pWereld'], ['bTijd', 'pTijd']];
function sluit(behalve) {
  for (const [b, p] of panelen) if (p !== behalve) { $(p).hidden = true; $(b).setAttribute('aria-expanded', false); }
}
for (const [b, p] of panelen) $(b).onclick = () => {
  const open = $(p).hidden;
  sluit(p); $(p).hidden = !open; $(b).setAttribute('aria-expanded', open); beweeg();
  if (open) $(p).querySelector('[aria-pressed=true],button')?.focus({ preventScroll: true });
};
addEventListener('pointerdown', e => { if (!e.target.closest('.paneel,#bWereld,#bTijd')) sluit(); });

/* --- timer en bediening --- */
let zeker = false, bijnaGehoord = false, vorigeTijd = '', vorigeStatus = '', wakker;
const aan = id => $(id).getAttribute('aria-pressed') === 'true';
const PAUZE = '<svg class="vol" viewBox="0 0 24 24"><path d="M8 6v12M16 6v12" stroke-width="4"/></svg>Pauze', VERDER = '<svg class="vol" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg>Verder';

function klok() {
  const s = Math.ceil(timer.remaining / timer.total * timer.minutes * 60 - 1e-3);
  const t = aan('bSec') || (s < 60 && s > 0) ? `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` : `${Math.ceil(s / 60)}<small>min</small>`;
  if (t !== vorigeTijd) {
    $('tijd').innerHTML = vorigeTijd = t;
    document.title = timer.state === 'idle' ? 'Klastimer' : `${t.replace(/<\/?small>/g, ' ').trim()} · Klastimer`;
  }
  const st = timer.state === 'done' ? info?.einde : timer.state === 'paused' ? 'Pauze' : timer.state === 'running' ? wereld?.status(timer.progress) : '';
  if (st !== vorigeStatus) $('status').textContent = vorigeStatus = st || '';
}

function toon() {
  const s = timer.state, loopt = s === 'running' || s === 'paused';
  $('gKlaar').hidden = s !== 'idle'; $('bWereld').hidden = loopt && zeker; document.body.classList.toggle('bezig', s !== 'idle'); $('gLoopt').hidden = !loopt || zeker; $('gZeker').hidden = !loopt || !zeker; $('gGedaan').hidden = s !== 'done';
  $('bPauze').innerHTML = s === 'paused' ? VERDER : PAUZE;
  $('bTijd').querySelector('b').textContent = timer.minutes;
  $('schuif').value = timer.minutes; $('schuif').style.setProperty('--v', `${(timer.minutes - 1) / 59 * 100}%`); $('schuif').setAttribute('aria-valuetext', `${timer.minutes} minuten`);
  document.querySelectorAll('.snel button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === timer.minutes));
  document.body.classList.toggle('gedaan', s === 'done');
  vorigeTijd = ''; klok(); beweeg();
}

async function houdWakker(ja) {
  try { if (ja) wakker = await navigator.wakeLock?.request('screen'); else { await wakker?.release(); wakker = null; } } catch { /* niet elk toestel kan dit */ }
}

timer.on(e => {
  if (e === 'minutes') bewaar({ minuten: timer.minutes });
  if (e === 'start') bijnaGehoord = false;
  if (e === 'start' || e === 'resume' || (e === 'restore' && timer.state === 'running')) { geluid.flow(true); houdWakker(true); }
  if (e === 'pause' || e === 'stop' || e === 'done') { geluid.flow(false); houdWakker(false); }
  if (e === 'done') geluid.klaar();
  sessie.schrijf(timer.state === 'running' || timer.state === 'paused' ? timer.save() : {});
  zeker = false; toon();
});

const start = duur => { sluit(); if (geluid.on) geluid.init(); timer.start(duur); };
const pauze = () => { if (geluid.on) geluid.init(); timer.state === 'paused' ? timer.resume() : timer.pause(); };
$('bMin').onclick = () => timer.setMinutes(timer.minutes - 1);
$('bPlus').onclick = () => timer.setMinutes(timer.minutes + 1);
$('schuif').oninput = e => timer.setMinutes(+e.target.value);
document.querySelectorAll('.snel button').forEach(b => { b.onclick = () => timer.setMinutes(+b.dataset.m); });
$('bStart').onclick = () => start();
$('bVoorbeeld').onclick = () => start(40000);
$('bPauze').onclick = pauze;
$('bStop').onclick = () => { zeker = true; toon(); $('bNee').focus(); };
$('bNee').onclick = () => { zeker = false; toon(); };
$('bJa').onclick = $('bOpnieuw').onclick = () => timer.stop();

const schakelaar = (id, doe, sleutel = id) => {
  const zet = v => { $(id).setAttribute('aria-pressed', v); doe(v); };
  $(id).onclick = () => { zet(!aan(id)); bewaar({ [sleutel]: aan(id) }); };
  if (begin[sleutel] !== undefined) zet(begin[sleutel]);
};
schakelaar('bGeluid', v => { if (v && navigator.userActivation?.isActive !== false) geluid.init(); geluid.set(v); }, 'muziek');
schakelaar('bSec', () => { vorigeTijd = ''; klok(); });
if (!document.documentElement.requestFullscreen) $('bVol').hidden = true;
$('bVol').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); };

/* --- de bediening trekt zich terug terwijl de klas werkt --- */
let rustklok;
function beweeg() {
  document.body.classList.remove('rust');
  clearTimeout(rustklok);
  if (timer.state !== 'running' || zeker || panelen.some(([, p]) => !$(p).hidden)) return;
  rustklok = setTimeout(() => {
    if (matchMedia('(hover:hover)').matches && document.querySelector('.ui:hover')) return beweeg(); // muis rust op een knop
    if (document.activeElement?.matches(':focus-visible')) return; // wie met het toetsenbord werkt, houdt zijn knoppen
    document.activeElement?.blur?.(); document.body.classList.add('rust');
  }, 4000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, beweeg, { passive: true });

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape') { const open = panelen.find(([, p]) => !$(p).hidden); sluit(); if (open) $(open[0]).focus(); return; }
  if (e.key === ' ' && !e.target.closest?.('button,input')) {
    e.preventDefault();
    if (timer.state === 'idle') start(); else if (timer.state !== 'done') pauze();
    return;
  }
  const knop = { g: 'bGeluid', s: 'bSec', f: 'bVol', w: 'bWereld' }[e.key.toLowerCase()];
  if (knop && !$(knop).hidden) $(knop).click();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && timer.state === 'running') houdWakker(true); });
addEventListener('resize', () => podium.maat());
// Ook in een tabblad op de achtergrond moet het eindsignaal klinken; daar staat de beeldlus stil.
setInterval(() => timer.tick(), 500);

/* --- beeldlus --- */
let T = 4, vloeiend = 0, laatste = 0;
function beeld(dt) {
  timer.tick();
  if (timer.state === 'running') {
    klok();
    if (!bijnaGehoord && timer.minutes > 1 && timer.remaining <= timer.total / timer.minutes) { bijnaGehoord = true; geluid.bijna(); }
  }
  T += dt * (timer.state === 'paused' ? .15 : rustig ? .3 : 1);
  const doel = timer.state === 'idle' ? 0 : timer.progress;
  vloeiend = Math.abs(doel - vloeiend) < .002 || rustig ? doel : vloeiend + (doel - vloeiend) * Math.min(1, dt * 2.4);
  wereld.zet(vloeiend, T, timer.state === 'done' && vloeiend > .995, dt);
  podium.teken(); etiket();
}

// Een wereld kan een naam en weetje tonen bij iets in beeld, zoals een planeet.
let etiketNaam;
function etiket() {
  const e = wereld.etiket?.(), el = $('etiket');
  if (!e) { el.style.opacity = 0; return; }
  if (e.naam !== etiketNaam) { etiketNaam = e.naam; el.children[0].textContent = e.naam; el.children[1].textContent = e.weetje; }
  const b = el.offsetWidth / 2 + 16, x = Math.min(innerWidth - b, Math.max(b, e.x * innerWidth)), y = Math.min(innerHeight - 150, e.y * innerHeight);
  el.style.opacity = e.o; el.style.transform = `translate(${x}px,${y}px) translateX(-50%)`;
}
function lus(nu) {
  requestAnimationFrame(lus);
  const dt = (nu - laatste) / 1000;
  laatste = nu;
  if (!wereld) return;
  beeld(Math.min(.05, Math.max(0, dt)));
  podium.bewaak(dt);
}

document.querySelectorAll('.glas').forEach(slijp);
if (begin.minuten) timer.setMinutes(begin.minuten);
await kies(begin.wereld || 'weide');
if (liep.minutes) timer.load(liep);
toon();
requestAnimationFrame(lus);
