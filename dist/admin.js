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
  el('publish-payload').hidden = true;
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

let publishedPlan;
const message = el('topic-message');
const publishButton = el('publish-topics');
const restoreButton = el('restore-topics');

loadPublishedTopics().then(entries => {
  publishedPlan = entries;
  (entries ?? topics).forEach(addTopic);
  el('add-topic').disabled = false;
  publishButton.disabled = !entries;
  if (!entries) message.textContent = 'Kunne ikke hente det publiserte oppsettet. Last siden på nytt før du publiserer.';
});

try {
  const savedPlan = localStorage.getItem(storageKey);
  if (savedPlan) {
    restoreButton.hidden = false;
    restoreButton.onclick = () => {
      invalidateLink();
      plan.replaceChildren();
      readTopics(savedPlan).forEach(addTopic);
      restoreButton.hidden = true;
      message.textContent = 'Det lokale utkastet er hentet. Publiser det for å bruke det på alle enheter.';
    };
  }
} catch {
  // Browser storage is only needed to import an old draft.
}

el('host').addEventListener('input', invalidateLink);
el('add-topic').onclick = () => {
  addTopic().querySelector('[name="topic-text"]').focus();
};

publishButton.onclick = async () => {
  const field = el('publish-payload');
  field.hidden = true;
  try {
    field.value = JSON.stringify({ base: publishedPlan, entries: getPlan() });
    try {
      await navigator.clipboard.writeText(field.value);
      message.textContent = 'Oppsettet er kopiert. Åpne GitHub og lim det inn i Karaokeoppsett.';
    } catch {
      field.hidden = false;
      field.focus();
      field.select();
      message.textContent = 'Kopier oppsettet fra feltet og lim det inn på GitHub.';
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
