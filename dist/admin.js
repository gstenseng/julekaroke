const el = id => document.getElementById(id);

el('host').addEventListener('submit', async event => {
  event.preventDefault();
  const field = el('url');
  const timestamp = new Date(el('time').value).getTime();
  if (!(timestamp > Date.now())) {
    field.hidden = true;
    field.value = '';
    el('message').textContent = 'Velg et tidspunkt frem i tid.';
    return;
  }
  const url = new URL('./', location.href);
  const data = new URLSearchParams({start: String(timestamp)});
  if (el('lyrics').value.trim()) data.set('tekst', el('lyrics').value.trim());
  url.hash = data.toString();
  field.value = url.href;
  field.hidden = false;
  try {
    await navigator.clipboard.writeText(url.href);
    el('message').textContent = 'Deltakerlenken er kopiert.';
  } catch {
    field.focus();
    field.select();
    el('message').textContent = 'Kopier deltakerlenken fra feltet.';
  }
});

const formatTime = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
for (const { showAt, singAt, text } of topics) {
  const item = document.createElement('li');
  item.textContent = formatTime(showAt) + ' – ' + text + ' Syng ca. ' + formatTime(singAt) + '.';
  el('topic-plan').append(item);
}
