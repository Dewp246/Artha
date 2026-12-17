/* ==========================================================================
   DewpBank - Cloud Sync Engine (PostgreSQL & Local Storage)
   ========================================================================== */

import { getSupabaseClient, initSupabaseClient } from './supabase.js';
import { appState, getDeletedIds, addDeletedId, resetAppStateData, getDefaultWallets } from '../state.js';
import { STORAGE_KEYS, DEFAULT_BUDGETS, cleanSupabaseUrl } from '../config.js';
import { markSelfPush, isSelfPushCooldownActive } from './presence.js';
export { subscribeToSupabaseRealtime, markSelfPush, isSelfPushCooldownActive } from './presence.js';

const WALLETS_FALLBACK_KEY = '__artha_wallets_v1';
let walletsColumnAvailable = true;

function stripWalletFallback(budgetsObj) {
  const clean = (budgetsObj && typeof budgetsObj === 'object') ? { ...budgetsObj } : {};
  delete clean[WALLETS_FALLBACK_KEY];
  return clean;
}

function isMissingWalletsColumnError(err) {
  if (!err) return false;
  const msg = `${err.message || ''} ${err.details || ''} ${err.hint || ''} ${err.code || ''}`.toLowerCase();
  return msg.includes('wallets') || msg.includes('pgrst204') || msg.includes('42703');
}

export async function pushTransactionsArray(txList, userId) {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient || !txList || txList.length === 0 || !userId) return;
  try {
    const withUser = txList.map(t => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      category: t.category,
      payment: t.payment || 'Tunai / Cash',
      date: t.date,
      note: t.note || '',
      user_id: userId
    }));
    const { error } = await supabaseClient.from('transactions').upsert(withUser, { onConflict: 'id' });
    if (error) console.warn('Push transaksi gagal:', error);
  } catch (e) {
    console.warn('pushTransactionsArray error:', e);
  }
}

