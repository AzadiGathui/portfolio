// The CV (/resume/). "Save as PDF" opens the browser's print dialog;
// cv-print.css lays the page out for paper. Without JS the button is hidden.
document.querySelector("[data-print] button")?.addEventListener("click", () => print());
