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
