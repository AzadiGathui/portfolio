// Ways back to the top of a page.
//
// 1. A key for the page you are on (Home on the homepage, CV on the CV) goes to
//    its top instead of loading it again.
// 2. The up key (.page-top, layouts/base.njk), once a screen or so down. Where
//    the desk beside the mat is wide enough it sits there; where it isn't, it
//    lies over the page, so not over the footer. Styles: "Up key" in style.css.
// 3. A case study on a phone has its own arrow, in the reading bar (CSS hides
//    the other there). Neither adds to history, so Back still leaves the page.
(() => {
  const toTop = () => {
    scrollTo({ top: 0 });   // smooth or not as the stylesheet says
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  };

  document.querySelector(".keys")?.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    const plain = e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
    if (!link || !plain || link.getAttribute("href").startsWith("#") || link.pathname !== location.pathname) return;
    e.preventDefault();
    toTop();
  });

  // Both arrows. The one pressed hides, so focus goes up with the reader
  document.querySelectorAll(".to-top").forEach((arrow) => arrow.addEventListener("click", (e) => {
    e.preventDefault();
    toTop();
    document.querySelector(".keys a")?.focus({ preventScroll: true });
  }));

  const key = document.querySelector(".page-top");
  const mat = document.querySelector(".mat");
  if (!key || !mat) return;
  const foot = document.querySelector(".foot");
  const ROOM = 8;   // px clear of the mat and of the screen's edge
  let beside = false;

  function update() {
    const overFoot = foot && foot.getBoundingClientRect().top < innerHeight;
    key.classList.toggle("is-visible", scrollY > innerHeight * 0.8 && (beside || !overFoot));
  }

  function fit() {
    const desk = document.documentElement.clientWidth - mat.getBoundingClientRect().right;
    beside = desk >= key.offsetWidth + 2 * ROOM;
    key.style.right = beside ? `${Math.round((desk - key.offsetWidth) / 2)}px` : "";
    update();
  }

  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", fit, { passive: true });
  fit();
})();
