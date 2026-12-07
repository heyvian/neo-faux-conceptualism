const controls = document.querySelector('[data-search]');
const toolbar = controls.closest('.dictionary-toolbar');
const dictionary = toolbar.closest('.dictionary-copy');
const navigation = document.querySelector('.print-index');
const mobile = matchMedia('(width < 54rem)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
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
const movingControls = [input, ...toolbar.querySelectorAll('[data-letter-link]')];
let toolbarAnimations = [];

function normalize(text) {
  return text.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase();
}

function measureToolbar() {
  dictionary.style.setProperty('--dictionary-toolbar-height', `${toolbar.offsetHeight}px`);
}

function stopToolbarAnimation() {
  for (const animation of toolbarAnimations) animation.cancel();
  toolbarAnimations = [];
}

function animateToolbar(pinned) {
  const height = toolbar.getBoundingClientRect().height;
  const positions = movingControls.filter(control => !control.hidden)
    .map(control => ({ control, before: control.getBoundingClientRect() }));

  stopToolbarAnimation();
  toolbar.toggleAttribute('data-pinned', pinned);

  // Reflow the alphabet once, then move and resize the controls into their new positions.
  const timing = { duration: 240, easing: 'cubic-bezier(.2, .7, .3, 1)' };
  const nextHeight = toolbar.getBoundingClientRect().height;
  for (const { control, before } of positions) {
    const after = control.getBoundingClientRect();
    const move = `translate(${before.left - after.left}px, ${before.top - after.top}px)`;
    const resize = `scale(${before.width / after.width}, ${before.height / after.height})`;
    toolbarAnimations.push(control.animate([
      { transformOrigin: 'top left', transform: `${move} ${resize}` },
      { transformOrigin: 'top left', transform: 'none' },
    ], timing));
  }
  toolbarAnimations.push(toolbar.animate([
    { blockSize: `${height}px` },
    { blockSize: `${nextHeight}px` },
  ], timing));
  if (!pinned) {
    for (const detail of toolbar.querySelectorAll('.alphabet span, .search-box label')) {
      toolbarAnimations.push(detail.animate([
        { opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 },
      ], timing));
    }
  }
}

function syncToolbar() {
  const pinned = mobile.matches
    && toolbar.getBoundingClientRect().top <= navigation.getBoundingClientRect().bottom + .5;
  if (pinned === toolbar.hasAttribute('data-pinned')) return;
  if (mobile.matches && !reducedMotion.matches) {
    animateToolbar(pinned);
  } else {
    stopToolbarAnimation();
    toolbar.toggleAttribute('data-pinned', pinned);
  }
  measureToolbar();
}

function filter() {
  stopToolbarAnimation();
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
reducedMotion.addEventListener('change', stopToolbarAnimation);
window.addEventListener('scroll', syncToolbar, { passive: true });
