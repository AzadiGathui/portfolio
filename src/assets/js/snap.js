// Sizes each [data-snap] sheet to a whole number of mat
// cells, so a sheet's bottom edge always sits on a grid line however much
// text it holds or however narrow the screen is. Without JS, sheets keep
// the height in cells set in the HTML (--h).
(() => {
  const content = document.querySelector(".mat__content");
  if (!content) return;
  // Reversed, so a block nested inside another is sized before its parent measures it
  const sheets = [...content.querySelectorAll("[data-snap]")].reverse();

  // The bottom of a block's content, measured from its children
  function contentBox(sheet) {
    let top = Infinity, bottom = -Infinity;
    for (const child of sheet.children) {
      const box = child.getBoundingClientRect();
      if (!box.height || getComputedStyle(child).position === "absolute") continue;
      top = Math.min(top, box.top);
      bottom = Math.max(bottom, box.bottom);
    }
    return { top, bottom };
  }

  // Publication collages (.spread-grid): each starts on a grid line, one empty
  // cell (its CSS margin) or a little more after what is above it. In page
  // order: moving one moves every collage below it.
  const spreads = [...content.querySelectorAll(".spread-grid")].filter((spread) => !spread.closest(".prose")); // a case study's own: keepRhythm
  function alignSpreads(cell) {
    const origin = content.getBoundingClientRect().top; // the content's top is a grid line
    for (const spread of spreads) {
      spread.style.marginTop = "";
      const past = (spread.getBoundingClientRect().top - origin) % cell;
      const extra = past < 0.5 || cell - past < 0.5 ? 0 : cell - past;
      if (extra) spread.style.marginTop = `${parseFloat(getComputedStyle(spread).marginTop) + extra}px`;
    }
  }

  // Case studies: running text on the 24px line (--rhythm). Paragraphs and
  // headings keep it by their own sizes (style.css), but a figure, table,
  // reel or embed is as tall as it is, so whatever follows one is moved down
  // to the next line: every block starts a whole number of lines below the
  // top of the text. A collage starts on a mat line instead (whole squares),
  // as it does anywhere else; so does a framed block (.panel), which is also
  // made whole squares tall, so all four of its edges lie on the mat's
  // lines. One pass, top to bottom: moving one block moves every block
  // after it.
  function keepRhythm(cell) {
    const line = parseFloat(getComputedStyle(content).getPropertyValue("--rhythm")) || 24;
    const matTop = content.getBoundingClientRect().top; // a mat line
    for (const prose of content.querySelectorAll(".prose")) {
     // Every article body, not only the first: a publication study puts its text between collages
     const bodies = [...prose.querySelectorAll(":scope > .article-body")];
     for (const box of bodies.length ? bodies : [prose]) {
      const blocks = [...box.children].filter((el) => getComputedStyle(el).position !== "absolute");
      for (const el of blocks) { el.style.removeProperty("margin-top"); el.style.removeProperty("min-height"); }
      // A body that follows a collage (rather than opening the story, which is already on a line) starts
      // on a mat line, like a collage does: the rhythm below it is then on the unit, and so are the
      // captions of a reel, which are moved onto it as one (their blocks are measured from here)
      const first = box !== prose && box.previousElementSibling && blocks.find((el) => el.offsetHeight);
      if (first) {
        const nudge0 = getComputedStyle(first).translate === "none" ? 0 : parseFloat(getComputedStyle(first).translate.split(" ")[1]) || 0;
        const past0 = ((first.getBoundingClientRect().top - nudge0 - matTop) % cell + cell) % cell;
        if (past0 > 0.5 && cell - past0 > 0.5) first.style.marginTop = `${parseFloat(getComputedStyle(first).marginTop) + cell - past0}px`;
      }
      const top = box.getBoundingClientRect().top + parseFloat(getComputedStyle(box).paddingTop);
      blocks.forEach((el, i) => {
        if (!el.offsetHeight) return;
        const isPanel = el.classList.contains("panel") || el.classList.contains("chapter");   // a framed block (a chapter's head is one): on the mat's lines, top and bottom
        if (i === 0) {   // the first block stays where it is, but a frame still ends on a line
          if (isPanel) el.style.minHeight = `${Math.ceil(el.offsetHeight / cell - 0.01) * cell}px`;
          return;
        }
        const style = getComputedStyle(el);
        // where the block's box is, without the baseline nudge (style.css) moving its text
        const nudge = style.translate === "none" ? 0 : parseFloat(style.translate.split(" ")[1]) || 0;
        const onMat = isPanel || el.matches(".spread-grid, .study--gallery .spread-reel");
        const step = onMat ? cell : line;
        const past = ((el.getBoundingClientRect().top - nudge - (onMat ? matTop : top)) % step + step) % step;
        if (past > 0.5 && step - past > 0.5) el.style.marginTop = `${parseFloat(style.marginTop) + step - past}px`;
        if (isPanel) el.style.minHeight = `${Math.ceil(el.offsetHeight / cell - 0.01) * cell}px`;
      });
     }
    }
  }

  // Baselines (style.css, "Baselines on the unit"): CSS moves each block of
  // text by its line's own offset, which is enough when the block's top is
  // on the unit. A block centred in a square, or below something of an odd
  // height, starts part-way into a unit; this tells CSS by how much
  // (--top-off), so its baselines still land on the unit. Read everything
  // first, then write: one layout.
  const TEXT = "h1, h2, h3, h4, p, li, dt, dd, figcaption, blockquote, .label, .caption, .row__date, .facts > div";
  function settleBaselines() {
    const unit = parseFloat(getComputedStyle(content).getPropertyValue("--unit")) || 4;
    const origin = content.getBoundingClientRect().top;
    const moved = [...content.querySelectorAll(TEXT)].filter((el) => getComputedStyle(el).translate !== "none");
    for (const el of moved) el.style.removeProperty("--top-off");
    const offsets = moved.map((el) => {
      const nudge = parseFloat(getComputedStyle(el).translate.split(" ")[1]) || 0;
      return (((el.getBoundingClientRect().top - nudge - origin) % unit) + unit) % unit;
    });
    moved.forEach((el, i) => {
      if (offsets[i] > 0.05 && unit - offsets[i] > 0.05) el.style.setProperty("--top-off", `${offsets[i].toFixed(2)}px`);
    });
  }

  // A publication page's pictures (style.css, "Publication pages"): each frame is made whole squares
  // tall, from the shape the HTML gives the picture, so it is right before the picture has loaded
  function frameSpreads(cell) {
    for (const img of content.querySelectorAll(".study--gallery .spread-grid img")) {
      const shape = img.getAttribute("width") / img.getAttribute("height") || img.naturalWidth / img.naturalHeight;
      if (!shape) continue;
      const figure = img.closest(".annotated");
      const frame = figure || img;
      const pad = parseFloat(getComputedStyle(frame).paddingLeft);
      const tall = (frame.offsetWidth - 2 * pad) / shape;
      if (figure) {   // rounded up, the spare shared above and below: the picture keeps its full width
        figure.style.setProperty("--py", `${(Math.ceil((tall + 2 * pad) / cell - 0.01) * cell - tall) / 2}px`);
      } else {
        img.style.setProperty("--fh", `${Math.max(1, Math.round((tall + 2 * pad) / cell)) * cell}px`);
      }
    }
    // .spread-grid--even: the frames that share a row are all as tall as its tallest
    for (const spread of content.querySelectorAll(".study--gallery .spread-grid--even")) {
      const rows = new Map();
      for (const img of spread.querySelectorAll("img")) rows.set(img.offsetTop, [...(rows.get(img.offsetTop) || []), img]);
      for (const row of rows.values()) {
        const tallest = Math.max(...row.map((img) => parseFloat(img.style.getPropertyValue("--fh")) || 0));
        for (const img of row) img.style.setProperty("--fh", `${tallest}px`);
      }
    }
  }

  // ...and its written chapters are whole squares tall, so the frames after them start on a line
  function roundChapters(cell) {
    for (const body of content.querySelectorAll(".study--gallery .prose > .article-body")) {
      body.style.minHeight = "";
      body.style.minHeight = `${Math.ceil(body.offsetHeight / cell - 0.01) * cell}px`;
    }
  }

  function snap() {
    const cell = parseFloat(getComputedStyle(content).gridAutoRows);
    if (!cell) return;
    frameSpreads(cell);
    sizeSheets(cell);
    keepRhythm(cell);
    roundChapters(cell);
    // Collages line up once the blocks above them have their final heights;
    // then the blocks holding them are sized again
    if (spreads.length) {
      alignSpreads(cell);
      sizeSheets(cell);
    }
    settleBaselines(); // last: everything is where it will stay
  }

  function sizeSheet(sheet, cell) {
    const isFacts = sheet.classList.contains("facts");
    if (isFacts) for (const name of ["--facts-gap", "--facts-top", "--facts-bottom"]) sheet.style.removeProperty(name); // measured at the least it needs
    sheet.style.gridRow = "span 1"; // let it shrink before measuring (the whole
    // shorthand: CSS "span N" lives in grid-row-start, so setting only the end is ignored)
    const pad = getComputedStyle(sheet);
    let height = sheet.scrollHeight;
    // A block that spaces its own contents (--unsnapped, style.css: the CV's intro and card lists)
    // is measured from them: its border overlaps the next mat line (a -1px margin), so the
    // box would read a pixel over and take an extra, empty square.
    // The facts too are measured from their rows: a team member's tooltip hangs below the last
    // one (absolutely placed, hidden until hover) and scrollHeight would count it, leaving a
    // square of empty table under the faces. The tooltip may cross the table's edge instead.
    if (isFacts || pad.getPropertyValue("--unsnapped")) {
      const { bottom } = contentBox(sheet);
      // padding-top is the start of the content, so content bottom + padding-bottom is the whole box.
      // (less that -1px margin: the box is a pixel taller than its squares)
      if (bottom > -Infinity) height = bottom - sheet.getBoundingClientRect().top + parseFloat(pad.paddingBottom) + (isFacts ? 0 : Math.min(0, parseFloat(pad.marginBottom)));
    }
    const rows = Math.max(1, Math.ceil(height / cell));
    sheet.style.gridRow = `span ${rows}`;
    // The facts: what rounding up to whole cells leaves over is shared out evenly, in whole units,
    // as the same gap above the first row, between the rows and below the last, so the table is
    // centred in its container and every line of text stays on the unit
    if (isFacts) {
      const rowsEls = [...sheet.children].filter((el) => el.offsetHeight && getComputedStyle(el).position !== "absolute");
      const unit = parseFloat(getComputedStyle(content).getPropertyValue("--unit")) || 4;
      if (rowsEls.length) {
        // rows that share a line (two columns on a phone) count once, at the taller one's height
        const lineHeights = new Map();
        for (const el of rowsEls) { const top = Math.round(el.getBoundingClientRect().top); lineHeights.set(top, Math.max(lineHeights.get(top) || 0, el.offsetHeight)); }
        const total = sheet.getBoundingClientRect().height - 1;               // the box ends on the grid line; its 1px margin is the border
        const extra = total - [...lineHeights.values()].reduce((sum, h) => sum + h, 0);
        const n = lineHeights.size;
        const gap = Math.floor(extra / (n + 1) / unit) * unit;
        const top = gap + Math.floor((extra - (n + 1) * gap) / 2 / unit) * unit;
        sheet.style.setProperty("--facts-gap", `${gap}px`);
        sheet.style.setProperty("--facts-top", `${top}px`);
        sheet.style.setProperty("--facts-bottom", `${extra - top - (n - 1) * gap}px`);
      }
    }
  }

  function sizeSheets(cell) {
    for (const sheet of sheets) sizeSheet(sheet, cell);
    // A case study's contents box: a whole number of squares tall (+1px: its bottom border on the next line)
    for (const list of content.querySelectorAll(".toc ol")) {
      list.style.height = "";
      if (list.offsetHeight) list.style.height = `${Math.ceil(list.offsetHeight / cell) * cell + 1}px`;
    }
  }

  // Width changes (rotating a phone, resizing) change line breaks; so do fonts
  // loading. Height is ignored: snapping changes it, and would re-trigger itself.
  let width = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    snap();
  }).observe(content);
  document.fonts?.ready.then(snap);
  window.matSnap = snap; // grid.js runs it again before measuring
  // A <details> opening or closing (a case study's "Run it locally") moves
  // everything below it
  content.addEventListener("toggle", snap, true);
  // So can an image arriving without its size known in advance (a remote
  // one, an embed): on the next frame. One with width and height in the HTML
  // has its space held and can only be a pixel out, so those are put right
  // once, when they stop arriving (a pass for each of a hundred
  // pictures stalled the page for seconds)
  let queued = 0;
  content.addEventListener("load", ({ target }) => {
    clearTimeout(queued);
    queued = setTimeout(snap, target.matches("img[width][height]") ? 300 : 16);
  }, true);
})();
