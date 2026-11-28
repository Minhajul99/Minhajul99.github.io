// Decorative weather over the whole page. The button cycles snow, rain and off.
(() => {
  const DEFAULT = 'snow'; // 'snow', 'rain' or 'off'
  const MODES = ['snow', 'rain', 'off'];
  const ICONS = { snow: '❄︎', rain: '☂︎', off: '⊘' };

  const button = document.getElementById('weather');
  const canvas = document.createElement('canvas');
  canvas.className = 'weather';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  let saved = null;
  try { saved = localStorage.getItem('weather'); } catch (e) {}
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = MODES.includes(saved) ? saved : (reduced ? 'off' : DEFAULT);

  let width = 0, height = 0, drops = [], frame = 0, last = 0;
  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function fill() {
    // Fewer particles on small screens. A larger divisor means less snow or rain.
    const count = Math.round(width / (mode === 'rain' ? 27 : 36));
    drops = Array.from({ length: count }, () => mode === 'rain'
      ? { x: random(0, width), y: random(0, height), size: random(8, 16), speed: random(400, 600) }
      : { x: random(0, width), y: random(0, height), size: random(1, 2.5), speed: random(25, 55), phase: random(0, 6.3) });
  }

  function draw(time) {
    const seconds = Math.min((time - last) / 1000, 0.05);
    last = time;
    ctx.clearRect(0, 0, width, height);
    // The colour comes from CSS so it follows the light or dark theme.
    const colour = getComputedStyle(canvas).color;
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1;

    for (const drop of drops) {
      drop.y += drop.speed * seconds;
      if (mode === 'rain') {
        drop.x -= drop.speed * seconds * 0.12;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.size * 0.12, drop.y + drop.size);
        ctx.stroke();
      } else {
        drop.phase += seconds;
        drop.x += Math.sin(drop.phase) * 20 * seconds;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
        ctx.fill();
      }
      if (drop.y > height) { drop.y = -20; drop.x = random(0, width); }
      if (drop.x < -20) drop.x = width;
      if (drop.x > width + 20) drop.x = 0;
    }
    frame = requestAnimationFrame(draw);
  }

  function apply() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, width, height);
    canvas.hidden = mode === 'off';
    const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    button.textContent = ICONS[mode];
    button.title = `Weather: ${mode}. Click for ${next}.`;
    button.setAttribute('aria-label', button.title);
    if (mode === 'off') return;
    fill();
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  button.addEventListener('click', () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    try { localStorage.setItem('weather', mode); } catch (e) {}
    apply();
  });
  addEventListener('resize', () => { resize(); if (mode !== 'off') fill(); });

  resize();
  apply();
})();