export async function fetchFromSupabase(onRender, force = false) {
  if (!force && isSelfPushCooldownActive()) {
    return;
  }

  const supabaseClient = getSupabaseClient();
  if (!supabaseClient) return;

  try {
    let userId = appState.user ? appState.user.id : null;
    if (!userId) {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData?.session?.user) {
        appState.user = sessionData.session.user;
        userId = sessionData.session.user.id;
      }
    }

    if (!userId) {
      resetAppStateData();
      if (typeof onRender === 'function') onRender();
      return;
    }

    // 1. Ambil transaksi KHUSUS milik user ini
    const res = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (!res.error && Array.isArray(res.data)) {
      const deletedIds = getDeletedIds();

      // Hapus data dummy dan data yang sudah dihapus jika masih ada di Supabase
      const toDeleteFromRemote = res.data
        .filter(item => deletedIds.has(item.id) || item.id?.startsWith('tx_demo_') || item.note?.includes('Uang Jajan Bulanan dari Orang Tua'))
        .map(item => item.id);

      if (toDeleteFromRemote.length > 0) {
        await supabaseClient.from('transactions').delete().in('id', toDeleteFromRemote).eq('user_id', userId);
      }

      const validRemoteList = res.data.filter(
        item => !deletedIds.has(item.id) && !item.id?.startsWith('tx_demo_') && !item.note?.includes('Uang Jajan Bulanan dari Orang Tua')
      );

      // Deduplikasi cerdas: fuzzy hanya untuk legacy tx_real_, selain itu strictly by id
      const seenIds = new Set();
      const seenLegacyKeys = new Set();
      const dedupedTransactions = [];
      const duplicateIdsToDelete = [];

      validRemoteList.forEach(item => {
        if (!item?.id) return;
        if (seenIds.has(item.id)) return;
        seenIds.add(item.id);

        if (item.id.startsWith('tx_real_')) {
          const normNote = (item.note || '').trim().toLowerCase();
          const key = `${item.type}_${Number(item.amount)}_${normNote}_${item.date ? item.date.slice(0, 10) : ''}`;
          if (seenLegacyKeys.has(key)) {
            duplicateIdsToDelete.push(item.id);
            return;
          }
          seenLegacyKeys.add(key);
        }

        dedupedTransactions.push({
          id: item.id,
          type: item.type,
          amount: Number(item.amount),
          category: item.category,
          payment: item.payment || 'Tunai / Cash',
          date: item.date,
          note: item.note || ''
        });
      });

      if (duplicateIdsToDelete.length > 0) {
        await supabaseClient.from('transactions').delete().in('id', duplicateIdsToDelete).eq('user_id', userId);
      }

      appState.transactions = dedupedTransactions;
      appState.transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
      localStorage.setItem(STORAGE_KEYS.transactions(userId), JSON.stringify(appState.transactions));
    }

    // 2. Ambil pengaturan anggaran & saldo di orang tua KHUSUS user ini
    const settingsRes = await supabaseClient
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (!settingsRes.error && settingsRes.data) {
      if (!('wallets' in settingsRes.data)) {
        walletsColumnAvailable = false;
      }

      const rawBudgets = settingsRes.data.budgets;
      const embeddedWallets = (rawBudgets && typeof rawBudgets === 'object' && Array.isArray(rawBudgets[WALLETS_FALLBACK_KEY]))
        ? rawBudgets[WALLETS_FALLBACK_KEY]
        : null;

      if (rawBudgets && typeof rawBudgets === 'object') {
        appState.budgets = { ...DEFAULT_BUDGETS, ...stripWalletFallback(rawBudgets) };
        localStorage.setItem(STORAGE_KEYS.budgets(userId), JSON.stringify(appState.budgets));
      } else {
        appState.budgets = { ...DEFAULT_BUDGETS };
      }

      const remoteWallets = (Array.isArray(settingsRes.data.wallets) && settingsRes.data.wallets.length > 0)
        ? settingsRes.data.wallets
        : (Array.isArray(embeddedWallets) && embeddedWallets.length > 0 ? embeddedWallets : null);

      if (remoteWallets) {
        appState.wallets = remoteWallets;
      } else if (!Array.isArray(appState.wallets) || appState.wallets.length === 0) {
        appState.wallets = getDefaultWallets();
      }
      localStorage.setItem(STORAGE_KEYS.wallets(userId), JSON.stringify(appState.wallets));

      if (settingsRes.data.mom_balance !== undefined && settingsRes.data.mom_balance !== null) {
        appState.momBalance = Number(settingsRes.data.mom_balance);
        localStorage.setItem(STORAGE_KEYS.momBalance(userId), appState.momBalance.toString());
      }
      if (settingsRes.data.savings_goals && Array.isArray(settingsRes.data.savings_goals)) {
        appState.savingsGoals = settingsRes.data.savings_goals;
        localStorage.setItem(STORAGE_KEYS.savingsGoals(userId), JSON.stringify(appState.savingsGoals));
      }
      if (settingsRes.data.debts && Array.isArray(settingsRes.data.debts)) {
        appState.debts = settingsRes.data.debts;
        localStorage.setItem(STORAGE_KEYS.debts(userId), JSON.stringify(appState.debts));
      }
      if (settingsRes.data.broadcast_notice) {
        appState.broadcastNotice = settingsRes.data.broadcast_notice;
        localStorage.setItem(STORAGE_KEYS.broadcastNotice, JSON.stringify(appState.broadcastNotice));
      }
    } else if (!settingsRes.error && !settingsRes.data) {
      // Akun baru belum memiliki record: inisialisasi default dan simpan
      appState.budgets = { ...DEFAULT_BUDGETS };
      appState.wallets = getDefaultWallets();
      appState.momBalance = 0;
      appState.savingsGoals = [];
      appState.debts = [];
      localStorage.setItem(STORAGE_KEYS.budgets(userId), JSON.stringify(appState.budgets));
      localStorage.setItem(STORAGE_KEYS.wallets(userId), JSON.stringify(appState.wallets));
      localStorage.setItem(STORAGE_KEYS.momBalance(userId), '0');
      localStorage.setItem(STORAGE_KEYS.savingsGoals(userId), '[]');
      localStorage.setItem(STORAGE_KEYS.debts(userId), '[]');

      const initPayload = walletsColumnAvailable
        ? {
            user_id: userId,
            budgets: appState.budgets,
            wallets: appState.wallets,
            mom_balance: 0,
            savings_goals: [],
            debts: [],
            updated_at: new Date().toISOString()
          }
        : {
            user_id: userId,
            budgets: { ...appState.budgets, [WALLETS_FALLBACK_KEY]: appState.wallets },
            mom_balance: 0,
            savings_goals: [],
            debts: [],
            updated_at: new Date().toISOString()
          };

      const { error: initErr } = await supabaseClient.from('user_settings').upsert(initPayload, { onConflict: 'user_id' });
      if (initErr && walletsColumnAvailable && isMissingWalletsColumnError(initErr)) {
        walletsColumnAvailable = false;
        await supabaseClient.from('user_settings').upsert({
          user_id: userId,
          budgets: { ...appState.budgets, [WALLETS_FALLBACK_KEY]: appState.wallets },
          mom_balance: 0,
          savings_goals: [],
          debts: [],
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });
      }
    }

    if (typeof onRender === 'function') onRender();
  } catch (err) {
    console.warn('Supabase sync error:', err);
  }
}

