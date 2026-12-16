// Click to enlarge, for looping videos (video.loop) and images (img.zoom).
// Looping videos play like moving pictures, only while on screen, so nothing downloads until they
// are scrolled to; enlarged, they play with controls from the same moment, using data-full if the
// browser can play it. With reduced motion asked for, nothing plays by itself.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", "Enlarged view");
  box.innerHTML = '<button class="close" type="button">Close</button><video controls playsinline loop></video><img alt="">';
  document.body.append(box);
  const big = box.querySelector("video"), pic = box.querySelector("img");
  const onScreen = new Set();
  let current = null;

  function source(v) {
    const options = [[v.dataset.full, v.dataset.fullType], ...[...v.querySelectorAll("source")].map(s => [s.src, s.type])];
    const playable = options.find(([src, type]) => src && (!type || big.canPlayType(type)));
    return playable ? playable[0] : v.currentSrc;
  }

  function open(el) {
    current = el;
    const video = el.tagName === "VIDEO";
    big.hidden = !video; pic.hidden = video;
    if (video) {
      el.pause();
      const at = el.currentTime;
      big.poster = el.poster;
      big.src = source(el);
      big.addEventListener("loadedmetadata", () => { big.currentTime = at; }, { once: true });
    } else {
      pic.src = el.dataset.full || el.currentSrc || el.src;
      pic.alt = el.alt;
    }
    box.showModal();
    (video ? big : pic).tabIndex = -1;
    (video ? big : pic).focus();
    if (video && !still) big.play().catch(() => {});
  }

  box.addEventListener("close", () => {
    if (current.tagName === "VIDEO") {
      if (current.readyState) current.currentTime = big.currentTime;
      big.pause();
      big.removeAttribute("src");
      big.load();
      if (!still && onScreen.has(current)) current.play().catch(() => {});
    }
    current = null;
  });
  box.addEventListener("click", e => { if (e.target === box || e.target === pic) box.close(); });
  box.querySelector(".close").addEventListener("click", () => box.close());

  const seen = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      isIntersecting ? onScreen.add(target) : onScreen.delete(target);
      if (still || box.open) continue;
      isIntersecting ? target.play().catch(() => {}) : target.pause();
    }
  }, { threshold: 0.25 });

  for (const el of document.querySelectorAll("video.loop, img.zoom")) {
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.title = "Click to enlarge";
    el.addEventListener("click", () => open(el));
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(el); } });
    if (el.tagName === "VIDEO") seen.observe(el);
  }
})();
