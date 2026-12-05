const cues = [
  [8, 20, 'Reis deg og syng', 'Alle som har spolt en kassett med blyant'],
  [26, 38, 'Reis deg og syng', 'Alle som har sneket seg hjem fra fest for å se ferdig en serie'],
  [44, 55, 'Reis deg og syng', 'Alle som har sagt «jeg tar bare én» og kommet hjem etter to'],
  [61, 72, 'Reis deg og syng', 'Alle som har fått kink av å ta på sokkene'],
  [78, 100, 'Alle opp og syng', 'Hele rommet – dette er deres refreng!'],
  [105, 118, 'Reis deg og syng', 'Alle som har sendt en flørtete melding til feil person'],
  [122, 145, 'Solo · resten setter seg', 'Den som har bursdag neste gang. Ved lik dato velger konferansieren én.'],
  [148, 161, 'Reis deg og syng', 'Alle som har brukt lesebrillene til å lete etter lesebrillene'],
  [166, 176, 'Reis deg og syng', 'Alle som har bestilt nattmat før klokka ti'],
  [180, 241, 'Alle opp og syng', 'Hele rommet – gi alt i siste refreng!']
];
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
const scheduled = Number(params.get('start'));
const sharedText = params.get('tekst') || '';
let start = scheduled || null;
const timed = sharedText.split(/\r?\n/).flatMap(row => {
  const match = row.match(/^\[(\d+):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);
  return match ? [[Number(match[1]) * 60 + Number(match[2]), match[3]]] : [];
}).sort((a,b) => a[0]-b[0]);
el('fallback').hidden = Boolean(sharedText);
el('line').textContent = timed.length ? '' : sharedText;
for (const [, , label, claim] of cues) {
  const item = document.createElement('li');
  item.textContent = label + ' – ' + claim;
  el('list').append(item);
}
function tick() {
  const seconds = start === null ? 0 : (Date.now() - start) / 1000;
  const remaining = Math.ceil(-seconds);
  const count = Math.floor(Math.max(0, seconds));
  const clock = remaining > 0 ? 'Starter om ' + remaining + ' sek' :
    Math.floor(count/60) + ':' + String(count%60).padStart(2,'0');
  if (el('timer').textContent !== clock) el('timer').textContent = clock;
  const cue = cues.find(([from, to]) => from <= seconds && seconds < to);
  const label = cue?.[2] || (remaining > 0 ? 'Venter på sangstart' : start === null ? 'Klar?' : seconds >= 241 ? 'Ferdig' : 'Pause');
  const claim = cue?.[3] || (seconds >= 241 ? 'Takk for sangen!' : start === null || remaining > 0 ? 'Gjør deg klar til å synge!' : 'Sett dere til neste påstand');
  if (el('action').textContent !== label) el('action').textContent = label;
  if (el('claim').textContent !== claim) el('claim').textContent = claim;
  if (timed.length) el('line').textContent = timed.filter(item => item[0] <= seconds).at(-1)?.[1] || '';
}
el('start').hidden = Boolean(scheduled);
el('host').hidden = Boolean(scheduled);
el('start').onclick = () => {
  start = Date.now();
  el('start').hidden = true;
  el('reset').hidden = false;
  tick();
};
el('reset').onclick = () => {
  start = null;
  el('start').hidden = false;
  el('reset').hidden = true;
  tick();
};
el('generate').onclick = async () => {
  const timestamp = new Date(el('time').value).getTime();
  if (!(timestamp > Date.now())) {
    el('message').textContent = 'Velg et tidspunkt frem i tid.';
    return;
  }
  const url = new URL(location.href);
  const data = new URLSearchParams({start: String(timestamp)});
  if (el('lyrics').value.trim()) data.set('tekst', el('lyrics').value.trim());
  url.hash = data.toString();
  el('url').value = url.href;
  el('url').hidden = false;
  try {
    await navigator.clipboard.writeText(url.href);
    el('message').textContent = 'Deltakerlenken er kopiert.';
  } catch {
    el('url').select();
    el('message').textContent = 'Kopier deltakerlenken fra feltet.';
  }
};
tick();
setInterval(tick, 250);
