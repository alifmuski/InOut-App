"use client";
import { useState, useEffect } from "react";
import { createClient, User } from "@supabase/supabase-js";
import { ShieldCheck, Stethoscope, Plane, Laptop, Smartphone, Home as HomeIcon, Heart, TrendingUp, Settings, Wallet, Minus, PiggyBank, FileText, ArrowLeftRight, ArrowDownLeft, ArrowUpRight, Globe, Utensils, Car, ShoppingBag, Zap, Gamepad2, HeartPulse, GraduationCap, Briefcase, Coins, Eye, EyeOff, Camera, Mic, Lock, Unlock, X, Pencil, ChevronLeft, Send, Trash2, Plus, LogOut, Search, Sun, Moon, Target, LayoutGrid, Receipt, BarChart3 , Fingerprint, Download , Check } from "lucide-react";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
type TabType = "dashboard" | "history" | "goals" | "analytics";
interface Transaction { id: string; type: "income" | "expense"; amount: number; category: string; subcategory?: string; account?: string; note: string; created_at: string; }
interface Account { id: string; name: string; type?: string; initial_balance: number; }
interface Budget { id: string; category: string; subcategory?: string; limit_amount: number; }

const BUDGET_SUBCATEGORIES: Record<string, string[]> = {
  "Food & Drink": ["All Food & Drink", "Daily Meals", "Coffee & Snacks", "Groceries"],
  "Transport": ["All Transport", "Fuel & Parking", "Online Ride", "Public Transit"],
  "Shopping": ["All Shopping", "Clothing & Fashion", "Household", "Personal Care"],
  "Bills & Utilities": ["All Bills", "Electricity & Water", "Internet & Phone", "Subscriptions"],
  "Entertainment": ["All Entertainment", "Movies & Games", "Hangout & Hobby"],
  "Health": ["All Health", "Medicine & Pharmacy", "Doctor & Clinic", "Fitness"],
  "Education": ["All Education", "Books & Courses", "Tuition & Seminar"],
  "Others": ["General"],
};
interface Goal { id: string; title: string; target_amount: number; saved_amount: number; category?: string; subcategory?: string; }
interface RecurringRule { id: string; type: "income" | "expense"; amount: number; category: string; subcategory?: string; account: string; note: string; day_of_month: number; last_run_month?: string; }
interface DebtItem { id: string; kind: "debt" | "receivable"; person_name: string; note: string; amount: number; account: string; is_settled: boolean; }

const getGoalIcon = (cat?: string, subcat?: string, size = 18) => {
  const c = (cat || "").toLowerCase();
  const sc = (subcat || "").toLowerCase();
  if (sc.includes("medical")) return <Stethoscope size={size} />;
  if (sc.includes("smartphone")) return <Smartphone size={size} />;
  if (sc.includes("laptop") || sc.includes("pc")) return <Laptop size={size} />;
  if (c.includes("emergency")) return <ShieldCheck size={size} />;
  if (c.includes("travel") || c.includes("holiday")) return <Plane size={size} />;
  if (c.includes("gadget") || c.includes("tech")) return <Laptop size={size} />;
  if (c.includes("home") || c.includes("property")) return <HomeIcon size={size} />;
  if (c.includes("vehicle")) return <Car size={size} />;
  if (c.includes("educat")) return <GraduationCap size={size} />;
  if (c.includes("life") || c.includes("family") || sc.includes("wedding")) return <Heart size={size} />;
  if (c.includes("invest")) return <TrendingUp size={size} />;
  return <Target size={size} />;
};

const GOAL_CATEGORIES: Record<string, string[]> = {
  "Emergency Fund": ["3-Month Reserve", "6-Month Reserve", "Medical Buffer"],
  "Travel & Holiday": ["Domestic Trip", "International Trip", "Staycation", "Flight & Hotel"],
  "Gadget & Tech": ["Smartphone", "Laptop / PC", "Camera & Gear", "Accessories"],
  "Home & Property": ["House DP", "Renovation", "Furniture & Appliances", "Rent Deposit"],
  "Vehicle": ["Motorcycle", "Car DP", "Service & Tax"],
  "Education & Career": ["Course / Bootcamp", "Degree / Tuition", "Certification"],
  "Life & Family": ["Wedding", "Child Fund", "Family Gift"],
  "Investment": ["Gold / Antam", "Stocks / ETF", "Mutual Funds"],
};

const getCategoryIcon = (cat: string) => {
  const c = (cat || "").toLowerCase();
  if (c.includes("food") || c.includes("drink") || c.includes("makan") || c.includes("kopi")) return <Utensils size={16} />;
  if (c.includes("transport") || c.includes("ojek") || c.includes("bensin")) return <Car size={16} />;
  if (c.includes("shop") || c.includes("belanja")) return <ShoppingBag size={16} />;
  if (c.includes("bill") || c.includes("util") || c.includes("listrik") || c.includes("tagihan")) return <Zap size={16} />;
  if (c.includes("entertain") || c.includes("hiburan") || c.includes("nonton")) return <Gamepad2 size={16} />;
  if (c.includes("health") || c.includes("kesehatan") || c.includes("obat")) return <HeartPulse size={16} />;
  if (c.includes("educat") || c.includes("pendidikan") || c.includes("kursus")) return <GraduationCap size={16} />;
  if (c.includes("salary") || c.includes("gaji") || c.includes("invest")) return <Briefcase size={16} />;
  return <Coins size={16} />;
};

const BUDGET_CATEGORIES = ["Food & Drink", "Transport", "Shopping", "Bills & Utilities", "Entertainment", "Health", "Education", "Others"];
const toWibDateTimeLocal = (iso?: string) => {
  const d = iso ? new Date(iso) : new Date();
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 16);
};
const fromWibDateTimeLocal = (val: string) => {
  if (!val) return new Date().toISOString();
  return new Date(`${val}:00+07:00`).toISOString();
};

const formatThousand = (val: string) => { const d = val.replace(/\D/g, ""); return d ? Number(d).toLocaleString("id-ID") : ""; };
const parseNumber = (val: string) => Number(val.replace(/\D/g, "")) || 0;

