// Theme toggle: remembers the choice in this browser.
document.getElementById('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
});

// Project filter.
const buttons = document.querySelectorAll('[data-filter]');
buttons.forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  // A filter searches every project, including the ones behind "See all".
  document.querySelector('#projects .grid').classList.toggle('filtered', filter !== 'all');
  document.querySelectorAll('[data-tags]').forEach(item => {
    item.hidden = filter !== 'all' && !item.dataset.tags.split(' ').includes(filter);
  });
}));

document.getElementById('year').textContent = new Date().getFullYear();

// Fade project items in as they scroll into view.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((entry, i) => {
      entry.target.style.animationDelay = `${i * 90}ms`;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.card, .more li').forEach(item => {
    item.classList.add('reveal');
    observer.observe(item);
  });
}

// 3D tilt that follows the mouse. Touch screens and reduced motion are skipped.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const tilt = (selector, degreesX, degreesY) => document.querySelectorAll(selector).forEach(item => {
    item.addEventListener('pointermove', event => {
      const box = item.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      item.style.setProperty('--rx', `${(-y * degreesX).toFixed(2)}deg`);
      item.style.setProperty('--ry', `${(x * degreesY).toFixed(2)}deg`);
    });
    item.addEventListener('pointerleave', () => {
      item.style.removeProperty('--rx');
      item.style.removeProperty('--ry');
    });
  });
  tilt('.skills > div', 16, 16);
  // Education rows are wide, so they turn less.
  tilt('#education .timeline > li', 10, 4);
}

// "See all projects" shows the extra project cards.
const seeAll = document.getElementById('see-all');
if (seeAll) {
  const grid = document.querySelector('#projects .grid');
  const total = grid.querySelectorAll('.card').length;
  const label = open => { seeAll.textContent = open ? 'Show fewer projects' : `See all projects (${total})`; };
  label(false);
  seeAll.addEventListener('click', () => {
    const open = grid.classList.toggle('show-all');
    seeAll.setAttribute('aria-expanded', String(open));
    label(open);
    if (!open && grid.getBoundingClientRect().bottom < 0) grid.scrollIntoView({ block: 'end' });
  });
}
