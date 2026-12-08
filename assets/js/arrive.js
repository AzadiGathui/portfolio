// How one page gives way to the next, the same for every page (layouts/base.njk
// loads this in the head, not deferred: it must be listening before the first
// picture). Styles and timings: "Motion between and within pages" in style.css.
//
//   1. Off    what was on the old page slides off the mat
//   2. Move   the bare mat goes to where the new page has it
//   3. Hold   until the new page is ready, but never more than HOLD_MS longer
//   4. On     the new page's things slide on
//
// A browser without cross-page view transitions, a first visit and anyone who
// asks for less motion get none of this: the page just loads.
(() => {
  const HOLD_MS = 200;   // the most a page that isn't ready can keep the mat waiting
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const note = (key, value) => sessionStorage.setItem(key, String(value));
  const noted = (key) => Number(sessionStorage.getItem(key));

  // Which way the things slide: by the keys' order, or by history for Back and Forward
  const rank = (url) => {
    const path = new URL(url).pathname;
    return path === "/" ? 0 : path.startsWith("/projects/") ? 1 : path.startsWith("/resume") ? 2 : 3;
  };

  // Names tell the browser what to carry from one page to the other. The mat's
  // stand-in and the keys are named alike on both, so they move across. The rest
  // is named differently going and coming, so it leaves and arrives by itself.
  // Each tool has its own name, and a class for the edge it hangs over.
  function name(way) {
    const set = (el, value, kind = "") => {
      if (!el) return;
      el.style.viewTransitionName = value;
      el.style.viewTransitionClass = kind;
    };
    const out = way === "out";
    set(document.querySelector(".mat__content"), out ? "sheet-out" : "");
    set(document.querySelector(".home-hero"), out ? "hero-out" : "");
    document.querySelectorAll(".tool").forEach((tool, i) => {
      const edge = ["l", "r", "t"].find((side) => tool.classList.contains(`tool--${side}`));
      set(tool, way ? `tool-${i}-${way}` : "", way ? `tool-${way} from-${edge}` : "");
    });
  }

  function clear() {
    document.querySelector(".mat-stage")?.remove();
    root.classList.remove("mat-moving");
    name("");
  }

  // The mat is far too tall for the browser to picture reliably, so what moves is
  // a stand-in a screen tall, drawn by the mat's own styles. This is where it
  // goes, as a distance down the screen, for a mat whose top is at y. An edge far
  // above the screen (a page read a long way down) would have to cross all that.
  // The grid repeats every square, so it is moved down by whole squares to just
  // above the screen: it looks the same, with almost no distance to travel.
  const near = (y, cell) => Math.round(y >= 0 ? y : (((y % cell) + cell) % cell) - 2 * cell);

  // "at": how far the page will be scrolled (Back only restores that after the first picture)
  function standIn(at) {
    const mat = document.querySelector(".mat");
    const desk = document.querySelector(".desk");
    if (!mat || !desk) return null;
    const cell = parseFloat(getComputedStyle(mat.querySelector(".mat__content")).gridAutoRows);
    const top = near(mat.getBoundingClientRect().top + scrollY - at, cell);
    const el = document.createElement("div");
    el.className = "mat mat-stage";
    el.setAttribute("aria-hidden", "true");
    el.style.top = `${top + at - (desk.getBoundingClientRect().top + scrollY)}px`;
    // never past the real mat's own end, where the desk shows below it
    el.style.height = `${Math.min(innerHeight + 2 * cell, mat.getBoundingClientRect().bottom + scrollY - at - top)}px`;
    desk.append(el);
    return top;
  }

  // The middle of the screen, measured down the sheet: what it turns about as it slides
  const eye = (at) => {
    const content = document.querySelector(".mat__content");
    return content ? Math.round(innerHeight / 2 - (content.getBoundingClientRect().top + scrollY - at)) : 0;
  };

  // Ready: the page's scripts have laid it out, its fonts are in, and the pictures
  // on the first screen are decoded. What those scripts and styles would then fade
  // or rise into view there is put in its place at once: it is about to slide in.
  async function ready(at) {
    if (document.readyState === "loading") await new Promise((done) => addEventListener("DOMContentLoaded", done, { once: true }));
    const onScreen = (el) => {
      const box = el.getBoundingClientRect();
      const top = box.top + scrollY - at;
      return box.width > 0 && top < innerHeight && top + box.height > 0;
    };
    document.querySelectorAll(".mat__content > *").forEach((el) => onScreen(el) && el.classList.add("is-there"));
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      if (!onScreen(el)) return;
      el.style.transition = "none";
      el.classList.add("is-shown");
    });
    await document.fonts?.ready;
    const pictures = [...document.querySelectorAll(".home-hero img, .mat__content img")].filter(onScreen);
    await Promise.all(pictures.map((img) => {
      img.loading = "eager";
      return img.decode().catch(() => {});
    }));
  }

  // The arriving things' animations are stopped at their start (off the mat) and
  // let go when the mat has landed and the page is ready
  async function hold(readiness) {
    const arriving = document.getAnimations().filter((a) => /^::view-transition-new\((sheet|hero|tool-)/.test(a.effect?.pseudoElement || ""));
    if (!arriving.length) return;
    arriving.forEach((a) => a.pause());
    const landed = arriving[0].effect.getTiming().delay;
    await Promise.all([wait(landed), Promise.race([readiness, wait(landed + HOLD_MS)])]);
    arriving.forEach((a) => {
      a.currentTime = landed;
      a.play();
    });
  }

  addEventListener("pageswap", (e) => {
    if (!e.viewTransition || calm.matches) return;
    note(`scroll:${location.pathname}`, Math.round(scrollY));
    note("eye", eye(scrollY));
    note("mat-top", standIn(scrollY));
    root.classList.add("mat-moving");   // the real mat's paint off, so only the stand-in is pictured
    name("out");
  });

  addEventListener("pagereveal", (e) => {
    clear();   // a page brought back by Back still has what it left with
    const transition = e.viewTransition;
    if (!transition || calm.matches) return;

    const { navigationType, from, entry } = window.navigation?.activation || {};
    const traversed = navigationType === "traverse";
    const back = traversed ? entry.index < from.index : Boolean(from?.url) && rank(location.href) < rank(from.url);
    transition.types.add(back ? "back" : "forward");

    const at = traversed ? noted(`scroll:${location.pathname}`) : scrollY;
    const top = standIn(at);
    // The mat already where it was: nothing to wait for between the old things and the new
    if (Math.abs(top - noted("mat-top")) < 4) transition.types.add("still");
    root.style.setProperty("--vt-eye-out", `${noted("eye")}px`);
    root.style.setProperty("--vt-eye-in", `${eye(at)}px`);
    name("in");
    root.classList.remove("hero-arrives", "develops");   // the home header slides in whole instead

    const readiness = ready(at);
    transition.ready.then(() => hold(readiness)).catch(() => {});   // rejected when the browser skips it
    transition.finished.finally(clear);
  });
})();
