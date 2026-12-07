const controls = document.querySelector('[data-search]');
const toolbar = controls.closest('.dictionary-toolbar');
const dictionary = toolbar.closest('.dictionary-copy');
const navigation = document.querySelector('.print-index');
const mobile = matchMedia('(width < 54rem)');
const input = controls.querySelector('input');
const count = document.querySelector('[data-count]');
const empty = document.querySelector('[data-empty]');
const groups = [...document.querySelectorAll('[data-group]')].map((node) => ({
  node,
  link: document.querySelector(`[data-letter-link][href="#${CSS.escape(node.id)}"]`),
  entries: [...node.querySelectorAll('[data-entry]')].map((entry) => ({
    entry,
    text: normalize(entry.textContent + ' ' + entry.dataset.searchText)
  }))
}));

function normalize(text) {
  return text.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase();
}

function measureToolbar() {
  dictionary.style.setProperty('--dictionary-toolbar-height', `${toolbar.offsetHeight}px`);
}

function syncToolbar() {
  const pinned = mobile.matches
    && toolbar.getBoundingClientRect().top <= navigation.getBoundingClientRect().bottom + .5;
  if (pinned === toolbar.hasAttribute('data-pinned')) return;
  toolbar.toggleAttribute('data-pinned', pinned);
  measureToolbar();
}

function filter() {
  const tokens = normalize(input.value).trim().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const { node, link, entries } of groups) {
    let visible = 0;
    for (const { entry, text } of entries) {
      const match = tokens.every((token) => text.includes(token));
      entry.hidden = !match;
      if (match) visible += 1;
    }
    node.hidden = !visible;
    if (link) link.hidden = !visible;
    total += visible;
  }
  count.textContent = `${total} ${total === 1 ? 'entry' : 'entries'}`;
  empty.hidden = total !== 0;
}

controls.hidden = false;
input.value = new URLSearchParams(location.search).get('q') || '';
input.addEventListener('input', filter);
filter();
syncToolbar();
measureToolbar();
new ResizeObserver(() => {
  syncToolbar();
  measureToolbar();
}).observe(toolbar);
mobile.addEventListener('change', syncToolbar);
window.addEventListener('scroll', syncToolbar, { passive: true });
