/* reveal on first view */
(function () {
  "use strict";
  const els = [...document.querySelectorAll(".reveal")];
  const show = el => el.classList.add("in");
  if (!("IntersectionObserver" in window)) { els.forEach(show); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0, rootMargin: "0px 0px -4% 0px" });
  els.forEach(el => io.observe(el));
  // anything already above the bottom of the screen (jumps from the side menu, fast scrolls) is shown at once
  const seen = () => els.forEach(el => { if (!el.classList.contains("in") && el.getClientRects().length && el.getBoundingClientRect().top < innerHeight) show(el); });
  addEventListener("scroll", seen, { passive: true });
  addEventListener("load", () => setTimeout(seen, 800));
})();
