const el = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
const timestamp = Number(params.get('start'));
const scheduled = Number.isFinite(timestamp) && timestamp > 0 ? timestamp : null;
const sharedText = params.get('tekst') || '';
let start = scheduled || null;
const timed = sharedText.split(/\r?\n/).flatMap(row => {
  const match = row.match(/^\[(\d+):(\d{2}(?:\.\d+)?)\]\s*(.*)$/);
  return match ? [[Number(match[1]) * 60 + Number(match[2]), match[3]]] : [];
}).sort((a,b) => a[0]-b[0]);
el('fallback').hidden = Boolean(sharedText);
el('line').textContent = timed.length ? '' : sharedText;
function tick() {
  const seconds = start === null ? 0 : (Date.now() - start) / 1000;
  const remaining = Math.ceil(-seconds);
  const count = Math.floor(Math.max(0, seconds));
  const clock = remaining > 0 ? 'Starter om ' + remaining + ' sek' :
    Math.floor(count/60) + ':' + String(count%60).padStart(2,'0');
  if (el('timer').textContent !== clock) el('timer').textContent = clock;
  if (timed.length) el('line').textContent = timed.filter(item => item[0] <= seconds).at(-1)?.[1] || '';
}
el('start').hidden = Boolean(scheduled);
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
