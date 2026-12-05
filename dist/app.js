const topics = [
  [33, 46, 'Har du spolt en kassett med blyant?'],
  [86, 101, 'Har du sneket deg hjem fra fest for å se ferdig en serie?'],
  [131, 146, 'Har du sendt en flørtete melding til feil person?'],
  [188, 201, 'Har du brukt lesebrillene til å lete etter lesebrillene?'],
  [202, 240, 'Nå kan alle synge med!']
];

const el = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
const timestamp = Number(params.get('start'));
const songDuration = topics.at(-1)[1];
const scheduled = Number.isFinite(timestamp) && timestamp > 0 &&
  Date.now() - timestamp < songDuration * 1000 ? timestamp : null;
const sharedText = params.get('tekst') || '';
let start = scheduled || null;
const timed = sharedText.split(/\r?\n/).flatMap(row => {
  const match = row.match(/^\[(\d+):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);
  return match ? [[Number(match[1]) * 60 + Number(match[2]), match[3]]] : [];
}).sort((a,b) => a[0]-b[0]);
el('fallback').hidden = Boolean(sharedText);
el('line').textContent = timed.length ? '' : sharedText;
const topic = el('topic');

function tick() {
  const seconds = start === null ? 0 : (Date.now() - start) / 1000;
  const remaining = Math.ceil(-seconds);
  const count = Math.floor(Math.max(0, seconds));
  const clock = remaining > 0 ? 'Starter om ' + remaining + ' sek' :
    Math.floor(count/60) + ':' + String(count%60).padStart(2,'0');
  if (el('timer').textContent !== clock) el('timer').textContent = clock;
  const activeTopic = topics.find(([from, to]) => seconds >= from && seconds < to);
  const message = activeTopic?.[2] || (seconds >= songDuration ? 'Takk for sangen!' : 'Følg med her for instruksjoner');
  if (topic.textContent !== message) topic.textContent = message;
  if (timed.length) el('line').textContent = timed.filter(item => item[0] <= seconds).at(-1)?.[1] || '';
}
el('start').hidden = Boolean(scheduled);
el('start-help').hidden = Boolean(scheduled);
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
tick();
setInterval(tick, 250);
