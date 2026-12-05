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
      plan.replaceChildren();
      readTopics(savedPlan).forEach(addTopic);
      restoreButton.hidden = true;
      message.textContent = 'Det lokale utkastet er hentet. Publiser det for å bruke det på alle enheter.';
    };
  }
} catch {
  // Browser storage is only needed to import an old draft.
}

el('host').addEventListener('input', event => {
  if (event.target.id !== 'github-token') invalidateLink();
});
el('add-topic').onclick = () => {
  addTopic().querySelector('[name="topic-text"]').focus();
};

const contentsUrl = 'https://api.github.com/repos/gstenseng/julekaroke/contents/dist/published-topics.json';

async function githubRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    redirect: 'error',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    }
  });
  if (!response.ok) {
    if (response.status === 409) throw new Error('Oppsettet ble endret på GitHub. Last siden på nytt før du prøver igjen.');
    if ([401, 403, 404].includes(response.status)) {
      throw new Error('Sjekk at GitHub-tokenet har Contents: Read and write for gstenseng/julekaroke.');
    }
    throw new Error('GitHub svarte med feil ' + response.status + '. Prøv igjen.');
  }
  return response.json();
}

publishButton.onclick = async () => {
  const tokenInput = el('github-token');
  const token = tokenInput.value.trim();
  tokenInput.value = '';
  publishButton.disabled = true;
  try {
    const entries = getPlan();
    if (!token.startsWith('github_pat_')) throw new Error('Oppgi en fine-grained GitHub-token for å publisere.');
    message.textContent = 'Lagrer på GitHub …';
    const remote = await githubRequest(contentsUrl + '?ref=main', token);
    const bytes = Uint8Array.from(atob(remote.content), char => char.charCodeAt(0));
    const remotePlan = validateTopics(JSON.parse(new TextDecoder().decode(bytes)));
    const edited = JSON.stringify(entries);
    if (JSON.stringify(remotePlan) === edited) {
      publishedPlan = entries;
      message.textContent = 'Dette oppsettet ligger allerede på GitHub.';
      return;
    }
    if (JSON.stringify(remotePlan) !== JSON.stringify(publishedPlan)) {
      throw new Error('Oppsettet på GitHub er nyere enn skjemaet. Last siden på nytt etter at publiseringen er ferdig.');
    }
    const json = JSON.stringify(entries, null, 2) + '\n';
    const content = btoa(Array.from(new TextEncoder().encode(json), byte => String.fromCharCode(byte)).join(''));
    await githubRequest(contentsUrl, token, {
      method: 'PUT',
      body: JSON.stringify({ message: 'Oppdater julekaraoke-påstandene', content, sha: remote.sha, branch: 'main' })
    });
    publishedPlan = entries;
    message.textContent = 'Lagret på GitHub. Oppsettet vises på alle enheter når GitHub Pages er ferdig med å publisere.';
  } catch (error) {
    message.textContent = error.message;
  } finally {
    publishButton.disabled = false;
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
