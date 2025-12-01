const STORAGE_KEY = "career-manager-single-club";

const defaultState = {
  clubName: "Sin club",
  initialBudget: 0,
  currentBudget: 0,
  players: [],   // {id, name, position, age, value, wage}
  transfers: [], // {id, type, playerName, fee, date}
  seasons: []    // {id, season, result, prize}
};

let state = loadState();
let summaryChart = null;

/* ---------- UTILIDADES ---------- */

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { ...defaultState };

  try {
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed,
      players: parsed.players || [],
      transfers: parsed.transfers || [],
      seasons: parsed.seasons || []
    };
  } catch (e) {
    console.error("Error cargando estado:", e);
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatMoney(value) {
  return "€" + (value || 0).toLocaleString("es-ES");
}

// totales para stats y gráfica
function getTransferStats() {
  const totalBuys = state.transfers
    .filter((t) => t.type === "BUY")
    .reduce((sum, t) => sum + (t.fee || 0), 0);

  const totalSells = state.transfers
    .filter((t) => t.type === "SELL")
    .reduce((sum, t) => sum + (t.fee || 0), 0);

  const totalPrizes = state.seasons
    .reduce((sum, s) => sum + (s.prize || 0), 0);

  const totalIncome = totalSells + totalPrizes;
  const balance = totalIncome - totalBuys;
  const movesCount = state.transfers.length;

  return {
    totalBuys,
    totalSells,
    totalPrizes,
    totalIncome,
    balance,
    movesCount
  };
}

/* ---------- RENDER ---------- */

function renderHeader() {
  document.getElementById("club-name-mini").textContent =
    state.clubName || "Sin club";
  document.getElementById("club-budget-mini").textContent =
    formatMoney(state.currentBudget);
}

function renderClubInfo() {
  document.getElementById("stat-initial-budget").textContent =
    formatMoney(state.initialBudget);
  document.getElementById("stat-current-budget").textContent =
    formatMoney(state.currentBudget);
  document.getElementById("stat-players-count").textContent =
    state.players.length.toString();

  const nameInput = document.getElementById("club-name-input");
  const initialInput = document.getElementById("club-initial-budget-input");
  nameInput.value = state.clubName === "Sin club" ? "" : state.clubName;
  initialInput.value = state.initialBudget || "";

  // stats extra
  const stats = getTransferStats();
  document.getElementById("stat-total-buys").textContent =
    formatMoney(stats.totalBuys);
  document.getElementById("stat-total-income").textContent =
    formatMoney(stats.totalIncome);
  document.getElementById("stat-transfer-balance").textContent =
    formatMoney(stats.balance);
  document.getElementById("stat-transfer-count").textContent =
    stats.movesCount.toString();
}

function renderPlayers() {
  const tbody = document.getElementById("players-tbody");
  tbody.innerHTML = "";

  state.players.forEach((p) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.position}</td>
      <td>${p.age ?? "-"}</td>
      <td>${formatMoney(p.value)}</td>
      <td>${formatMoney(p.wage)}</td>
      <td>
        <button data-action="sell" data-id="${p.id}">Vender rápido</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  renderSellSelect();
}

function renderSellSelect() {
  const select = document.getElementById("sell-player-select");
  if (!select) return;

  select.innerHTML = "";

  if (!state.players.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Sin jugadores";
    select.appendChild(opt);
    select.disabled = true;
    return;
  }

  select.disabled = false;
  state.players.forEach((p) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.position})`;
    select.appendChild(opt);
  });
}

function renderTransfers() {
  const tbody = document.getElementById("transfers-tbody");
  tbody.innerHTML = "";

  state.transfers.forEach((t) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${t.date || "-"}</td>
      <td>${t.type === "BUY" ? "Compra" : "Venta"}</td>
      <td>${t.playerName}</td>
      <td>${formatMoney(t.fee)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderSeasons() {
  const tbody = document.getElementById("seasons-tbody");
  tbody.innerHTML = "";

  state.seasons.forEach((s) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.season}</td>
      <td>${s.result}</td>
      <td>${formatMoney(s.prize)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderSummaryChart() {
  const canvas = document.getElementById("summary-chart");
  if (!canvas || typeof Chart === "undefined") return;

  const { totalBuys, totalSells, totalPrizes } = getTransferStats();
  const data = [totalBuys, totalSells, totalPrizes];

  const config = {
    type: "bar",
    data: {
      labels: ["Gastos fichajes", "Ingresos ventas", "Premios temporadas"],
      datasets: [
        {
          label: "€",
          data,
          backgroundColor: [
            "rgba(239, 68, 68, 0.8)",  // rojo gastos
            "rgba(34, 197, 94, 0.8)",  // verde ventas
            "rgba(59, 130, 246, 0.8)"  // azul premios
          ],
          borderRadius: 6,
          maxBarThickness: 40
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => formatMoney(ctx.parsed.y)
          }
        }
      },
      scales: {
        x: {
          ticks: {
            font: { size: 10 }
          }
        },
        y: {
          ticks: {
            callback: (value) => formatMoney(value),
            font: { size: 10 }
          },
          beginAtZero: true
        }
      }
    }
  };

  if (!summaryChart) {
    summaryChart = new Chart(canvas.getContext("2d"), config);
  } else {
    summaryChart.data.datasets[0].data = data;
    summaryChart.update();
  }
}

function renderAll() {
  renderHeader();
  renderClubInfo();
  renderPlayers();
  renderTransfers();
  renderSeasons();
  renderSummaryChart();
}

/* ---------- NAV ---------- */

function setupNav() {
  const buttons = document.querySelectorAll(".nav-btn");
  const screens = document.querySelectorAll(".screen");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.screen;

      buttons.forEach((b) => b.classList.toggle("active", b === btn));

      screens.forEach((screen) => {
        screen.classList.toggle(
          "screen-active",
          screen.dataset.screen === target
        );
      });

      window.scrollTo({ top: 0, behavior: "auto" });
    });
  });
}

/* ---------- HANDLERS ---------- */

function setupClubForm() {
  const form = document.getElementById("club-form");
  const nameInput = document.getElementById("club-name-input");
  const initialInput = document.getElementById("club-initial-budget-input");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = nameInput.value.trim() || "Sin club";
    const initial = Number(initialInput.value) || 0;

    const hadNoData =
      !state.transfers.length && !state.players.length && !state.seasons.length;

    state.clubName = name;
    state.initialBudget = initial;

    if (hadNoData) {
      state.currentBudget = initial;
    }

    saveState();
    renderAll();
  });
}

function setupManualPlayerForm() {
  const toggleBtn = document.getElementById("manual-player-toggle");
  const form = document.getElementById("manual-player-form");

  toggleBtn.addEventListener("click", () => {
    form.classList.toggle("hidden");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document
      .getElementById("manual-player-name-input")
      .value.trim();
    const position = document
      .getElementById("manual-player-position-input")
      .value.trim();
    const age =
      Number(document.getElementById("manual-player-age-input").value) || null;
    const value =
      Number(document.getElementById("manual-player-value-input").value) || 0;
    const wage =
      Number(document.getElementById("manual-player-wage-input").value) || 0;

    if (!name || !position) return;

    const newPlayer = {
      id: crypto.randomUUID(),
      name,
      position,
      age,
      value,
      wage
    };

    // no toca presupuesto ni crea transferencias
    state.players.push(newPlayer);

    saveState();
    renderAll();

    form.reset();
    form.classList.add("hidden");
  });
}

function setupTransferForm() {
  const form = document.getElementById("transfer-form");
  const typeInput = document.getElementById("transfer-type-input");
  const buyFields = document.getElementById("buy-fields");
  const sellFields = document.getElementById("sell-fields");

  typeInput.addEventListener("change", () => {
    const type = typeInput.value;
    if (type === "BUY") {
      buyFields.classList.remove("hidden");
      sellFields.classList.add("hidden");
    } else {
      buyFields.classList.add("hidden");
      sellFields.classList.remove("hidden");
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const type = typeInput.value;
    const fee = Number(document.getElementById("transfer-fee-input").value) || 0;
    const date = document.getElementById("transfer-date-input").value || "";

    if (fee <= 0) return;

    if (type === "BUY") {
      const name = document.getElementById("buy-name-input").value.trim();
      const position = document
        .getElementById("buy-position-input")
        .value.trim();
      const age =
        Number(document.getElementById("buy-age-input").value) || null;
      const value =
        Number(document.getElementById("buy-value-input").value) || fee;
      const wage =
        Number(document.getElementById("buy-wage-input").value) || 0;

      if (!name || !position) return;

      // resta presupuesto
      state.currentBudget -= fee;

      // agrega a plantilla
      const newPlayer = {
        id: crypto.randomUUID(),
        name,
        position,
        age,
        value,
        wage
      };
      state.players.push(newPlayer);

      // registra transferencia
      state.transfers.push({
        id: crypto.randomUUID(),
        type: "BUY",
        playerName: name,
        fee,
        date
      });

      // limpia campos compra
      document.getElementById("buy-name-input").value = "";
      document.getElementById("buy-position-input").value = "";
      document.getElementById("buy-age-input").value = "";
      document.getElementById("buy-value-input").value = "";
      document.getElementById("buy-wage-input").value = "";
    } else {
      const select = document.getElementById("sell-player-select");
      const playerId = select.value;
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return;

      // suma presupuesto
      state.currentBudget += fee;

      // registra transferencia
      state.transfers.push({
        id: crypto.randomUUID(),
        type: "SELL",
        playerName: player.name,
        fee,
        date
      });

      // elimina de plantilla
      state.players = state.players.filter((p) => p.id !== playerId);
    }

    document.getElementById("transfer-fee-input").value = "";
    document.getElementById("transfer-date-input").value = "";

    saveState();
    renderAll();
  });

  // venta rápida desde tabla
  document.getElementById("players-tbody").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.action !== "sell") return;

    const id = btn.dataset.id;
    const player = state.players.find((p) => p.id === id);
    if (!player) return;

    const feeStr = prompt(
      `Precio de venta de ${player.name} (valor ${formatMoney(player.value)})`
    );
    if (!feeStr) return;
    const fee = Number(feeStr);
    if (!fee || fee <= 0) return;

    state.currentBudget += fee;
    state.transfers.push({
      id: crypto.randomUUID(),
      type: "SELL",
      playerName: player.name,
      fee,
      date: new Date().toISOString().slice(0, 10)
    });
    state.players = state.players.filter((p) => p.id !== id);

    saveState();
    renderAll();
  });
}

function setupSeasonForm() {
  const form = document.getElementById("season-form");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const season =
      Number(document.getElementById("season-number-input").value) || 1;
    const result = document
      .getElementById("season-result-input")
      .value.trim();
    const prize =
      Number(document.getElementById("season-prize-input").value) || 0;

    if (!result || prize <= 0) return;

    state.currentBudget += prize;
    state.seasons.push({
      id: crypto.randomUUID(),
      season,
      result,
      prize
    });

    document.getElementById("season-result-input").value = "";
    document.getElementById("season-prize-input").value = "";

    saveState();
    renderAll();
  });
}

function setupBackup() {
  document.getElementById("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = (state.clubName || "club").replace(/[^\w\-]+/g, "_");
    a.href = url;
    a.download = `modo_carrera_${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("import-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const imported = JSON.parse(evt.target.result);
        state = {
          ...defaultState,
          ...imported,
          players: imported.players || [],
          transfers: imported.transfers || [],
          seasons: imported.seasons || []
        };
        saveState();
        renderAll();
      } catch (err) {
        console.error(err);
        alert("Archivo inválido");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    if (!confirm("¿Seguro que querés borrar todo?")) return;
    state = { ...defaultState };
    saveState();
    renderAll();
  });
}

/* ---------- INIT ---------- */

document.addEventListener("DOMContentLoaded", () => {
  setupNav();
  setupClubForm();
  setupManualPlayerForm();
  setupTransferForm();
  setupSeasonForm();
  setupBackup();
  renderAll();
});
