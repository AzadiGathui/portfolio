// Copy buttons: the footer's, beside the email address.
//
// To use it anywhere:
//   <span class="copy" hidden>
//     <button type="button" class="icon-link copy__btn" data-copy="the text" aria-label="Copy …">
//       (an svg.copy__icon and an svg.copy__check)
//     </button>
//     <span class="copy__note" role="status"></span>
//   </span>
// It is hidden until this script shows it, so there is never a button that does
// nothing. Styles: "Copy button" in style.css.
(() => {
  const SHOWN_MS = 2000; // how long "Copied" and the tick stay

  for (const button of document.querySelectorAll("[data-copy]")) {
    const box = button.closest(".copy");
    const note = box.querySelector(".copy__note");
    let timer;

    // The note is a status region: writing in it is what a screen reader hears
    const say = (words, copied) => {
      clearTimeout(timer);
      note.textContent = words;
      box.classList.toggle("is-copied", copied);
      timer = setTimeout(() => {
        note.textContent = "";
        box.classList.remove("is-copied");
      }, SHOWN_MS);
    };

    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        say("Copied", true);
      } catch {
        // No clipboard (permission refused, or a page not on https): say so, and
        // select the text where it is written, ready to be copied by hand
        const written = button.dataset.copySelect && document.querySelector(button.dataset.copySelect);
        if (written) getSelection().selectAllChildren(written);
        say("Couldn’t copy", false);
      }
    });

    box.hidden = false;
  }
})();
