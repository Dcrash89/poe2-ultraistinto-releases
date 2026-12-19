"use strict";

const $ = selector => document.querySelector(selector);
const group = selector => [...document.querySelectorAll(selector)];
const tabs = group('[role="tab"]');
const nav = $("#menu");
const menuButton = $(".navtoggle");
const dialog = $("#trailer");
const video = $("#film");

function showTab(tab, focus = false) {
  for (const candidate of tabs) {
    const current = tab === candidate;
    candidate.setAttribute("aria-selected", String(current));
    candidate.tabIndex = current ? 0 : -1;
    document.getElementById(candidate.getAttribute("aria-controls")).hidden = !current;
  }
  if (focus) tab.focus({ preventScroll: true });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showTab(tab));
  tab.addEventListener("keydown", event => {
    const next = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    showTab(tabs[(next + tabs.length) % tabs.length], true);
  });
});

group("[data-tab]").forEach(button => button.addEventListener("click", () => {
  showTab($("#tab-" + button.dataset.tab), true);
  $("#funzioni").scrollIntoView();
}));

for (const button of group("[data-player]")) {
  button.addEventListener("click", () => {
    for (const other of group("[data-player]")) {
      other.setAttribute("aria-pressed", String(other === button));
      document.getElementById(other.dataset.player).hidden = other !== button;
    }
  });
}

function toggleMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menuButton.addEventListener("click", () => {
  const opening = !nav.classList.contains("open");
  toggleMenu(opening);
  if (opening) nav.querySelector("a").focus({preventScroll: true});
});
document.addEventListener("click", event => {
  if (nav.classList.contains("open") && !menuButton.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menuButton.focus();
  }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".top")) toggleMenu(false);
});
matchMedia("(min-width:721px)").addEventListener("change", () => toggleMenu(false));

const sections = group("nav a").map(link => [link, $(link.hash)]);
function syncNav() {
  const cutoff = Math.min(window.innerHeight * .42, 320);
  for (const [link, section] of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= cutoff && rect.bottom > cutoff) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", syncNav, {passive:true});
syncNav();

function reveal(id, focus) {
  const panel = document.getElementById(id);
  if (!(panel instanceof HTMLDetailsElement)) return;
  panel.open = true;
  if (focus) panel.querySelector("summary").focus({preventScroll:true});
  panel.scrollIntoView();
}
group("a[data-open]").forEach(link => link.addEventListener("click", () => reveal(link.dataset.open, true)));
window.addEventListener("hashchange", () => reveal(location.hash.slice(1), false));
if (location.hash) reveal(location.hash.slice(1), false);

$("#copy").addEventListener("click", async () => {
  const digest = $("#digest");
  try {
    await navigator.clipboard.writeText(digest.textContent);
    $(".feedback").textContent = "Impronta copiata.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(digest);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $(".feedback").textContent = "Impronta selezionata. Copiala con Ctrl+C.";
  }
});

let trailerOpener = $("#trailer-open");
let toRisks = false;
const chapters = group(".film-chapters button");

function currentChapter() {
  let index = 0;
  chapters.forEach((button, i) => {
    if (video.currentTime >= Number(button.dataset.time) - .025) index = i;
  });
  chapters.forEach((button, i) => {
    if (i === index) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}

function playFrom(seconds) {
  video.currentTime = seconds;
  currentChapter();
  video.play().catch(() => {
    if (dialog.open) video.focus();
  });
}

for (const button of chapters) {
  button.addEventListener("click", () => playFrom(Number(button.dataset.time)));
}
video.addEventListener("timeupdate", currentChapter);
group("#trailer-open, [data-trailer]").forEach(link => link.addEventListener("click", event => {
  if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  trailerOpener = link;
  toRisks = false;
  dialog.showModal();
  dialog.scrollTop = 0;
  playFrom(Number(link.dataset.trailer || 0));
}));
$("#film-risk").addEventListener("click", event => {
  event.preventDefault();
  toRisks = true;
  dialog.close();
});
$("#trailer-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  video.pause();
  video.currentTime = 0;
  if (toRisks) {
    toRisks = false;
    reveal("rischi", true);
    return;
  }
  trailerOpener.focus({preventScroll:true});
});
