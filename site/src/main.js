// WEBILL homepage: smooth scroll (Lenis), scroll animations (GSAP
// ScrollTrigger), the pinned product tour and the two small demos.
// Without JavaScript, or with "reduce motion" on, every section is simply
// there: nothing is hidden by CSS, only by the animations set up below.
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// ---- navigation: a line under the bar once scrolled; the phone menu ----
const nav = $('[data-nav]');
const markScrolled = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', markScrolled, { passive: true });
markScrolled();

const menuBtn = $('[data-menu-btn]');
const menu = $('#site-menu');
const setMenu = (open) => {
  menu.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
});

// ---- copy the Mac install line ----
for (const btn of $$('[data-copy]')) {
  btn.addEventListener('click', async () => {
    const code = $(btn.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
    } catch {
      window.getSelection().selectAllChildren(code); // the person copies it themselves
    }
  });
}

// ---- product tour: which screen is shown ----
const steps = $$('.tour-step');
const shots = $$('.tour-shot');
const bar = $('[data-tour-bar]');
let current = -1;
const showStep = (i) => {
  if (i === current) return;
  current = i;
  steps.forEach((s, k) => {
    s.classList.toggle('is-active', k === i);
    if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
  });
  shots.forEach((s, k) => s.classList.toggle('is-active', k === i));
  if (bar) bar.style.transform = `scaleX(${(i + 1) / steps.length})`;
};
// A click, a tap or the keyboard shows a step too, with or without motion.
steps.forEach((step, i) => {
  step.tabIndex = 0;
  step.addEventListener('click', () => showStep(i));
  step.addEventListener('focus', () => showStep(i));
});
showStep(0);

// ---- the demos' finished state (no motion) ----
const inr = (n) => Math.round(n).toLocaleString('en-IN');

if (!reduceMotion) {
  // Smooth scrolling; GSAP's clock drives it so ScrollTrigger stays in step.
  const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -88 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Hero: in on load, then the product frame settles back as the page scrolls.
  gsap.from('[data-hero]', { y: 20, autoAlpha: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08 });
  gsap.from('[data-hero-frame]', { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power2.out', delay: 0.25 });
  gsap.to('[data-hero-frame]', {
    scale: 0.96, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  // Sections fade up once as they come into view.
  gsap.set('[data-reveal]', { y: 24, autoAlpha: 0 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 85%', once: true,
    onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out', stagger: 0.08 }),
  });

  // Tour: on a big enough screen the section stays put while the screens change.
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 700px)', () => {
    const tour = $('.tour');
    tour.classList.add('is-pinned');
    const st = ScrollTrigger.create({
      trigger: '.tour', start: 'top top+=72', end: `+=${steps.length * 60}%`, pin: true,
      onUpdate: (self) => showStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
    });
    return () => { st.kill(); tour.classList.remove('is-pinned'); };
  });

  // Invoice demo: lines arrive, totals add up, then it is paid.
  const inv = $('[data-demo-invoice]');
  if (inv) {
    const lines = $$('[data-di-line]', inv);
    const totals = $$('[data-di-total]', inv);
    const counts = $$('[data-count]', inv);
    const paid = $('[data-di-paid]', inv);
    gsap.set(lines, { autoAlpha: 0, y: 8 });
    gsap.set(totals, { autoAlpha: 0 });
    gsap.set(paid, { autoAlpha: 0, scale: 1.6, rotation: -12 });
    counts.forEach((el) => { el.textContent = '0'; });
    const tl = gsap.timeline({ paused: true });
    tl.to(lines, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.35, ease: 'power2.out' })
      .to(totals, { autoAlpha: 1, duration: 0.3, stagger: 0.12 }, '+=0.1');
    counts.forEach((el, k) => {
      const v = { n: 0 };
      tl.to(v, { n: Number(el.dataset.count), duration: 0.6, ease: 'power1.out', onUpdate: () => { el.textContent = inr(v.n); } }, k === 0 ? '<' : '<0.1');
    });
    tl.to(paid, { autoAlpha: 0.85, scale: 1, duration: 0.35, ease: 'back.out(2)' }, '+=0.2');
    ScrollTrigger.create({ trigger: inv, start: 'top 75%', once: true, onEnter: () => tl.play() });
  }

  // Quotation -> invoice demo: the button is "clicked", the invoice appears.
  const conv = $('[data-demo-convert]');
  if (conv) {
    const btn = $('[data-dc-btn]', conv);
    const invoice = $('[data-dc-invoice]', conv);
    gsap.set(invoice, { autoAlpha: 0.2, y: 12 });
    const tl = gsap.timeline({ paused: true })
      .to(btn, { scale: 0.94, duration: 0.15, ease: 'power1.in', delay: 0.4 })
      .to(btn, { scale: 1, duration: 0.2, ease: 'power1.out' })
      .to(invoice, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }, '-=0.05');
    ScrollTrigger.create({ trigger: conv, start: 'top 75%', once: true, onEnter: () => tl.play() });
  }
}
