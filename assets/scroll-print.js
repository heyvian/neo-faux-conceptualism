const size = 600;
const ink = {
  blue: '#1350c7',
  red: '#dd303f',
  yellow: '#fbc52e',
  pink: '#f08bbe',
  graphite: '#253047',
  white: '#fff8e9'
};

const clamp = (value) => Math.min(1, Math.max(0, value));

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makePrint(seed) {
  const random = seededRandom(seed);
  const jitter = (span) => (random() - .5) * span;
  const layers = [];
  const add = (start, end, paint) => layers.push({ start, end, paint });

  function brush(points, color, width, start, end, opacity = .94) {
    const knots = points.map(([x, y]) => [x + jitter(4), y + jitter(4)]);
    const trace = knots.reduce((segments, point, index) => {
      if (index === 0) return [{ point, length: 0 }];
      const previous = segments[index - 1];
      const length = Math.hypot(point[0] - previous.point[0], point[1] - previous.point[1]);
      return [...segments, { point, length: previous.length + length }];
    }, []);
    const length = trace.at(-1).length;
    add(start, end, (ctx, progress) => {
      const distance = length * progress;
      ctx.globalAlpha = opacity;
      ctx.globalCompositeOperation = 'multiply';
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(...trace[0].point);
      for (let index = 1; index < trace.length; index += 1) {
        const { point, length: reached } = trace[index];
        const previous = trace[index - 1];
        if (reached > distance) {
          const t = (distance - previous.length) / (reached - previous.length);
          ctx.lineTo(previous.point[0] + (point[0] - previous.point[0]) * t,
            previous.point[1] + (point[1] - previous.point[1]) * t);
          break;
        }
        ctx.lineTo(...point);
      }
      ctx.stroke();
    });
  }

  function arc(cx, cy, rx, ry, from, to, color, width, start, end, opacity) {
    const points = Array.from({ length: 39 }, (_, index) => {
      const angle = from + (to - from) * index / 38;
      return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
    });
    brush(points, color, width, start, end, opacity);
  }

  function blot(x, y, radius, color, start, end) {
    const tilt = jitter(.3);
    const edge = Array.from({ length: 27 }, (_, index) => {
      const angle = index * 2 * Math.PI / 27;
      const r = radius + jitter(radius * .09);
      return [Math.cos(angle) * r, Math.sin(angle) * r * .9];
    });
    add(start, end, (ctx, progress) => {
      ctx.translate(x, y);
      ctx.rotate(tilt);
      const scale = .13 + .87 * (1 - (1 - progress) ** 2);
      ctx.scale(scale, scale);
      ctx.globalAlpha = .85 * progress;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(...edge[0]);
      for (const point of edge.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fill();
    });
  }

  function stamps(x, y, columns, rows, color, start, turn) {
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        if (random() < .12) continue;
        const across = column * 23 + jitter(8);
        const down = row * 20 + jitter(6);
        const cx = x + across * Math.cos(turn) - down * Math.sin(turn);
        const cy = y + across * Math.sin(turn) + down * Math.cos(turn);
        const time = start + column * .014 + row * .024 + random() * .04;
        brush([[cx, cy], [cx + 6 + random() * 7, cy + jitter(5)]], color, 4 + random() * 5, time, time + .15, .85);
      }
    }
  }

  blot(190, 165, 64, ink.pink, 0, .27);
  blot(391, 369, 46, ink.pink, .19, .5);
  arc(302, 291, 147, 127, -.93, 4.26, ink.yellow, 16, .01, .72, .88);
  arc(305, 289, 137, 119, -.31, 2.23, ink.red, 6, .22, .8, .9);
  arc(307, 281, 157, 136, 3.5, 5.65, ink.blue, 7, .43, .9, .8);

  const rake = [[43, 381], [90, 345], [158, 304], [213, 262], [271, 235], [332, 190],
    [388, 136], [451, 114], [525, 72]];
  for (const [index, offset] of [-9, 6, 21].entries()) {
    brush(rake.map(([x, y]) => [x + jitter(6), y + offset + jitter(9)]),
      ink.blue, 12 - index * 2, index * .07, .61 + index * .1);
  }
  brush([[66, 478], [112, 447], [176, 434], [218, 418], [252, 387], [311, 364], [368, 321]],
    ink.red, 12, .11, .61);
  brush([[384, 309], [401, 302], [422, 269], [448, 248], [472, 229], [510, 206]],
    ink.red, 11, .46, .87);
  brush([[521, 205], [553, 179]], ink.red, 7, .69, .98);
  brush([[120, 518], [165, 479], [211, 437], [255, 389], [303, 344], [345, 289], [379, 255]],
    ink.yellow, 12, .31, .81, .83);
  brush([[399, 247], [433, 213], [460, 184], [510, 149]],
    ink.yellow, 9, .57, .96, .8);

  stamps(336, 309, 7, 5, ink.red, .36, -.25);
  stamps(134, 212, 5, 4, ink.yellow, .24, .26);
  stamps(359, 419, 5, 3, ink.blue, .52, -.22);
  blot(458, 168, 20, ink.pink, .55, .89);
  arc(256, 387, 27, 29, -.7, 4.85, ink.graphite, 4, .6, .94, .93);
  arc(418, 314, 17, 19, .2, 5.7, ink.graphite, 3, .71, .97, .93);
  arc(209, 155, 33, 27, 3.2, 4.19, ink.white, 4, .57, .83, .92);
  brush([[75, 188], [67, 136], [69, 97]], ink.red, 7, .38, .71);
  brush([[470, 493], [505, 482], [555, 450]], ink.blue, 9, .57, .97);
  brush([[475, 510], [502, 503], [543, 477]], ink.yellow, 7, .67, 1);
  return layers;
}

