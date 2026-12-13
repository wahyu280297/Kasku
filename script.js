const STORAGE_KEY = "kasku_transactions_v1";
const BUDGET_KEY = "kasku_budget_limit_v1";
const THEME_KEY = "kasku_theme_v1";

const CATEGORIES = {
  income: ["Gaji / Upah", "Penjualan Produk", "Jasa / Freelance", "Bonus & Komisi", "Pendapatan Lainnya"],
  expense: ["Makan & Minum", "Belanja Stok / Bahan", "Transportasi & BBM", "Tagihan & Internet", "Kebutuhan Pribadi", "Pengeluaran Lainnya"]
};

const SAMPLE_DATA = [
  { id: 1, type: "income", title: "Gaji Bulanan", amount: 5500000, category: "Gaji / Upah", date: "2026-12-01" },
  { id: 2, type: "expense", title: "Bayar Listrik & WiFi", amount: 450000, category: "Tagihan & Internet", date: "2026-12-03" },
  { id: 3, type: "income", title: "Jasa Pembuatan Website UMKM", amount: 1500000, category: "Jasa / Freelance", date: "2026-12-06" },
  { id: 4, type: "expense", title: "Belanja Kebutuhan Dapur", amount: 320000, category: "Makan & Minum", date: "2026-12-08" },
  { id: 5, type: "expense", title: "Isi Bensin & Servis Ringan", amount: 180000, category: "Transportasi & BBM", date: "2026-12-11" }
];

let currentType = "income";
let editingId = null;
let transactions = loadTransactions();
let monthlyBudget = loadBudgetLimit();

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  const select = document.getElementById("themeSelect");
  if (select) select.value = savedTheme;
}

function changeTheme(themeName) {
  document.documentElement.setAttribute("data-theme", themeName);
  localStorage.setItem(THEME_KEY, themeName);
}

function loadTransactions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      return [...SAMPLE_DATA];
    }
  }
  return [...SAMPLE_DATA];
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadBudgetLimit() {
  const saved = localStorage.getItem(BUDGET_KEY);
  const parsed = parseInt(saved, 10);
  return !isNaN(parsed) && parsed > 0 ? parsed : 2000000;
}

function saveBudgetLimit() {
  const val = parseInt(document.getElementById("budgetInput").value, 10);
  if (isNaN(val) || val < 0) {
    alert("Masukkan nominal batas anggaran yang valid.");
    return;
  }
  monthlyBudget = val;
  localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
  renderBudgetStatus();
}

function formatRupiah(num) {
  return "Rp " + Number(num).toLocaleString("id-ID");
}

function formatTanggal(dateStr) {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const namaBulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const hari = namaHari[dateObj.getDay()];
  return `${hari}, ${String(d).padStart(2, "0")} ${namaBulan[m - 1]} ${y}`;
}

function formatNamaBulan(ym) {
  const [y, m] = ym.split("-");
  const namaBulan = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  return `${namaBulan[parseInt(m, 10) - 1]} ${y}`;
}

function renderHeaderDate() {
  const el = document.getElementById("liveFullDate");
  if (!el) return;
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  el.textContent = formatTanggal(`${yyyy}-${mm}-${dd}`);
}

function setTxType(type) {
  currentType = type;
  const btnIn = document.getElementById("btnTypeIncome");
  const btnOut = document.getElementById("btnTypeExpense");
  const submitBtn = document.getElementById("submitBtn");

  btnIn.className = type === "income" ? "type-btn active-income" : "type-btn";
  btnOut.className = type === "expense" ? "type-btn active-expense" : "type-btn";

  if (editingId !== null) {
    submitBtn.textContent = "Simpan Perubahan";
    submitBtn.style.background = "var(--primary)";
  } else {
    submitBtn.textContent = type === "income" ? "Simpan Pendapatan" : "Simpan Pengeluaran";
    submitBtn.style.background = type === "income" ? "var(--income)" : "var(--expense)";
  }

  populateCategories();
}

