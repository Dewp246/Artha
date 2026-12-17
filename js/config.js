/* ==========================================================================
   DewpBank - Application Configuration & Constants
   ========================================================================== */

export const SUPER_ADMIN_EMAIL = 'dewanggaputra246@gmail.com';

export const DEFAULT_SUPABASE_URL = 'https://oehvgsnzkfheuleobouo.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_publishable_Oi-ehxcLkTBfCWvMq2WwXg_Nl_lzBfj';

export function cleanSupabaseUrl(rawUrl) {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

export const CATEGORIES = {
  EXPENSE: [
    { id: 'cat_food', name: 'Makanan & Minuman', icon: 'ri-restaurant-line', color: '#06b6d4' },
    { id: 'cat_transport', name: 'Transportasi', icon: 'ri-car-line', color: '#3b82f6' },
    { id: 'cat_shopping', name: 'Belanja', icon: 'ri-shopping-bag-3-line', color: '#ec4899' },
    { id: 'cat_bills', name: 'Tagihan & Utilitas', icon: 'ri-flashlight-line', color: '#eab308' },
    { id: 'cat_entertainment', name: 'Hiburan & Hobi', icon: 'ri-gamepad-line', color: '#a855f7' },
    { id: 'cat_health', name: 'Kesehatan', icon: 'ri-heart-pulse-line', color: '#ef4444' },
    { id: 'cat_education', name: 'Pendidikan', icon: 'ri-book-read-line', color: '#10b981' },
    { id: 'cat_other_exp', name: 'Lainnya (Pengeluaran)', icon: 'ri-price-tag-3-line', color: '#64748b' }
  ],
  INCOME: [
    { id: 'cat_salary', name: 'Gaji Utama', icon: 'ri-briefcase-line', color: '#10b981' },
    { id: 'cat_freelance', name: 'Bonus / Freelance', icon: 'ri-computer-line', color: '#14b8a6' },
    { id: 'cat_investment', name: 'Investasi', icon: 'ri-funds-box-line', color: '#06b6d4' },
    { id: 'cat_gift', name: 'Hadiah / Hibah', icon: 'ri-gift-line', color: '#f43f5e' },
    { id: 'cat_other_inc', name: 'Lainnya (Pemasukan)', icon: 'ri-wallet-line', color: '#64748b' }
  ]
};

export const DEFAULT_BUDGETS = {
  cat_food: 500000,
  cat_transport: 250000,
  cat_entertainment: 200000,
  cat_shopping: 150000,
  cat_education: 50000,
  cat_bills: 0,
  cat_health: 0,
  cat_other_exp: 0
};

export const TRANSFER_CATEGORIES = {
  cat_transfer_out: { id: 'cat_transfer_out', name: 'Transfer Keluar', icon: 'ri-arrow-right-up-line', color: '#6366f1' },
  cat_transfer_in: { id: 'cat_transfer_in', name: 'Transfer Masuk', icon: 'ri-arrow-left-down-line', color: '#6366f1' }
};

export const WALLET_GROUPS = {
  CASH: { id: 'CASH', label: 'Tunai / Cash', icon: 'ri-money-dollar-circle-line', color: '#10b981' },
  BANK: { id: 'BANK', label: 'Bank / Debit', icon: 'ri-bank-card-line', color: '#2563eb' },
  EWALLET: { id: 'EWALLET', label: 'E-Wallet', icon: 'ri-smartphone-line', color: '#06b6d4' }
};

export const DEFAULT_WALLETS = [
  {
    id: 'w_cash',
    name: 'Tunai / Cash',
    group: 'CASH',
    initialBalance: 0,
    color: '#10b981',
    icon: 'ri-money-dollar-circle-line',
    note: 'Uang fisik di dompet',
    aliases: ['Tunai / Cash', 'Tunai', 'Cash']
  },
  {
    id: 'w_bca',
    name: 'Bank BCA',
    group: 'BANK',
    initialBalance: 0,
    color: '#0060af',
    icon: 'ri-bank-card-line',
    note: 'Rekening Debit BCA',
    aliases: ['Bank BCA', 'BCA']
  },
  {
    id: 'w_mandiri',
    name: 'Bank Mandiri',
    group: 'BANK',
    initialBalance: 0,
    color: '#d97706',
    icon: 'ri-bank-line',
    note: 'Rekening Debit Mandiri',
    aliases: ['Bank Mandiri', 'Mandiri']
  },
  {
    id: 'w_gopay',
    name: 'GoPay',
    group: 'EWALLET',
    initialBalance: 0,
    color: '#00aed6',
    icon: 'ri-wallet-3-line',
    note: 'Saldo GoPay',
    aliases: ['GoPay']
  },
  {
    id: 'w_ovo',
    name: 'OVO',
    group: 'EWALLET',
    initialBalance: 0,
    color: '#6d28d9',
    icon: 'ri-wallet-3-line',
    note: 'Saldo OVO',
    aliases: ['OVO']
  },
  {
    id: 'w_shopeepay',
    name: 'ShopeePay',
    group: 'EWALLET',
    initialBalance: 0,
    color: '#ea580c',
    icon: 'ri-shopping-bag-3-line',
    note: 'Saldo ShopeePay',
    aliases: ['ShopeePay']
  }
];

export const WALLET_PRESETS = [
  { name: 'Bank BRI', group: 'BANK', color: '#00529c', icon: 'ri-bank-line' },
  { name: 'Bank BNI', group: 'BANK', color: '#ea580c', icon: 'ri-bank-line' },
  { name: 'Bank BSI', group: 'BANK', color: '#0d9488', icon: 'ri-bank-line' },
  { name: 'Bank Jago', group: 'BANK', color: '#f59e0b', icon: 'ri-bank-card-line' },
  { name: 'SeaBank', group: 'BANK', color: '#f97316', icon: 'ri-bank-card-line' },
  { name: 'Blu by BCA', group: 'BANK', color: '#0284c7', icon: 'ri-bank-card-line' },
  { name: 'CIMB Niaga', group: 'BANK', color: '#dc2626', icon: 'ri-bank-line' },
  { name: 'DANA', group: 'EWALLET', color: '#118eea', icon: 'ri-smartphone-line' },
  { name: 'LinkAja', group: 'EWALLET', color: '#e11d48', icon: 'ri-smartphone-line' },
  { name: 'QRIS / E-Wallet', group: 'EWALLET', color: '#06b6d4', icon: 'ri-qr-code-line' },
  { name: 'Dompet Cadangan', group: 'CASH', color: '#059669', icon: 'ri-safe-2-line' }
];

export const STORAGE_KEYS = {
  transactions: (userId) => `dewpbank_transactions_${userId}`,
  budgets: (userId) => `dewpbank_budgets_${userId}`,
  wallets: (userId) => `dewpbank_wallets_${userId}`,
  momBalance: (userId) => `dewpbank_mom_balance_${userId}`,
  savingsGoals: (userId) => `dewpbank_savings_goals_${userId}`,
  debts: (userId) => `dewpbank_debts_${userId}`,
  broadcastNotice: 'dewpbank_broadcast_notice',
  deletedIds: (userId) => `dewpbank_deleted_ids_${userId}`,
  supabaseUrl: 'dewpbank_supabase_url',
  supabaseKey: 'dewpbank_supabase_key',
  theme: 'dewpbank_theme',
  privacyMode: 'dewpbank_privacy_mode',
  sidebarDesktop: 'dewpbank_sidebar_desktop_open',
  knownUsers: 'dewpbank_known_users_v2'
};
