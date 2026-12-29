let isCardAnimating = false;

async function swapCard(renderNewContent, direction = 1) {
  const cardEl = document.getElementById('project-card');
  if (!cardEl || isCardAnimating) return;
  isCardAnimating = true;

  const d = direction < 0 ? -1 : 1;

  try {
    await cardEl.animate([
      { opacity: 1, transform: 'translateX(0) scale(1)', filter: 'blur(0px)' },
      { opacity: 0, transform: `translateX(${-30 * d}px) scale(0.98)`, filter: 'blur(4px)' }
    ], {
      duration: 300,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards'
    }).finished;

    renderNewContent(cardEl);

    await cardEl.animate([
      { opacity: 0, transform: `translateX(${30 * d}px) scale(0.98)`, filter: 'blur(4px)' },
      { opacity: 1, transform: 'translateX(0) scale(1)', filter: 'blur(0px)' }
    ], {
      duration: 650,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards'
    }).finished;
  } finally {
    cardEl.getAnimations().forEach(a => a.cancel());
    isCardAnimating = false;
    if (typeof updateNavState === 'function') {
      updateNavState();
    }
  }
}

function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);

  const units = [
    ["y", 31536000],
    ["mo", 2592000],
    ["d", 86400],
    ["h", 3600],
    ["min", 60],
  ];

  for (const [label, size] of units) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value}${label} ago`;
  }
  return "just now";
}

const REPO = "Gabouin/gabintavernier.com"; 

fetch(`https://api.github.com/repos/${REPO}/commits?per_page=1`)
  .then(async (res) => {
    const [last] = await res.json();

  
    const link = res.headers.get("Link");
    const match = link && link.match(/page=(\d+)>; rel="last"/);
    const count = match ? match[1] : 1;

    const message = last.commit.message.split("\n")[0];
    const sha = last.sha.slice(0, 7);
    const ago = timeAgo(last.commit.committer.date);

    document.getElementById("commit-info").innerHTML =
      `<a href="${last.html_url}" target="_blank" rel="noopener">${sha}</a> - "${message}" - ${ago}`;
  })
  .catch(() => {
    document.getElementById("commit-info").textContent = "";
  });

// The summary of the project pages and the articles: on the side of the text, or behind
// a small button when the screen has no room for it. It is made from the titles of the
// page, so there is nothing to change here for a new page.
function addSummary() {
  const text = document.querySelector(".project-text, .article-shell");
  if (!text) return;

  // A title with nothing under it yet is left out, until something is written there.
  const titles = [...text.querySelectorAll("h2, h3")].filter((el) => {
    const next = el.nextElementSibling;
    return next && !(/^H[1-6]$/.test(next.tagName) && next.tagName <= el.tagName);
  });
  if (titles.length < 2) return;

  const nav = document.createElement("nav");
  nav.className = "summary";
  nav.setAttribute("aria-label", "On this page");
  nav.innerHTML = `
    <p class="summary-title">On this page</p>
    <button class="summary-button" type="button" aria-expanded="false" aria-controls="summary-list">On this page</button>
    <ul id="summary-list"></ul>`;
  const button = nav.querySelector("button");
  const list = nav.querySelector("ul");

  function addLink(name, href, small) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = small ? "summary-link summary-small" : "summary-link";
    link.href = href;
    link.textContent = name;
    item.appendChild(link);
    list.appendChild(item);
    return link;
  }

  // The first link is for what comes before the first title: it goes back to the top.
  const links = [addLink("Intro", "#top")];
  titles.forEach((el, i) => {
    // The name used in the links to this part. It's written in the page (id="..."), so
    // the title can change without breaking them. Without it, it's made from the title.
    if (!el.id) {
      const id = el.textContent.toLowerCase().replace(/['\u2019]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `part-${i + 1}`;
      el.id = document.getElementById(id) ? `${id}-${i + 1}` : id;
    }
    links.push(addLink(el.textContent, `#${el.id}`, el.tagName === "H3"));
  });

  text.prepend(nav);
  document.body.classList.add("has-summary");

  // Colours the part being read: the last title above a line at 35% of the screen. In the
  // last screen of the page this line goes down to the bottom, because the last titles
  // can't go up to it. After a click it's the clicked part, until the next scroll.
  let clicked = -1;
  function showCurrent() {
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const line = Math.max(innerHeight * 0.35, innerHeight - Math.max(left, 0));
    let current = titles.filter((el) => el.getBoundingClientRect().top < line).length;
    if (scrollY <= 0) current = 0;
    if (clicked >= 0) current = clicked;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  function openList(open) {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  links.forEach((link, i) => link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    clicked = i;
    openList(false);
    showCurrent();
  }));
  for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
    window.addEventListener(type, () => { clicked = -1; }, { passive: true });
  }
  // Back and Forward: the clicked part isn't the one on the screen anymore.
  window.addEventListener("popstate", () => {
    if (clicked >= 0 && links[clicked].hash !== location.hash) clicked = -1;
    showCurrent();
  });
  window.addEventListener("scroll", showCurrent, { passive: true });
  window.addEventListener("resize", showCurrent);

  button.addEventListener("click", () => openList(!nav.classList.contains("open")));
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) openList(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !nav.classList.contains("open")) return;
    openList(false);
    button.focus();
  });

  // The page was opened with a link to one part (.../pixl/#the-story).
  const target = titles.findIndex((el) => `#${el.id}` === location.hash);
  if (target >= 0) {
    clicked = target + 1;
    titles[target].scrollIntoView({ behavior: "instant" });
  }
  showCurrent();
}
addSummary();
