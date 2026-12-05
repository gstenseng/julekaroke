const el = id => document.getElementById(id);
const plan = el('topic-plan');
const storageKey = 'julekaraoke.topic-plan';

function renumberTopics() {
  [...plan.children].forEach((row, index) => {
    row.querySelector('legend').textContent = 'Påstand ' + (index + 1);
  });
}

function addTopic(entry = {}) {
  const row = el('topic-template').content.firstElementChild.cloneNode(true);
  row.querySelector('[name="topic-text"]').value = entry.text ?? '';
  row.querySelector('[name="show-at"]').value = entry.showAt ?? '';
  row.querySelector('[name="sing-at"]').value = entry.singAt ?? '';
  row.querySelector('[name="until"]').value = entry.until ?? '';
  row.querySelector('.remove-topic').onclick = () => {
    row.remove();
    renumberTopics();
    invalidateLink();
  };
  plan.append(row);
  renumberTopics();
  return row;
}

function invalidateLink() {
  el('url').hidden = true;
  el('url').value = '';
  el('message').textContent = '';
}

function getPlan() {
  return validateTopics([...plan.children].map(row => ({
    text: row.querySelector('[name="topic-text"]').value,
    showAt: row.querySelector('[name="show-at"]').valueAsNumber,
    singAt: row.querySelector('[name="sing-at"]').valueAsNumber,
    until: row.querySelector('[name="until"]').valueAsNumber
  })));
}

let savedPlan;
try {
  savedPlan = localStorage.getItem(storageKey);
} catch {
  // The editor still works when browser storage is unavailable.
}
readTopics(savedPlan).forEach(addTopic);

el('host').addEventListener('input', invalidateLink);
el('add-topic').onclick = () => {
  invalidateLink();
  addTopic().querySelector('[name="topic-text"]').focus();
};

el('save-topics').onclick = () => {
  const message = el('topic-message');
  try {
    const entries = getPlan();
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      message.textContent = 'Påstandene er lagret i denne nettleseren.';
    } catch {
      message.textContent = 'Nettleseren kunne ikke lagre påstandene. Du kan fortsatt lage en deltakerlenke.';
    }
  } catch (error) {
    message.textContent = error.message;
  }
};

el('host').addEventListener('submit', async event => {
  event.preventDefault();
  invalidateLink();
  const field = el('url');
  const timestamp = new Date(el('time').value).getTime();
  if (!(timestamp > Date.now())) {
    el('message').textContent = 'Velg et tidspunkt frem i tid.';
    return;
  }
  let entries;
  try {
    entries = getPlan();
  } catch (error) {
    el('message').textContent = error.message;
    return;
  }
  const url = new URL('./', location.href);
  const data = new URLSearchParams({start: String(timestamp)});
  data.set('pastander', JSON.stringify(entries));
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
