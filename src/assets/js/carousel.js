// A carousel on a phone: one item in front, its neighbours smaller behind it
// on either side, and a previous / next button under them. It goes round, and
// never moves by itself. Used by the homepage's polaroids.
//
// To use it anywhere:
//   <div data-carousel="Photos"> …the items, all one size… </div>
// and list `carousel` in the page's `scripts`. The attribute's value is what a
// screen reader calls it. Above 720px the container is left as it was styled.
// Styles: "Carousel" in style.css, which also draws the starting arrangement,
// so nothing moves when this script arrives.
//
// An item moves on by the buttons, a swipe, a tap on a side item, or the left
// and right arrow keys. This script only says where each item is (data-pos:
// 0 in front, -1 left, 1 right, "away" out of sight); CSS does the moving.
(() => {
  const phone = matchMedia("(max-width: 720px)");
  const SWIPE = 40; // px a finger must travel sideways to count
  const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  for (const box of document.querySelectorAll("[data-carousel]")) {
    const items = [...box.children];
    const count = items.length;
    if (count < 2) continue;
    const label = box.dataset.carousel || "Items";
    let current = 0;

    const nav = document.createElement("div");
    nav.className = "carousel__nav";
    const [prev, next] = [["Previous", "M15 6l-6 6 6 6"], ["Next", "M9 6l6 6-6 6"]].map(([word, d]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "carousel__btn";
      b.setAttribute("aria-label", `${word}: ${label}`);
      b.innerHTML = arrow(d);
      nav.append(b);
      return b;
    });
    // What a screen reader hears after a move: "2 of 3" and what is now in front
    const status = Object.assign(document.createElement("p"), { className: "visually-hidden" });
    status.setAttribute("aria-live", "polite");
    box.append(nav, status);

    // How far item i is from the one in front, the short way round
    const distance = (i) => {
      const d = (i - current + count) % count;
      return d > count / 2 ? d - count : d;
    };

    function place() {
      items.forEach((item, i) => {
        const d = distance(i);
        item.dataset.pos = Math.abs(d) > 1 ? "away" : String(d);
        // ARIA wants the word "true"; a bare aria-hidden="" hides nothing
        if (d === 0) item.removeAttribute("aria-hidden");
        else item.setAttribute("aria-hidden", "true");
      });
    }

    function go(to) {
      current = (to + count) % count;
      place();
      const item = items[current];
      const words = item.querySelector("figcaption")?.textContent || item.querySelector("img")?.alt || "";
      status.textContent = `${current + 1} of ${count}: ${words.trim()}`;
    }

    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));
    box.addEventListener("keydown", (e) => {
      if (!phone.matches || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      go(current + (e.key === "ArrowRight" ? 1 : -1));
    });

    // Swipe, or tap a side item. (touch-action: pan-y in CSS leaves up and down to the page)
    let from = null;
    box.addEventListener("pointerdown", (e) => {
      from = phone.matches && !e.target.closest(".carousel__nav") ? { x: e.clientX, y: e.clientY } : null;
    });
    box.addEventListener("pointerup", (e) => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      from = null;
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) return go(current + (dx < 0 ? 1 : -1));
      const item = items.find((el) => el.contains(e.target));
      if (item && Math.abs(dx) < 8 && Math.abs(dy) < 8) go(items.indexOf(item));
    });
    box.addEventListener("pointercancel", () => { from = null; });

    // Switch with the screen: on a wider one the items are all in view and say so
    function fit() {
      if (phone.matches) {
        box.setAttribute("role", "group");
        box.setAttribute("aria-roledescription", "carousel");
        box.setAttribute("aria-label", label);
        place();
      } else {
        for (const name of ["role", "aria-roledescription", "aria-label"]) box.removeAttribute(name);
        for (const item of items) { delete item.dataset.pos; item.removeAttribute("aria-hidden"); }
        status.textContent = "";
      }
    }
    phone.addEventListener("change", fit);
    fit();
  }
})();
