import { albumStudies, joiningStudies } from './painting-studies.js?v=album-studies';

const size = 640;
const colors = {
  blue: '#0750bc',
  yellow: '#ffcf15',
  red: '#f13516',
  pink: '#ee83b7',
  violet: '#7766c6',
};
const clamp = value => Math.max(0, Math.min(1, value));
const random = (min, max) => min + Math.random() * (max - min);
const markProgress = (mark, progress) => clamp((progress - mark.start) / (mark.end - mark.start));
const blotScale = (mark, progress) => mark.initialScale + (1 - mark.initialScale) * (1 - (1 - progress) ** 2);

function traceCurve(knots) {
  const points = [];
  const interpolate = (a, b, c, d, t) => b + .5 * t * ((c - a) + t * (
    (2 * a - 5 * b + 4 * c - d) + t * (3 * b - a - 3 * c + d)
  ));

  for (let segment = 0; segment < knots.length - 1; segment += 1) {
    const before = knots[Math.max(0, segment - 1)];
    const start = knots[segment];
    const end = knots[segment + 1];
    const after = knots[Math.min(knots.length - 1, segment + 2)];
    const steps = Math.max(10, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / 2.5));
    for (let step = 0; step < steps; step += 1) {
      points.push(start.map((value, axis) => interpolate(before[axis], value, end[axis], after[axis], step / steps)));
    }
  }
  points.push(knots.at(-1));

  let distance = 0;
  return points.map(([x, y], index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    distance += Math.hypot(x - before[0], y - before[1]);
    const tangent = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    return { x, y, nx: (before[1] - after[1]) / tangent, ny: (after[0] - before[0]) / tangent, distance };
  });
}

