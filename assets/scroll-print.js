const spread = document.querySelector('[data-scroll-print]');
const frame = spread.querySelector('[data-print-frame]');
const sheet = frame.querySelector('[data-print-layer]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animationFrame = 0;

function updatePainting() {
  animationFrame = 0;
  const bounds = spread.getBoundingClientRect();
  const distance = Math.max(1, bounds.height - frame.clientHeight);
  const progress = Math.min(1, Math.max(0, -bounds.top / distance));
  const offset = `translate(${13 * progress}%, ${-10 * progress}%)`;
  const rotation = `rotate(${-5 + 26 * progress}deg)`;
  const size = `scale(${1 + 1.5 * progress})`;
  sheet.style.setProperty('--print-movement', `${offset} ${rotation} ${size}`);
}

function schedulePainting() {
  if (!animationFrame && !reducedMotion.matches) {
    animationFrame = requestAnimationFrame(updatePainting);
  }
}

function updateMotionPreference() {
  if (reducedMotion.matches) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    sheet.style.removeProperty('--print-movement');
  } else {
    schedulePainting();
  }
}

const resize = new ResizeObserver(schedulePainting);
resize.observe(spread);
resize.observe(frame);
window.addEventListener('scroll', schedulePainting, { passive: true });
reducedMotion.addEventListener('change', updateMotionPreference);
updateMotionPreference();