function populateCategories() {
  const select = document.getElementById("txCategory");
  select.innerHTML = "";
  CATEGORIES[currentType].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

function populateMonthFilter() {
  const select = document.getElementById("monthFilter");
  const currentVal = select.value;
  const months = new Set();

  transactions.forEach(tx => {
    if (tx.date && tx.date.length >= 7) {
      months.add(tx.date.slice(0, 7));
    }
  });

  const sortedMonths = Array.from(months).sort().reverse();
  select.innerHTML = '<option value="all">Semua Bulan</option>';

  sortedMonths.forEach(ym => {
    const opt = document.createElement("option");
    opt.value = ym;
    opt.textContent = formatNamaBulan(ym);
    select.appendChild(opt);
  });

  if (sortedMonths.includes(currentVal)) {
    select.value = currentVal;
  }
}

function getFilteredByMonth() {
  const selectedMonth = document.getElementById("monthFilter").value;
  if (selectedMonth === "all") return transactions;
  return transactions.filter(tx => tx.date && tx.date.startsWith(selectedMonth));
}

function handleFormSubmit(e) {
  e.preventDefault();
  const title = document.getElementById("txTitle").value.trim();
  const amount = parseInt(document.getElementById("txAmount").value, 10);
  const date = document.getElementById("txDate").value;
  const category = document.getElementById("txCategory").value;

  if (!title || isNaN(amount) || amount <= 0) return;

  if (editingId !== null) {
    const idx = transactions.findIndex(tx => tx.id === editingId);
    if (idx !== -1) {
      transactions[idx] = {
        ...transactions[idx],
        type: currentType,
        title,
        amount,
        category,
        date
      };
    }
    exitEditMode();
  } else {
    transactions.unshift({
      id: Date.now(),
      type: currentType,
      title,
      amount,
      category,
      date
    });
    document.getElementById("txTitle").value = "";
    document.getElementById("txAmount").value = "";
  }

  saveTransactions();
  populateMonthFilter();
  renderAll();
}

function startEdit(id) {
  const tx = transactions.find(item => item.id === id);
  if (!tx) return;

  editingId = id;
  setTxType(tx.type);

  document.getElementById("txTitle").value = tx.title;
  document.getElementById("txAmount").value = tx.amount;
  document.getElementById("txDate").value = tx.date;

  const catSelect = document.getElementById("txCategory");
  if (!Array.from(catSelect.options).some(o => o.value === tx.category)) {
    const customOpt = document.createElement("option");
    customOpt.value = tx.category;
    customOpt.textContent = tx.category;
    catSelect.appendChild(customOpt);
  }
  catSelect.value = tx.category;

  document.getElementById("formTitle").textContent = "Edit Transaksi";
  document.getElementById("editModeBadge").style.display = "inline-block";
  document.getElementById("cancelEditBtn").style.display = "inline-block";
  document.getElementById("formPanel").classList.add("editing-active");

  renderList();
  document.getElementById("formPanel").scrollIntoView({ behavior: "smooth", block: "center" });
}

function cancelEdit() {
  exitEditMode();
  renderList();
}

function exitEditMode() {
  editingId = null;
  document.getElementById("txTitle").value = "";
  document.getElementById("txAmount").value = "";
  document.getElementById("txDate").valueAsDate = new Date();
  document.getElementById("formTitle").textContent = "Catat Transaksi Baru";
  document.getElementById("editModeBadge").style.display = "none";
  document.getElementById("cancelEditBtn").style.display = "none";
  document.getElementById("formPanel").classList.remove("editing-active");
  setTxType(currentType);
}

function deleteTransaction(id) {
  if (editingId === id) {
    exitEditMode();
  }
  transactions = transactions.filter(tx => tx.id !== id);
  saveTransactions();
  populateMonthFilter();
  renderAll();
}

function renderBudgetStatus() {
  const selectedMonth = document.getElementById("monthFilter").value;
  const targetYM = selectedMonth !== "all"
    ? selectedMonth
    : new Date().toISOString().slice(0, 7);

  const monthExpenses = transactions
    .filter(tx => tx.type === "expense" && tx.date && tx.date.startsWith(targetYM))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const panel = document.getElementById("budgetPanel");
  const fill = document.getElementById("budgetFill");
  const statusText = document.getElementById("budgetStatusText");
  const periodLabel = document.getElementById("budgetPeriodLabel");
  const usedText = document.getElementById("budgetUsedText");
  const remainText = document.getElementById("budgetRemainText");

  periodLabel.textContent = `(${formatNamaBulan(targetYM)})`;
  panel.classList.remove("status-warning", "status-danger");
  fill.classList.remove("warning", "danger");

  if (!monthlyBudget || monthlyBudget <= 0) {
    fill.style.width = "0%";
    statusText.textContent = "Batas anggaran belum ditetapkan.";
    usedText.textContent = `Terpakai: ${formatRupiah(monthExpenses)}`;
    remainText.textContent = "Target: Rp 0";
    return;
  }

  const pct = Math.round((monthExpenses / monthlyBudget) * 100);
  const clampedPct = Math.min(pct, 100);
  const sisa = monthlyBudget - monthExpenses;

  fill.style.width = `${clampedPct}%`;
  usedText.textContent = `Terpakai: ${formatRupiah(monthExpenses)} (${pct}%)`;
  remainText.textContent = sisa >= 0
    ? `Sisa anggaran: ${formatRupiah(sisa)}`
    : `Over budget: ${formatRupiah(Math.abs(sisa))}`;

  if (pct > 100) {
    panel.classList.add("status-danger");
    fill.classList.add("danger");
    statusText.textContent = `Peringatan! Pengeluaran bulan ini sudah melebihi batas anggaran sebesar ${formatRupiah(Math.abs(sisa))}.`;
  } else if (pct >= 80) {
    panel.classList.add("status-warning");
    fill.classList.add("warning");
    statusText.textContent = `Hati-hati, pemakaian anggaran sudah mencapai ${pct}%. Sisa ${formatRupiah(sisa)} lagi.`;
  } else {
    statusText.textContent = `Pengeluaran masih aman (${pct}% dari batas anggaran ${formatRupiah(monthlyBudget)}).`;
  }
}

function renderSummary(data) {
  let totalIn = 0;
  let totalOut = 0;
  let countIn = 0;
  let countOut = 0;

  data.forEach(tx => {
    if (tx.type === "income") {
      totalIn += tx.amount;
      countIn++;
    } else {
      totalOut += tx.amount;
      countOut++;
    }
  });

  const balance = totalIn - totalOut;
  const savingRate = totalIn > 0 ? Math.max(0, Math.round((balance / totalIn) * 100)) : 0;

  document.getElementById("kpiBalance").textContent = formatRupiah(balance);
  document.getElementById("kpiBalance").style.color = balance < 0 ? "var(--expense)" : "var(--text)";
  document.getElementById("txCountBadge").textContent = `${data.length} transaksi`;
  document.getElementById("kpiSavingRate").textContent = `Rasio tabungan: ${savingRate}%`;

  document.getElementById("kpiIncome").textContent = formatRupiah(totalIn);
  document.getElementById("kpiIncomeCount").textContent = `${countIn} transaksi pemasukan`;

  document.getElementById("kpiExpense").textContent = formatRupiah(totalOut);
  document.getElementById("kpiExpenseCount").textContent = `${countOut} transaksi pengeluaran`;

  const totalFlow = totalIn + totalOut;
  const pctIn = totalFlow > 0 ? Math.round((totalIn / totalFlow) * 100) : 50;
  const pctOut = totalFlow > 0 ? 100 - pctIn : 50;

  document.getElementById("barIn").style.width = `${pctIn}%`;
  document.getElementById("barOut").style.width = `${pctOut}%`;
  document.getElementById("ratioText").textContent = totalFlow > 0
    ? `${pctIn}% Masuk / ${pctOut}% Keluar`
    : "Belum ada arus kas";

  renderCategoryBreakdown(data, totalOut);
}

function renderCategoryBreakdown(data, totalOut) {
  const container = document.getElementById("categoryBreakdown");
  const expenses = data.filter(tx => tx.type === "expense");

  if (expenses.length === 0 || totalOut === 0) {
    container.innerHTML = '<div class="empty-box" style="padding:1rem;">Belum ada data pengeluaran pada periode ini.</div>';
    return;
  }

  const grouped = {};
  expenses.forEach(tx => {
    grouped[tx.category] = (grouped[tx.category] || 0) + tx.amount;
  });

  const sorted = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  container.innerHTML = sorted.map(([cat, amt]) => {
    const pct = Math.round((amt / totalOut) * 100);
    return `
      <div>
        <div class="bd-item-top">
          <span>${cat} (${pct}%)</span>
          <span>${formatRupiah(amt)}</span>
        </div>
        <div class="bd-track">
          <div class="bd-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

function renderList() {
  const monthData = getFilteredByMonth();
  const query = document.getElementById("searchInput").value.toLowerCase();
  const typeFilter = document.getElementById("typeFilter").value;
  const listEl = document.getElementById("txList");

  const filtered = monthData
    .filter(tx => {
      const matchQuery = tx.title.toLowerCase().includes(query) || tx.category.toLowerCase().includes(query);
      const matchType = typeFilter === "all" || tx.type === typeFilter;
      return matchQuery && matchType;
    })
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="empty-box">Tidak ada catatan transaksi yang sesuai filter.</div>';
    return;
  }

  listEl.innerHTML = filtered.map(tx => {
    const sign = tx.type === "income" ? "+" : "-";
    const editingClass = tx.id === editingId ? "is-editing" : "";
    return `
      <div class="tx-item ${editingClass}">
        <div class="tx-left">
          <div class="tx-icon ${tx.type}">${sign}</div>
          <div class="tx-info">
            <div class="tx-title">${tx.title}</div>
            <div class="tx-meta">${tx.category} &bull; ${formatTanggal(tx.date)}</div>
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${tx.type}">${sign} ${formatRupiah(tx.amount)}</div>
          <button class="btn-action btn-edit" title="Edit" onclick="startEdit(${tx.id})">&#9998;</button>
          <button class="btn-action btn-del" title="Hapus" onclick="deleteTransaction(${tx.id})">&times;</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderAll() {
  const monthData = getFilteredByMonth();
  renderSummary(monthData);
  renderBudgetStatus();
  renderList();
}

function exportCSV() {
  const data = getFilteredByMonth();
  if (data.length === 0) {
    alert("Tidak ada data untuk diexport.");
    return;
  }
  const rows = [["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal"]];
  data.forEach(tx => {
    rows.push([
      `"${formatTanggal(tx.date)}"`,
      tx.type === "income" ? "Pendapatan" : "Pengeluaran",
      `"${tx.category}"`,
      `"${tx.title.replace(/"/g, '""')}"`,
      tx.amount
    ]);
  });
  const csvContent = "data:text/csv;charset=utf-8," + rows.map(r => r.join(",")).join("\n");
  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", "laporan-keuangan-kasku.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/* Fitur Backup & Restore JSON */
function exportBackupJSON() {
  const backupPayload = {
    app: "KasKu",
    version: 1,
    exportedAt: new Date().toISOString(),
    theme: localStorage.getItem(THEME_KEY) || "light",
    monthlyBudget: monthlyBudget,
    transactions: transactions
  };

  const jsonStr = JSON.stringify(backupPayload, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `backup-kasku-${today}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerRestoreJSON() {
  const input = document.getElementById("restoreFileInput");
  input.value = "";
  input.click();
}

function importBackupJSON(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const parsed = JSON.parse(e.target.result);

      if (!parsed || !Array.isArray(parsed.transactions)) {
        alert("Format file backup JSON tidak valid.");
        return;
      }

      const validTx = parsed.transactions.filter(tx =>
        tx &&
        (tx.type === "income" || tx.type === "expense") &&
        typeof tx.title === "string" &&
        typeof tx.amount === "number" &&
        tx.amount > 0
      ).map((tx, idx) => ({
        id: tx.id || Date.now() + idx,
        type: tx.type,
        title: tx.title,
        amount: tx.amount,
        category: tx.category || (tx.type === "income" ? "Pendapatan Lainnya" : "Pengeluaran Lainnya"),
        date: tx.date || new Date().toISOString().slice(0, 10)
      }));

      const confirmMsg = `Ditemukan ${validTx.length} catatan transaksi di file backup.\n\nTekan OK untuk mengganti data saat ini dengan data dari file backup.`;
      if (!confirm(confirmMsg)) return;

      if (editingId !== null) exitEditMode();

      transactions = validTx;
      saveTransactions();

      if (typeof parsed.monthlyBudget === "number" && parsed.monthlyBudget >= 0) {
        monthlyBudget = parsed.monthlyBudget;
        localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
        document.getElementById("budgetInput").value = monthlyBudget;
      }

      if (parsed.theme && ["light", "dark", "emerald", "violet"].includes(parsed.theme)) {
        changeTheme(parsed.theme);
        document.getElementById("themeSelect").value = parsed.theme;
      }

      populateMonthFilter();
      renderAll();
      alert("Data backup berhasil dipulihkan!");
    } catch (err) {
      alert("Gagal membaca file backup. Pastikan file berformat .json yang benar.");
    }
  };
  reader.readAsText(file);
}

function resetData() {
  if (confirm("Hapus semua catatan saat ini dan kosongkan daftar transaksi?")) {
    if (editingId !== null) exitEditMode();
    transactions = [];
    saveTransactions();
    populateMonthFilter();
    renderAll();
  }
}

// Inisialisasi Awal
applySavedTheme();
renderHeaderDate();
document.getElementById("txDate").valueAsDate = new Date();
document.getElementById("budgetInput").value = monthlyBudget;
setTxType("income");
populateMonthFilter();
renderAll();
