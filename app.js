(function () {
  "use strict";

  // Category color palette — distinct hues, coherent with the Insper brand accents
  const CATEGORY_COLORS = {
    "Museus": "#c4161c",
    "Centros Culturais e Institutos": "#f58220",
    "Unidades SESC": "#009491",
    "Teatros": "#a62b4d",
    "Casas de Shows e Concertos": "#7a4fc7",
    "Espaços Relacionados a Circo e Variedades": "#e80724",
    "Outros Espaços e Instalações": "#414042",
    "Parques": "#2e8b3d",
    "Atividades ao Ar Livre / Ciclismo": "#3cbfae",
    "Clubes Esportivos e Recreativos": "#f5b800",
    "Centros Esportivos e Estádios": "#0067b1",
    "Atividades ao Ar Livre / Remo e Canoagem": "#0090c9",
    "Atividades ao Ar Livre / Corrida e Caminhada": "#ff6f61",
    "Cinemas de Rua": "#3f51b5",
  };

  // Category icon set — Google Material Symbols (fonts.google.com/icons) glyph names,
  // used on pins, chips and list rows
  const CATEGORY_ICONS = {
    "Museus": "museum",
    "Centros Culturais e Institutos": "account_balance",
    "Unidades SESC": "domain",
    "Teatros": "theater_comedy",
    "Casas de Shows e Concertos": "music_note",
    "Espaços Relacionados a Circo e Variedades": "festival",
    "Outros Espaços e Instalações": "place",
    "Parques": "park",
    "Atividades ao Ar Livre / Ciclismo": "directions_bike",
    "Clubes Esportivos e Recreativos": "sports",
    "Centros Esportivos e Estádios": "stadium",
    "Atividades ao Ar Livre / Remo e Canoagem": "rowing",
    "Atividades ao Ar Livre / Corrida e Caminhada": "directions_run",
    "Cinemas de Rua": "local_movies",
  };

  const DEFAULT_COLOR = "#414042";
  const DEFAULT_ICON = "place";

  const colorFor = (cat) => CATEGORY_COLORS[cat] || DEFAULT_COLOR;
  const iconFor = (cat) => CATEGORY_ICONS[cat] || DEFAULT_ICON;
  const iconMarkup = (cat) => `<span class="material-symbols-outlined">${iconFor(cat)}</span>`;

  // Insper campus — always shown, never affected by category filters or search
  const INSPER = {
    nome: "Insper",
    descricao: "Campus Claudio Haddad — Rua Quatá, 300, Vila Olímpia",
    lat: -23.598725,
    lng: -46.676431,
    link_maps: "https://www.google.com/maps/search/?api=1&query=-23.598725,-46.676431",
  };

  const state = {
    all: [],
    activeCategories: new Set(),
    query: "",
    markers: new Map(), // id -> leaflet marker
    activeId: null,
  };

  const el = {
    map: document.getElementById("map"),
    filters: document.getElementById("filters"),
    list: document.getElementById("list"),
    search: document.getElementById("searchInput"),
    stats: document.getElementById("stats"),
    sidebar: document.getElementById("sidebar"),
    menuToggle: document.getElementById("menuToggle"),
    detailCard: document.getElementById("detailCard"),
    detailTag: document.getElementById("detailTag"),
    detailTitle: document.getElementById("detailTitle"),
    detailMapsLink: document.getElementById("detailMapsLink"),
    detailClose: document.getElementById("detailClose"),
  };

  // ---------- Map setup ----------
  // CARTO Positron: a light, mostly monochrome basemap with no shop/POI icon clutter.
  const map = L.map(el.map, { zoomControl: false }).setView([-23.575, -46.66], 12);
  L.control.zoom({ position: "bottomright" }).addTo(map);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    maxZoom: 19,
  }).addTo(map);

  const clusterAvailable = typeof L.markerClusterGroup === "function";
  const markerLayer = clusterAvailable ? L.markerClusterGroup({ maxClusterRadius: 45 }) : L.layerGroup();
  markerLayer.addTo(map);

  function pinIcon(color, cat) {
    return L.divIcon({
      className: "",
      html: `<div class="marker-pin" style="background:${color}"><span class="marker-glyph material-symbols-outlined">${iconFor(
        cat
      )}</span></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      popupAnchor: [0, -24],
    });
  }

  function makeId(item, i) {
    return item.nome + "|" + i;
  }

  // ---------- Insper marker (independent of filters) ----------
  function addInsperMarker() {
    const icon = L.divIcon({
      className: "",
      html: `<div class="marker-insper"><span class="marker-insper-ring"></span><span class="marker-insper-core"><span class="material-symbols-outlined">school</span></span></div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -22],
    });
    const marker = L.marker([INSPER.lat, INSPER.lng], { icon, zIndexOffset: 1000 }).addTo(map);
    marker.on("click", () => {
      el.detailCard.hidden = false;
      el.detailTag.innerHTML = `<span class="material-symbols-outlined">school</span><span>Insper</span>`;
      el.detailTag.style.background = "#c4161c";
      el.detailTitle.textContent = `${INSPER.nome} — ${INSPER.descricao}`;
      el.detailMapsLink.href = INSPER.link_maps;
      state.activeId = null;
      render();
    });
  }

  // ---------- Data loading ----------
  fetch("data.json")
    .then((r) => r.json())
    .then((data) => {
      state.all = data.map((d, i) => ({ ...d, id: makeId(d, i) }));
      state.activeCategories = new Set(Object.keys(CATEGORY_COLORS));
      buildFilters();
      buildMarkers();
      addInsperMarker();
      render();
    })
    .catch((err) => {
      el.list.innerHTML = `<div class="list-empty">Não foi possível carregar os dados (${err.message}).</div>`;
    });

  function buildFilters() {
    const cats = Array.from(new Set(state.all.map((d) => d.categoria))).sort();

    const actions = document.createElement("div");
    actions.className = "filter-actions";

    const allBtn = document.createElement("button");
    allBtn.className = "chip action";
    allBtn.textContent = "Selecionar todos";
    allBtn.addEventListener("click", () => {
      state.activeCategories = new Set(cats);
      syncChips();
      render();
    });

    const noneBtn = document.createElement("button");
    noneBtn.className = "chip action";
    noneBtn.textContent = "Limpar seleção";
    noneBtn.addEventListener("click", () => {
      state.activeCategories = new Set();
      syncChips();
      render();
    });

    actions.appendChild(allBtn);
    actions.appendChild(noneBtn);
    el.filters.appendChild(actions);

    const grid = document.createElement("div");
    grid.className = "filter-grid";

    cats.forEach((cat) => {
      const chip = document.createElement("div");
      chip.className = "chip active";
      chip.dataset.cat = cat;

      const toggle = document.createElement("button");
      toggle.className = "chip-toggle";
      toggle.innerHTML = `<span class="chip-icon" style="background:${colorFor(cat)}">${iconMarkup(
        cat
      )}</span><span class="chip-label">${cat}</span><span class="chip-count">${
        state.all.filter((d) => d.categoria === cat).length
      }</span>`;
      toggle.addEventListener("click", () => {
        if (state.activeCategories.has(cat)) {
          state.activeCategories.delete(cat);
        } else {
          state.activeCategories.add(cat);
        }
        syncChips();
        render();
      });

      const isolate = document.createElement("button");
      isolate.className = "chip-isolate";
      isolate.type = "button";
      isolate.title = `Mostrar apenas ${cat}`;
      isolate.textContent = "só esta";
      isolate.addEventListener("click", (e) => {
        e.stopPropagation();
        state.activeCategories = new Set([cat]);
        syncChips();
        render();
      });

      chip.appendChild(toggle);
      chip.appendChild(isolate);
      grid.appendChild(chip);
    });

    el.filters.appendChild(grid);
  }

  function syncChips() {
    el.filters.querySelectorAll(".chip[data-cat]").forEach((chip) => {
      chip.classList.toggle("active", state.activeCategories.has(chip.dataset.cat));
    });
  }

  function buildMarkers() {
    state.all.forEach((item) => {
      const marker = L.marker([item.lat, item.lng], {
        icon: pinIcon(colorFor(item.categoria), item.categoria),
      });
      marker.on("click", () => selectItem(item, { fromMap: true }));
      state.markers.set(item.id, marker);
    });
  }

  // ---------- Filtering / rendering ----------
  function visibleItems() {
    const q = state.query.trim().toLowerCase();
    return state.all.filter(
      (d) => state.activeCategories.has(d.categoria) && (!q || d.nome.toLowerCase().includes(q))
    );
  }

  function render() {
    const items = visibleItems();

    markerLayer.clearLayers();
    items.forEach((item) => markerLayer.addLayer(state.markers.get(item.id)));

    el.stats.innerHTML = `<strong>${items.length}</strong> de ${state.all.length} espaços`;

    el.list.innerHTML = "";
    if (items.length === 0) {
      el.list.innerHTML = `<div class="list-empty">Nenhum espaço encontrado.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "list-item" + (item.id === state.activeId ? " active" : "");
      row.innerHTML = `<span class="list-icon" style="background:${colorFor(item.categoria)}">${iconMarkup(
        item.categoria
      )}</span>
        <div class="list-item-text"><strong>${item.nome}</strong><span>${item.categoria}</span></div>`;
      row.addEventListener("click", () => selectItem(item, { fromMap: false }));
      frag.appendChild(row);
    });
    el.list.appendChild(frag);
  }

  function selectItem(item, { fromMap }) {
    state.activeId = item.id;
    render();

    el.detailCard.hidden = false;
    el.detailTag.innerHTML = `${iconMarkup(item.categoria)}<span>${item.categoria}</span>`;
    el.detailTag.style.background = colorFor(item.categoria);
    el.detailTitle.textContent = item.nome;
    el.detailMapsLink.href = item.link_maps;

    const marker = state.markers.get(item.id);
    if (!fromMap) {
      if (clusterAvailable && markerLayer.zoomToShowLayer) {
        markerLayer.zoomToShowLayer(marker, () => {
          map.panTo([item.lat, item.lng]);
        });
      } else {
        map.flyTo([item.lat, item.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
      }
    }

    if (window.matchMedia("(max-width: 860px)").matches) {
      el.sidebar.classList.remove("open");
    }
  }

  el.detailClose.addEventListener("click", () => {
    el.detailCard.hidden = true;
    state.activeId = null;
    render();
  });

  el.search.addEventListener("input", (e) => {
    state.query = e.target.value;
    render();
  });

  el.menuToggle.addEventListener("click", () => {
    const open = el.sidebar.classList.toggle("open");
    el.menuToggle.setAttribute("aria-expanded", String(open));
  });

  // ---------- Install-to-home-screen ----------
  const installModal = document.getElementById("installModal");
  const installBtn = document.getElementById("installBtn");
  const installModalClose = document.getElementById("installModalClose");
  const installNativeAction = document.getElementById("installNativeAction");
  const installNativeBtn = document.getElementById("installNativeBtn");

  let deferredInstallPrompt = null;

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installNativeAction.hidden = false;
  });

  installBtn.addEventListener("click", () => {
    installModal.hidden = false;
  });
  installModalClose.addEventListener("click", () => {
    installModal.hidden = true;
  });
  installModal.addEventListener("click", (e) => {
    if (e.target === installModal) installModal.hidden = true;
  });

  installNativeBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installNativeAction.hidden = true;
    installModal.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    installNativeAction.hidden = true;
  });
})();
