/* ==========================================================================
   Artha - Multi-Wallet & Account Balance Tracker Module
   Manajemen Dompet (Cash, Bank/Debit, E-Wallet), Penyesuaian Saldo & Transfer
   ========================================================================== */

import { WALLET_GROUPS, WALLET_PRESETS } from '../config.js';
import { appState, getDefaultWallets, saveWallets, saveTransactions } from '../state.js';
import { formatRupiah, escapeHtml, isTransferTx, showToast } from '../utils.js';
import { openModal, closeModal } from '../ui/modals.js';
import { switchView } from '../ui/router.js';

let appRenderer = null;
export function setWalletsAppRenderer(fn) {
  appRenderer = fn;
}

function triggerRenderApp() {
  if (typeof appRenderer === 'function') {
    appRenderer();
  } else if (typeof window.renderApp === 'function') {
    window.renderApp();
  }
}

export function ensureWalletsInitialized() {
  if (!Array.isArray(appState.wallets) || appState.wallets.length === 0) {
    appState.wallets = getDefaultWallets();
  }
  return appState.wallets;
}

export function matchTransactionToWallet(tx, wallets = ensureWalletsInitialized()) {
  if (!tx) return null;
  const rawPayment = (tx.payment || '').trim();
  const p = rawPayment.toLowerCase();

  // Simpanan Orang Tua dikelola terpisah di momBalance
  if (p === 'uang di orang tua' || p === 'uang di mama') {
    return null;
  }

  for (const w of wallets) {
    const names = [w.name, ...(Array.isArray(w.aliases) ? w.aliases : [])]
      .filter(Boolean)
      .map(s => String(s).trim().toLowerCase());
    if (names.includes(p)) {
      return w;
    }
  }

  // Fallback ke dompet Cash bila metode kosong atau bertuliskan tunai/cash
  if (!p || p.includes('tunai') || p.includes('cash')) {
    return wallets.find(w => w.group === 'CASH') || null;
  }

  return null;
}

export function computeWalletSnapshots() {
  const wallets = ensureWalletsInitialized();
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const snapshotMap = new Map();
  wallets.forEach(w => {
    snapshotMap.set(w.id, {
      wallet: w,
      txIncomeAll: 0,
      txExpenseAll: 0,
      txNetAll: 0,
      monthIncome: 0,
      monthExpense: 0,
      txCount: 0,
      currentBalance: Number(w.initialBalance) || 0
    });
  });

  let unmatchedTxNet = 0;

  (appState.transactions || []).forEach(tx => {
    if (!tx) return;
    const amt = Number(tx.amount) || 0;
    const matched = matchTransactionToWallet(tx, wallets);
    const txDate = new Date(tx.date);
    const isThisMonth = !isNaN(txDate.getTime()) && txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;

    if (!matched) {
      unmatchedTxNet += (tx.type === 'INCOME' ? amt : -amt);
      return;
    }

    const snap = snapshotMap.get(matched.id);
    if (!snap) return;

    snap.txCount += 1;
    if (tx.type === 'INCOME') {
      snap.txIncomeAll += amt;
      snap.txNetAll += amt;
      if (isThisMonth) snap.monthIncome += amt;
    } else {
      snap.txExpenseAll += amt;
      snap.txNetAll -= amt;
      if (isThisMonth) snap.monthExpense += amt;
    }
  });

  const groupTotals = {
    CASH: { total: 0, count: 0 },
    BANK: { total: 0, count: 0 },
    EWALLET: { total: 0, count: 0 }
  };

  let totalWalletsBalance = 0;
  let totalInitialBalances = 0;

  const list = wallets.map(w => {
    const snap = snapshotMap.get(w.id);
    const initial = Number(w.initialBalance) || 0;
    snap.currentBalance = initial + snap.txNetAll;
    totalWalletsBalance += snap.currentBalance;
    totalInitialBalances += initial;

    const grp = WALLET_GROUPS[w.group] ? w.group : 'EWALLET';
    groupTotals[grp].total += snap.currentBalance;
    groupTotals[grp].count += 1;

    return snap;
  });

  return {
    list,
    groupTotals,
    totalWalletsBalance,
    totalInitialBalances,
    unmatchedTxNet
  };
}