function startPrint(spread) {
  const frame = spread.querySelector('[data-print-frame]');
  const canvas = frame.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const freeze = spread.querySelector('[data-freeze-print]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 42rem)');
  const layers = makePrint(Math.floor(Math.random() * 4294967296));
  let request = 0;
  let lastPaint = 0;
  let frozen = false;

  function scrollProgress() {
    const viewport = window.innerHeight;
    if (narrow.matches) {
      const bounds = frame.getBoundingClientRect();
      return clamp((viewport * .93 - bounds.top) / (viewport * .42 + bounds.height * .63));
    }
    const bounds = spread.getBoundingClientRect();
    return clamp((viewport * .17 - bounds.top) / Math.max(viewport * .52, bounds.height - viewport * .71));
  }

  function render() {
    request = 0;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (!width || !height) return;
    const resized = canvas.width !== width || canvas.height !== height;
    if (resized) {
      canvas.width = width;
      canvas.height = height;
    }

    const progress = reduced.matches ? 1 : frozen ? lastPaint : .24 + .76 * scrollProgress();
    if (!resized && progress === lastPaint) return;
    lastPaint = progress;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width, height) / size;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.rotate((progress - .53) * .19);
    ctx.translate(-size / 2, -size / 2);

    for (const layer of layers) {
      const age = clamp((progress - layer.start) / (layer.end - layer.start));
      if (age === 0) continue;
      ctx.save();
      layer.paint(ctx, age);
      ctx.restore();
    }
  }

  function schedule() {
    if (!request) request = requestAnimationFrame(render);
  }

  function updatePreference() {
    freeze.hidden = reduced.matches;
    schedule();
  }

  freeze.addEventListener('click', () => {
    frozen = !frozen;
    freeze.setAttribute('aria-pressed', String(frozen));
    schedule();
  });

  canvas.hidden = false;
  frame.classList.add('is-painted');
  reduced.addEventListener('change', updatePreference);
  new ResizeObserver(schedule).observe(frame);
  window.addEventListener('scroll', () => {
    if (!frozen && !reduced.matches) schedule();
  }, { passive: true });
  updatePreference();
}

const spread = document.querySelector('[data-scroll-print]');
if (spread) startPrint(spread);