export async function pushToSupabase() {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient) return;

  // Mark that we're pushing data ourselves, so the realtime listener
  // won't immediately re-fetch and overwrite our local state
  markSelfPush();

  try {
    let userId = appState.user ? appState.user.id : null;
    if (!userId) {
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (sessionData?.session?.user) {
        appState.user = sessionData.session.user;
        userId = sessionData.session.user.id;
      }
    }

    if (!userId) return;

    const deletedIds = getDeletedIds();
    const cleanTx = (appState.transactions || []).filter(
      t => !deletedIds.has(t.id) && !t.id?.startsWith('tx_demo_') && !t.note?.includes('Uang Jajan Bulanan dari Orang Tua')
    );

    if (cleanTx.length > 0) {
      await pushTransactionsArray(cleanTx, userId);
    }

    // Update user_settings (primary key is user_id)
    const cleanBudgets = stripWalletFallback(appState.budgets);
    const walletsPayload = (Array.isArray(appState.wallets) && appState.wallets.length > 0)
      ? appState.wallets
      : getDefaultWallets();

    let upsertError = null;

    if (walletsColumnAvailable) {
      const fullSettings = {
        user_id: userId,
        budgets: cleanBudgets,
        wallets: walletsPayload,
        mom_balance: appState.momBalance,
        savings_goals: appState.savingsGoals || [],
        debts: appState.debts || [],
        broadcast_notice: appState.broadcastNotice || null,
        updated_at: new Date().toISOString()
      };
      const { error } = await supabaseClient
        .from('user_settings')
        .upsert(fullSettings, { onConflict: 'user_id' });
      upsertError = error;

      if (upsertError && isMissingWalletsColumnError(upsertError)) {
        walletsColumnAvailable = false;
        const safeSettings = {
          user_id: userId,
          budgets: { ...cleanBudgets, [WALLETS_FALLBACK_KEY]: walletsPayload },
          mom_balance: appState.momBalance,
          savings_goals: appState.savingsGoals || [],
          debts: appState.debts || [],
          broadcast_notice: appState.broadcastNotice || null,
          updated_at: new Date().toISOString()
        };
        const { error: retryErr } = await supabaseClient
          .from('user_settings')
          .upsert(safeSettings, { onConflict: 'user_id' });
        upsertError = retryErr;
      }
    } else {
      const safeSettings = {
        user_id: userId,
        budgets: { ...cleanBudgets, [WALLETS_FALLBACK_KEY]: walletsPayload },
        mom_balance: appState.momBalance,
        savings_goals: appState.savingsGoals || [],
        debts: appState.debts || [],
        broadcast_notice: appState.broadcastNotice || null,
        updated_at: new Date().toISOString()
      };
      const { error } = await supabaseClient
        .from('user_settings')
        .upsert(safeSettings, { onConflict: 'user_id' });
      upsertError = error;
    }

    if (upsertError) {
      console.warn('Full user_settings upsert error, falling back to basic columns:', upsertError);
      // Fallback: table in Supabase might only have user_id, mom_balance, updated_at
      const basicSettings = {
        user_id: userId,
        mom_balance: appState.momBalance,
        updated_at: new Date().toISOString()
      };
      const { error: basicError } = await supabaseClient
        .from('user_settings')
        .upsert(basicSettings, { onConflict: 'user_id' });

      if (basicError) {
        console.warn('Basic user_settings upsert error:', basicError);
        // Direct update as last resort
        const { error: updateErr } = await supabaseClient
          .from('user_settings')
          .update({ mom_balance: appState.momBalance, updated_at: new Date().toISOString() })
          .eq('user_id', userId);
        if (updateErr) {
          console.warn('Final update attempt error:', updateErr);
        }
      }
    }

  } catch (err) {
    console.warn('Supabase push error:', err);
  }
}

export async function deleteFromSupabase(id) {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient || !id || !appState.user?.id) return;
  try {
    addDeletedId(id);
    const { error } = await supabaseClient
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', appState.user.id);
    if (error) console.warn('Supabase delete error:', error);
  } catch (err) {
    console.warn('Supabase delete error:', err);
  }
}

export async function handleSaveSupabaseConfig(onRender) {
  const rawUrl = (document.getElementById('inputSupabaseUrl')?.value || '').trim();
  const key = (document.getElementById('inputSupabaseKey')?.value || '').trim();

  const url = cleanSupabaseUrl(rawUrl);

  if (!url || !key) {
    alert('Harap isi Supabase Project URL dan Anon Key.');
    return;
  }

  localStorage.setItem(STORAGE_KEYS.supabaseUrl, url);
  localStorage.setItem(STORAGE_KEYS.supabaseKey, key);

  if (initSupabaseClient()) {
    await pushToSupabase();
    await fetchFromSupabase(onRender);
    subscribeToSupabaseRealtime(() => fetchFromSupabase(onRender));
    alert('Berhasil terhubung ke Supabase Cloud Database (PostgreSQL)! Data kamu kini otomatis ter-sync secara Realtime.');
  } else {
    alert('Gagal menghubungkan ke Supabase. Periksa kembali Project URL dan Anon Key.');
  }
}