export function syncQuickPaymentChips(selectedValue) {
  const chipsWrap = document.getElementById('txQuickPaymentChips');
  if (!chipsWrap) return;
  chipsWrap.querySelectorAll('.quick-wallet-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.payment === selectedValue);
  });
}

export function populatePaymentSelects() {
  const wallets = ensureWalletsInitialized();
  const txPayment = document.getElementById('txPayment');
  const filterPayment = document.getElementById('filterPaymentSelect');
  const transferFrom = document.getElementById('transferFromWallet');
  const transferTo = document.getElementById('transferToWallet');
  const quickChipsWrap = document.getElementById('txQuickPaymentChips');

  const grouped = {
    CASH: wallets.filter(w => w.group === 'CASH'),
    BANK: wallets.filter(w => w.group === 'BANK'),
    EWALLET: wallets.filter(w => w.group === 'EWALLET')
  };

  const buildWalletOptgroups = (useIdAsValue = false) => {
    let html = '';
    Object.keys(WALLET_GROUPS).forEach(groupKey => {
      const items = grouped[groupKey] || [];
      if (items.length === 0) return;
      html += `<optgroup label="${escapeHtml(WALLET_GROUPS[groupKey].label)}">`;
      items.forEach(w => {
        const val = useIdAsValue ? w.id : w.name;
        html += `<option value="${escapeHtml(val)}">${escapeHtml(w.name)}</option>`;
      });
      html += '</optgroup>';
    });
    return html;
  };

  if (txPayment) {
    const prevVal = txPayment.value;
    let html = buildWalletOptgroups(false);
    html += '<optgroup label="Simpanan Keluarga">';
    html += '<option value="Uang di Orang Tua">Uang di Orang Tua (Simpanan Orang Tua)</option>';
    html += '<option value="Uang di Mama" style="display:none;">Uang di Mama</option>';
    html += '</optgroup>';
    txPayment.innerHTML = html;

    if (prevVal && Array.from(txPayment.options).some(o => o.value === prevVal)) {
      txPayment.value = prevVal;
    } else if (prevVal) {
      const matched = wallets.find(w => Array.isArray(w.aliases) && w.aliases.includes(prevVal));
      if (matched) txPayment.value = matched.name;
    }
  }

  if (quickChipsWrap && txPayment) {
    quickChipsWrap.innerHTML = wallets.slice(0, 8).map(w => `
      <button type="button" class="quick-wallet-chip ${txPayment.value === w.name ? 'active' : ''}" data-payment="${escapeHtml(w.name)}">
        <span class="quick-wallet-dot" style="background: ${escapeHtml(w.color || '#06b6d4')};"></span>
        <span>${escapeHtml(w.name)}</span>
      </button>
    `).join('');

    quickChipsWrap.querySelectorAll('.quick-wallet-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        if (txPayment) {
          txPayment.value = btn.dataset.payment;
          syncQuickPaymentChips(txPayment.value);
        }
      });
    });

    if (!txPayment.dataset.chipSyncBound) {
      txPayment.addEventListener('change', () => syncQuickPaymentChips(txPayment.value));
      txPayment.dataset.chipSyncBound = '1';
    }
  }

  if (filterPayment) {
    const prevFilter = filterPayment.value || 'ALL';
    let html = '<option value="ALL">Semua Metode Bayar</option>';
    html += buildWalletOptgroups(false);
    html += '<optgroup label="Simpanan Keluarga"><option value="Uang di Orang Tua">Uang di Orang Tua</option></optgroup>';
    filterPayment.innerHTML = html;
    if (Array.from(filterPayment.options).some(o => o.value === prevFilter)) {
      filterPayment.value = prevFilter;
    }
  }

  if (transferFrom && transferTo) {
    const prevFrom = transferFrom.value;
    const prevTo = transferTo.value;
    const optHtml = buildWalletOptgroups(true);
    transferFrom.innerHTML = optHtml;
    transferTo.innerHTML = optHtml;

    if (prevFrom && wallets.some(w => w.id === prevFrom)) transferFrom.value = prevFrom;
    if (prevTo && wallets.some(w => w.id === prevTo)) {
      transferTo.value = prevTo;
    } else if (wallets.length > 1) {
      transferTo.value = wallets[1].id;
    }
  }
}

