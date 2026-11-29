const posts = [
  {
    id: 1,
    featured: true,
    category: "Geology",
    title: "Journey to the Center of the Earth: Inside Our Four Planetary Layers",
    date: "November 28, 2026",
    readTime: "4 min read",
    excerpt:
      "Beneath our feet lies a dynamic engine of solid iron, liquid metal, and convecting rock that powers plate tectonics and shields us from solar radiation.",
    body: [
      "Earth is composed of four distinct concentric layers: the crust, the mantle, the outer core, and the inner core. Each layer has a unique chemical composition, temperature, and physical state.",
      "The continental and oceanic crust form the thin outer shell where all known life exists—ranging from just 5 kilometers thick beneath ocean basins to 70 kilometers under major mountain ranges.",
      "Deeper down, the liquid iron-nickel outer core churns continuously. This movement generates Earth's magnetic field, deflecting charged solar wind particles and protecting our atmosphere."
    ]
  },
  {
    id: 2,
    featured: false,
    category: "Oceans",
    title: "The Mariana Trench & Midnight Zone: Life Under Extreme Pressure",
    date: "November 24, 2026",
    readTime: "3 min read",
    excerpt:
      "More than 80% of our ocean floor remains unmapped in high resolution. Discover how organisms survive 11 kilometers below the waves.",
    body: [
      "Covering roughly 71% of Earth's surface, the global ocean regulates planetary temperatures by absorbing excess heat and carbon dioxide.",
      "In the hadal zone—depths below 6,000 meters—pressures exceed 1,000 times standard atmospheric pressure at sea level, yet specialized amphipods, snailfish, and microbial communities thrive around hydrothermal vents."
    ]
  },
  {
    id: 3,
    featured: false,
    category: "Atmosphere",
    title: "How Earth's Thin Blue Shield Keeps Water Liquid",
    date: "November 19, 2026",
    readTime: "3 min read",
    excerpt:
      "Without the natural greenhouse effect of our atmosphere, Earth's average surface temperature would plunge well below freezing.",
    body: [
      "Earth's atmosphere is roughly 78% nitrogen and 21% oxygen, with trace gases like argon, carbon dioxide, and water vapor playing an outsized role in climate balance.",
      "High in the stratosphere, the ozone layer absorbs harmful ultraviolet radiation, making terrestrial ecosystems possible."
    ]
  },
  {
    id: 4,
    featured: false,
    category: "Geology",
    title: "The Ring of Fire: Why 90% of Earthquakes Happen Around the Pacific",
    date: "November 12, 2026",
    readTime: "5 min read",
    excerpt:
      "Tracing the 40,000-kilometer horseshoe of subduction zones, volcanic arcs, and deep ocean trenches shaping the Pacific Rim.",
    body: [
      "Earth's lithosphere is broken into shifting tectonic plates that collide, pull apart, and slide past one another at a few centimeters per year.",
      "Along the Pacific Ring of Fire, dense oceanic plates dive beneath lighter continental plates in a process called subduction, triggering both deep earthquakes and explosive stratovolcanoes."
    ]
  }
];

const featuredContainer = document.getElementById("featured-post");
const postsGrid = document.getElementById("posts-grid");
const filterButtons = document.querySelectorAll(".filter-btn");
const modal = document.getElementById("reader-modal");
const modalBody = document.getElementById("modal-body");

function openPost(id) {
  const post = posts.find((p) => p.id === id);
  if (!post) return;

  modalBody.innerHTML = `
    <span class="badge">${post.category}</span>
    <h2>${post.title}</h2>
    <p class="meta">${post.date} &bull; ${post.readTime}</p>
    ${post.body.map((para) => `<p>${para}</p>`).join("")}
  `;
  modal.classList.remove("hidden");
}

function renderFeatured() {
  const hero = posts.find((p) => p.featured) || posts[0];
  featuredContainer.innerHTML = `
    <span class="badge">Featured &bull; ${hero.category}</span>
    <h2>${hero.title}</h2>
    <p class="meta">${hero.date} &bull; ${hero.readTime}</p>
    <p>${hero.excerpt}</p>
    <button class="read-btn" data-id="${hero.id}">Read Full Article</button>
  `;
}

function renderPosts(category = "all") {
  const filtered =
    category === "all"
      ? posts
      : posts.filter((p) => p.category === category);

  postsGrid.innerHTML = filtered
    .map(
      (post) => `
      <article class="post-card">
        <div>
          <span class="badge">${post.category}</span>
          <h3>${post.title}</h3>
          <p class="meta">${post.date} &bull; ${post.readTime}</p>
          <p>${post.excerpt}</p>
        </div>
        <button class="card-link" data-id="${post.id}">Read article &rarr;</button>
      </article>
    `
    )
    .join("");
}

// Event delegation for Read buttons
document.addEventListener("click", (e) => {
  const id = e.target.getAttribute("data-id");
  if (id) openPost(Number(id));
});

// Category filter buttons
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderPosts(btn.dataset.category);
  });
});

// Close modal
document.getElementById("close-modal").addEventListener("click", () => {
  modal.classList.add("hidden");
});
document.getElementById("close-backdrop").addEventListener("click", () => {
  modal.classList.add("hidden");
});

renderFeatured();
renderPosts();