function stroke(trace, color, width, start, end, offset = 0) {
  const pressures = [random(.73, .91), random(.91, 1), random(.85, .96), random(.75, .93)];
  const total = trace.at(-1).distance;
  const points = trace.map(({ x, y, nx, ny, distance }) => {
    const position = (pressures.length - 1) * distance / total;
    const index = Math.min(Math.floor(position), pressures.length - 2);
    const t = position - index;
    const pressure = pressures[index] + (pressures[index + 1] - pressures[index]) * t * t * (3 - 2 * t);
    const radius = width * pressure / 2;
    return {
      x: x + nx * offset, y: y + ny * offset, nx, ny, distance,
      left: radius + random(-.34, .34),
      right: radius + random(-.34, .34),
    };
  });
  const fibers = [];
  if (width >= 18) {
    const light = new Path2D();
    const dark = new Path2D();
    for (let index = 0; index < 36; index += 1) {
      const first = Math.floor(random(0, points.length - 9));
      const count = Math.floor(random(8, points.length * .29 + 8));
      const offset = random(-.42, .42) * width;
      const path = index % 3 === 0 ? dark : light;
      for (const [step, point] of points.slice(first, first + count).entries()) {
        const x = point.x + point.nx * offset;
        const y = point.y + point.ny * offset;
        if (step === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
    }
    fibers.push({ path: light, color: 'rgb(255 241 218 / .085)' }, { path: dark, color: 'rgb(25 18 32 / .12)' });
  }
  return { color, width, start, end, points, fibers };
}

function blot(x, y, width, height, color, start, end, initialScale) {
  const tilt = random(-.65, .4);
  const phase = random(0, Math.PI * 2);
  const edge = Array.from({ length: 140 }, (_, index) => {
    const angle = 2 * Math.PI * index / 140;
    const radius = 1 + .045 * Math.cos(3 * angle + phase) + .036 * Math.sin(5 * angle - phase) + random(-.012, .012);
    return [Math.cos(angle) * width * radius, Math.sin(angle) * height * radius];
  });
  return { x, y, edge, tilt, color, start, end, initialScale };
}

function brushPaths(stretch = 1) {
  const phaseX = random(0, Math.PI * 2);
  const phaseY = random(0, Math.PI * 2);
  return (knots, amount) => traceCurve(knots.map(([x, y]) => [
    (x + amount * Math.sin(y / 130 + phaseX) + random(-3, 3)) * stretch,
    y + amount * Math.sin(x / 160 + phaseY) + random(-3, 3),
  ]));
}

function loopStudy(sweep) {
  const vary = brushPaths();
  const main = vary(sweep ? [
    [110, 460], [166, 408], [240, 368], [323, 326], [401, 280], [469, 223],
    [495, 163], [467, 126], [424, 137], [377, 190], [339, 278], [319, 363],
    [326, 435], [379, 478], [457, 459], [505, 418],
  ] : [
    [132, 327], [135, 255], [191, 176], [280, 132], [337, 146], [353, 188],
    [325, 242], [282, 304], [288, 352], [333, 366], [397, 329], [475, 300],
    [525, 324], [529, 387], [485, 445], [408, 478], [338, 514], [323, 548],
    [348, 569], [405, 548],
  ], 24);
  const upper = vary(sweep
    ? [[100, 424], [172, 370], [272, 320], [361, 273], [443, 209], [463, 163], [447, 149]]
    : [[97, 319], [94, 254], [146, 172], [224, 119], [305, 94], [352, 111], [370, 164]], 12);
  const lower = vary(sweep
    ? [[361, 224], [320, 316], [301, 408], [327, 468], [389, 496], [463, 481], [530, 432]]
    : [[358, 306], [423, 267], [491, 260], [544, 283], [571, 337], [558, 402], [509, 465], [432, 505], [391, 565]], 13);
  const slash = vary(sweep ? [[190, 263], [233, 223], [286, 198], [330, 156]] : [[371, 268], [417, 222], [484, 175], [535, 150]], 22);
  const short = vary(sweep ? [[432, 377], [472, 357], [509, 332]] : [[164, 468], [193, 453], [224, 434]], 20);
  const marks = [
    blot(random(249, 285), random(353, 402), random(100, 124), random(105, 124), colors.yellow, -.55, .89, .76),
    blot(random(400, 465), random(239, 290), random(19, 29), random(23, 36), colors.pink, .29, .93, 0),
    blot(random(181, 210), random(230, 270), random(18, 30), random(12, 24), colors.yellow, .59, 1, 0),
    stroke(main, colors.blue, random(65, 82), -3.5, .52),
    stroke(slash, colors.red, random(20, 29), -1.34, .57),
    stroke(short, colors.red, random(9, 15), .54, .99),
  ];

  for (const guide of [upper, lower]) {
    marks.push(stroke(guide, colors.violet, random(5, 7), -1.9, .44, 2));
    marks.push(stroke(guide, colors.pink, random(6, 9), -1.65, .63, -11));
    marks.push(stroke(guide, colors.yellow, random(5, 8), -1.2, .81, -24));
    marks.push(stroke(guide, colors.blue, random(3, 5), random(.27, .42), 1, -34));
  }

  const chalk = [[.04, .14, 13, -1.2], [.62, .73, -15, -.28]].map(([start, end, offset, onset]) => {
    const segment = main.slice(Math.floor(start * main.length), Math.floor(end * main.length));
    const trace = segment.map(point => ({ ...point, distance: point.distance - segment[0].distance }));
    return stroke(trace, '#fff1d7', 5, onset, .8, offset);
  });
  return { marks, chalk };
}

function dictionaryStudies(vary, pool) {
  const blue = vary([[85, 224], [100, 161], [156, 115], [211, 127], [230, 169], [210, 224], [225, 268], [288, 306], [361, 324], [423, 312]], 17);
  const red = vary([[548, 195], [516, 152], [457, 168], [405, 218], [399, 265], [371, 319], [325, 365], [263, 402], [205, 426]], 18);
  const yellow = vary([[145, 475], [171, 515], [228, 535], [282, 497], [298, 418], [319, 354], [369, 313]], 16);
  const upperEcho = vary([[73, 220], [85, 153], [147, 98], [217, 105], [250, 151], [238, 216], [248, 258], [316, 292], [382, 303]], 13);
  const lowerEcho = vary([[135, 492], [163, 536], [227, 550], [290, 521], [314, 440], [340, 369], [389, 324], [434, 299]], 11);
  return [
    pool(random(205, 232), random(446, 472), 91, 90, colors.yellow, -.27, 1, .42),
    pool(random(475, 499), random(211, 234), 75, 78, colors.pink, -.46, 1, .45),
    stroke(blue, colors.blue, 54, -.59, .86),
    stroke(red, colors.red, 30, -.6, .94),
    stroke(yellow, colors.yellow, 18, -.47, .95),
    stroke(upperEcho, colors.violet, 7, -.67, .84),
    stroke(upperEcho, colors.pink, 5, .17, 1, -12),
    stroke(lowerEcho, colors.red, 6, -.48, .91),
    stroke(lowerEcho, colors.blue, 5, .37, 1, -12),
  ];
}

function movementStudy(vary, pool) {
  const rising = vary([[116, 491], [160, 444], [254, 410], [348, 348], [439, 243], [520, 144]], 31);
  const fold = vary([[111, 171], [177, 132], [261, 150], [304, 219], [289, 324], [325, 420], [412, 459], [525, 412]], 23);
  const track = vary([[157, 513], [238, 479], [327, 430], [410, 357], [482, 265], [539, 164]], 18);
  return [
    pool(random(330, 361), random(276, 316), 108, 92, colors.yellow, -.7, .93, .63),
    pool(random(427, 463), random(414, 446), 38, 44, colors.pink, .16, .91, 0),
    stroke(rising, colors.blue, 58, -1.37, .94),
    stroke(fold, colors.red, 25, -1.05, .9),
    stroke(track, colors.violet, 8, -.81, .93),
    stroke(track, colors.yellow, 6, .18, .94, 11),
    stroke(track, colors.pink, 5, .36, 1, 21),
  ];
}

function lexiconStudy(vary, pool, small) {
  const accent = small && Math.random() < .5 ? colors.red : colors.blue;
  const turn = vary([[126, 436], [158, 356], [209, 300], [294, 269], [345, 205], [316, 153], [251, 151], [190, 190]], 28);
  const parallel = vary([[185, 498], [281, 467], [357, 415], [393, 350], [414, 278], [476, 226], [530, 205]], 18);
  const slash = vary([[234, 402], [309, 356], [385, 302], [475, 277]], 17);
  return [
    pool(random(349, 380), random(321, 355), 64, 70, colors.yellow, -.56, .88, .73),
    pool(random(209, 244), random(457, 483), 29, 24, colors.pink, .13, .85, .18),
    pool(random(424, 473), random(157, 182), 16, 19, colors.violet, .4, .98, 0),
    stroke(turn, accent, small ? 28 : 40, -1.06, .87),
    stroke(slash, colors.red, 10, -.53, .78),
    stroke(parallel, colors.blue, 8, -.61, .91),
    stroke(parallel, colors.violet, 6, -.21, .96, 14),
    stroke(parallel, colors.yellow, 6, .19, 1, 27),
  ];
}

function createAlbumStudy(draw, stretch) {
  const vary = brushPaths(stretch);
  const marks = [];
  draw({
    ink(knots, passes) {
      const trace = vary(knots, 21);
      for (const [color, width, start, end, offset] of passes) {
        marks.push(stroke(trace, colors[color], width * random(.88, 1.12), start, end, offset));
      }
    },
    pool(color, x, y, width, height, start = -.55, end = .91, scale = .67) {
      marks.push(blot((x + random(-12, 12)) * stretch, y + random(-12, 12),
        width * Math.sqrt(stretch) * random(.9, 1.1), height * random(.9, 1.1), colors[color], start, end, scale));
    },
  });
  return { marks, chalk: [] };
}

function pageStudy(study, stretch) {
  const pool = (x, y, width, height, ...appearance) => blot(x * stretch, y,
    width * Math.sqrt(stretch), height, ...appearance);
  return { marks: study(brushPaths(stretch), pool), chalk: [] };
}

const albumStudy = draw => stretch => createAlbumStudy(draw, stretch);

const studyChoices = {
  home: [() => loopStudy(false), () => loopStudy(true), ...Object.values(albumStudies).map(albumStudy)],
  dictionary: [stretch => pageStudy(dictionaryStudies, stretch), ...joiningStudies.map(albumStudy)],
  movement: [stretch => pageStudy(movementStudy, stretch), ...['crossing', 'diagonal', 'columns'].map(name => albumStudy(albumStudies[name]))],
  lexicon: [stretch => pageStudy(lexiconStudy, stretch), ...['orbit', 'pools', 'ruled'].map(name => albumStudy(albumStudies[name]))],
  entry: [stretch => pageStudy((vary, pool) => lexiconStudy(vary, pool, true), stretch), ...['diagonal', 'pools', 'ruled'].map(name => albumStudy(albumStudies[name]))],
};

function createPainting(ctx, reference, variant, aspect) {
  const stretch = variant ? Math.min(5.5, Math.max(1, aspect * .95)) : 1;
  const choices = studyChoices[variant || 'home'];
  const { marks, chalk } = choices[Math.floor(Math.random() * choices.length)](stretch);
  const direction = Math.random() < .5 ? -1 : 1;
  const angle = random(-10, 10) / stretch;
  const matrix = new DOMMatrix().rotateSelf(angle).scaleSelf(direction, 1);
  return { marks, chalk, placement: fitPainting(marks, matrix), grain: createGrain(ctx, reference) };
}

function fitPainting(marks, matrix, progress = 1) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  function include(x, y) {
    const transformedX = matrix.a * x + matrix.c * y;
    const transformedY = matrix.b * x + matrix.d * y;
    minX = Math.min(minX, transformedX);
    maxX = Math.max(maxX, transformedX);
    minY = Math.min(minY, transformedY);
    maxY = Math.max(maxY, transformedY);
  }

  for (const mark of marks) {
    const age = markProgress(mark, progress);
    if (!age) continue;
    if (mark.edge) {
      const cos = Math.cos(mark.tilt);
      const sin = Math.sin(mark.tilt);
      const scale = blotScale(mark, age);
      for (const [x, y] of mark.edge) {
        include(mark.x + (x * cos - y * sin) * scale, mark.y + (x * sin + y * cos) * scale);
      }
    } else {
      const travel = mark.points.at(-1).distance * age;
      for (const { x, y, nx, ny, left, right, distance } of mark.points) {
        if (distance > travel) break;
        include(x + nx * left, y + ny * left);
        include(x - nx * right, y - ny * right);
      }
    }
  }

  return { matrix, width: maxX - minX, height: maxY - minY, x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

function createGrain(ctx, reference) {
  const tile = document.createElement('canvas');
  const patchSize = 60;
  tile.width = tile.height = patchSize * 2;
  const texture = tile.getContext('2d');
  // Sample a solid blue patch of the uploaded painting to carry its paper and pigment into the new marks.
  let patch;
  if (reference.naturalWidth) {
    texture.drawImage(reference, 480, 732, patchSize, patchSize, 0, 0, patchSize, patchSize);
    patch = texture.getImageData(0, 0, patchSize, patchSize).data;
  }
  const baseline = Array.from({ length: patchSize }, (_, y) => {
    if (!patch) return 0;
    let sum = 0;
    for (let x = 0; x < patchSize; x += 1) sum += patch[(x + y * patchSize) * 4 + 1];
    return 78 * .35 + (sum / patchSize) * .65;
  });
  const pixels = texture.createImageData(tile.width, tile.height);
  for (let y = 0; y < tile.height; y += 1) {
    for (let x = 0; x < tile.width; x += 1) {
      const sampleX = Math.min(x, tile.width - 1 - x);
      const sampleY = Math.min(y, tile.height - 1 - y);
      const offset = (sampleX + sampleY * patchSize) * 4;
      const tone = (patch ? (patch[offset + 1] - baseline[sampleY]) * 2.9 : 0) + random(-14, 14);
      const pixel = (x + y * tile.width) * 4;
      pixels.data[pixel] = tone > 0 ? 255 : 23;
      pixels.data[pixel + 1] = tone > 0 ? 244 : 21;
      pixels.data[pixel + 2] = tone > 0 ? 222 : 28;
      pixels.data[pixel + 3] = Math.min(69, Math.abs(tone));
    }
  }
  texture.putImageData(pixels, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

function paintStroke(ctx, mark, progress) {
  const total = mark.points.at(-1).distance;
  const travel = total * progress;
  const points = [];
  for (const point of mark.points) {
    if (point.distance > travel) break;
    points.push(point);
  }
  if (points.length < 2) return;

  const outline = new Path2D();
  const tip = points.at(-1).distance;
  function edge(point, side) {
    const endDistance = Math.min(point.distance, tip - point.distance);
    const cap = clamp(endDistance / (mark.width * .45));
    const taper = .1 + .9 * Math.sqrt(cap * (2 - cap));
    const radius = (side === 1 ? point.left : point.right) * taper * side;
    return [point.x + radius * point.nx, point.y + radius * point.ny];
  }

  outline.moveTo(...edge(points[0], 1));
  for (const point of points.slice(1)) outline.lineTo(...edge(point, 1));
  for (let index = points.length - 1; index >= 0; index -= 1) outline.lineTo(...edge(points[index], -1));
  outline.closePath();
  ctx.fillStyle = mark.color;
  ctx.fill(outline);
  if (mark.fibers.length) {
    ctx.save();
    ctx.clip(outline);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = .85;
    for (const fiber of mark.fibers) {
      ctx.strokeStyle = fiber.color;
      ctx.stroke(fiber.path);
    }
    ctx.restore();
  }
}

function paintBlot(ctx, mark, progress) {
  const scale = blotScale(mark, progress);
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(mark.tilt);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(...mark.edge[0]);
  for (const point of mark.edge.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = mark.color;
  ctx.fill();
  ctx.restore();
}

function paint(ctx, painting, progress, sheetWidth, opening, compactness) {
  ctx.clearRect(0, 0, sheetWidth, size);
  const { matrix, width, height, x, y } = painting.placement;
  const offsetX = opening ? (opening.x - x) * (1 - progress) : 0;
  const offsetY = opening ? (opening.y - y) * (1 - progress) : 0;
  const fittedScale = Math.min(
    (sheetWidth - 24) / (width + 2 * Math.abs(offsetX)),
    (size - 24 - compactness * 36) / (height + 2 * Math.abs(offsetY)));
  const scale = Math.min(1, fittedScale) + Math.max(0, fittedScale - 1) * compactness;
  ctx.save();
  ctx.translate(sheetWidth / 2 - (x + offsetX) * scale, size / 2 - (y + offsetY) * scale);
  ctx.scale(scale, scale);
  ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  for (const mark of painting.marks) {
    const age = markProgress(mark, progress);
    if (age === 0) continue;
    if (mark.edge) paintBlot(ctx, mark, age);
    else paintStroke(ctx, mark, age);
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = .73;
  for (const mark of painting.chalk) {
    paintStroke(ctx, mark, markProgress(mark, progress));
  }
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = painting.grain;
  ctx.fillRect(0, 0, sheetWidth, size);
  ctx.restore();
}

async function startPainting(spread) {
  const variant = spread.dataset.scrollPrint;
  const frame = spread.querySelector('[data-print-frame]');
  const sheet = frame.querySelector('[data-print-layer]');
  const canvas = sheet.querySelector('canvas');
  const fallback = sheet.querySelector('img');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  await fallback.decode().catch(() => {});
  const painting = createPainting(ctx, fallback, variant, sheet.clientWidth / sheet.clientHeight);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileHome = !variant && matchMedia('(width < 54rem)');
  // Center the opening marks on mobile while leaving room for the finished painting.
  const opening = mobileHome ? fitPainting(painting.marks, painting.placement.matrix, 0) : null;
  let animationFrame = 0;
  let lastProgress = -1;
  let lastHomeTravel = -1;
  let lastCompactness = -1;

  function render() {
    animationFrame = 0;
    const bounds = spread.getBoundingClientRect();
    const isMobileHome = mobileHome?.matches;
    let compactness = 0;
    if (isMobileHome) {
      const homeTravel = Math.min(Math.max(0, -bounds.top), innerHeight);
      compactness = motion.matches ? 1 : clamp(homeTravel / (innerHeight / 2));
      if (homeTravel !== lastHomeTravel) {
        document.documentElement.style.setProperty('--home-art-travel', `${homeTravel}px`);
        lastHomeTravel = homeTravel;
      }
      if (compactness !== lastCompactness) {
        document.documentElement.style.setProperty('--home-art-fit', compactness);
      }
    }
    const distance = Math.max(1, bounds.height - innerHeight);
    const travel = motion.matches ? 0 : clamp(-bounds.top / distance);
    // Start joining the dictionary studies while the reader is still in the early letters.
    const progress = variant === 'dictionary' ? Math.sqrt(travel) : travel;
    const density = Math.min(devicePixelRatio, 2);
    const width = Math.round(sheet.clientWidth * density);
    const height = Math.round(sheet.clientHeight * density);
    if (!width || !height) return;
    const resized = canvas.width !== width || canvas.height !== height;
    if (!resized && progress === lastProgress && compactness === lastCompactness) return;
    if (resized) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(height / size, 0, 0, height / size, 0, 0);
    paint(ctx, painting, progress, width / height * size, isMobileHome ? opening : null, compactness);
    lastProgress = progress;
    lastCompactness = compactness;
    canvas.hidden = false;
    fallback.hidden = true;
  }

  function schedule() {
    if (!animationFrame) animationFrame = requestAnimationFrame(render);
  }

  const resize = new ResizeObserver(schedule);
  resize.observe(frame);
  resize.observe(spread);
  window.addEventListener('scroll', () => {
    if (!motion.matches || mobileHome?.matches) schedule();
  }, { passive: true });
  motion.addEventListener('change', schedule);
  if (mobileHome) {
    mobileHome.addEventListener('change', () => {
      lastProgress = -1;
      lastCompactness = -1;
      schedule();
    });
  }
  render();
}

function scatterBinary(spread) {
  const phrases = [
    'more serious than silliness', 'Know your subject', 'Pervert systems', 'it perseveres',
    'Be compassionate.', 'weave magic', 'Save the world', 'gift economy',
    'art, language, and thought', 'logical and absurd',
  ];
  const field = document.createElement('div');
  field.className = 'binary-field';
  field.setAttribute('aria-hidden', 'true');
  const encoder = new TextEncoder();
  const count = Math.min(phrases.length, Math.max(2, Math.ceil(spread.clientHeight / innerHeight * 1.35)));

  for (let index = 0; index < count; index += 1) {
    const phrase = phrases.splice(Math.floor(random(0, phrases.length)), 1)[0];
    const inscription = document.createElement('span');
    inscription.textContent = Array.from(encoder.encode(phrase), byte => byte.toString(2).padStart(8, '0')).join(' ');
    inscription.style.insetInlineStart = `${random(23, 83)}%`;
    inscription.style.insetBlockStart = `${(index + random(.17, .68)) / count * 100}%`;
    field.append(inscription);
  }
  spread.append(field);
}

const spread = document.querySelector('[data-scroll-print]');
if (spread) {
  startPainting(spread).finally(() => scatterBinary(spread));
}