export function renderDashboardWalletsSummary() {
  const container = document.getElementById('dashboardWalletsStrip');
  const groupSummaryEl = document.getElementById('dashboardWalletGroupPills');
  if (!container) return;

  const { list, groupTotals } = computeWalletSnapshots();

  if (groupSummaryEl) {
    groupSummaryEl.innerHTML = Object.keys(WALLET_GROUPS).map(key => {
      const meta = WALLET_GROUPS[key];
      const info = groupTotals[key] || { total: 0, count: 0 };
      const isNegative = info.total < 0;
      return `
        <div class="wallet-group-pill" style="--pill-color: ${meta.color};">
          <div class="wallet-group-pill-left">
            <span class="wallet-group-pill-icon" style="background: ${meta.color}18; color: ${meta.color};">
              <i class="${meta.icon}"></i>
            </span>
            <div>
              <div class="wallet-group-pill-label">${meta.label}</div>
              <div class="wallet-group-pill-sub">${info.count} akun aktif</div>
            </div>
          </div>
          <div class="wallet-group-pill-val tabular-nums balance-sensitive" style="color: ${isNegative ? 'var(--expense-red)' : 'var(--text-primary)'};">
            ${formatRupiah(info.total)}
          </div>
        </div>
      `;
    }).join('');
  }

  container.innerHTML = list.map(snap => {
    const w = snap.wallet;
    const grp = WALLET_GROUPS[w.group] || WALLET_GROUPS.EWALLET;
    const isNegative = snap.currentBalance < 0;
    return `
      <div class="wallet-mini-card" style="--wallet-color: ${escapeHtml(w.color || grp.color)};">
        <div class="wallet-mini-top">
          <div class="wallet-mini-identity">
            <span class="wallet-mini-icon" style="background: ${escapeHtml(w.color || grp.color)}18; color: ${escapeHtml(w.color || grp.color)};">
              <i class="${escapeHtml(w.icon || grp.icon)}"></i>
            </span>
            <div style="min-width: 0;">
              <div class="wallet-mini-name">${escapeHtml(w.name)}</div>
              <div class="wallet-mini-group">${grp.label}</div>
            </div>
          </div>
          <button type="button" class="wallet-mini-adjust-btn" onclick="openReconcileWalletModal('${escapeHtml(w.id)}')" title="Sesuaikan Saldo Asli">
            <i class="ri-equalizer-line"></i>
          </button>
        </div>
        <div class="wallet-mini-balance tabular-nums balance-sensitive" style="color: ${isNegative ? 'var(--expense-red)' : 'var(--text-primary)'};">
          ${formatRupiah(snap.currentBalance)}
        </div>
        <div class="wallet-mini-footer">
          <span>${snap.txCount} transaksi</span>
          <button type="button" class="wallet-mini-link" onclick="viewWalletTransactions('${escapeHtml(w.name).replace(/'/g, "\\'")}')">
            Riwayat <i class="ri-arrow-right-s-line"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

export function renderWalletsView() {
  const { list, groupTotals, totalWalletsBalance } = computeWalletSnapshots();

  const elTotal = document.getElementById('valWalletsTotalLiquidity');
  const elCount = document.getElementById('subWalletsTotalCount');
  const elCash = document.getElementById('valWalletsCashTotal');
  const elBank = document.getElementById('valWalletsBankTotal');
  const elEwallet = document.getElementById('valWalletsEwalletTotal');
  const subCash = document.getElementById('subWalletsCashCount');
  const subBank = document.getElementById('subWalletsBankCount');
  const subEwallet = document.getElementById('subWalletsEwalletCount');
  const barTrack = document.getElementById('walletsLiquidityBar');
  const barLegend = document.getElementById('walletsLiquidityLegend');
  const badgeCount = document.getElementById('badgeWalletsCount');
  const container = document.getElementById('walletsGridContainer');

  if (elTotal) elTotal.textContent = formatRupiah(totalWalletsBalance);
  if (elCount) elCount.textContent = `Gabungan ${list.length} akun (Cash, Debit, & E-Wallet)`;
  if (elCash) elCash.textContent = formatRupiah(groupTotals.CASH.total);
  if (elBank) elBank.textContent = formatRupiah(groupTotals.BANK.total);
  if (elEwallet) elEwallet.textContent = formatRupiah(groupTotals.EWALLET.total);
  if (subCash) subCash.textContent = `${groupTotals.CASH.count} dompet tunai`;
  if (subBank) subBank.textContent = `${groupTotals.BANK.count} rekening bank`;
  if (subEwallet) subEwallet.textContent = `${groupTotals.EWALLET.count} akun e-wallet`;

  // Proportional liquidity bar (only positive balances contribute to percentage bar)
  const posCash = Math.max(0, groupTotals.CASH.total);
  const posBank = Math.max(0, groupTotals.BANK.total);
  const posEwallet = Math.max(0, groupTotals.EWALLET.total);
  const posSum = posCash + posBank + posEwallet;

  const pctCash = posSum > 0 ? Math.round((posCash / posSum) * 100) : 0;
  const pctBank = posSum > 0 ? Math.round((posBank / posSum) * 100) : 0;
  const pctEwallet = posSum > 0 ? Math.max(0, 100 - pctCash - pctBank) : 0;

  if (barTrack) {
    if (posSum > 0) {
      barTrack.innerHTML = `
        <div class="liquidity-bar-segment cash" style="width: ${pctCash}%;" title="Tunai / Cash: ${pctCash}%"></div>
        <div class="liquidity-bar-segment bank" style="width: ${pctBank}%;" title="Bank / Debit: ${pctBank}%"></div>
        <div class="liquidity-bar-segment ewallet" style="width: ${pctEwallet}%;" title="E-Wallet: ${pctEwallet}%"></div>
      `;
    } else {
      barTrack.innerHTML = '<div class="liquidity-bar-segment empty" style="width: 100%;"></div>';
    }
  }

  if (barLegend) {
    barLegend.innerHTML = `
      <span><i class="legend-dot cash"></i> Tunai <strong>${pctCash}%</strong></span>
      <span><i class="legend-dot bank"></i> Bank/Debit <strong>${pctBank}%</strong></span>
      <span><i class="legend-dot ewallet"></i> E-Wallet <strong>${pctEwallet}%</strong></span>
    `;
  }

  const activeFilter = appState.walletsFilter || 'ALL';
  const filtered = list.filter(snap => activeFilter === 'ALL' || snap.wallet.group === activeFilter);

  if (badgeCount) {
    badgeCount.textContent = `${filtered.length} dari ${list.length} Dompet`;
  }

  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: var(--text-muted); background: var(--surface-subtle); border-radius: var(--radius-md); border: 1px dashed var(--border-card);">
        <div style="width: 48px; height: 48px; border-radius: var(--radius-full); background: var(--surface-card); margin: 0 auto 0.75rem auto; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; color: var(--brand-accent); box-shadow: var(--shadow-sm); border: 1px solid var(--border-card);">
          <i class="ri-wallet-3-line"></i>
        </div>
        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.25rem;">Belum Ada Dompet di Kategori Ini</div>
        <div style="font-size: 0.825rem; color: var(--text-secondary); margin-bottom: 1.25rem;">Tambahkan rekening bank, e-wallet, atau kas tunai agar saldo terlacak otomatis.</div>
        <button class="glass-button primary-cta" onclick="openWalletModal()">
          <i class="ri-add-line"></i> Tambah Dompet Baru
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(snap => {
    const w = snap.wallet;
    const grp = WALLET_GROUPS[w.group] || WALLET_GROUPS.EWALLET;
    const color = w.color || grp.color;
    const isNegative = snap.currentBalance < 0;

    return `
      <div class="glass-card wallet-card" style="--wallet-accent: ${escapeHtml(color)};">
        <div class="wallet-card-top">
          <div class="wallet-card-identity">
            <div class="wallet-card-icon" style="background: ${escapeHtml(color)}18; color: ${escapeHtml(color)}; border: 1px solid ${escapeHtml(color)}30;">
              <i class="${escapeHtml(w.icon || grp.icon)}"></i>
            </div>
            <div style="min-width: 0;">
              <div class="wallet-card-name">${escapeHtml(w.name)}</div>
              <div class="wallet-card-meta">
                <span class="wallet-group-badge">${grp.label}</span>
                ${w.note ? `<span class="wallet-note-text">• ${escapeHtml(w.note)}</span>` : ''}
              </div>
            </div>
          </div>
          <button type="button" class="action-btn edit-btn" onclick="openWalletModal('${escapeHtml(w.id)}')" title="Edit Dompet">
            <i class="ri-pencil-line"></i>
          </button>
        </div>

        <div class="wallet-card-balance-block">
          <div class="wallet-balance-label">Saldo Saat Ini</div>
          <div class="wallet-balance-amount tabular-nums balance-sensitive" style="color: ${isNegative ? 'var(--expense-red)' : 'var(--text-primary)'};">
            ${formatRupiah(snap.currentBalance)}
          </div>
        </div>

        <div class="wallet-card-flows">
          <div class="wallet-flow-item">
            <span class="flow-lbl"><i class="ri-arrow-down-line" style="color: var(--income-green);"></i> Masuk bln ini</span>
            <span class="flow-val tabular-nums balance-sensitive" style="color: var(--income-green);">+${formatRupiah(snap.monthIncome)}</span>
          </div>
          <div class="wallet-flow-item">
            <span class="flow-lbl"><i class="ri-arrow-up-line" style="color: var(--expense-red);"></i> Keluar bln ini</span>
            <span class="flow-val tabular-nums balance-sensitive" style="color: var(--expense-red);">-${formatRupiah(snap.monthExpense)}</span>
          </div>
        </div>

        <div class="wallet-card-actions">
          <button type="button" class="glass-button secondary wallet-btn-sm" onclick="openReconcileWalletModal('${escapeHtml(w.id)}')" title="Sesuaikan dengan saldo asli di rekening/dompet">
            <i class="ri-equalizer-line"></i> Sesuaikan
          </button>
          <button type="button" class="glass-button secondary wallet-btn-sm" onclick="openTransferWalletModal('${escapeHtml(w.id)}')" title="Transfer ke dompet lain">
            <i class="ri-arrow-left-right-line"></i> Transfer
          </button>
          <button type="button" class="glass-button secondary wallet-btn-sm" onclick="viewWalletTransactions('${escapeHtml(w.name).replace(/'/g, "\\'")}')" title="Lihat transaksi dompet ini">
            <i class="ri-history-line"></i> Riwayat
          </button>
        </div>
      </div>
    `;
  }).join('');
}

export function openWalletModal(editId = null) {
  ensureWalletsInitialized();
  const form = document.getElementById('formWallet');
  if (form) form.reset();

  const titleEl = document.getElementById('modalWalletTitleText');
  const idInput = document.getElementById('walletIdInput');
  const nameInput = document.getElementById('walletNameInput');
  const groupSelect = document.getElementById('walletGroupSelect');
  const initInput = document.getElementById('walletInitialBalanceInput');
  const noteInput = document.getElementById('walletNoteInput');
  const colorInput = document.getElementById('walletColorInput');
  const presetsSection = document.getElementById('walletPresetsSection');
  const deleteBtn = document.getElementById('btnDeleteWallet');
  const presetsWrap = document.getElementById('walletPresetChips');

  if (presetsWrap) {
    presetsWrap.innerHTML = WALLET_PRESETS.map(p => `
      <button type="button" class="preset-chip wallet-preset-btn"
        data-name="${escapeHtml(p.name)}"
        data-group="${p.group}"
        data-color="${p.color}"
        data-icon="${p.icon}">
        <i class="${p.icon}" style="color: ${p.color};"></i> ${escapeHtml(p.name)}
      </button>
    `).join('');

    presetsWrap.querySelectorAll('.wallet-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (nameInput) nameInput.value = btn.dataset.name;
        if (groupSelect) groupSelect.value = btn.dataset.group;
        if (colorInput) colorInput.value = btn.dataset.color;
        syncColorSwatchSelection(btn.dataset.color);
      });
    });
  }

  if (editId) {
    const w = appState.wallets.find(item => item.id === editId);
    if (!w) return;
    if (titleEl) titleEl.textContent = 'Edit Dompet / Rekening';
    if (idInput) idInput.value = w.id;
    if (nameInput) nameInput.value = w.name;
    if (groupSelect) groupSelect.value = w.group || 'BANK';
    if (initInput) initInput.value = Number(w.initialBalance) || 0;
    if (noteInput) noteInput.value = w.note || '';
    if (colorInput) colorInput.value = w.color || '#06b6d4';
    if (presetsSection) presetsSection.style.display = 'none';
    if (deleteBtn) deleteBtn.style.display = appState.wallets.length > 1 ? 'inline-flex' : 'none';
    syncColorSwatchSelection(w.color || '#06b6d4');
  } else {
    if (titleEl) titleEl.textContent = 'Tambah Dompet / Rekening';
    if (idInput) idInput.value = '';
    if (groupSelect) groupSelect.value = 'BANK';
    if (initInput) initInput.value = '0';
    if (colorInput) colorInput.value = '#2563eb';
    if (presetsSection) presetsSection.style.display = 'block';
    if (deleteBtn) deleteBtn.style.display = 'none';
    syncColorSwatchSelection('#2563eb');
  }

  openModal('modalWallet');
}

function syncColorSwatchSelection(color) {
  document.querySelectorAll('#walletColorSwatches .color-swatch-btn').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.color || '').toLowerCase() === (color || '').toLowerCase());
  });
}

export function handleSaveWallet(e) {
  if (e) e.preventDefault();
  ensureWalletsInitialized();

  const id = document.getElementById('walletIdInput')?.value?.trim();
  const name = (document.getElementById('walletNameInput')?.value || '').trim();
  const group = document.getElementById('walletGroupSelect')?.value || 'BANK';
  const initialBalance = Number(document.getElementById('walletInitialBalanceInput')?.value || 0);
  const note = (document.getElementById('walletNoteInput')?.value || '').trim();
  const color = (document.getElementById('walletColorInput')?.value || WALLET_GROUPS[group]?.color || '#06b6d4').trim();

  if (!name) {
    showToast('Nama dompet / rekening tidak boleh kosong!', 'danger');
    return;
  }

  const duplicate = appState.wallets.find(
    w => w.id !== id && w.name.trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    showToast(`Dompet dengan nama "${name}" sudah ada.`, 'danger');
    return;
  }

  const grpMeta = WALLET_GROUPS[group] || WALLET_GROUPS.EWALLET;
  const presetMatch = WALLET_PRESETS.find(p => p.name.toLowerCase() === name.toLowerCase());
  const icon = presetMatch?.icon || grpMeta.icon;

  if (id) {
    const idx = appState.wallets.findIndex(w => w.id === id);
    if (idx !== -1) {
      const existing = appState.wallets[idx];
      const aliasSet = new Set([
        ...(Array.isArray(existing.aliases) ? existing.aliases : []),
        existing.name,
        name
      ]);
      appState.wallets[idx] = {
        ...existing,
        name,
        group,
        initialBalance,
        note,
        color,
        icon: existing.icon || icon,
        aliases: Array.from(aliasSet)
      };
    }
    showToast(`Dompet "${name}" diperbarui!`, 'success');
  } else {
    appState.wallets.push({
      id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name,
      group,
      initialBalance,
      color,
      icon,
      note,
      aliases: [name]
    });
    showToast(`Dompet "${name}" berhasil ditambahkan!`, 'success');
  }

  saveWallets();
  closeModal('modalWallet');
  triggerRenderApp();
}

export function deleteWallet(id) {
  ensureWalletsInitialized();
  if (appState.wallets.length <= 1) {
    showToast('Minimal harus ada 1 dompet aktif.', 'danger');
    return;
  }
  const target = appState.wallets.find(w => w.id === id);
  if (!target) return;

  if (!confirm(`Hapus dompet "${target.name}" dari daftar?\n\nCatatan: Riwayat transaksi lama Anda TIDAK akan terhapus dan database tetap aman.`)) {
    return;
  }

  appState.wallets = appState.wallets.filter(w => w.id !== id);
  saveWallets();
  closeModal('modalWallet');
  triggerRenderApp();
  showToast(`Dompet "${target.name}" dihapus dari daftar.`, 'info');
}

export function openReconcileWalletModal(walletId) {
  const { list } = computeWalletSnapshots();
  const snap = list.find(s => s.wallet.id === walletId);
  if (!snap) return;

  const w = snap.wallet;
  const idInput = document.getElementById('reconcileWalletId');
  const nameEl = document.getElementById('reconcileWalletName');
  const recordedEl = document.getElementById('reconcileRecordedBalance');
  const actualInput = document.getElementById('reconcileActualBalance');
  const deltaEl = document.getElementById('reconcileDeltaPreview');

  if (idInput) idInput.value = w.id;
  if (nameEl) nameEl.textContent = w.name;
  if (recordedEl) recordedEl.textContent = formatRupiah(snap.currentBalance);
  if (actualInput) actualInput.value = Math.round(snap.currentBalance);

  const updateDelta = () => {
    if (!deltaEl || !actualInput) return;
    const targetVal = Number(actualInput.value || 0);
    const diff = targetVal - snap.currentBalance;
    if (diff === 0) {
      deltaEl.textContent = 'Sudah sesuai (selisih Rp 0)';
      deltaEl.style.color = 'var(--text-muted)';
    } else if (diff > 0) {
      deltaEl.textContent = `Penyesuaian saldo awal: +${formatRupiah(diff)}`;
      deltaEl.style.color = 'var(--income-green)';
    } else {
      deltaEl.textContent = `Penyesuaian saldo awal: -${formatRupiah(Math.abs(diff))}`;
      deltaEl.style.color = 'var(--expense-red)';
    }
  };

  if (actualInput) {
    actualInput.oninput = updateDelta;
  }
  updateDelta();
  openModal('modalReconcileWallet');
}

export function handleSaveReconcileWallet(e) {
  if (e) e.preventDefault();
  const walletId = document.getElementById('reconcileWalletId')?.value;
  const targetActual = Number(document.getElementById('reconcileActualBalance')?.value);

  if (!walletId || Number.isNaN(targetActual)) {
    showToast('Masukkan nominal saldo yang valid.', 'danger');
    return;
  }

  const { list } = computeWalletSnapshots();
  const snap = list.find(s => s.wallet.id === walletId);
  if (!snap) return;

  const idx = appState.wallets.findIndex(w => w.id === walletId);
  if (idx === -1) return;

  // Hitung saldo awal yang dibutuhkan agar currentBalance = initialBalance + txNetAll == targetActual
  appState.wallets[idx].initialBalance = targetActual - snap.txNetAll;
  saveWallets();
  closeModal('modalReconcileWallet');
  triggerRenderApp();
  showToast(`Saldo ${appState.wallets[idx].name} disesuaikan menjadi ${formatRupiah(targetActual)}`, 'success');
}

export function openTransferWalletModal(defaultFromId = null) {
  ensureWalletsInitialized();
  if (appState.wallets.length < 2) {
    showToast('Minimal butuh 2 dompet untuk melakukan transfer.', 'danger');
    return;
  }

  populatePaymentSelects();
  const form = document.getElementById('formTransferWallet');
  if (form) form.reset();

  const fromSelect = document.getElementById('transferFromWallet');
  const toSelect = document.getElementById('transferToWallet');
  const dateInput = document.getElementById('transferDate');
  const feeInput = document.getElementById('transferFee');

  if (feeInput) feeInput.value = '0';

  if (fromSelect && toSelect) {
    const startId = defaultFromId && appState.wallets.some(w => w.id === defaultFromId)
      ? defaultFromId
      : appState.wallets[0].id;
    fromSelect.value = startId;
    const other = appState.wallets.find(w => w.id !== startId);
    if (other) toSelect.value = other.id;
  }

  if (dateInput) {
    const now = new Date();
    dateInput.value = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
  }

  openModal('modalTransferWallet');
}

export function handleSaveTransferWallet(e) {
  if (e) e.preventDefault();
  ensureWalletsInitialized();

  const fromId = document.getElementById('transferFromWallet')?.value;
  const toId = document.getElementById('transferToWallet')?.value;
  const amount = Number(document.getElementById('transferAmount')?.value || 0);
  const fee = Math.max(0, Number(document.getElementById('transferFee')?.value || 0));
  const dateStr = document.getElementById('transferDate')?.value;
  const userNote = (document.getElementById('transferNote')?.value || '').trim();

  if (!fromId || !toId || fromId === toId) {
    showToast('Dompet asal dan tujuan harus berbeda!', 'danger');
    return;
  }
  if (!amount || amount <= 0) {
    showToast('Nominal transfer harus lebih dari 0!', 'danger');
    return;
  }

  const fromWallet = appState.wallets.find(w => w.id === fromId);
  const toWallet = appState.wallets.find(w => w.id === toId);
  if (!fromWallet || !toWallet) return;

  const isoDate = dateStr ? new Date(dateStr).toISOString() : new Date().toISOString();
  const stamp = Date.now();
  const suffix = Math.random().toString(36).slice(2, 5);

  const txOut = {
    id: `tx_tf_out_${stamp}_${suffix}`,
    type: 'EXPENSE',
    amount,
    category: 'cat_transfer_out',
    payment: fromWallet.name,
    date: isoDate,
    note: `Transfer ke ${toWallet.name}${userNote ? ' — ' + userNote : ''}`
  };

  const txIn = {
    id: `tx_tf_in_${stamp}_${suffix}`,
    type: 'INCOME',
    amount,
    category: 'cat_transfer_in',
    payment: toWallet.name,
    date: isoDate,
    note: `Transfer dari ${fromWallet.name}${userNote ? ' — ' + userNote : ''}`
  };

  if (!Array.isArray(appState.transactions)) appState.transactions = [];
  appState.transactions.unshift(txIn, txOut);

  if (fee > 0) {
    appState.transactions.unshift({
      id: `tx_tffee_${stamp}_${suffix}`,
      type: 'EXPENSE',
      amount: fee,
      category: 'cat_bills',
      payment: fromWallet.name,
      date: isoDate,
      note: `Biaya admin transfer ke ${toWallet.name}`
    });
  }

  saveTransactions();
  closeModal('modalTransferWallet');
  triggerRenderApp();
  showToast(`Berhasil transfer ${formatRupiah(amount)} dari ${fromWallet.name} ke ${toWallet.name}`, 'success');
}

export function viewWalletTransactions(walletName) {
  switchView('viewTransactions');
  const filterPay = document.getElementById('filterPaymentSelect');
  if (filterPay) {
    populatePaymentSelects();
    filterPay.value = walletName;
    filterPay.dispatchEvent(new Event('change'));
  }
}

export function initWalletColorSwatches() {
  const swatches = document.querySelectorAll('#walletColorSwatches .color-swatch-btn');
  const colorInput = document.getElementById('walletColorInput');
  swatches.forEach(btn => {
    btn.addEventListener('click', () => {
      const c = btn.dataset.color;
      if (colorInput && c) colorInput.value = c;
      syncColorSwatchSelection(c);
    });
  });
}

export function isWalletFilterMatch(txPaymentValue, filterSelectedName) {
  if (!filterSelectedName || filterSelectedName === 'ALL') return true;
  if (filterSelectedName === 'Uang di Orang Tua') {
    return txPaymentValue === 'Uang di Orang Tua' || txPaymentValue === 'Uang di Mama';
  }
  const wallets = ensureWalletsInitialized();
  const targetWallet = wallets.find(w => w.name === filterSelectedName);
  if (targetWallet) {
    const allowed = new Set([
      targetWallet.name.toLowerCase(),
      ...(Array.isArray(targetWallet.aliases) ? targetWallet.aliases.map(a => String(a).toLowerCase()) : [])
    ]);
    return allowed.has((txPaymentValue || '').trim().toLowerCase());
  }
  return txPaymentValue === filterSelectedName;
}
