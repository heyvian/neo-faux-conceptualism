async function randomizeSpotlight(section) {
  const grid = section.querySelector('.spotlight-grid');
  const response = await fetch(section.querySelector('.section-heading a').href);
  if (!response.ok) return;

  const dictionary = new DOMParser().parseFromString(await response.text(), 'text/html');
  const entries = [...dictionary.querySelectorAll('[data-entry]')].map(row => ({
    term: row.querySelector('.word-row a[href]'),
    part: row.querySelector('.part'),
    definition: row.querySelector('.definition-copy p'),
  })).filter(entry => entry.term && entry.part && entry.definition);
  if (entries.length < 3) return;

  const cards = [];
  for (let index = 0; index < 3; index += 1) {
    const choice = index + Math.floor(Math.random() * (entries.length - index));
    [entries[index], entries[choice]] = [entries[choice], entries[index]];
    const { term, part, definition } = entries[index];
    const card = grid.firstElementChild.cloneNode(true);
    const link = card.querySelector('h3 a');
    link.textContent = term.textContent;
    link.href = new URL(term.getAttribute('href'), response.url).href;
    card.querySelector('.part').textContent = part.textContent;
    card.querySelector('.definition-copy p').textContent = definition.textContent;
    cards.push(card);
  }
  grid.replaceChildren(...cards);
}

const spotlight = document.querySelector('[data-random-spotlight]');
if (spotlight) randomizeSpotlight(spotlight).catch(() => {
  // The homepage already includes readable entries for offline or script-free visits.
});
