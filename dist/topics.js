const topics = [
  { showAt: 18, singAt: 24, until: 31, text: "Alle som har fått fartsbot på vei til ferie." },
  { showAt: 33, singAt: 39, until: 47, text: "Alle som har vinket til feil bil og satt seg inn." },
  { showAt: 59, singAt: 65, until: 73, text: "Alle som har sendt en flørtete melding til feil person." },
  { showAt: 82, singAt: 88, until: 96, text: "Alle som har låst seg ute i bare morgenkåpa." },
  { showAt: 105, singAt: 111, until: 119, text: "Alle som har møtt opp til et selskap på feil dag." },
  { showAt: 130, singAt: 136, until: 144, text: "Alle guttene synger med!" },
  { showAt: 153, singAt: 159, until: 167, text: "Alle jentene synger med!" },
  { showAt: 177, singAt: 183, until: 191, text: "Alle som har prøvd å åpne feil hotellrom med nøkkelkortet." },
  { showAt: 201, singAt: 207, until: 215, text: "Alle som har glemt hvor de parkerte og lett i feil etasje." },
  { showAt: 222, singAt: 228, until: 235, text: "Nå synger alle med!" }
];

const songDuration = topics.at(-1).until;

function validateTopics(entries) {
  if (!Array.isArray(entries) || !entries.length) {
    throw new Error('Legg til minst én påstand.');
  }
  const ordered = entries.map((entry, index) => {
    const { text, showAt, singAt, until } = entry ?? {};
    if (typeof text !== 'string' || !text.trim() || text.length > 240 ||
        ![showAt, singAt, until].every(Number.isInteger) ||
        showAt < 0 || showAt >= singAt || singAt >= until || until > songDuration) {
      throw new Error('Sjekk teksten og tidene for påstand ' + (index + 1) + '. Visning, sangstart og slutt må være i stigende rekkefølge.');
    }
    return { text: text.trim(), showAt, singAt, until };
  }).sort((a, b) => a.showAt - b.showAt);
  if (ordered.some((entry, index) => index > 0 && ordered[index - 1].until > entry.showAt)) {
    throw new Error('To påstander overlapper. Avslutt den første før den neste vises.');
  }
  return ordered;
}

async function loadPublishedTopics() {
  try {
    const response = await fetch('published-topics.json', { cache: 'no-store' });
    if (response.ok) return validateTopics(await response.json());
  } catch {
    // A temporary connection issue must not stop karaoke.
  }
  return null;
}

function readTopics(value) {
  if (value) {
    try {
      return validateTopics(JSON.parse(value));
    } catch {
      // Keep the built-in schedule available if the saved plan cannot be read.
    }
  }
  return topics;
}