const getAccountBrandBadge = (name: string, type?: string) => {
  const n = name.toLowerCase();
  if (n.includes("bca")) {
    return (
      <span className="w-9 h-9 rounded-xl bg-white border border-neutral-200 flex flex-col items-center justify-center shadow-sm shrink-0 px-1">
        <svg viewBox="0 0 64 28" className="w-full h-auto" fill="none">
          <circle cx="13" cy="14" r="7" fill="#00529C" />
          <path d="M13 9C15.5 9 17.5 11.2 17.5 14C17.5 16.8 15.5 19 13 19C10.5 19 8.5 16.8 8.5 14" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
          <text x="23" y="19" fill="#00529C" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="14" letterSpacing="-0.5">BCA</text>
        </svg>
      </span>
    );
  }
  if (n.includes("bri")) {
    return (
      <img src="/bri.png" alt="BRI" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
    );
  }
  if (n.includes("mandiri") || n.includes("livin")) {
    return (
      <span className="w-9 h-9 rounded-xl bg-[#003D79] flex items-center justify-center shadow-sm shrink-0 p-1 overflow-hidden">
        <img src="/mandiri.png" alt="Mandiri" className="w-full h-full object-contain" />
      </span>
    );
  }
  if (n.includes("ovo")) {
    return (
      <img src="/ovo.png" alt="OVO" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
    );
  }
  if (n.includes("dana")) {
    return (
      <img src="/dana.png" alt="DANA" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
    );
  }
  if (n.includes("shopee")) {
    return (
      <img src="/shopeepay.png" alt="ShopeePay" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
    );
  }
  if (n.includes("gopay")) {
    return (
      <img src="/gopay.png" alt="GoPay" className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0" />
    );
  }
  if (type === "Cash" || n === "cash" || n === "tunai") {
    return (
      <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0 p-1.5">
        <svg viewBox="0 0 36 36" className="w-full h-full" fill="none">
          <rect x="5" y="10" width="26" height="16" rx="3.5" stroke="white" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="3.5" stroke="white" strokeWidth="2.2" />
        </svg>
      </span>
    );
  }
  return (
    <span className="w-9 h-9 rounded-xl bg-neutral-700 text-white font-extrabold text-[11px] uppercase flex items-center justify-center shadow-sm shrink-0">
      {name.slice(0, 3)}
    </span>
  );
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [quoteIdx] = useState(() => Math.floor(Math.random() * 4));
  const SPLASH_QUOTES = [
    "\"Build habits, not just a balance.\"",
    "\"Track the small, master the big.\"",
    "\"Every rupiah deserves a clear purpose.\"",
    "\"Discipline today, freedom tomorrow.\"",
  ];
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [analyticsMonth, setAnalyticsMonth] = useState(() => {
    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    return nowWib.toISOString().slice(0, 7);
  });
  const [tab, setTab] = useState<TabType>("dashboard");
  const [darkMode, setDarkMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  useEffect(() => {
    const savedTheme = localStorage.getItem("inout_dark_mode");
    if (savedTheme === "true") setDarkMode(true);
    setThemeLoaded(true);
  }, []);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selectedAccIdx, setSelectedAccIdx] = useState<number>(-1);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [aiReply, setAiReply] = useState<string>("");
  const [aiUserPrompt, setAiUserPrompt] = useState<string>("");
  type PreviewItem = { type: "expense" | "income"; amount: number; category: string; subcategory?: string; account: string; note: string };
  const [aiPreview, setAiPreview] = useState<PreviewItem | null>(null);
  const [aiPreviewItems, setAiPreviewItems] = useState<PreviewItem[]>([]);
  const [isEditingPreview, setIsEditingPreview] = useState(false);
  const [listening, setListening] = useState(false);
  const [appPin, setAppPin] = useState<string>("");
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [biometricId, setBiometricId] = useState<string>("");
  const [offlineCount, setOfflineCount] = useState<number>(0);
  const [showAddTx, setShowAddTx] = useState(false);
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [walletCardIdx, setWalletCardIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState<number>(0);
  const [lang, setLang] = useState<"en" | "id">("en");
  useEffect(() => {
    const saved = localStorage.getItem("inout_lang");
    if (saved === "id" || saved === "en") setLang(saved);
  }, []);
  const changeLang = (val: "en" | "id") => {
    setLang(val);
    localStorage.setItem("inout_lang", val);
    setSettingsMsg(val === "id" ? "Bahasa diubah ke Bahasa Indonesia ✓" : "Language switched to English (US) ✓");
  };
  const tr = (en: string, id: string) => (lang === "id" ? id : en);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [hideBalance, setHideBalance] = useState(false);
  const [mType, setMType] = useState<"expense" | "income">("expense");
  const [mNote, setMNote] = useState("");
  const [mAmount, setMAmount] = useState("");
  const [mCat, setMCat] = useState(BUDGET_CATEGORIES[0]);
  const [mSubcat, setMSubcat] = useState("Daily Meals");
  const [selectedBreakdownCat, setSelectedBreakdownCat] = useState<string | null>(null);
  const [mAcc, setMAcc] = useState("Cash");
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editType, setEditType] = useState<"income" | "expense">("expense");
  const [editCat, setEditCat] = useState("");
  const [editAcc, setEditAcc] = useState("");
  const [editDateTime, setEditDateTime] = useState("");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [loading, setLoading] = useState(false);
  const [showAddAcc, setShowAddAcc] = useState(false);
  const [showAccountsModal, setShowAccountsModal] = useState(false);
  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState("Cash");
  const [accCustomMode, setAccCustomMode] = useState(false);
  const [accInit, setAccInit] = useState("");
  const [editingAcc, setEditingAcc] = useState<Account | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [tfFrom, setTfFrom] = useState("");
  const [tfTo, setTfTo] = useState("");
  const [tfAmount, setTfAmount] = useState("");
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editGTitle, setEditGTitle] = useState("");
  const [editGTarget, setEditGTarget] = useState("");
  const [goalActionMap, setGoalActionMap] = useState<Record<string, "save" | "withdraw">>({});
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week" | "this_month" | "last_month">("all");
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);
  const [txLimit, setTxLimit] = useState<number>(30);
  const [hasMoreTx, setHasMoreTx] = useState<boolean>(false);
  const [wibDailyMap, setWibDailyMap] = useState<Record<number, number>>({});
  const [editAccInit, setEditAccInit] = useState("");
  const [obCash, setObCash] = useState("");
  const [obBankName, setObBankName] = useState("BCA");
  const [obBankBal, setObBankBal] = useState("");
  const [obEwalletName, setObEwalletName] = useState("GoPay");
  const [obEwalletBal, setObEwalletBal] = useState("");
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [gTitle, setGTitle] = useState("");
  const [gTarget, setGTarget] = useState("");
  const [gCat, setGCat] = useState("Emergency Fund");
  const [gSubcat, setGSubcat] = useState("3-Month Reserve");
  const [goalError, setGoalError] = useState("");
  const [depositMap, setDepositMap] = useState<Record<string, string>>({});
  const [depositAccMap, setDepositAccMap] = useState<Record<string, string>>({});
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [showAddRec, setShowAddRec] = useState(false);
  const [rType, setRType] = useState<"expense" | "income">("expense");
  const [rNote, setRNote] = useState("");
  const [rAmount, setRAmount] = useState("");
  const [rCat, setRCat] = useState(BUDGET_CATEGORIES[3]);
  const [rAcc, setRAcc] = useState("Cash");
  const [rDay, setRDay] = useState("1");
  const [debtsList, setDebtsList] = useState<DebtItem[]>([]);
  const [showAddDebt, setShowAddDebt] = useState(false);
  const [dKind, setDKind] = useState<"receivable" | "debt">("receivable");
  const [dPerson, setDPerson] = useState("");
  const [dNote, setDNote] = useState("");
  const [dAmount, setDAmount] = useState("");
  const [dAcc, setDAcc] = useState("Cash");
  const [bCat, setBCat] = useState(BUDGET_CATEGORIES[0]);
  const [bSubcat, setBSubcat] = useState("All Food & Drink");
  const [bLimit, setBLimit] = useState("");

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 2200);
    const savedPin = localStorage.getItem("inout_pin") || "";
    const savedBio = localStorage.getItem("inout_bio_id") || "";
    if (savedBio) setBiometricId(savedBio);
    const syncOffline = async () => {
      const q = JSON.parse(localStorage.getItem("inout_offline_tx") || "[]");
      setOfflineCount(q.length);
      if (q.length > 0 && navigator.onLine) {
        const { error } = await supabase.from("transactions").insert(q);
        if (!error) { localStorage.removeItem("inout_offline_tx"); setOfflineCount(0); void loadAll(); }
      }
    };
    void syncOffline();
    window.addEventListener("online", syncOffline);
    if (savedPin) { setAppPin(savedPin); setIsLocked(true); }
    supabase.auth.getSession().then(({ data: { session } }) => { setUser(session?.user ?? null); setAuthChecking(false); if (session?.user) void loadAll(); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); if (session?.user) void loadAll(); });
    return () => { clearTimeout(splashTimer); subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const color = darkMode ? "#121316" : "#F6F7F9";
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    document.documentElement.style.overflowX = "hidden";
    document.body.style.overflowX = "hidden";
    document.body.style.overscrollBehaviorX = "none";
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
    document.querySelectorAll("meta[name=theme-color]").forEach((m) => m.remove());
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
    if (themeLoaded) {
      localStorage.setItem("inout_dark_mode", String(darkMode));
    }
  }, [darkMode, themeLoaded]);

  const registerFingerprint = async () => {
    try {
      if (!window.PublicKeyCredential) { setSettingsMsg("Perangkat tidak mendukung WebAuthn Biometrik."); return; }
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = new TextEncoder().encode(user?.id || "inout-user");
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "InOut Finance" },
          user: { id: userId, name: user?.email || "user@inout.app", displayName: userName },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
          timeout: 60000,
        },
      }) as PublicKeyCredential | null;
      if (cred) {
        const idB64 = btoa(String.fromCharCode(...new Uint8Array(cred.rawId)));
        localStorage.setItem("inout_bio_id", idB64);
        setBiometricId(idB64);
        if (!appPin) { localStorage.setItem("inout_pin", "0000"); setAppPin("0000"); }
        setSettingsMsg("Sidik jari berhasil didaftarkan!");
      }
    } catch {
      setSettingsMsg("Aktivasi sidik jari dibatalkan.");
    }
  };

  const unlockWithFingerprint = async () => {
    try {
      if (!biometricId) return;
      const rawId = Uint8Array.from(atob(biometricId), (c) => c.charCodeAt(0));
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [{ id: rawId, type: "public-key" }],
          userVerification: "required",
          timeout: 60000,
        },
      });
      if (assertion) { setIsLocked(false); setPinInput(""); }
    } catch {
      // Fallback ke PIN manual jika sidik jari batal
    }
  };

  const exportTransactionsCSV = () => {
    const header = ["Date_WIB", "Type", "Amount", "Category", "Subcategory", "Account", "Note"];
    const rows = transactions.map((t) => [
      new Date(t.created_at).toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }),
      t.type,
      t.amount,
      `"${(t.category || "").replace(/"/g, '""')}"`,
      `"${(t.subcategory || "General").replace(/"/g, '""')}"`,
      `"${(t.account || "Cash").replace(/"/g, '""')}"`,
      `"${(t.note || "").replace(/"/g, '""')}"`,
    ].join(","));
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `InOut_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg("");
    const updates: { password?: string; data?: { username: string } } = {};
    if (newUsername.trim()) updates.data = { username: newUsername.trim() };
    if (newPassword.trim()) {
      if (newPassword.length < 6) { setSettingsMsg("Password minimal 6 karakter."); return; }
      updates.password = newPassword.trim();
    }
    if (!updates.data && !updates.password) return;
    const { data, error } = await supabase.auth.updateUser(updates);
    if (error) { setSettingsMsg(error.message); return; }
    if (data.user) setUser(data.user);
    setNewPassword("");
    setSettingsMsg("Profil & keamanan berhasil diperbarui!");
  };

  const handleDeleteUserAccount = async () => {
    if (deleteConfirmText !== "DELETE") { setSettingsMsg("Ketik DELETE untuk konfirmasi hapus akun."); return; }
    const { error } = await supabase.rpc("delete_own_user_account");
    if (error) { setSettingsMsg(error.message); return; }
    localStorage.removeItem("inout_pin");
    await supabase.auth.signOut();
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault(); setAuthError("");
    const { error } = isSignUp ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const loadAll = async (limitOverride?: number) => {
    const currentLimit = limitOverride ?? txLimit;
    const [txRes, accRes, budRes, goalRes, wibRes] = await Promise.all([
      supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(currentLimit + 1),
      supabase.from("v_account_balances").select("*"),
      supabase.from("budgets").select("*"),
      supabase.from("goals").select("*"),
      supabase.from("v_daily_spending_wib").select("*"),
    ]);
    if (txRes.data) {
      setHasMoreTx(txRes.data.length > currentLimit);
      setTransactions(txRes.data.slice(0, currentLimit) as Transaction[]);
    }
    if (accRes.data) {
      setAccounts(accRes.data.map((a: Record<string, unknown>) => ({
        id: String(a.id), name: String(a.name), type: String(a.type || "Bank"),
        initial_balance: Number(a.initial_balance || 0), currentBalance: Number(a.current_balance || 0)
      })) as Account[]);
    }
    if (budRes.data) setBudgets(budRes.data as Budget[]);
    if (goalRes.data) setGoals(goalRes.data as Goal[]);
    if (wibRes.data) {
      const m: Record<number, number> = {};
      wibRes.data.forEach((r: Record<string, unknown>) => { m[Number(r.dow)] = Number(r.total_amount || 0); });
      setWibDailyMap(m);
    }
    const [recRes, debtRes] = await Promise.all([
      supabase.from("recurring_rules").select("*").order("day_of_month", { ascending: true }),
      supabase.from("debts_receivables").select("*").order("is_settled", { ascending: true }).order("created_at", { ascending: false }),
    ]);
    if (recRes.data) {
      const rules = recRes.data as RecurringRule[];
      setRecurringRules(rules);
      const curNow = new Date();
      const curYM = `${curNow.getFullYear()}-${String(curNow.getMonth() + 1).padStart(2, "0")}`;
      const due = rules.filter((r) => curNow.getDate() >= r.day_of_month && r.last_run_month !== curYM);
      if (due.length > 0) {
        await supabase.from("transactions").insert(due.map((r) => ({ type: r.type, amount: r.amount, category: r.category, subcategory: r.subcategory || "General", account: r.account, note: `[Auto] ${r.note}` })));
        await Promise.all(due.map((r) => supabase.from("recurring_rules").update({ last_run_month: curYM }).eq("id", r.id)));
        void loadAll();
      }
    }
    if (debtRes.data) setDebtsList(debtRes.data as DebtItem[]);
  };

  const addRecurringRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseNumber(rAmount);
    if (!rNote || amt <= 0) return;
    await supabase.from("recurring_rules").insert({ type: rType, amount: amt, category: rCat, account: rAcc, note: rNote, day_of_month: Math.min(Math.max(Number(rDay) || 1, 1), 28) });
    setRNote(""); setRAmount(""); setShowAddRec(false); await loadAll();
  };
  const deleteRecurringRule = async (id: string) => { await supabase.from("recurring_rules").delete().eq("id", id); await loadAll(); };

  const addDebtItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseNumber(dAmount);
    if (!dPerson || !dNote || amt <= 0) return;
    await supabase.from("debts_receivables").insert({ kind: dKind, person_name: dPerson, note: dNote, amount: amt, account: dAcc });
    setDPerson(""); setDNote(""); setDAmount(""); setShowAddDebt(false); await loadAll();
  };
  const settleDebtItem = async (id: string, accName: string) => {
    const { error } = await supabase.rpc("settle_debt_atomic", { p_debt_id: id, p_account_name: accName });
    if (error) { alert(error.message); return; }
    await loadAll();
  };
  const deleteDebtItem = async (id: string) => { await supabase.from("debts_receivables").delete().eq("id", id); await loadAll(); };

  const handleSend = async (e?: React.FormEvent, customMsg?: string, imgBase64?: string, mime?: string) => {
    if (e) e.preventDefault();
    if (aiPreview) return;
    const textToSend = customMsg !== undefined ? customMsg : input;
    if ((!textToSend.trim() && !imgBase64) || loading) return;
    setLoading(true);
    setAiUserPrompt(imgBase64 ? "📷 Scan struk belanja" : textToSend);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ message: textToSend, imageBase64: imgBase64, mimeType: mime }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.action === "preview" && (data.items || data.preview)) {
        const list: PreviewItem[] = Array.isArray(data.items) && data.items.length > 0 ? data.items : [data.preview];
        setAiPreviewItems(list);
        setAiPreview(list[0]);
        setIsEditingPreview(false);
        setAiReply("");
      } else if (data.reply) {
        setAiReply(data.reply);
      }
      if (!imgBase64) setInput("");
    } else {
      setAiReply(data.error || "Gagal memproses AI. Coba lagi.");
    }
    setLoading(false);
  };

  const confirmSaveAiPreview = async () => {
    const itemsToSave = aiPreviewItems.length > 1 ? aiPreviewItems : (aiPreview ? [aiPreview] : []);
    if (itemsToSave.length === 0) return;
    const rows = itemsToSave.filter((x) => Number(x.amount) > 0).map((x) => ({
      type: x.type,
      amount: Math.round(Number(x.amount)),
      category: x.category || "Others",
      subcategory: x.subcategory || "General",
      account: x.account || "Cash",
      note: x.note || "Transaction",
    }));
    const { error } = await supabase.from("transactions").insert(rows);
    if (error) { alert(error.message); return; }
    setAiPreview(null);
    setAiPreviewItems([]);
    setAiUserPrompt("");
    setIsEditingPreview(false);
    setShowAddTx(false);
    await loadAll();
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      void handleSend(undefined, "Scan struk belanja ini", base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const startVoiceInput = () => {
    const SR = (window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SR) { setAiReply("Browser tidak mendukung input suara."); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SR as any)();
    rec.lang = "id-ID";
    setListening(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (ev: any) => {
      const transcript = ev.results[0][0].transcript;
      setInput(transcript);
      void handleSend(undefined, transcript);
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const togglePinLock = () => {
    if (appPin) {
      localStorage.removeItem("inout_pin");
      setAppPin("");
      setAiReply("Kunci PIN dinonaktifkan.");
    } else {
      const newPin = window.prompt("Buat 4 digit PIN keamanan aplikasi:");
      if (newPin && /^\d{4}$/.test(newPin)) {
        localStorage.setItem("inout_pin", newPin);
        setAppPin(newPin);
        setAiReply("Kunci PIN 4-digit aktif!");
      }
    }
  };

  const saveManualTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseNumber(mAmount);
    if (!mNote || amt <= 0) return;
    const payload = { type: mType, amount: amt, category: mCat, subcategory: mSubcat, account: mAcc, note: mNote };
    if (!navigator.onLine) {
      const q = JSON.parse(localStorage.getItem("inout_offline_tx") || "[]");
      q.push(payload);
      localStorage.setItem("inout_offline_tx", JSON.stringify(q));
      setOfflineCount(q.length);
      setMNote(""); setMAmount(""); setShowAddTx(false);
      return;
    }
    const { error } = await supabase.from("transactions").insert(payload);
    if (error) {
      const q = JSON.parse(localStorage.getItem("inout_offline_tx") || "[]");
      q.push(payload);
      localStorage.setItem("inout_offline_tx", JSON.stringify(q));
      setOfflineCount(q.length);
    }
    setMNote(""); setMAmount(""); setShowAddTx(false); await loadAll();
  };

  const saveOnboardingAccounts = async (e: React.FormEvent) => {
    e.preventDefault();
    const rows = [{ name: "Cash", type: "Cash", initial_balance: parseNumber(obCash) }];
    if (obBankName.trim() && parseNumber(obBankBal) > 0) rows.push({ name: obBankName.trim(), type: "Bank", initial_balance: parseNumber(obBankBal) });
    if (obEwalletName.trim() && parseNumber(obEwalletBal) > 0) rows.push({ name: obEwalletName.trim(), type: "E-Wallet", initial_balance: parseNumber(obEwalletBal) });
    await supabase.from("accounts").insert(rows);
    await loadAll();
  };
  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault(); if (!accName || accInit === "") return;
    await supabase.from("accounts").insert({ name: accName, type: accType, initial_balance: parseNumber(accInit) });
    setAccName(""); setAccInit(""); setShowAddAcc(false); await loadAll();
  };
  const updateAccountInit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!editingAcc) return;
    await supabase.from("accounts").update({ initial_balance: parseNumber(editAccInit) }).eq("id", editingAcc.id);
    setEditingAcc(null); await loadAll();
  };
  const deleteAccount = async (id: string) => { await supabase.from("accounts").delete().eq("id", id); setSelectedAccIdx(-1); await loadAll(); };
  const deleteTx = async (id: string) => {
    if (confirmDelId !== id) { setConfirmDelId(id); setTimeout(() => setConfirmDelId((prev) => (prev === id ? null : prev)), 3500); return; }
    await supabase.from("transactions").delete().eq("id", id);
    setConfirmDelId(null); await loadAll();
  };
  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseNumber(tfAmount);
    const from = tfFrom || accounts[0]?.name || "Cash";
    const to = tfTo || accounts[1]?.name || accounts[0]?.name || "Cash";
    if (amt <= 0 || from === to) return;
    const { error } = await supabase.rpc("transfer_between_accounts", { p_from_account: from, p_to_account: to, p_amount: amt });
    if (error) { alert(error.message); return; }
    setTfAmount(""); setShowTransfer(false); await loadAll();
  };
  const saveEditGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal || !editGTitle || parseNumber(editGTarget) <= 0) return;
    await supabase.from("goals").update({ title: editGTitle, target_amount: parseNumber(editGTarget) }).eq("id", editingGoal.id);
    setEditingGoal(null); await loadAll();
  };
  const startEditTx = (t: Transaction) => {
    setEditingTx(t); setEditNote(t.note); setEditAmount(Number(t.amount).toLocaleString("id-ID"));
    setEditType(t.type); setEditCat(t.category); setEditAcc(t.account || "Cash");
    setEditDateTime(toWibDateTimeLocal(t.created_at));
  };
  const saveEditTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    await supabase.from("transactions").update({
      note: editNote, amount: parseNumber(editAmount), type: editType, category: editCat, account: editAcc,
      created_at: fromWibDateTimeLocal(editDateTime)
    }).eq("id", editingTx.id);
    setEditingTx(null); await loadAll();
  };
  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault(); setGoalError("");
    const target = parseNumber(gTarget);
    if (!gTitle || target <= 0) return;
    const { error } = await supabase.from("goals").insert({ title: gTitle, target_amount: target, saved_amount: 0, category: gCat, subcategory: gSubcat });
    if (error) { setGoalError(error.message); return; }
    setGTitle(""); setGTarget(""); setShowAddGoal(false); await loadAll();
  };
  const deleteGoal = async (id: string) => { await supabase.from("goals").delete().eq("id", id); await loadAll(); };
  const addBudget = async (e: React.FormEvent) => {
    e.preventDefault(); const limit = parseNumber(bLimit);
    if (!bCat || limit <= 0) return;
    await supabase.from("budgets").insert({ category: bCat, subcategory: bSubcat, limit_amount: limit });
    setBLimit(""); setShowAddBudget(false); await loadAll();
  };
  const deleteBudget = async (id: string) => { await supabase.from("budgets").delete().eq("id", id); await loadAll(); };

  if (showSplash || authChecking) {
    return (
      <div
        onClick={() => !authChecking && setShowSplash(false)}
        className="fixed inset-0 z-50 bg-[#1D1E20] text-white p-7 flex flex-col justify-between select-none cursor-pointer"
      >
        <div className="flex items-center gap-3 pt-2">
          <img src="/icon-512.png" alt="InOut" className="w-10 h-10 rounded-xl border border-white/15" />
          <div className="leading-tight text-sm">
            <p className="text-neutral-300 font-medium">{tr("Welcome to", "Selamat datang di")}</p>
            <p className="font-extrabold text-white">InOut!</p>
          </div>
        </div>

        <div className="text-right space-y-4 pb-4 max-w-sm ml-auto">
          <p className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
            {SPLASH_QUOTES[quoteIdx]}
          </p>
          <p className="text-xs font-semibold text-neutral-400">- inout.app</p>
        </div>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] p-5 text-[#1D1E20]">
        <form onSubmit={handleAuth} className="w-full max-w-sm bg-white p-7 rounded-[32px] shadow-xl space-y-4">
          <div className="text-center space-y-1"><img src="/icon-512.png" alt="InOut" className="w-12 h-12 rounded-2xl mx-auto" /><h1 className="text-xl font-extrabold">InOut</h1></div>
          {authError && <p className="text-xs bg-rose-50 text-rose-600 p-2.5 rounded-xl text-center">{authError}</p>}
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F6F7F9] text-sm" />
          <input type="password" required placeholder={tr("Password", "Kata Sandi")} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F6F7F9] text-sm" />
          <button type="submit" className="w-full bg-[#1D1E20] text-white font-bold py-3 rounded-2xl text-sm">{isSignUp ? "Create Account" : "Sign In"}</button>
          <p className="text-center text-xs text-neutral-400"><button type="button" onClick={() => setIsSignUp(!isSignUp)} className="font-bold text-[#1D1E20] underline">{isSignUp ? "Sign In" : "Sign Up Free"}</button></p>
        </form>
      </div>
    );
  }

  if (isLocked && appPin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#1D1E20] text-white p-6">
        <div className="w-full max-w-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center mx-auto"><Lock size={24} /></div>
          <h1 className="text-xl font-bold">{tr("InOut Locked", "InOut Terkunci")}</h1><p className="text-xs text-neutral-400 mt-1">{tr("Enter 4-digit PIN to unlock", "Masukkan 4-digit PIN untuk membuka")}</p>
          <input type="password" inputMode="numeric" maxLength={4} value={pinInput} onChange={(e) => { const v = e.target.value; setPinInput(v); if (v === appPin) { setIsLocked(false); setPinInput(""); } }} placeholder="••••" className="w-full text-center tracking-[0.6em] text-2xl font-extrabold py-3.5 rounded-2xl bg-white/10 focus:outline-none" />
          {biometricId && (
            <button type="button" onClick={unlockWithFingerprint} className="w-full py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2">
              <Fingerprint size={18} /> Unlock with Fingerprint
            </button>
          )}
        </div>
      </div>
    );
  }

  const accountBalances = accounts.map((acc) => ({
    ...acc,
    currentBalance: (acc as Account & { currentBalance?: number }).currentBalance ?? Number(acc.initial_balance),
  }));
  const totalInit = accounts.reduce((a, b) => a + Number(b.initial_balance), 0);
  const isRealFlow = (t: Transaction) => t.category !== "Internal Transfer" && t.category !== "Goal Allocation";
  const totalIncome = transactions.filter((t) => t.type === "income" && isRealFlow(t)).reduce((a, b) => a + Number(b.amount), 0);
  const totalExpense = transactions.filter((t) => t.type === "expense" && isRealFlow(t)).reduce((a, b) => a + Number(b.amount), 0);
  const netBalance = totalInit + totalIncome - totalExpense;
  const activeAcc = selectedAccIdx >= 0 ? accountBalances[selectedAccIdx] : null;
  const displayedBalance = activeAcc ? activeAcc.currentBalance : netBalance;
  const categoryMap: Record<string, number> = {};
  transactions.filter((t) => t.type === "expense" && isRealFlow(t)).forEach((t) => { categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount); });
  const categoryBreakdown = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);
  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;
  const thisMonthExp = transactions.filter((t) => t.type === "expense" && isRealFlow(t) && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const lastMonthExp = transactions.filter((t) => t.type === "expense" && isRealFlow(t) && t.created_at?.startsWith(lastMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const thisMonthInc = transactions.filter((t) => t.type === "income" && isRealFlow(t) && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dailyPattern = dayNames.map((day, idx) => ({
    day,
    sum: wibDailyMap[idx] ?? transactions.filter((t) => t.type === "expense" && isRealFlow(t) && new Date(t.created_at).getDay() === idx).reduce((a, b) => a + Number(b.amount), 0),
  }));
  const maxPattern = Math.max(...dailyPattern.map((d) => d.sum), 1);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const fullDay = d.toLocaleDateString("en-US", { weekday: "long" });
    const sum = transactions.filter((t) => t.type === "expense" && t.category !== "Goal Allocation" && t.created_at?.startsWith(key)).reduce((a, b) => a + Number(b.amount), 0);
    return { key, label, fullDay, sum, isToday: i === 6 };
  });
  const total7Days = last7Days.reduce((a, b) => a + b.sum, 0);
  const max7Days = Math.max(...last7Days.map((d) => d.sum), 1);
  const highest7Day = last7Days.reduce((best, cur) => (cur.sum > best.sum ? cur : best), last7Days[0]);

  const monthNet = thisMonthInc - thisMonthExp;
  const savingsRate = thisMonthInc > 0 ? Math.round((monthNet / thisMonthInc) * 100) : 0;
  const healthStatus = thisMonthInc === 0 && thisMonthExp === 0
    ? { label: "No Activity", badge: "bg-neutral-500/10 text-neutral-400", bar: "bg-neutral-400", width: 0, desc: "Record income & expenses to track health" }
    : thisMonthInc === 0 && thisMonthExp > 0
      ? totalInit > 0
        ? { label: "Starting Capital", badge: "bg-emerald-500/15 text-emerald-600", bar: "bg-emerald-500", width: Math.min(Math.max(Math.round((netBalance / Math.max(totalInit, 1)) * 100), 15), 100), desc: `Covered by starting balance (Rp ${totalInit.toLocaleString("id-ID")}) — add monthly income to track savings rate` }
        : { label: "No Income", badge: "bg-[#1D1E20] text-white dark:bg-emerald-500/20 dark:text-emerald-400", bar: "bg-emerald-500", width: 35, desc: "No monthly income recorded yet — add income to measure savings rate" }
      : savingsRate >= 20
        ? { label: "Healthy", badge: "bg-emerald-500/15 text-emerald-600", bar: "bg-emerald-500", width: Math.min(savingsRate, 100), desc: `Saving ${savingsRate}% of monthly income` }
        : savingsRate >= 0
          ? { label: "Tight", badge: "bg-emerald-500/15 text-emerald-600", bar: "bg-emerald-500", width: Math.max(savingsRate, 12), desc: `Only ${savingsRate}% left (target ≥ 20%)` }
          : { label: "Deficit", badge: "bg-rose-500/15 text-rose-500", bar: "bg-rose-500", width: 100, desc: "Monthly expenses exceed recorded income" };
  const todayStr = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).toISOString().slice(0, 10);
  const filteredTx = transactions.filter((t) => {
    const matchText = t.note?.toLowerCase().includes(search.toLowerCase()) || t.category?.toLowerCase().includes(search.toLowerCase()) || (t.account || "").toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || (filterType === "transfer" ? t.category === "Internal Transfer" : t.type === filterType);
    const dStr = (t.created_at || "").slice(0, 10);
    const matchDate = dateFilter === "all" ? true : dateFilter === "today" ? dStr === todayStr : dateFilter === "week" ? dStr >= weekAgo : dateFilter === "this_month" ? dStr.startsWith(thisMonthKey) : dStr.startsWith(lastMonthKey);
    return matchText && matchType && matchDate;
  });
  const bgMain = darkMode ? "bg-[#121316] text-neutral-100" : "bg-[#F6F7F9] text-[#1D1E20]";
  const cardBg = darkMode ? "bg-[#1C1E22] border-neutral-800" : "bg-white border-transparent shadow-xs";
  const userName = (user.user_metadata?.username as string) || user.email?.split("@")[0] || "User";

  if (!authChecking && user && accounts.length === 0) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-5 overflow-x-hidden overscroll-x-none ${bgMain}`}>
        <form onSubmit={saveOnboardingAccounts} className={`w-full max-w-sm p-6 rounded-[32px] border shadow-xl space-y-4 ${cardBg}`}>
          <div>
            <p className="text-[11px] font-bold text-emerald-600">{tr("Step 1 of 1 • Initial Balance", "Langkah 1 dari 1 • Saldo Awal")}</p>
            <h1 className="text-xl font-extrabold mt-0.5">{tr("Set Your Starting Balances", "Atur Saldo Awal Anda")}</h1>
            <p className="text-xs text-neutral-400 mt-1">{tr("Enter your current money so your Net Balance and Cashflow stay accurate.", "Masukkan saldo Anda saat ini agar Saldo Bersih dan Arus Kas akurat.")}</p>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-400">{tr("Cash on Hand (Required)", "Uang Tunai (Wajib)")}</label>
            <input type="text" inputMode="numeric" required placeholder="Rp 500.000" value={obCash} onChange={(e) => setObCash(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none" />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-400">{tr("Primary Bank (Optional)", "Bank Utama (Opsional)")}</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder={tr("Bank (e.g. BCA)", "Bank (cth. BCA)")} value={obBankName} onChange={(e) => setObBankName(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs focus:outline-none" />
              <input type="text" inputMode="numeric" placeholder={tr("Balance Rp", "Saldo Rp")} value={obBankBal} onChange={(e) => setObBankBal(formatThousand(e.target.value))} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-neutral-400">{tr("Primary E-Wallet (Optional)", "E-Wallet Utama (Opsional)")}</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="E-Wallet (GoPay)" value={obEwalletName} onChange={(e) => setObEwalletName(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs focus:outline-none" />
              <input type="text" inputMode="numeric" placeholder={tr("Balance Rp", "Saldo Rp")} value={obEwalletBal} onChange={(e) => setObEwalletBal(formatThousand(e.target.value))} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none" />
            </div>
          </div>
          <button type="submit" className="w-full bg-[#1D1E20] text-white py-3 rounded-2xl text-xs font-bold">{tr("Save &amp; Open Dashboard", "Simpan & Buka Beranda")}</button>
        </form>
      </div>
    );
  }

  return (
    <div className={`min-h-screen w-full pb-36 transition-colors overflow-x-hidden overscroll-x-none ${bgMain}`}>
      <div className="max-w-lg mx-auto px-5 pt-6 space-y-5">
        <div className="flex justify-between items-center">
          <div><p className="text-[11px] text-neutral-400 font-bold">InOut</p><h1 className="text-xl font-extrabold tracking-tight capitalize">Hi, {userName}</h1></div>
          <div className="flex items-center gap-2">
            <button onClick={togglePinLock} className={`p-2.5 rounded-full border ${cardBg}`} title="App PIN Lock">{appPin ? <Lock size={16} className="text-emerald-500" /> : <Unlock size={16} />}</button>
            <button onClick={() => setDarkMode(!darkMode)} className={`p-2.5 rounded-full border ${cardBg}`}>{darkMode ? <Sun size={16} /> : <Moon size={16} />}</button>
            <button onClick={() => { setNewUsername((user.user_metadata?.username as string) || user.email?.split("@")[0] || ""); setSettingsMsg(""); setDeleteConfirmText(""); setTab("settings" as TabType); }} className={`p-2.5 rounded-full border ${cardBg}`} title="Settings"><Settings size={16} /></button>
            <button onClick={() => supabase.auth.signOut()} className={`p-2.5 rounded-full border ${cardBg}`}><LogOut size={16} /></button>
          </div>
        </div>

        {(tab as string) === "goal_detail" && selectedGoal && (() => {
          const liveGoal = goals.find((x) => x.id === selectedGoal.id) || selectedGoal;
          const saved = Number(liveGoal.saved_amount) || 0;
          const target = Number(liveGoal.target_amount) || 1;
          const pct = Math.min(Math.round((saved / target) * 100), 100);
          const rem = Math.max(target - saved, 0);
          const depVal = depositMap[liveGoal.id] || "";
          const goalTxs = transactions.filter((t) => t.note?.toLowerCase().includes(liveGoal.title.toLowerCase()));
          const months6 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
          const avgMonth = Math.round(saved / 6);
          const bars = [38, 28, 20, 26, 48, Math.max(pct, 18)];
          return (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <button onClick={() => { setSelectedGoal(null); setTab("dashboard"); }} className={`p-2.5 rounded-full border ${cardBg}`}><ChevronLeft size={18} /></button>
                <span className="font-bold text-sm">{tr("Goals Detail", "Detail Target")}</span>
                <button onClick={async () => { await deleteGoal(liveGoal.id); setSelectedGoal(null); setTab("dashboard"); }} className={`p-2.5 rounded-full border text-rose-500 ${cardBg}`}><Trash2 size={16} /></button>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">{getGoalIcon(liveGoal.category, liveGoal.subcategory, 22)}</div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 text-xs font-extrabold">↑ +{pct}%</span>
                    <p className="text-[10px] text-neutral-400 mt-1">{tr("Progress to target", "Progres menuju target")}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-emerald-600">{liveGoal.category || "Savings"} • {liveGoal.subcategory || "General"}</p><h2 className="text-2xl font-extrabold tracking-tight">{liveGoal.title}</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">{tr("Keep saving to reach your target goal", "Terus menabung untuk mencapai target Anda")}</p>
                </div>
                <div className="flex justify-between items-baseline pt-1">
                  <span className="text-lg font-extrabold">Rp {saved.toLocaleString("id-ID")}</span>
                  <span className="text-xs text-neutral-400">Rp {target.toLocaleString("id-ID")}</span>
                </div>
                <div className="w-full h-2.5 bg-neutral-500/15 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-400">Rp {rem.toLocaleString("id-ID")} to go</span>
                  <span className="font-extrabold">{pct}%</span>
                </div>
              </div>

              <div className={`p-5 rounded-[28px] border space-y-4 ${cardBg}`}>
                <div>
                  <h3 className="font-bold text-sm">{tr("Saving Analytics", "Analitik Tabungan")}</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">Average per month <span className="font-extrabold text-neutral-800 dark:text-white">Rp {avgMonth.toLocaleString("id-ID")}</span></p>
                </div>
                <div className="grid grid-cols-6 gap-3 items-end h-28 pt-2">
                  {months6.map((m, i) => (
                    <div key={m} className="flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full max-w-[26px] bg-[#2C2D30] dark:bg-white rounded-full" style={{ height: `${Math.min(Math.round((bars[i] / 60) * 80), 80)}px` }} />
                      <span className="text-[11px] font-semibold text-neutral-400">{m}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-sm">{tr("Transactions", "Transaksi")}</h3>
                <div className={`p-3.5 rounded-2xl border space-y-2 ${cardBg}`}>
                  <div className="flex gap-2">
                    <select value={depositAccMap[liveGoal.id] || accounts[0]?.name || "Cash"} onChange={(e) => setDepositAccMap({ ...depositAccMap, [liveGoal.id]: e.target.value })} className="px-2.5 py-2 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none">
                      {(accounts.length > 0 ? accounts.map((a) => a.name) : ["Cash"]).map((accName) => (<option key={accName} value={accName}>From {accName}</option>))}
                    </select>
                    <input type="text" inputMode="numeric" placeholder={tr("Amount Rp...", "Nominal Rp...")} value={depVal} onChange={(e) => setDepositMap({ ...depositMap, [liveGoal.id]: formatThousand(e.target.value) })} className="flex-1 px-3 py-2 rounded-xl bg-neutral-500/10 text-xs focus:outline-none min-w-0" />
                  </div>
                  <button type="button" onClick={async () => { const add = parseNumber(depVal); const srcAcc = depositAccMap[liveGoal.id] || accounts[0]?.name || "Cash"; if (add <= 0) return; const srcBal = accountBalances.find((a) => a.name.toLowerCase() === srcAcc.toLowerCase())?.currentBalance ?? 0; if (netBalance <= 0 || srcBal <= 0 || add > srcBal) { alert(`Saldo ${srcAcc} tidak mencukupi (Tersedia: Rp ${srcBal.toLocaleString("id-ID")}).`); return; } const { error } = await supabase.rpc("allocate_goal_atomic", { p_goal_id: liveGoal.id, p_account_name: srcAcc, p_amount: add, p_mode: "save" }); if (error) { alert(error.message); return; } setDepositMap({ ...depositMap, [liveGoal.id]: "" }); await loadAll(); }} className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Transfer from Account to Goal", "Transfer dari Akun ke Target")}</button>
                </div>
                {goalTxs.map((t) => (
                  <div key={t.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardBg}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold text-xs">↑</div>
                      <div><p className="font-bold text-sm">{tr("Goal top up", "Isi saldo target")}</p><p className="text-[11px] text-neutral-400">{liveGoal.title}</p></div>
                    </div>
                    <p className="font-extrabold text-sm text-emerald-500">+Rp {Number(t.amount).toLocaleString("id-ID")}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

                {(tab as string) === "settings" && (
          <div className="space-y-4 pb-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setTab("dashboard")} className={`p-2.5 rounded-full border ${cardBg}`}>
                  <ChevronLeft size={18} />
                </button>
                <div>
                  <p className="text-[11px] font-semibold text-neutral-400">{lang === "id" ? "Preferensi & Keamanan" : "Preferences & Security"}</p>
                  <h2 className="font-bold text-lg">{lang === "id" ? "Pengaturan" : "Settings"}</h2>
                </div>
              </div>
            </div>

            {/* Language Selector Card */}
            <div className={`p-4 rounded-[26px] border space-y-3 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe size={16} className="text-emerald-600" />
                  <h3 className="font-bold text-sm">{tr("App Language", "Bahasa Aplikasi")}</h3>
                </div>
                <span className="text-[11px] font-bold text-emerald-600">
                  {lang === "id" ? "Bahasa Indonesia ✓" : "English (US) ✓"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => changeLang("en")}
                  className={`cursor-pointer py-3 px-3.5 rounded-2xl text-xs font-bold border flex items-center justify-between transition ${
                    lang === "en"
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-neutral-500/5 border-neutral-500/15 opacity-75 hover:opacity-100"
                  }`}
                >
                  <span>English (US)</span>
                  {lang === "en" && <Check size={15} strokeWidth={3} />}
                </button>
                <button
                  type="button"
                  onClick={() => changeLang("id")}
                  className={`cursor-pointer py-3 px-3.5 rounded-2xl text-xs font-bold border flex items-center justify-between transition ${
                    lang === "id"
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                      : "bg-neutral-500/5 border-neutral-500/15 opacity-75 hover:opacity-100"
                  }`}
                >
                  <span>Bahasa Indonesia</span>
                  {lang === "id" && <Check size={15} strokeWidth={3} />}
                </button>
              </div>
            </div>

            {settingsMsg && (
              <p className="text-xs font-semibold px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600">
                {settingsMsg}
              </p>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-2.5 border-b border-neutral-500/10 pb-4">
              <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">{tr("Profile & Security", "Profil & Keamanan")}</p>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400">{tr("Username", "Nama Pengguna")}</label>
                <input type="text" placeholder={tr("Your display name", "Nama tampilan Anda")} value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400">{tr("New Password (Optional)", "Kata Sandi Baru (Opsional)")}</label>
                <input type="password" placeholder={tr("Min 6 characters", "Minimal 6 karakter")} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs focus:outline-none" />
              </div>
              <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-2xl text-xs font-bold">{tr("Save Profile", "Simpan Profil")}</button>
            </form>

            <div className="space-y-2 border-b border-neutral-500/10 pb-4">
              <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">{tr("Biometric & Data Backup", "Biometrik & Cadangan Data")}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={registerFingerprint} className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 ${cardBg}`}>
                  <Fingerprint size={15} className="text-emerald-500" /> {biometricId ? "Fingerprint Active" : "Setup Fingerprint"}
                </button>
                <button type="button" onClick={exportTransactionsCSV} className={`py-2.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 ${cardBg}`}>
                  <Download size={15} /> Export CSV
                </button>
              </div>
              {offlineCount > 0 && (
                <p className="text-[11px] text-amber-500 font-semibold">{offlineCount} offline transaction(s) waiting to sync.</p>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">{tr("Danger Zone", "Zona Berbahaya")}</p>
              <p className="text-[11px] text-neutral-400">{tr("Deleting your account permanently removes all transactions, accounts, budgets, and goals.", "Menghapus akun akan menghapus permanen semua transaksi, akun, anggaran, dan target.")}</p>
              <div className="flex gap-2">
                <input type="text" placeholder={tr("Type DELETE", "Ketik DELETE")} value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} className="flex-1 px-3.5 py-2 rounded-xl bg-rose-500/10 text-xs font-bold text-rose-500 focus:outline-none" />
                <button type="button" onClick={handleDeleteUserAccount} className="bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-bold shrink-0">{tr("Delete Account", "Hapus Akun")}</button>
              </div>
            </div>

          </div>
        )}

        {tab === "dashboard" && (
          <div className="space-y-5">
            <div onClick={() => setShowAccountsModal(true)} className="bg-[#1D1E20] text-white p-5 rounded-[26px] shadow-lg space-y-3.5 cursor-pointer active:scale-[0.99] transition">
              {/* Baris Atas: Label Saldo Bersih + Tombol Hide Balance & Akun */}
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                    <span>{activeAcc ? `${activeAcc.name} ${tr("Balance", "Saldo")}` : tr("NET BALANCE (LIQUID ASSETS)", "SALDO BERSIH (ASET LANCAR)")}</span>
                  </div>
                  <div className="flex items-center gap-2.5 mt-1.5">
                    <h2 className="text-2xl font-bold tracking-tight whitespace-nowrap">
                      {hideBalance ? "Rp ••••••••" : `Rp ${displayedBalance.toLocaleString("id-ID")}`}
                    </h2>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setHideBalance(!hideBalance); }}
                      className="p-1.5 rounded-full bg-white/10 text-neutral-300 hover:text-white transition shrink-0"
                      title={hideBalance ? "Show Balance" : "Hide Balance"}
                    >
                      {hideBalance ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    {activeAcc
                      ? tr("Tap card to switch account", "Ketuk kartu untuk ganti akun")
                      : `${tr("Available across", "Tersedia di")} ${accounts.length} ${tr("accounts", "akun")}`}
                  </p>
                </div>

                <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => { const next = !showAddAcc; setShowAddAcc(next); setShowTransfer(false); if (next) { setAccType("Cash"); setAccName("Cash"); setAccInit(""); setAccCustomMode(false); } }}
                    className="text-white text-[11px] font-bold flex items-center gap-1 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-full transition"
                  >
                    <Plus size={12} /> {tr("Account", "Akun")}
                  </button>
                </div>
              </div>

              {/* 4 Tombol Aksi Cepat: Keluar, Masuk, Transfer, Hutang */}
              <div onClick={(e) => e.stopPropagation()} className="grid grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => { setEditType("expense"); setShowAddTx(true); }}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full bg-white text-[#1D1E20] flex items-center justify-center shadow-md group-active:scale-95 transition">
                    <ArrowUpRight size={20} strokeWidth={2.5} />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-200">{tr("Expense", "Keluar")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setEditType("income"); setShowAddTx(true); }}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center group-hover:bg-white/20 group-active:scale-95 transition">
                    <ArrowDownLeft size={20} strokeWidth={2.5} />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-200">{tr("Income", "Masuk")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setTfFrom(accounts[0]?.name || ""); setTfTo(accounts[1]?.name || ""); setShowTransfer(!showTransfer); setShowAddAcc(false); }}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center group-hover:bg-white/20 group-active:scale-95 transition">
                    <ArrowLeftRight size={19} strokeWidth={2.3} />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-200">{tr("Transfer", "Transfer")}</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setShowAddDebt(true); setTab("goals"); }}
                  className="flex flex-col items-center gap-2 group"
                >
                  <div className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center group-hover:bg-white/20 group-active:scale-95 transition">
                    <FileText size={19} strokeWidth={2.3} />
                  </div>
                  <span className="text-[11px] font-medium text-neutral-200">{tr("Debt", "Hutang")}</span>
                </button>
              </div>

              {/* 2 Sub-Card Ringkasan Total Pemasukan & Total Pengeluaran */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="bg-white/10 rounded-2xl px-3 py-2.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-300">
                    <ArrowDownLeft size={13} className="text-emerald-400" />
                    <span>{tr("Total Income", "Total Pemasukan")}</span>
                  </div>
                  <p className="text-xs font-bold text-white truncate">
                    {hideBalance ? "Rp •••••••" : `Rp ${totalIncome.toLocaleString("id-ID")}`}
                  </p>
                </div>

                <div className="bg-white/10 rounded-2xl px-3 py-2.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-300">
                    <ArrowUpRight size={13} className="text-rose-400" />
                    <span>{tr("Total Expense", "Total Pengeluaran")}</span>
                  </div>
                  <p className="text-xs font-bold text-white truncate">
                    {hideBalance ? "Rp •••••••" : `Rp ${totalExpense.toLocaleString("id-ID")}`}
                  </p>
                </div>
              </div>
            </div>

            {/* Card Komposisi Pengeluaran & Insight InOut (Bulan Ini) */}
            {(() => {
              const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
              const curMonth = nowWib.toISOString().slice(0, 7);
              const monthExpenses = transactions.filter((t) => {
                if (t.type !== "expense" || !t.created_at) return false;
                const m = new Date(new Date(t.created_at).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
                return m === curMonth;
              });
              const totalMonthExp = monthExpenses.reduce((a, b) => a + Number(b.amount), 0);
              const byCat: Record<string, number> = {};
              monthExpenses.forEach((t) => {
                const c = t.category || "Others";
                byCat[c] = (byCat[c] || 0) + Number(t.amount);
              });
              const sortedCats = Object.entries(byCat)
                .map(([name, amount]) => ({
                  name,
                  amount,
                  pct: totalMonthExp > 0 ? Math.round((amount / totalMonthExp) * 100) : 0,
                }))
                .sort((a, b) => b.amount - a.amount);

              const top4 = sortedCats.slice(0, 4);
              const barColors = ["#737373", "#10b981", "#f59e0b", "#ef4444"];
              const topCat = sortedCats[0];

              return (
                <div className="space-y-3">
                  {/* Komposisi Pengeluaran Card */}
                  <div className={`p-3.5 rounded-[22px] border space-y-2.5 shadow-sm ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-neutral-500/10 flex items-center justify-center text-neutral-500">
                          <BarChart3 size={13} />
                        </div>
                        <h3 className="font-bold text-xs">{tr("Expense Composition", "Komposisi Pengeluaran")}</h3>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-neutral-500/10 text-neutral-500">
                        {hideBalance ? "Rp ••••••" : `Rp ${totalMonthExp.toLocaleString("id-ID")}`} {tr("this mo", "bln ini")}
                      </span>
                    </div>

                    {/* Stacked Horizontal Bar */}
                    <div className="w-full h-2.5 rounded-full bg-neutral-500/10 overflow-hidden flex gap-0.5">
                      {totalMonthExp === 0 ? (
                        <div className="w-full h-full bg-neutral-500/10" />
                      ) : (
                        top4.map((c, idx) => (
                          <div
                            key={c.name}
                            style={{ width: `${Math.max(c.pct, 2)}%`, backgroundColor: barColors[idx % barColors.length] }}
                            className="h-full transition-all"
                          />
                        ))
                      )}
                    </div>

                    {/* 2x2 Category Legend */}
                    {sortedCats.length === 0 ? (
                      <p className="text-[11px] text-neutral-400">{tr("No expenses recorded this month.", "Belum ada pengeluaran bulan ini.")}</p>
                    ) : (
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-0.5">
                        {top4.map((c, idx) => (
                          <div
                            key={c.name}
                            onClick={() => { setSelectedBreakdownCat(c.name); setTab("cat_detail" as TabType); }}
                            className="flex items-center gap-1.5 text-[11px] cursor-pointer hover:opacity-80 truncate"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: barColors[idx % barColors.length] }}
                            />
                            <span className="truncate font-medium opacity-80">{c.name}</span>
                            <span className="font-bold">{c.pct}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Insight InOut Card */}
                  <div className={`p-3.5 rounded-[22px] border flex items-start gap-2.5 ${darkMode ? "bg-emerald-950/30 border-emerald-800/40" : "bg-emerald-50/80 border-emerald-200/70"}`}>
                    <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                      <TrendingUp size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          INSIGHT INOUT
                        </span>
                        <span className="text-[10px] font-semibold text-neutral-400">
                          {tr("This month", "Bulan ini")}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium mt-0.5 leading-snug">
                        {topCat ? (
                          <>
                            {tr("Biggest expense this month:", "Pengeluaran terbesar bulan ini:")}{" "}
                            <span className="font-extrabold">{topCat.name}</span>,{" "}
                            <span className="font-extrabold">
                              {hideBalance ? "Rp •••••••" : `Rp ${topCat.amount.toLocaleString("id-ID")}`}
                            </span>{" "}
                            ({topCat.pct}% {tr("of total", "dari total")}).
                          </>
                        ) : (
                          tr("Start logging transactions to see your monthly spending insight.", "Mulai catat transaksi untuk melihat insight pengeluaran bulan ini.")
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            

            

            <div className={`p-4 rounded-[28px] border space-y-3 ${cardBg}`}>
              <div className="flex justify-between items-center gap-2">
                <h3 className="font-extrabold text-sm">{tr("Cashflow Health", "Kesehatan Arus Kas")}</h3>
                <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 ${healthStatus.badge}`}>
                  {healthStatus.label}
                </span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: darkMode ? "#262626" : "#E5E7EB" }}>
                <div className={`h-full rounded-full transition-all ${healthStatus.bar}`} style={{ width: `${healthStatus.width}%` }} />
              </div>
              <p className={`text-[11px] font-medium px-3 py-2 rounded-xl leading-relaxed ${darkMode ? "bg-white/5 text-neutral-300" : "bg-neutral-100 text-neutral-600"}`}>
                {healthStatus.desc}
              </p>
            </div>

            <div className={`p-5 rounded-[28px] border space-y-4 ${cardBg}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-extrabold text-sm">{tr("7-Day Spending", "Pengeluaran 7 Hari")}</h3>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Highest: {total7Days > 0 ? highest7Day.fullDay : "-"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-sm">
                    {hideBalance ? "Rp ••••••" : `Rp ${total7Days.toLocaleString("id-ID")}`}
                  </p>
                  <button type="button" onClick={() => setTab("analytics")} className="text-[11px] font-bold text-emerald-600 mt-0.5">
                    Detail &gt;
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                {last7Days.map((d) => (
                  <div key={d.key} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div
                      className={`w-4 rounded-full transition-all ${d.isToday ? "bg-rose-500" : "bg-rose-500/20"}`}
                      style={{ height: `${d.sum > 0 ? Math.max(Math.round((d.sum / max7Days) * 56), 16) : 14}px` }}
                    />
                    <span className={`text-[11px] font-bold ${d.isToday ? "text-rose-500" : "text-neutral-400"}`}>
                      {d.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">{tr("Your goals", "Target Anda")}</h3>
                <button onClick={() => setTab("goals")} className="text-xs text-neutral-400 font-semibold">{tr("View all >", "Lihat semua >")}</button>
              </div>
              {goals.length === 0 && (
                <div onClick={() => setTab("goals")} className={`p-4 rounded-3xl border text-center cursor-pointer ${cardBg}`}>
                  <p className="text-xs text-neutral-400">{tr("No goals yet. Tap to create your first goal +", "Belum ada target. Ketuk untuk membuat target pertama +")}</p>
                </div>
              )}
              {goals.slice(0, 2).map((g, idx) => {
                const saved = Number(g.saved_amount) || 0;
                const target = Number(g.target_amount) || 1;
                const pct = Math.min(Math.round((saved / target) * 100), 100);
                const rem = Math.max(target - saved, 0);
                const isSecond = idx % 2 === 1;
                return (
                  <div key={g.id} onClick={() => { setSelectedGoal(g); setTab("goal_detail" as TabType); }} className={`p-4 rounded-[28px] border space-y-3 cursor-pointer ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isSecond ? "bg-emerald-500/15 text-amber-500" : "bg-emerald-500/15 text-emerald-500"}`}>
                          {getGoalIcon(g.category, g.subcategory, 18)}
                        </div>
                        <div><p className="font-bold text-sm">{g.title}</p><p className="text-[10px] text-neutral-400 font-semibold">{g.category || "Savings"} • {g.subcategory || "General"}</p></div>
                      </div>
                      <span className="text-neutral-400 text-xs font-bold">&gt;</span>
                    </div>
                    <div className={`p-3.5 rounded-2xl space-y-2 ${darkMode ? "bg-neutral-800/70" : "bg-[#F6F7F9]"}`}>
                      <div className="flex justify-between items-baseline text-xs">
                        <span className="font-extrabold">Rp {saved.toLocaleString("id-ID")}</span>
                        <span className="text-neutral-400 text-[11px]">Rp {target.toLocaleString("id-ID")}</span>
                      </div>
                      <div className="w-full h-2 bg-neutral-500/15 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${isSecond ? "bg-emerald-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-neutral-400">Rp {rem.toLocaleString("id-ID")} to go</span>
                        <span className="font-extrabold">{pct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between items-center"><h3 className="font-bold text-sm">{tr("Recent Activity", "Aktivitas Terbaru")}</h3><button onClick={() => setTab("history")} className="text-xs text-neutral-400 font-semibold">{tr("See All", "Lihat Semua")}</button></div>
              {transactions.slice(0, 4).map((t) => (
                <div key={t.id} onClick={() => setDetailTx(t)} className={`p-3.5 rounded-2xl border flex justify-between items-center cursor-pointer active:scale-[0.99] transition ${cardBg}`}>
                  <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-2xl bg-neutral-500/10 flex items-center justify-center shrink-0">{getCategoryIcon(t.category)}</div><div><p className="font-bold text-sm">{t.note}</p><p className="text-[11px] text-neutral-400">{t.category} • {t.account || "Cash"}</p></div></div>
                  <p className={`font-extrabold text-sm ${t.type === "income" ? "text-emerald-500" : ""}`}>{t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}</p>
                </div>
              ))}
            </div>
          </div>
        )}

                {(tab as string) === "wallet" && (() => {
          const totalLiquid = accountBalances.reduce((a, b) => a + Number(b.currentBalance || 0), 0);
          const totalSavedGoals = goals.reduce((a, b) => a + Number(b.saved_amount || 0), 0);
          const totalNetWorth = totalLiquid + totalSavedGoals;

          const cardGradients = [
            "from-[#1D1E20] to-[#2E3033] text-white",
            "from-emerald-700 to-emerald-900 text-white",
            "from-sky-700 to-blue-900 text-white",
            "from-amber-600 to-orange-800 text-white",
            "from-purple-700 to-indigo-900 text-white",
          ];

          const safeIdx = accountBalances.length > 0 ? ((walletCardIdx % accountBalances.length) + accountBalances.length) % accountBalances.length : 0;
          const allIndexed = accountBalances.map((acc, origIdx) => ({ acc, origIdx }));
          const orderedCards =
            allIndexed.length > 1
              ? [...allIndexed.slice(safeIdx + 1), ...allIndexed.slice(0, safeIdx + 1)]
              : allIndexed;

          return (
            <div className="space-y-5 pb-6">
              {/* Kartu Total Kekayaan Bersih */}
              <div className="bg-[#1D1E20] text-white p-5 rounded-[26px] shadow-lg space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    {tr("TOTAL NET WORTH", "TOTAL KEKAYAAN BERSIH")}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHideBalance(!hideBalance)}
                    className="p-1.5 rounded-full bg-white/10 text-neutral-300 hover:text-white transition"
                  >
                    {hideBalance ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>

                <h2 className="text-2xl font-bold tracking-tight whitespace-nowrap">
                  {hideBalance ? "Rp ••••••••" : `Rp ${totalNetWorth.toLocaleString("id-ID")}`}
                </h2>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/10">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                      {tr("LIQUID ASSETS", "ASET LANCAR")}
                    </p>
                    <p className="text-xs font-bold text-white mt-0.5 truncate">
                      {hideBalance ? "Rp •••••••" : `Rp ${totalLiquid.toLocaleString("id-ID")}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                      {tr("SAVINGS GOALS", "TABUNGAN TARGET")}
                    </p>
                    <p className="text-xs font-bold text-emerald-400 mt-0.5 truncate">
                      {hideBalance ? "Rp •••••••" : `Rp ${totalSavedGoals.toLocaleString("id-ID")}`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Header Aset Lancar / Stacked Cards */}
              <div className="space-y-2.5">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-base">{tr("Liquid Accounts", "Aset Lancar")}</h3>
                    <span className="text-sm font-extrabold tracking-tight">
                      {hideBalance ? "Rp ••••••" : `Rp ${totalLiquid.toLocaleString("id-ID")}`}
                    </span>
                  </div>
                  <div className="flex justify-end items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAccountsModal(true)}
                      className={`px-3 py-1 rounded-full border text-[11px] font-bold ${cardBg}`}
                    >
                      {tr("Manage", "Kelola")}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setAccType("Cash"); setAccName("Cash"); setAccInit(""); setAccCustomMode(false); setShowAddAcc(true); }}
                      className="bg-[#1D1E20] text-white px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1"
                    >
                      <Plus size={12} /> {tr("Add", "Tambah")}
                    </button>
                  </div>
                </div>

                {accountBalances.length === 0 ? (
                  <div className={`p-5 rounded-3xl border text-center text-xs text-neutral-400 ${cardBg}`}>
                    {tr("No accounts yet. Tap + Add to create one.", "Belum ada akun. Ketuk + Tambah untuk membuat.")}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Tumpukan Kartu Akun Interaktif (60fps GPU Swipe & Fixed Container Height) */}
                    {(() => {
                      const totalCards = accountBalances.length;
                      const visibleBack = Math.min(Math.max(totalCards - 1, 0), 3);
                      const stackHeight = 188 + visibleBack * 34;

                      return (
                        <div
                          onTouchStart={(e) => {
                            setTouchStartX(e.touches[0].clientX);
                            setDragOffsetX(0);
                          }}
                          onTouchMove={(e) => {
                            if (touchStartX === null || totalCards <= 1) return;
                            const delta = e.touches[0].clientX - touchStartX;
                            setDragOffsetX(Math.max(-140, Math.min(140, delta)));
                          }}
                          onTouchEnd={() => {
                            if (touchStartX !== null && totalCards > 1) {
                              if (dragOffsetX < -42) {
                                setWalletCardIdx((safeIdx + 1) % totalCards);
                              } else if (dragOffsetX > 42) {
                                setWalletCardIdx((safeIdx - 1 + totalCards) % totalCards);
                              }
                            }
                            setTouchStartX(null);
                            setDragOffsetX(0);
                          }}
                          style={{ height: `${stackHeight}px` }}
                          className="relative w-full select-none touch-pan-y overflow-visible"
                        >
                          {accountBalances.map((acc, origIdx) => {
                            const depthFromFront = (origIdx - safeIdx + totalCards) % totalCards;
                            const isFront = depthFromFront === 0;
                            const isVisible = depthFromFront <= visibleBack;
                            const clampedDepth = Math.min(depthFromFront, visibleBack);
                            const yOffset = (visibleBack - clampedDepth) * 34;
                            const scale = isFront ? 1 : Math.max(0.91, 1 - clampedDepth * 0.03);
                            const zIndex = totalCards - depthFromFront;

                            const nAcc = acc.name.toLowerCase();
                            const grad =
                              nAcc.includes("mandiri") || nAcc.includes("livin")
                                ? "from-[#FDB813] via-[#F59E0B] to-[#D97706] text-[#1D1E20]"
                                : nAcc.includes("shopee")
                                ? "from-[#EE4D2D] to-[#C83214] text-white"
                                : nAcc.includes("bca")
                                ? "from-[#00529C] to-[#003366] text-white"
                                : nAcc.includes("bri")
                                ? "from-[#00529C] via-[#003B75] to-[#E65100] text-white"
                                : nAcc.includes("ovo")
                                ? "from-[#4C3494] to-[#2B1963] text-white"
                                : nAcc.includes("dana")
                                ? "from-[#118EEA] to-[#0B67B2] text-white"
                                : nAcc.includes("gopay")
                                ? "from-[#00AED6] to-[#007B9A] text-white"
                                : acc.type === "Cash" || nAcc === "cash" || nAcc === "tunai"
                                ? "from-emerald-600 to-emerald-800 text-white"
                                : cardGradients[origIdx % cardGradients.length];

                            const activeX = isFront ? dragOffsetX : 0;
                            const activeRot = isFront ? dragOffsetX * 0.035 : 0;

                            return (
                              <div
                                key={acc.id}
                                onClick={() => {
                                  if (Math.abs(dragOffsetX) < 8) setWalletCardIdx(origIdx);
                                }}
                                style={{
                                  zIndex,
                                  opacity: isVisible ? 1 : 0,
                                  pointerEvents: isVisible ? "auto" : "none",
                                  transform: `translate3d(${activeX}px, ${yOffset}px, 0) rotate(${activeRot}deg) scale(${scale})`,
                                  transition:
                                    isFront && dragOffsetX !== 0
                                      ? "none"
                                      : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease",
                                  willChange: "transform",
                                }}
                                className={`absolute left-0 right-0 top-0 overflow-hidden h-[188px] flex flex-col justify-between bg-gradient-to-br ${grad} px-5 py-4 rounded-[24px] shadow-[0_12px_28px_-6px_rgba(0,0,0,0.3)] border border-white/15 cursor-pointer`}
                              >
                                {/* Dekorasi Lingkaran Lembut */}
                                <div className="pointer-events-none absolute -right-10 -bottom-12 w-44 h-44 rounded-full bg-white/10" />
                                <div className="pointer-events-none absolute left-10 top-6 w-36 h-36 rounded-full bg-black/10" />

                                {/* Baris Atas: Strip Tipis untuk Kartu Belakang, Logo + Nama + Contactless untuk Kartu Depan */}
                                {isFront ? (
                                  <div className="relative z-10 flex justify-between items-center pt-0.5">
                                    <div className="flex items-center gap-3">
                                      {getAccountBrandBadge(acc.name, acc.type)}
                                      <span className="font-extrabold text-sm tracking-wide uppercase">{acc.name}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 opacity-85">
                                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                                        <path d="M8.5 14.5a5 5 0 0 1 0-5" />
                                        <path d="M11.5 17a8.5 8.5 0 0 1 0-10" />
                                        <path d="M14.5 19.5a12 12 0 0 1 0-15" />
                                      </svg>
                                      <span className="text-[11px] font-bold uppercase tracking-wider">
                                        {acc.type === "Cash" ? tr("CASH", "TUNAI") : tr("ACCOUNT", "REKENING")}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="relative z-10 flex justify-between items-center -mt-1">
                                    <span className="font-extrabold text-[11px] tracking-wide uppercase opacity-95">{acc.name}</span>
                                    <span className="text-[11px] font-bold opacity-95">
                                      {hideBalance ? "Rp ••••••" : `Rp ${Number(acc.currentBalance || 0).toLocaleString("id-ID")}`}
                                    </span>
                                  </div>
                                )}

                                {/* Bagian Bawah Kartu Depan: Label SALDO + Nominal Besar */}
                                <div className="relative z-10 mt-auto pt-8">
                                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                                    {tr("BALANCE", "SALDO")}
                                  </p>
                                  <p className="text-2xl font-extrabold tracking-tight mt-0.5 whitespace-nowrap">
                                    {hideBalance ? "Rp •••••••" : `Rp ${Number(acc.currentBalance || 0).toLocaleString("id-ID")}`}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}

                    {/* Indikator garis geser & petunjuk */}
                    <div className="flex flex-col items-center gap-1.5 pt-1.5">
                      <div className="flex items-center gap-1.5">
                        {accountBalances.map((a, idx) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => setWalletCardIdx(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              safeIdx === idx ? "w-5 bg-[#1D1E20] dark:bg-white" : "w-1.5 bg-neutral-400/40"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] text-neutral-400">
                        {tr("Swipe card to switch account", "Geser kartu untuk berganti akun")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Ringkasan Target Tabungan di Dompet */}
              <div className={`p-4 rounded-[24px] border space-y-2.5 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-xs">{tr("Allocated Savings Goals", "Alokasi Target Tabungan")}</h3>
                  <button type="button" onClick={() => setTab("goals")} className="text-[11px] font-bold text-emerald-600">
                    {tr("View Goals >", "Lihat Target >")}
                  </button>
                </div>
                {goals.length === 0 ? (
                  <p className="text-[11px] text-neutral-400">{tr("No active savings goals.", "Belum ada target tabungan aktif.")}</p>
                ) : (
                  <div className="space-y-2">
                    {goals.slice(0, 3).map((g) => {
                      const pct = g.target_amount > 0 ? Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100)) : 0;
                      return (
                        <div key={g.id} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="truncate pr-2">{g.title}</span>
                            <span className="text-emerald-600 shrink-0">
                              {hideBalance ? "Rp ••••••" : `Rp ${Number(g.saved_amount).toLocaleString("id-ID")}`} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-neutral-500/10 overflow-hidden">
                            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {tab === "history" && (
          <div className="space-y-3">
            <h2 className="font-extrabold text-base">Transactions ({filteredTx.length})</h2>
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-full border ${cardBg}`}><Search size={14} className="text-neutral-400" /><input type="text" placeholder={tr("Search note, category, account...", "Cari catatan, kategori, akun...")} value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent text-xs w-full focus:outline-none" /></div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`px-3.5 py-2.5 rounded-full border text-xs font-bold ${cardBg}`}><option value="all">{tr("All", "Semua")}</option><option value="income">{tr("Income", "Pemasukan")}</option><option value="expense">{tr("Expense", "Pengeluaran")}</option><option value="transfer">{tr("Transfers", "Transfer")}</option></select>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[{ id: "all", label: "All Time" }, { id: "today", label: "Today" }, { id: "week", label: "Last 7 Days" }, { id: "this_month", label: "This Month" }, { id: "last_month", label: "Last Month" }].map((p) => (
                <button key={p.id} onClick={() => setDateFilter(p.id as typeof dateFilter)} className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border ${dateFilter === p.id ? "bg-[#1D1E20] text-white" : cardBg}`}>{p.label}</button>
              ))}
            </div>
            {filteredTx.length === 0 && <p className="text-xs text-neutral-400 text-center py-6">{tr("No transactions in this period.", "Belum ada transaksi di periode ini.")}</p>}
            {filteredTx.map((t) => (
              <div key={t.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardBg}`}>
                <div onClick={() => setDetailTx(t)} className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"><div className="w-10 h-10 rounded-2xl bg-neutral-500/10 flex items-center justify-center shrink-0">{getCategoryIcon(t.category)}</div><div className="truncate"><p className="font-bold text-sm truncate">{t.note}</p><p className="text-[11px] text-neutral-400">{t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-GB")}</p></div></div>
                <div className="flex items-center gap-2 shrink-0">
                  <p className={`font-extrabold text-sm ${t.category === "Internal Transfer" ? "text-neutral-400" : t.type === "income" ? "text-emerald-500" : ""}`}>{t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}</p>
                  <button onClick={() => startEditTx(t)} className="text-neutral-400 hover:text-neutral-900 p-1"><Pencil size={14} /></button>
                  <button onClick={() => deleteTx(t.id)} className={`p-1 rounded-lg text-[10px] font-bold transition ${confirmDelId === t.id ? "bg-rose-500 text-white px-2" : "text-neutral-300 hover:text-rose-500"}`}>{confirmDelId === t.id ? "Confirm?" : <Trash2 size={14} />}</button>
                </div>
              </div>
            ))}
            {hasMoreTx && (
              <button type="button" onClick={() => { const next = txLimit + 30; setTxLimit(next); void loadAll(next); }} className={`w-full py-3 rounded-2xl border text-xs font-bold ${cardBg}`}>
                Load More Transactions
              </button>
            )}
          </div>
        )}

        {tab === "goals" && (
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-extrabold text-base">{tr("Goals", "Target")}</h2>
                <p className="text-[11px] text-neutral-400">{tr("Target savings &amp; allocations", "Target tabungan & alokasi")}</p>
              </div>
              <button onClick={() => setShowAddGoal(!showAddGoal)} className="bg-[#1D1E20] text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Plus size={14} /> Add Goal</button>
            </div>
            {goalError && <p className="text-xs bg-rose-50 text-rose-600 p-3 rounded-2xl">{goalError}</p>}
            
            <div className="space-y-3">
              {goals.map((g) => {
                const pct = Math.min(Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100), 100);
                const depVal = depositMap[g.id] || "";
                return (
                  <div key={g.id} className={`p-4 rounded-3xl border space-y-2.5 ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                          {getGoalIcon(g.category, g.subcategory, 18)}
                        </div>
                        <div>
                          <p className="font-bold text-sm">{g.title}</p>
                          <p className="text-[10px] font-semibold text-emerald-600">{g.category || "Savings"} • {g.subcategory || "General"}</p>
                          <p className="text-[11px] text-neutral-400">Rp {Number(g.saved_amount).toLocaleString("id-ID")} / Rp {Number(g.target_amount).toLocaleString("id-ID")} ({pct}%)</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => { setEditingGoal(g); setEditGTitle(g.title); setEditGTarget(Number(g.target_amount).toLocaleString("id-ID")); }} className="text-neutral-400 hover:text-neutral-900"><Pencil size={14} /></button>
                        <button onClick={() => deleteGoal(g.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-neutral-500/15 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${Number(g.saved_amount) > 0 ? Math.max(pct, 6) : 0}%` }} /></div>
                    <div className="flex gap-1.5 pt-1">
                      <select value={goalActionMap[g.id] || "save"} onChange={(e) => setGoalActionMap({ ...goalActionMap, [g.id]: e.target.value as "save" | "withdraw" })} className="px-2 py-1.5 rounded-xl bg-neutral-500/10 text-[11px] font-bold">
                        <option value="save">{tr("Save", "Simpan")}</option><option value="withdraw">{tr("Withdraw", "Tarik")}</option>
                      </select>
                      <select value={depositAccMap[g.id] || accounts[0]?.name || "Cash"} onChange={(e) => setDepositAccMap({ ...depositAccMap, [g.id]: e.target.value })} className="px-2 py-1.5 rounded-xl bg-neutral-500/10 text-[11px] font-bold">
                        {(accounts.length > 0 ? accounts.map((a) => a.name) : ["Cash"]).map((accName) => (<option key={accName} value={accName}>{accName}</option>))}
                      </select>
                      <input type="text" inputMode="numeric" placeholder={tr("Amount Rp", "Nominal Rp")} value={depVal} onChange={(e) => setDepositMap({ ...depositMap, [g.id]: formatThousand(e.target.value) })} className="flex-1 px-2.5 py-1.5 rounded-xl bg-neutral-500/10 text-xs min-w-0" />
                      <button type="button" onClick={async () => { setGoalError(""); const amt = parseNumber(depVal); const acc = depositAccMap[g.id] || accounts[0]?.name || "Cash"; const mode = goalActionMap[g.id] || "save"; if (amt <= 0) return; if (mode === "save") { const srcBal = accountBalances.find((a) => a.name.toLowerCase() === acc.toLowerCase())?.currentBalance ?? 0; if (netBalance <= 0 || srcBal <= 0 || amt > srcBal) { setGoalError(`Saldo ${acc} tidak mencukupi (Tersedia: Rp ${srcBal.toLocaleString("id-ID")}).`); return; } } const { error } = await supabase.rpc("allocate_goal_atomic", { p_goal_id: g.id, p_account_name: acc, p_amount: amt, p_mode: mode }); if (error) { setGoalError(error.message); return; } setDepositMap({ ...depositMap, [g.id]: "" }); await loadAll(); }} className="bg-[#1D1E20] text-white px-3 py-1.5 rounded-xl text-xs font-bold shrink-0">{tr("Go", "Lanjut")}</button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-neutral-500/10">
              <div>
                <h2 className="font-extrabold text-base">{tr("Monthly Budgets", "Anggaran Bulanan")}</h2>
                <p className="text-[11px] text-neutral-400">{tr("Spending limits by category", "Batas pengeluaran per kategori")}</p>
              </div>
              <button onClick={() => setShowAddBudget(!showAddBudget)} className="bg-[#1D1E20] text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Plus size={14} /> Add Budget</button>
            </div>

            

            <div className="space-y-3">
              {budgets.map((b) => {
                const sub = b.subcategory || "";
                const isAllSub = !sub || sub.toLowerCase().startsWith("all ") || sub.toLowerCase() === "general";
                const used = transactions.filter((t) => {
                  if (t.type !== "expense" || !t.created_at?.startsWith(thisMonthKey)) return false;
                  if (t.category?.toLowerCase() !== b.category.toLowerCase()) return false;
                  if (isAllSub) return true;
                  return (t.subcategory || "").toLowerCase() === sub.toLowerCase() || t.note?.toLowerCase().includes(sub.toLowerCase());
                }).reduce((a, c) => a + Number(c.amount), 0);
                const rawPct = Number(b.limit_amount) > 0 ? Math.round((used / Number(b.limit_amount)) * 100) : 0;
                const barWidth = used > 0 ? Math.min(Math.max(rawPct, 6), 100) : 0;
                const barColor = rawPct >= 100 ? "bg-rose-500" : rawPct >= 70 ? "bg-emerald-500" : "bg-emerald-500";
                const statusText = rawPct >= 100 ? "Over Limit" : rawPct >= 70 ? "Near Limit" : "Safe";
                return (
                  <div key={b.id} className={`p-4 rounded-3xl border space-y-2.5 ${cardBg}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                          {getCategoryIcon(b.category)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-sm">{b.category}</p>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rawPct >= 100 ? "bg-rose-500/15 text-rose-500" : rawPct >= 70 ? "bg-emerald-500/15 text-emerald-600" : "bg-emerald-500/15 text-emerald-600"}`}>{statusText} ({rawPct}%)</span>
                          </div>
                          <p className="text-[10px] font-semibold text-neutral-400">{sub || "All " + b.category}</p>
                        </div>
                      </div>
                      <button onClick={() => deleteBudget(b.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button>
                    </div>
                    <div className="w-full h-2.5 bg-neutral-500/15 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barWidth}%` }} /></div>
                    <p className="text-[11px] text-neutral-400">Rp {used.toLocaleString("id-ID")} / Rp {Number(b.limit_amount).toLocaleString("id-ID")}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-neutral-500/10">
              <div>
                <h2 className="font-extrabold text-base">{tr("Recurring Schedule", "Jadwal Rutin")}</h2>
                <p className="text-[11px] text-neutral-400">{tr("Auto-recorded monthly bills &amp; salary", "Tagihan & gaji bulanan otomatis")}</p>
              </div>
              <button onClick={() => setShowAddRec(!showAddRec)} className="bg-[#1D1E20] text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Plus size={14} /> Add Rule</button>
            </div>

            

            <div className="space-y-2.5">
              {recurringRules.map((r) => (
                <div key={r.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardBg}`}>
                  <div>
                    <p className="font-bold text-xs">{r.note} <span className="text-[10px] text-neutral-400">• Every {r.day_of_month}th</span></p>
                    <p className="text-[11px] text-neutral-400">{r.category} • {r.account}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-extrabold text-xs ${r.type === "income" ? "text-emerald-600" : "text-rose-500"}`}>{r.type === "income" ? "+" : "-"}Rp {Number(r.amount).toLocaleString("id-ID")}</span>
                    <button onClick={() => deleteRecurringRule(r.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-neutral-500/10">
              <div>
                <h2 className="font-extrabold text-base">{tr("Debts &amp; Split Bills", "Hutang & Patungan")}</h2>
                <p className="text-[11px] text-neutral-400">{tr("Track money lent or owed", "Catat uang dipinjamkan atau hutang")}</p>
              </div>
              <button onClick={() => setShowAddDebt(!showAddDebt)} className="bg-[#1D1E20] text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Plus size={14} /> Add</button>
            </div>

            

            <div className="space-y-2.5">
              {debtsList.map((d) => (
                <div key={d.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardBg}`}>
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.kind === "receivable" ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-500"}`}>{d.kind === "receivable" ? "Owed to You" : "You Owe"}</span>
                      <span className={`font-bold text-xs truncate ${d.is_settled ? "line-through opacity-50" : ""}`}>{d.person_name}</span>
                    </div>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">{d.note} • Rp {Number(d.amount).toLocaleString("id-ID")}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!d.is_settled ? (
                      <button type="button" onClick={() => void settleDebtItem(d.id, d.account)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold">{tr("Settle", "Lunasi")}</button>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-600">{tr("Settled ✓", "Lunas ✓")}</span>
                    )}
                    <button onClick={() => deleteDebtItem(d.id)} className="text-neutral-300 hover:text-rose-500 p-1"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(tab as string) === "cat_detail" && selectedBreakdownCat && (() => {
          const catTxs = transactions.filter((t) => t.type === "expense" && isRealFlow(t) && t.category.toLowerCase() === selectedBreakdownCat.toLowerCase());
          const catTotal = catTxs.reduce((a, b) => a + Number(b.amount), 0);
          const shareOfAll = totalExpense > 0 ? Math.round((catTotal / totalExpense) * 100) : 0;
          const subMap: Record<string, number> = {};
          catTxs.forEach((t) => {
            const k = t.subcategory && t.subcategory !== "General" ? t.subcategory : t.note;
            subMap[k] = (subMap[k] || 0) + Number(t.amount);
          });
          const slices = Object.entries(subMap).sort((a, b) => b[1] - a[1]);
          const palette = ["#F43F5E", "#FB7185", "#FDA4AF", "#1D1E20", "#52525B", "#A1A1AA"];
          let cumPct = 0;
          const stops = slices.map(([, val], i) => {
            const p = catTotal > 0 ? (val / catTotal) * 100 : 0;
            const start = cumPct;
            cumPct += p;
            return `${palette[i % palette.length]} ${start.toFixed(1)}% ${cumPct.toFixed(1)}%`;
          });
          const conicBg = stops.length > 0 ? `conic-gradient(${stops.join(", ")})` : "conic-gradient(#E5E7EB 0% 100%)";

          return (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <button onClick={() => { setSelectedBreakdownCat(null); setTab("analytics"); }} className={`p-2.5 rounded-full border ${cardBg}`}><ChevronLeft size={18} /></button>
                <span className="font-bold text-sm">{selectedBreakdownCat} Analytics</span>
                <div className="w-9" />
              </div>

              <div className={`p-5 rounded-[28px] border space-y-5 ${cardBg}`}>
                <div className="flex flex-col items-center justify-center pt-1">
                  <div className="w-44 h-44 rounded-full flex items-center justify-center shadow-inner relative" style={{ background: conicBg }}>
                    <div className={`w-28 h-28 rounded-full flex flex-col items-center justify-center text-center px-2 ${darkMode ? "bg-[#1C1E22]" : "bg-white"}`}>
                      <span className="text-[10px] font-bold text-neutral-400">{shareOfAll}% of Total</span>
                      <span className="text-xs font-extrabold text-rose-500 mt-0.5">Rp {catTotal.toLocaleString("id-ID")}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">{tr("Breakdown Percentage", "Persentase Rincian")}</p>
                  {slices.map(([label, val], idx) => {
                    const p = catTotal > 0 ? Math.round((val / catTotal) * 100) : 0;
                    return (
                      <div key={label} className="flex justify-between items-center text-xs py-1 border-b border-neutral-500/10 last:border-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: palette[idx % palette.length] }} />
                          <span className="font-bold truncate">{label}</span>
                        </div>
                        <span className="font-extrabold shrink-0 ml-2">{p}% • Rp {val.toLocaleString("id-ID")}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-bold text-sm">Transactions ({catTxs.length})</h3>
                {catTxs.map((t) => (
                  <div key={t.id} onClick={() => setDetailTx(t)} className={`p-3.5 rounded-2xl border flex justify-between items-center cursor-pointer ${cardBg}`}>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{t.note}</p>
                      <p className="text-[11px] text-neutral-400">{t.subcategory || t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-GB")}</p>
                    </div>
                    <p className="font-extrabold text-sm text-rose-500 shrink-0">-Rp {Number(t.amount).toLocaleString("id-ID")}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {tab === "analytics" && (() => {
          const getWibMonth = (iso?: string) => {
            if (!iso) return "";
            return new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
          };

          const availableMonths = Array.from(
            new Set([analyticsMonth, ...transactions.map((t) => getWibMonth(t.created_at)).filter(Boolean)])
          ).sort().reverse();

          const monthTx = transactions.filter((t) => getWibMonth(t.created_at) === analyticsMonth);
          const mIncome = monthTx.filter((t) => t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
          const mExpense = monthTx.filter((t) => t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
          const mNet = mIncome - mExpense;
          const savingsRate = mIncome > 0 ? Math.round(((mIncome - mExpense) / mIncome) * 100) : 0;

          const [yr, mo] = analyticsMonth.split("-").map(Number);
          const prevDate = new Date(Date.UTC(yr, mo - 2, 1));
          const prevMonthKey = prevDate.toISOString().slice(0, 7);
          const prevExpense = transactions
            .filter((t) => getWibMonth(t.created_at) === prevMonthKey && t.type === "expense")
            .reduce((a, b) => a + Number(b.amount), 0);
          const diffPct = prevExpense > 0 ? Math.round(((mExpense - prevExpense) / prevExpense) * 100) : 0;

          const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
          const currentWibMonth = nowWib.toISOString().slice(0, 7);
          const daysInMonth = new Date(yr, mo, 0).getDate();
          const elapsedDays = analyticsMonth === currentWibMonth ? Math.max(nowWib.getUTCDate(), 1) : daysInMonth;
          const dailyBurn = Math.round(mExpense / elapsedDays);
          const projectedExpense = analyticsMonth === currentWibMonth ? dailyBurn * daysInMonth : mExpense;

          const catMap: Record<string, number> = {};
          monthTx.filter((t) => t.type === "expense").forEach((t) => {
            const c = t.category || "Others";
            catMap[c] = (catMap[c] || 0) + Number(t.amount);
          });
          const catList = Object.entries(catMap)
            .map(([cat, amount]) => ({ cat, amount, pct: mExpense > 0 ? (amount / mExpense) * 100 : 0 }))
            .sort((a, b) => b.amount - a.amount);

          const palette = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];
          let cumPct = 0;
          const gradientStops = catList.map((c, i) => {
            const start = cumPct;
            cumPct += c.pct;
            return `${palette[i % palette.length]} ${start.toFixed(1)}% ${cumPct.toFixed(1)}%`;
          }).join(", ");
          const donutBg = catList.length > 0 ? `conic-gradient(${gradientStops})` : "#e5e5e5";

          const accMap: Record<string, number> = {};
          monthTx.filter((t) => t.type === "expense").forEach((t) => {
            const a = t.account || "Cash";
            accMap[a] = (accMap[a] || 0) + Number(t.amount);
          });
          const accList = Object.entries(accMap)
            .map(([name, amount]) => ({ name, amount, pct: mExpense > 0 ? Math.round((amount / mExpense) * 100) : 0 }))
            .sort((a, b) => b.amount - a.amount);

          const top5Expenses = [...monthTx]
            .filter((t) => t.type === "expense")
            .sort((a, b) => Number(b.amount) - Number(a.amount))
            .slice(0, 5);

          return (
            <div className="space-y-4">
              {/* Header & Filter Bulan */}
              <div className={`p-4 rounded-[28px] border flex justify-between items-center ${cardBg}`}>
                <div>
                  <p className="text-[11px] font-semibold text-neutral-400">{tr("Financial Report", "Laporan Keuangan")}</p>
                  <h2 className="font-bold text-base">{tr("Analytics", "Analitik")}</h2>
                </div>
                <select
                  value={analyticsMonth}
                  onChange={(e) => setAnalyticsMonth(e.target.value)}
                  className="px-3.5 py-2 rounded-2xl bg-neutral-500/10 text-xs font-bold focus:outline-none"
                >
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {new Date(`${m}-01T00:00:00Z`).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" })}
                    </option>
                  ))}
                </select>
              </div>

              {/* 1. Cashflow Bulanan & Savings Rate */}
              <div className={`p-5 rounded-[28px] border space-y-3.5 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">{tr("Cashflow & Savings Rate", "Arus Kas & Rasio Tabungan")}</h3>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${savingsRate >= 20 ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600"}`}>
                    Savings: {savingsRate}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-3 rounded-2xl bg-emerald-500/10">
                    <p className="text-[10px] font-semibold text-neutral-400">{tr("Income", "Pemasukan")}</p>
                    <p className="font-bold text-emerald-600 mt-0.5">Rp {mIncome.toLocaleString("id-ID")}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-rose-500/10">
                    <p className="text-[10px] font-semibold text-neutral-400">{tr("Expense", "Pengeluaran")}</p>
                    <p className="font-bold text-rose-500 mt-0.5">Rp {mExpense.toLocaleString("id-ID")}</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-neutral-500/10">
                    <p className="text-[10px] font-semibold text-neutral-400">{tr("Net", "Selisih")}</p>
                    <p className={`font-bold mt-0.5 ${mNet >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                      {mNet >= 0 ? "+" : ""}Rp {mNet.toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
                {prevExpense > 0 && (
                  <p className="text-xs text-neutral-400">
                    {lang === "id" ? "vs bulan lalu (" : "vs last month ("}Rp {prevExpense.toLocaleString("id-ID")}):{" "}
                    <span className={`font-bold ${diffPct <= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                      {diffPct <= 0 ? `${lang === "id" ? `lebih hemat ${Math.abs(diffPct)}%` : `${Math.abs(diffPct)}% less`}` : `${lang === "id" ? `lebih boros ${diffPct}%` : `${diffPct}% more`}`}
                    </span>
                  </p>
                )}
              </div>

              {/* 2. Daily Burn Rate & Proyeksi Akhir Bulan */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-[28px] border ${cardBg}`}>
                  <p className="text-[11px] font-semibold text-neutral-400">{tr("Daily Burn Rate", "Rata-rata Harian")}</p>
                  <p className="font-bold text-base mt-1 text-amber-500">Rp {dailyBurn.toLocaleString("id-ID")}</p>
                  <p className="text-[10px] text-neutral-400 mt-0.5">Rata-rata {elapsedDays} hari</p>
                </div>
                <div className={`p-4 rounded-[28px] border ${cardBg}`}>
                  <p className="text-[11px] font-semibold text-neutral-400">{lang === "id" ? "Est. Akhir Bulan" : "Month-End Est."}</p>
                  <p className="font-bold text-base mt-1 text-rose-500">Rp {projectedExpense.toLocaleString("id-ID")}</p>
                  <p className="text-[10px] text-neutral-400 mt-0.5">Proyeksi {daysInMonth} hari</p>
                </div>
              </div>

              {/* 3. Spending Breakdown (Donut Chart + Clickable Categories) */}
              <div className={`p-5 rounded-[28px] border space-y-4 ${cardBg}`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">{tr("Spending Breakdown", "Rincian Pengeluaran")}</h3>
                  <span className="text-[10px] font-semibold text-neutral-400">{lang === "id" ? "Tap kategori untuk detail" : "Tap category for details"}</span>
                </div>
                {catList.length === 0 ? (
                  <p className="text-xs text-neutral-400">{lang === "id" ? "Belum ada pengeluaran pada bulan ini." : "No expenses recorded this month."}</p>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="relative w-32 h-32 rounded-full shrink-0 flex items-center justify-center" style={{ background: donutBg }}>
                      <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center text-center ${darkMode ? "bg-[#1C1D1F]" : "bg-white"}`}>
                        <span className="text-[10px] text-neutral-400">{tr("Total", "Total")}</span>
                        <span className="text-xs font-bold">{catList.length} {lang === "id" ? "Kat." : "Cat."}</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-2">
                      {catList.map(({ cat, amount, pct }, idx) => (
                        <div
                          key={cat}
                          onClick={() => { setSelectedBreakdownCat(cat); setTab("cat_detail" as TabType); }}
                          className="space-y-1.5 cursor-pointer active:scale-[0.99] transition py-1"
                        >
                          <div className="flex justify-between text-xs">
                            <span className="flex items-center gap-1.5 font-bold">
                              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: palette[idx % palette.length] }} />
                              {cat}
                            </span>
                            <span className="font-semibold">
                              Rp {amount.toLocaleString("id-ID")} ({Math.round(pct)}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-neutral-500/10 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: palette[idx % palette.length] }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Account Distribution & Top 5 Largest Expenses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-5 rounded-[28px] border space-y-3 ${cardBg}`}>
                  <h3 className="font-bold text-sm">{tr("Spending by Account", "Pengeluaran per Akun")}</h3>
                  {accList.length === 0 ? (
                    <p className="text-xs text-neutral-400">{lang === "id" ? "Belum ada data akun." : "No account data yet."}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {accList.map((a) => (
                        <div key={a.name}>
                          <div className="flex justify-between text-xs font-bold mb-1">
                            <span>{a.name}</span>
                            <span>Rp {a.amount.toLocaleString("id-ID")} ({a.pct}%)</span>
                          </div>
                          <div className="w-full h-2 bg-neutral-500/10 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${a.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`p-5 rounded-[28px] border space-y-3 ${cardBg}`}>
                  <h3 className="font-bold text-sm">{tr("Top 5 Largest Expenses", "5 Pengeluaran Terbesar")}</h3>
                  {top5Expenses.length === 0 ? (
                    <p className="text-xs text-neutral-400">{lang === "id" ? "Belum ada pengeluaran." : "No expenses yet."}</p>
                  ) : (
                    <div className="space-y-2">
                      {top5Expenses.map((t, i) => (
                        <div
                          key={t.id}
                          onClick={() => setDetailTx(t)}
                          className="flex justify-between items-center text-xs border-b border-neutral-500/10 pb-2 last:border-0 cursor-pointer"
                        >
                          <div className="truncate pr-2">
                            <span className="font-bold text-emerald-600 mr-1.5">#{i + 1}</span>
                            <span className="font-bold">{t.note}</span>
                            <span className="text-neutral-400 ml-1.5">({t.category})</span>
                          </div>
                          <span className="font-bold text-rose-500 shrink-0">
                            Rp {Number(t.amount).toLocaleString("id-ID")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {editingGoal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5">
          <form onSubmit={saveEditGoal} className={`w-full max-w-xs p-5 rounded-[28px] border space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">{tr("Edit Goal", "Edit Target")}</h3>
              <button type="button" onClick={() => setEditingGoal(null)} className="text-xs text-neutral-400 font-bold">{tr("Cancel", "Batal")}</button>
            </div>
            <input type="text" required placeholder={tr("Goal Title", "Nama Target")} value={editGTitle} onChange={(e) => setEditGTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
            <input type="text" inputMode="numeric" required placeholder={tr("Target Amount Rp", "Nominal Target Rp")} value={editGTarget} onChange={(e) => setEditGTarget(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
            <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Save Goal", "Simpan Target")}</button>
          </form>
        </div>
      )}

      {editingAcc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5">
          <form onSubmit={updateAccountInit} className={`w-full max-w-xs p-5 rounded-[28px] border space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Edit {editingAcc.name} Initial Balance</h3>
              <button type="button" onClick={() => setEditingAcc(null)} className="text-xs text-neutral-400 font-bold">{tr("Cancel", "Batal")}</button>
            </div>
            <input type="text" inputMode="numeric" required placeholder={tr("Initial Balance Rp", "Saldo Awal Rp")} value={editAccInit} onChange={(e) => setEditAccInit(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
            <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Update Initial Balance", "Perbarui Saldo Awal")}</button>
          </form>
        </div>
      )}

                  {showAddGoal && (
        <div
          onClick={() => setShowAddGoal(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <form onSubmit={addGoal} className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex justify-between items-center pb-1">
              <h3 className="text-base font-extrabold">{tr("New Savings Goal", "Target Tabungan Baru")}</h3>
              <button
                type="button"
                onClick={() => setShowAddGoal(false)}
                className="p-1.5 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>
                <input type="text" required placeholder={tr("Goal Title (e.g. Bali Trip, MacBook)", "Nama Target (cth. Liburan Bali, MacBook)")} value={gTitle} onChange={(e) => setGTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-neutral-500/5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    {getGoalIcon(gCat, gSubcat, 18)}
                  </div>
                  <div className="text-xs">
                    <p className="font-bold">{gCat}</p>
                    <p className="text-[11px] text-neutral-400">{gSubcat}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={gCat} onChange={(e) => { const c = e.target.value; setGCat(c); setGSubcat(GOAL_CATEGORIES[c]?.[0] || "General"); }} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {Object.keys(GOAL_CATEGORIES).map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                  <select value={gSubcat} onChange={(e) => setGSubcat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {(GOAL_CATEGORIES[gCat] || ["General"]).map((sc) => (<option key={sc} value={sc}>{sc}</option>))}
                  </select>
                </div>
                <input type="text" inputMode="numeric" required placeholder={tr("Target Rp (e.g. 10.000.000)", "Target Rp (cth. 10.000.000)")} value={gTarget} onChange={(e) => setGTarget(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Create Goal", "Buat Target")}</button>
              
            <button
              type="button"
              onClick={() => setShowAddGoal(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold opacity-80 hover:opacity-100"
            >
              {tr("Cancel", "Batal")}
            </button>
          </form>
          </div>
        </div>
      )}

      {showAddBudget && (
        <div
          onClick={() => setShowAddBudget(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <form onSubmit={addBudget} className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex justify-between items-center pb-1">
              <h3 className="text-base font-extrabold">{tr("New Monthly Budget", "Anggaran Bulanan Baru")}</h3>
              <button
                type="button"
                onClick={() => setShowAddBudget(false)}
                className="p-1.5 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>
                <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-neutral-500/5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    {getCategoryIcon(bCat)}
                  </div>
                  <div className="text-xs">
                    <p className="font-bold">{bCat}</p>
                    <p className="text-[11px] text-neutral-400">{bSubcat}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={bCat} onChange={(e) => { const c = e.target.value; setBCat(c); setBSubcat(BUDGET_SUBCATEGORIES[c]?.[0] || "General"); }} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {BUDGET_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                  <select value={bSubcat} onChange={(e) => setBSubcat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {(BUDGET_SUBCATEGORIES[bCat] || ["General"]).map((sc) => (<option key={sc} value={sc}>{sc}</option>))}
                  </select>
                </div>
                <input type="text" inputMode="numeric" required placeholder={tr("Monthly Limit Rp (e.g. 2.000.000)", "Batas Bulanan Rp (cth. 2.000.000)")} value={bLimit} onChange={(e) => setBLimit(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Create Budget", "Buat Anggaran")}</button>
              
            <button
              type="button"
              onClick={() => setShowAddBudget(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold opacity-80 hover:opacity-100"
            >
              {tr("Cancel", "Batal")}
            </button>
          </form>
          </div>
        </div>
      )}

      {showAddRec && (
        <div
          onClick={() => setShowAddRec(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <form onSubmit={addRecurringRule} className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex justify-between items-center pb-1">
              <h3 className="text-base font-extrabold">{tr("New Recurring Rule", "Jadwal Rutin Baru")}</h3>
              <button
                type="button"
                onClick={() => setShowAddRec(false)}
                className="p-1.5 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setRType("expense")} className={`py-2 rounded-xl text-xs font-bold ${rType === "expense" ? "bg-rose-500 text-white" : "bg-neutral-500/10"}`}>{tr("Expense", "Pengeluaran")}</button>
                  <button type="button" onClick={() => setRType("income")} className={`py-2 rounded-xl text-xs font-bold ${rType === "income" ? "bg-emerald-600 text-white" : "bg-neutral-500/10"}`}>{tr("Income", "Pemasukan")}</button>
                </div>
                <input type="text" required placeholder={tr("Title (e.g. Wi-Fi, Monthly Salary)", "Judul (cth. Wi-Fi, Gaji Bulanan)")} value={rNote} onChange={(e) => setRNote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" inputMode="numeric" required placeholder={tr("Amount Rp", "Nominal Rp")} value={rAmount} onChange={(e) => setRAmount(formatThousand(e.target.value))} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                  <input type="number" min={1} max={28} required placeholder={tr("Day (1-28)", "Tanggal (1-28)")} value={rDay} onChange={(e) => setRDay(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={rCat} onChange={(e) => setRCat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {[...BUDGET_CATEGORIES, "Salary", "Investment"].map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                  <select value={rAcc} onChange={(e) => setRAcc(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {["Cash", ...accounts.map((a) => a.name)].filter((v, i, a) => a.indexOf(v) === i).map((acc) => (<option key={acc} value={acc}>{acc}</option>))}
                  </select>
                </div>
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Save Recurring Rule", "Simpan Jadwal Rutin")}</button>
              
            <button
              type="button"
              onClick={() => setShowAddRec(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold opacity-80 hover:opacity-100"
            >
              {tr("Cancel", "Batal")}
            </button>
          </form>
          </div>
        </div>
      )}

      {showAddDebt && (
        <div
          onClick={() => setShowAddDebt(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <form onSubmit={addDebtItem} className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex justify-between items-center pb-1">
              <h3 className="text-base font-extrabold">{tr("New Debt / Split Bill", "Catat Hutang / Patungan")}</h3>
              <button
                type="button"
                onClick={() => setShowAddDebt(false)}
                className="p-1.5 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setDKind("receivable")} className={`py-2 rounded-xl text-xs font-bold ${dKind === "receivable" ? "bg-emerald-600 text-white" : "bg-neutral-500/10"}`}>{tr("Receivable (Split Bill)", "Piutang (Patungan)")}</button>
                  <button type="button" onClick={() => setDKind("debt")} className={`py-2 rounded-xl text-xs font-bold ${dKind === "debt" ? "bg-rose-500 text-white" : "bg-neutral-500/10"}`}>{tr("My Debt", "Hutang Saya")}</button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" required placeholder={tr("Person Name", "Nama Orang")} value={dPerson} onChange={(e) => setDPerson(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                  <input type="text" inputMode="numeric" required placeholder={tr("Amount Rp", "Nominal Rp")} value={dAmount} onChange={(e) => setDAmount(formatThousand(e.target.value))} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" required placeholder={tr("Note (e.g. Dinner split)", "Catatan (cth. Patungan makan malam)")} value={dNote} onChange={(e) => setDNote(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                  <select value={dAcc} onChange={(e) => setDAcc(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {["Cash", ...accounts.map((a) => a.name)].filter((v, i, a) => a.indexOf(v) === i).map((acc) => (<option key={acc} value={acc}>{acc}</option>))}
                  </select>
                </div>
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Save Record", "Simpan Catatan")}</button>
              
            <button
              type="button"
              onClick={() => setShowAddDebt(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold opacity-80 hover:opacity-100"
            >
              {tr("Cancel", "Batal")}
            </button>
          </form>
          </div>
        </div>
      )}

            {showTransfer && (
        <div
          onClick={() => setShowTransfer(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            {accounts.length < 2 ? (
              <div className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl text-center ${cardBg}`}>
                <h3 className="text-base font-extrabold">{tr("Transfer Between Accounts", "Transfer Antar Akun")}</h3>
                <p className="text-xs text-neutral-400">
                  {tr("You need at least 2 accounts to make a transfer.", "Anda memerlukan minimal 2 akun untuk melakukan transfer.")}
                </p>
                <button
                  type="button"
                  onClick={() => setShowTransfer(false)}
                  className="w-full py-2.5 rounded-xl bg-[#1D1E20] text-white text-xs font-bold"
                >
                  {tr("Close", "Tutup")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleTransfer} className={`w-full max-w-md p-5 rounded-[30px] border space-y-3 shadow-2xl ${cardBg}`}>
            <div className="flex justify-between items-center pb-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-600/15 text-blue-600 flex items-center justify-center">
                  <ArrowLeftRight size={15} />
                </div>
                <h3 className="text-base font-extrabold">{tr("Transfer Between Accounts", "Transfer Antar Akun")}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTransfer(false)}
                className="p-1.5 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <select value={tfFrom} onChange={(e) => setTfFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {accounts.map((a) => (<option key={a.id} value={a.name}>From: {a.name}</option>))}
                  </select>
                  <select value={tfTo} onChange={(e) => setTfTo(e.target.value)} className="px-3 py-2 rounded-xl bg-neutral-500/10 text-xs font-bold">
                    {accounts.map((a) => (<option key={a.id} value={a.name}>To: {a.name}</option>))}
                  </select>
                </div>
                <input type="text" inputMode="numeric" required placeholder={tr("Transfer Amount Rp", "Nominal Transfer Rp")} value={tfAmount} onChange={(e) => setTfAmount(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold" />
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Confirm Transfer", "Konfirmasi Transfer")}</button>
              
            <button
              type="button"
              onClick={() => setShowTransfer(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold opacity-80 hover:opacity-100"
            >
              {tr("Cancel", "Batal")}
            </button>
          </form>
            )}
          </div>
        </div>
      )}

      {showAddAcc && (
        <div
          onClick={() => setShowAddAcc(false)}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 transition-opacity"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={addAccount}
            className={`w-full max-w-md p-5 rounded-[30px] border space-y-4 shadow-2xl ${cardBg}`}
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">{tr("Wallet & Account", "Dompet & Akun")}</p>
                <h3 className="text-base font-extrabold">{tr("Add New Account", "Tambah Akun Baru")}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddAcc(false)}
                className="p-2 rounded-full bg-neutral-500/10 text-neutral-400 hover:text-neutral-600"
              >
                <X size={16} />
              </button>
            </div>

            {/* Step 1: Pilih Tipe Akun (Cash, Bank, E-Wallet) */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "Cash", label: tr("Cash", "Tunai"), icon: "💵" },
                { id: "Bank", label: "Bank", icon: "🏦" },
                { id: "E-Wallet", label: "E-Wallet", icon: "📱" },
              ].map((item) => {
                const active = accType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAccType(item.id);
                      setAccCustomMode(false);
                      if (item.id === "Cash") {
                        setAccName("Cash");
                      } else {
                        setAccName("");
                      }
                    }}
                    className={`py-2.5 px-2 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                      active
                        ? "bg-[#1D1E20] text-white border-[#1D1E20] shadow-sm"
                        : "bg-neutral-500/5 border-neutral-500/15 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <span className="text-sm">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Step 2A: Pilih Bank -> BCA, BRI, Mandiri dengan Logo Resmi */}
            {accType === "Bank" && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-neutral-400">{tr("Select Bank", "Pilih Bank")}</p>
                <div className="grid grid-cols-4 gap-2">
                  {["BCA", "BRI", "Mandiri"].map((bank) => {
                    const selected = !accCustomMode && accName === bank;
                    return (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => { setAccCustomMode(false); setAccName(bank); }}
                        className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition ${
                          selected
                            ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600"
                            : "border-neutral-500/15 bg-neutral-500/5 hover:bg-neutral-500/10"
                        }`}
                      >
                        {getAccountBrandBadge(bank, "Bank")}
                        <span className="text-[10px] font-bold">{bank}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => { setAccCustomMode(true); setAccName(""); }}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition ${
                      accCustomMode
                        ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600"
                        : "border-neutral-500/15 bg-neutral-500/5 hover:bg-neutral-500/10"
                    }`}
                  >
                    <span className="w-9 h-9 rounded-xl bg-neutral-500/15 flex items-center justify-center text-xs font-bold">+</span>
                    <span className="text-[10px] font-bold">{tr("Other", "Lainnya")}</span>
                  </button>
                </div>
                {accCustomMode && (
                  <input
                    type="text"
                    required
                    placeholder={tr("Bank Name (e.g. BNI, CIMB)", "Nama Bank (cth. BNI, CIMB)")}
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none"
                  />
                )}
              </div>
            )}

            {/* Step 2B: Pilih E-Wallet -> OVO, DANA, ShopeePay, GoPay dengan Logo Resmi */}
            {accType === "E-Wallet" && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-neutral-400">{tr("Select E-Wallet", "Pilih E-Wallet")}</p>
                <div className="grid grid-cols-4 gap-2">
                  {["OVO", "DANA", "ShopeePay", "GoPay"].map((ew) => {
                    const selected = !accCustomMode && accName === ew;
                    return (
                      <button
                        key={ew}
                        type="button"
                        onClick={() => { setAccCustomMode(false); setAccName(ew); }}
                        className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition ${
                          selected
                            ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600"
                            : "border-neutral-500/15 bg-neutral-500/5 hover:bg-neutral-500/10"
                        }`}
                      >
                        {getAccountBrandBadge(ew, "E-Wallet")}
                        <span className="text-[10px] font-bold truncate max-w-full">{ew}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Input Saldo Awal */}
            {(accType === "Cash" || accName.trim().length > 0 || accCustomMode) && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-neutral-500/5 border border-neutral-500/10">
                  {getAccountBrandBadge(accName || accType, accType)}
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold text-neutral-400">
                      {accType === "Cash" ? tr("Cash Account", "Akun Tunai") : accType}
                    </p>
                    <p className="text-xs font-extrabold truncate">{accName || tr("Custom Account", "Akun Kustom")}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400">
                    {tr("Initial Amount (Rp)", "Saldo Awal (Rp)")}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    autoFocus
                    placeholder="Rp 0"
                    value={accInit}
                    onChange={(e) => setAccInit(formatThousand(e.target.value))}
                    className="w-full px-3.5 py-3 rounded-xl bg-neutral-500/10 text-sm font-extrabold focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!accName.trim() || accInit === ""}
                  className="w-full bg-[#1D1E20] disabled:opacity-40 text-white py-3 rounded-2xl text-xs font-bold transition shadow-md"
                >
                  {tr("Save Account", "Simpan Akun")}
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {showAccountsModal && (
        <div onClick={() => setShowAccountsModal(false)} className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm p-5 rounded-[32px] border shadow-2xl space-y-4 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-base">{tr("Accounts &amp; Balances", "Akun & Saldo")}</h3>
                <p className="text-[11px] text-neutral-400">{tr("Select an account to view on main card", "Pilih akun untuk ditampilkan di kartu utama")}</p>
              </div>
              <button type="button" onClick={() => setShowAccountsModal(false)} className="p-1.5 rounded-full bg-neutral-500/10"><X size={16} /></button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              <div
                onClick={() => { setSelectedAccIdx(-1); setShowAccountsModal(false); }}
                className={`p-3.5 rounded-2xl border flex justify-between items-center cursor-pointer ${selectedAccIdx === -1 ? "bg-[#1D1E20] text-white border-[#1D1E20]" : darkMode ? "bg-white/5 border-neutral-800" : "bg-[#F6F7F9] border-transparent"}`}
              >
                <div>
                  <p className="font-bold text-xs">{tr("All Accounts (Net Balance)", "Semua Akun (Saldo Bersih)")}</p>
                  <p className="text-[10px] opacity-60">{accounts.length} active accounts</p>
                </div>
                <p className="font-extrabold text-xs">{hideBalance ? "Rp ••••••" : `Rp ${netBalance.toLocaleString("id-ID")}`}</p>
              </div>

              {accountBalances.map((acc, idx) => (
                <div
                  key={acc.id}
                  onClick={() => { setSelectedAccIdx(idx); setShowAccountsModal(false); }}
                  className={`p-3.5 rounded-2xl border flex justify-between items-center cursor-pointer ${selectedAccIdx === idx ? "bg-[#1D1E20] text-white border-[#1D1E20]" : darkMode ? "bg-white/5 border-neutral-800" : "bg-[#F6F7F9] border-transparent"}`}
                >
                  <div>
                    <p className="font-bold text-xs">{acc.name} <span className="text-[10px] opacity-60">({acc.type || "Cash"})</span></p>
                    <p className="text-[10px] opacity-60">Initial: Rp {Number(acc.initial_balance).toLocaleString("id-ID")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-xs">{hideBalance ? "Rp ••••••" : `Rp ${acc.currentBalance.toLocaleString("id-ID")}`}</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setShowAccountsModal(false); setEditingAcc(acc); setEditAccInit(Number(acc.initial_balance).toLocaleString("id-ID")); }}
                      className="p-1.5 rounded-lg bg-neutral-500/15 hover:text-emerald-500"
                      title="Edit Initial Balance"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); void deleteAccount(acc.id); }}
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-bold text-xs leading-none"
                      title="Delete Account"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              {accounts.length >= 2 && (
                <button
                  type="button"
                  onClick={() => { setShowAccountsModal(false); setTfFrom(accounts[0]?.name || ""); setTfTo(accounts[1]?.name || ""); setShowTransfer(true); setShowAddAcc(false); }}
                  className={`flex-1 py-2.5 rounded-2xl border text-xs font-bold ${cardBg}`}
                >
                  ⇄ Transfer
                </button>
              )}
              <button
                type="button"
                onClick={() => { setShowAccountsModal(false); setShowAddAcc(true); setShowTransfer(false); }}
                className="flex-1 bg-emerald-600 text-white py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1"
              >
                <Plus size={14} /> Add Account
              </button>
            </div>
          </div>
        </div>
      )}

      {detailTx && (() => {
        const dt = new Date(detailTx.created_at);
        const dayStr = dt.toLocaleDateString("id-ID", { weekday: "long", timeZone: "Asia/Jakarta" });
        const dateStr = dt.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
        const timeStr = dt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
        const matchedAcc = accounts.find((a) => a.name.toLowerCase() === (detailTx.account || "Cash").toLowerCase());
        const accTypeLabel = matchedAcc?.type || ((detailTx.account || "Cash").toLowerCase() === "cash" ? "Cash" : "Wallet / Account");
        const isTransfer = detailTx.category === "Internal Transfer";
        return (
          <div onClick={() => setDetailTx(null)} className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
            <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm p-5 rounded-[32px] border shadow-2xl space-y-4 ${cardBg}`}>
              <div className="flex justify-between items-center">
                <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${isTransfer ? "bg-neutral-500/10 text-neutral-400" : detailTx.type === "income" ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-500"}`}>
                  {isTransfer ? "⇄ TRANSFER" : detailTx.type === "income" ? "↑ INCOME" : "↓ EXPENSE"}
                </span>
                <button type="button" onClick={() => setDetailTx(null)} className="p-1.5 rounded-full bg-neutral-500/10"><X size={16} /></button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  {getCategoryIcon(detailTx.category)}
                </div>
                <div className="min-w-0">
                  <p className="font-extrabold text-base leading-snug break-words">{detailTx.note}</p>
                  <p className={`text-xl font-extrabold mt-0.5 ${isTransfer ? "text-neutral-400" : detailTx.type === "income" ? "text-emerald-600" : "text-rose-500"}`}>
                    {detailTx.type === "income" ? "+" : "-"}Rp {Number(detailTx.amount).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-2xl space-y-2.5 text-xs ${darkMode ? "bg-white/5" : "bg-[#F6F7F9]"}`}>
                <div className="flex justify-between"><span className="text-neutral-400">{tr("Day", "Tanggal")}</span><span className="font-bold">{dayStr}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">{tr("Date", "Tanggal")}</span><span className="font-bold">{dateStr}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">{tr("Time", "Waktu")}</span><span className="font-bold">{timeStr} WIB</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">{tr("Account / Type", "Akun / Tipe")}</span><span className="font-bold">{detailTx.account || "Cash"} ({accTypeLabel})</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">{tr("Category", "Kategori")}</span><span className="font-bold">{detailTx.category}</span></div>
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => { const target = detailTx; setDetailTx(null); startEditTx(target); }} className={`flex-1 py-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-1.5 ${cardBg}`}>
                  <Pencil size={13} /> Edit
                </button>
                <button type="button" onClick={() => setDetailTx(null)} className="flex-1 bg-[#1D1E20] text-white py-2.5 rounded-2xl text-xs font-bold">
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {editingTx && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-5">
          <form onSubmit={saveEditTx} className={`w-full max-w-sm p-5 rounded-[28px] border space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">{tr("Edit Transaction", "Edit Transaksi")}</h3>
              <button type="button" onClick={() => setEditingTx(null)} className="text-xs text-neutral-400 font-bold">{tr("Cancel", "Batal")}</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setEditType("expense")} className={`py-2 rounded-xl text-xs font-bold ${editType === "expense" ? "bg-[#1D1E20] text-white" : "bg-neutral-500/10"}`}>{tr("Expense", "Pengeluaran")}</button>
              <button type="button" onClick={() => setEditType("income")} className={`py-2 rounded-xl text-xs font-bold ${editType === "income" ? "bg-emerald-600 text-white" : "bg-neutral-500/10"}`}>{tr("Income", "Pemasukan")}</button>
            </div>
            <input type="text" required placeholder={tr("Note", "Catatan")} value={editNote} onChange={(e) => setEditNote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs" />
            <input type="text" inputMode="numeric" required placeholder={tr("Amount Rp", "Nominal Rp")} value={editAmount} onChange={(e) => setEditAmount(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={editCat} onChange={(e) => setEditCat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs">
                {[editCat, ...BUDGET_CATEGORIES, "Salary", "Investment", "Goal Top Up"].filter((v, i, a) => v && a.indexOf(v) === i).map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>
              <input type="text" placeholder={tr("Account (Cash, BCA)", "Akun (Tunai, BCA)")} value={editAcc} onChange={(e) => setEditAcc(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-neutral-400">{tr("Date &amp; Time (WIB)", "Tanggal & Waktu")}</label>
              <input type="datetime-local" required value={editDateTime} onChange={(e) => setEditDateTime(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none" />
            </div>
            <button type="submit" className="w-full bg-[#1D1E20] text-white py-2.5 rounded-xl text-xs font-bold">{tr("Save Changes", "Simpan Perubahan")}</button>
          </form>
        </div>
      )}

      

      {showAddTx && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className={`w-full max-w-md p-5 rounded-[32px] border shadow-2xl space-y-4 ${cardBg}`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">{tr("Add Transaction", "Tambah Transaksi")}</h3>
              <button type="button" onClick={() => setShowAddTx(false)} className="p-1.5 rounded-full bg-neutral-500/10"><X size={16} /></button>
            </div>

            {aiReply && (
              <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 text-xs flex justify-between items-center">
                <span>{aiReply}</span>
                <button type="button" onClick={() => setAiReply("")}><X size={13} /></button>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <p className="text-[11px] font-bold text-neutral-400">{tr("AI Quick Input / Voice / Scan Receipt", "Input Cepat AI / Suara / Scan Struk")}</p>
              </div>
              {!aiPreview && (
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {[
                    { label: "☕ Coffee 25k", text: "Kopi 25rb pakai Cash" },
                    { label: "🍱 Lunch 35k", text: "Makan siang 35rb pakai Cash" },
                    { label: "⛽ Fuel 50k", text: "Bensin 50rb pakai Cash" },
                    { label: "🅿️ Parking 5k", text: "Parkir 5rb pakai Cash" },
                  ].map((chip) => (
                    <button key={chip.label} type="button" onClick={() => void handleSend(undefined, chip.text)} className="px-2.5 py-1 rounded-full bg-neutral-500/10 hover:bg-neutral-500/20 text-[11px] font-bold shrink-0">
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              {aiPreview && (
                <div className="space-y-2.5">
                  {aiUserPrompt && (
                    <div className="flex justify-end">
                      <span className="bg-emerald-600 text-white text-xs font-semibold px-3.5 py-2 rounded-2xl rounded-br-xs max-w-[85%]">
                        {aiUserPrompt}
                      </span>
                    </div>
                  )}

                  <div className="p-3.5 rounded-2xl bg-neutral-500/5 border border-neutral-500/15 space-y-3">
                    <p className="text-xs text-neutral-500 dark:text-neutral-300 font-medium">
                      Ditemukan {aiPreviewItems.length || 1} transaksi. Silakan review dan konfirmasi.
                    </p>

                    <div className={`p-3.5 rounded-2xl border space-y-2.5 ${cardBg}`}>
                      <div className="flex justify-between items-center border-b border-neutral-500/10 pb-2">
                        <span className={`text-[11px] font-extrabold tracking-wide ${aiPreview.type === "expense" ? "text-rose-500" : "text-emerald-600"}`}>
                          {aiPreview.type === "expense" ? "↓ PENGELUARAN" : "↑ PEMASUKAN"}
                        </span>
                        <span className={`text-sm font-extrabold ${aiPreview.type === "expense" ? "text-rose-500" : "text-emerald-600"}`}>
                          Rp {Number(aiPreview.amount).toLocaleString("id-ID")}
                        </span>
                      </div>

                      {!isEditingPreview ? (
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between"><span className="text-neutral-400">{tr("Description", "Deskripsi")}</span><span className="font-bold text-right">{aiPreview.note}</span></div>
                          <div className="flex justify-between"><span className="text-neutral-400">{tr("Source / Account", "Dari / Akun")}</span><span className="font-bold">{aiPreview.account}</span></div>
                          <div className="flex justify-between"><span className="text-neutral-400">{tr("Category", "Kategori")}</span><span className="font-bold">{aiPreview.category}</span></div>
                        </div>
                      ) : (
                        <div className="space-y-2 pt-1">
                          <div className="grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={() => setAiPreview({ ...aiPreview, type: "expense" })} className={`py-1.5 rounded-lg text-[11px] font-bold ${aiPreview.type === "expense" ? "bg-rose-500 text-white" : "bg-neutral-500/10"}`}>{tr("Expense", "Pengeluaran")}</button>
                            <button type="button" onClick={() => setAiPreview({ ...aiPreview, type: "income" })} className={`py-1.5 rounded-lg text-[11px] font-bold ${aiPreview.type === "income" ? "bg-emerald-600 text-white" : "bg-neutral-500/10"}`}>{tr("Income", "Pemasukan")}</button>
                          </div>
                          <input type="text" value={aiPreview.note} onChange={(e) => setAiPreview({ ...aiPreview, note: e.target.value })} placeholder={tr("Description", "Deskripsi")} className="w-full px-3 py-1.5 rounded-lg bg-neutral-500/10 text-xs font-bold" />
                          <input type="text" inputMode="numeric" value={Number(aiPreview.amount).toLocaleString("id-ID")} onChange={(e) => setAiPreview({ ...aiPreview, amount: parseNumber(e.target.value) })} placeholder="Nominal Rp" className="w-full px-3 py-1.5 rounded-lg bg-neutral-500/10 text-xs font-bold" />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select value={aiPreview.account} onChange={(e) => setAiPreview({ ...aiPreview, account: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-neutral-500/10 text-xs font-bold">
                              {[aiPreview.account, "Cash", ...accounts.map((a) => a.name)].filter((v, i, a) => v && a.indexOf(v) === i).map((acc) => (<option key={acc} value={acc}>{acc}</option>))}
                            </select>
                            <select value={aiPreview.category} onChange={(e) => setAiPreview({ ...aiPreview, category: e.target.value })} className="px-2.5 py-1.5 rounded-lg bg-neutral-500/10 text-xs font-bold">
                              {[aiPreview.category, ...BUDGET_CATEGORIES, "Salary", "Investment"].filter((v, i, a) => v && a.indexOf(v) === i).map((c) => (<option key={c} value={c}>{c}</option>))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {aiPreviewItems.length > 1 && (
                      <div className="space-y-1.5 pt-1">
                        {aiPreviewItems.slice(1).map((extra, i) => (
                          <div key={i} className={`px-3 py-2 rounded-xl border flex justify-between items-center text-xs ${cardBg}`}>
                            <div className="truncate pr-2">
                              <span className="font-bold">{extra.note}</span>
                              <span className="text-[10px] text-neutral-400 block">{extra.category} • {extra.account}</span>
                            </div>
                            <span className="font-extrabold text-rose-500 shrink-0">Rp {Number(extra.amount).toLocaleString("id-ID")}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-0.5">
                      <button type="button" onClick={() => { setAiPreview(null); setAiPreviewItems([]); setAiUserPrompt(""); setIsEditingPreview(false); }} className={`px-3 py-2 rounded-full border text-xs font-bold flex items-center gap-1 ${cardBg}`}>
                        <X size={13} /> Batal
                      </button>
                      <button type="button" onClick={() => setIsEditingPreview(!isEditingPreview)} className={`px-3 py-2 rounded-full border text-xs font-bold flex items-center gap-1 ${cardBg}`}>
                        <Pencil size={12} /> {isEditingPreview ? "Selesai" : "Ubah"}
                      </button>
                      <button type="button" onClick={confirmSaveAiPreview} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs">
                        ✓ Simpan {aiPreviewItems.length > 1 ? `${aiPreviewItems.length} Transaksi` : "Transaksi"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={(e) => handleSend(e)} className={`p-1.5 rounded-full bg-neutral-500/10 flex items-center gap-1.5 ${aiPreview ? "opacity-50" : ""}`}>
                <label className={`p-2.5 rounded-full bg-white text-[#1D1E20] border border-neutral-200 shrink-0 shadow-xs flex items-center justify-center ${aiPreview ? "pointer-events-none" : "cursor-pointer"}`} title="Scan Receipt">
                  <Camera size={16} className="text-[#1D1E20]" />
                  <input type="file" accept="image/*" capture="environment" disabled={!!aiPreview} onChange={handleReceiptUpload} className="hidden" />
                </label>
                <button type="button" disabled={!!aiPreview} onClick={startVoiceInput} className={`p-2.5 rounded-full shrink-0 shadow-xs border flex items-center justify-center ${listening ? "bg-rose-500 text-white border-rose-500 animate-pulse" : "bg-white text-[#1D1E20] border-neutral-200"}`} title="Voice">
                  <Mic size={16} className={listening ? "text-white" : "text-[#1D1E20]"} />
                </button>
                <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={aiPreview ? "Selesaikan preview transaksi sebelumnya dulu..." : loading ? "Processing..." : listening ? "Listening..." : "e.g. Coffee 25k via GoPay..."} disabled={loading || !!aiPreview} className="flex-1 bg-transparent px-2 py-1.5 text-xs focus:outline-none min-w-0" />
                <button type="submit" disabled={loading || !!aiPreview} className="bg-emerald-600 text-white p-2 rounded-full shrink-0 disabled:opacity-40"><Send size={14} /></button>
              </form>
            </div>

            <div className="border-t border-neutral-500/10 pt-3 space-y-2.5">
              <p className="text-[11px] font-bold text-neutral-400">{tr("Or Enter Manually", "Atau Input Manual")}</p>
              <form onSubmit={saveManualTx} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setMType("expense")} className={`py-2 rounded-xl text-xs font-bold ${mType === "expense" ? "bg-[#1D1E20] text-white" : "bg-neutral-500/10"}`}>{tr("Expense", "Pengeluaran")}</button>
                  <button type="button" onClick={() => setMType("income")} className={`py-2 rounded-xl text-xs font-bold ${mType === "income" ? "bg-emerald-600 text-white" : "bg-neutral-500/10"}`}>{tr("Income", "Pemasukan")}</button>
                </div>
                <input type="text" required placeholder={tr("Note (e.g. Lunch, Salary)", "Catatan (cth. Makan siang, Gaji)")} value={mNote} onChange={(e) => setMNote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs focus:outline-none" />
                <input type="text" inputMode="numeric" required placeholder={tr("Amount Rp (e.g. 50.000)", "Nominal Rp (cth. 50.000)")} value={mAmount} onChange={(e) => setMAmount(formatThousand(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-500/10 text-xs focus:outline-none" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={mCat} onChange={(e) => { const c = e.target.value; setMCat(c); const subs = (BUDGET_SUBCATEGORIES[c] || ["General"]).filter((x) => !x.startsWith("All ")); setMSubcat(subs[0] || "General"); }} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none">
                    {[...BUDGET_CATEGORIES, "Salary", "Investment"].map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                  <select value={mSubcat} onChange={(e) => setMSubcat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none">
                    {((BUDGET_SUBCATEGORIES[mCat] || ["General"]).filter((x) => !x.startsWith("All "))).map((sc) => (<option key={sc} value={sc}>{sc}</option>))}
                  </select>
                </div>
                <select value={mAcc} onChange={(e) => setMAcc(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-neutral-500/10 text-xs font-bold focus:outline-none">
                  {["Cash", ...accounts.map((a) => a.name)].filter((v, i, a) => a.indexOf(v) === i).map((acc) => (<option key={acc} value={acc}>Account: {acc}</option>))}
                </select>
                <button type="submit" className="w-full bg-[#1D1E20] text-white py-3 rounded-2xl text-xs font-bold">{tr("Save Transaction", "Simpan Transaksi")}</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Speed-Dial Menu Overlay dengan Animasi Stagger & Rotasi Tombol + */}
      <div
        onClick={() => setShowQuickMenu(false)}
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-sm flex flex-col justify-end pb-24 px-6 transition-all duration-300 ${
          showQuickMenu ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-md mx-auto w-full flex flex-col items-center space-y-3"
        >
          {/* 1. Tabungan / Savings (muncul paling akhir saat buka) */}
          <button
            type="button"
            style={{ transitionDelay: showQuickMenu ? "160ms" : "0ms" }}
            onClick={() => { setShowQuickMenu(false); setShowAddGoal(true); setTab("goals"); }}
            className={`flex items-center gap-3 group transition-all duration-300 ease-out ${
              showQuickMenu ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-90"
            }`}
          >
            <span className="px-4 py-2 rounded-full bg-[#1D1E20] text-white text-xs font-bold shadow-lg border border-white/10">
              {tr("Savings Goal", "Tabungan")}
            </span>
            <div className="w-11 h-11 rounded-full bg-emerald-600 text-white shadow-lg flex items-center justify-center group-active:scale-95 transition">
              <PiggyBank size={19} />
            </div>
          </button>

          {/* 2. Hutang & Cicilan */}
          <button
            type="button"
            style={{ transitionDelay: showQuickMenu ? "120ms" : "0ms" }}
            onClick={() => { setShowQuickMenu(false); setShowAddDebt(true); setTab("goals"); }}
            className={`flex items-center gap-3 group transition-all duration-300 ease-out ${
              showQuickMenu ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-90"
            }`}
          >
            <span className="px-4 py-2 rounded-full bg-[#1D1E20] text-white text-xs font-bold shadow-lg border border-white/10">
              {tr("Debts & Bills", "Hutang & Cicilan")}
            </span>
            <div className="w-11 h-11 rounded-full bg-amber-500 text-white shadow-lg flex items-center justify-center group-active:scale-95 transition">
              <FileText size={19} />
            </div>
          </button>

          {/* 3. Transfer/Bayar */}
          <button
            type="button"
            style={{ transitionDelay: showQuickMenu ? "80ms" : "0ms" }}
            onClick={() => {
              setShowQuickMenu(false);
              setTfFrom(accounts[0]?.name || "");
              setTfTo(accounts[1]?.name || "");
              setShowTransfer(true);
              setShowAddAcc(false);
              setTab("dashboard");
            }}
            className={`flex items-center gap-3 group transition-all duration-300 ease-out ${
              showQuickMenu ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-90"
            }`}
          >
            <span className="px-4 py-2 rounded-full bg-[#1D1E20] text-white text-xs font-bold shadow-lg border border-white/10">
              {tr("Transfer / Pay", "Transfer/Bayar")}
            </span>
            <div className="w-11 h-11 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center group-active:scale-95 transition">
              <ArrowLeftRight size={19} />
            </div>
          </button>

          {/* 4. Pengeluaran / Expense */}
          <button
            type="button"
            style={{ transitionDelay: showQuickMenu ? "40ms" : "0ms" }}
            onClick={() => { setShowQuickMenu(false); setEditType("expense"); setShowAddTx(true); }}
            className={`flex items-center gap-3 group transition-all duration-300 ease-out ${
              showQuickMenu ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-90"
            }`}
          >
            <span className="px-4 py-2 rounded-full bg-[#1D1E20] text-white text-xs font-bold shadow-lg border border-white/10">
              {tr("Expense", "Pengeluaran")}
            </span>
            <div className="w-11 h-11 rounded-full bg-rose-500 text-white shadow-lg flex items-center justify-center group-active:scale-95 transition">
              <Minus size={20} strokeWidth={2.8} />
            </div>
          </button>

          {/* 5. Pemasukan / Income (muncul paling pertama dari bawah) */}
          <button
            type="button"
            style={{ transitionDelay: showQuickMenu ? "0ms" : "0ms" }}
            onClick={() => { setShowQuickMenu(false); setEditType("income"); setShowAddTx(true); }}
            className={`flex items-center gap-3 group transition-all duration-300 ease-out ${
              showQuickMenu ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-6 scale-90"
            }`}
          >
            <span className="px-4 py-2 rounded-full bg-[#1D1E20] text-white text-xs font-bold shadow-lg border border-white/10">
              {tr("Income", "Pemasukan")}
            </span>
            <div className="w-11 h-11 rounded-full bg-emerald-500 text-white shadow-lg flex items-center justify-center group-active:scale-95 transition">
              <Plus size={20} strokeWidth={2.8} />
            </div>
          </button>
        </div>
      </div>

      <div className="fixed bottom-4 left-4 right-4 z-50 transform-gpu">
        <div className="max-w-md mx-auto h-16 px-6 rounded-[32px] bg-[#1D1E20] border border-white/10 shadow-2xl flex justify-between items-center relative">
          <button onClick={() => { setShowQuickMenu(false); setTab("dashboard"); }} className={`p-2 transition ${tab === "dashboard" ? "text-white scale-110" : "text-neutral-500"}`}><LayoutGrid size={21} /></button>
          <button onClick={() => { setShowQuickMenu(false); setTab("wallet" as TabType); }} className={`p-2 transition ${(tab as string) === "wallet" ? "text-white scale-110" : "text-neutral-500"}`}><Wallet size={21} /></button>
          <button
            type="button"
            onClick={() => setShowQuickMenu(!showQuickMenu)}
            className="w-14 h-14 -mt-7 rounded-full bg-white text-[#1D1E20] border-4 border-[#1D1E20] shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-300"
          >
            <Plus
              size={26}
              strokeWidth={2.5}
              className={`transition-transform duration-300 ease-out ${showQuickMenu ? "rotate-45" : "rotate-0"}`}
            />
          </button>
          <button onClick={() => { setShowQuickMenu(false); setTab("goals"); }} className={`p-2 transition ${tab === "goals" ? "text-white scale-110" : "text-neutral-500"}`}><Target size={21} /></button>
          <button onClick={() => { setShowQuickMenu(false); setTab("analytics"); }} className={`p-2 transition ${tab === "analytics" ? "text-white scale-110" : "text-neutral-500"}`}><BarChart3 size={21} /></button>
        </div>
      </div>
    </div>
  );
}