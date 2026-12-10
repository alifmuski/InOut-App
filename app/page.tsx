"use client";
import { useState, useEffect } from "react";
import { createClient, User } from "@supabase/supabase-js";
import {
  Send, Trash2, Plus, LogOut, Search, Sun, Moon,
  Utensils, Car, ShoppingBag, Zap, Briefcase, Coins, ChevronLeft
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type TabType = "dashboard" | "analytics" | "history" | "budget" | "debts";
interface Transaction { id: string; type: "income" | "expense"; amount: number; category: string; account?: string; note: string; created_at: string; }
interface Account { id: string; name: string; type?: string; currentBalance?: number; initial_balance: number; }
interface Budget { id: string; category: string; limit_amount: number; }
interface DebtBill { id: string; kind: "debt" | "receivable" | "bill"; title: string; amount: number; is_paid: boolean; }

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<TabType>("dashboard");
  const [darkMode, setDarkMode] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debts, setDebts] = useState<DebtBill[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(new Date().getMonth());
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [loading, setLoading] = useState(false);
  const [showAddAcc, setShowAddAcc] = useState(false);
  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState("Bank");
  const [accInit, setAccInit] = useState("");
  const [bCat, setBCat] = useState("");
  const [bLimit, setBLimit] = useState("");
  const [dKind, setDKind] = useState<"debt" | "receivable" | "bill">("bill");
  const [dTitle, setDTitle] = useState("");
  const [dAmount, setDAmount] = useState("");
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthChecking(false);
      if (session?.user) void loadAll();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) void loadAll();
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { error } = isSignUp ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const loadAll = async () => {
    const [txRes, accRes, budRes, debtRes] = await Promise.all([
      supabase.from("transactions").select("*").order("created_at", { ascending: false }),
      supabase.from("accounts").select("*"),
      supabase.from("budgets").select("*"),
      supabase.from("debts_bills").select("*").order("is_paid", { ascending: true }),
    ]);
    if (txRes.data) setTransactions(txRes.data as Transaction[]);
    if (accRes.data) setAccounts(accRes.data as Account[]);
    if (budRes.data) setBudgets(budRes.data as Budget[]);
    if (debtRes.data) setDebts(debtRes.data as DebtBill[]);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ message: input }),
    });
    if (res.ok) { setInput(""); await loadAll(); }
    setLoading(false);
  };
  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName) return;
    await supabase.from("accounts").insert({ name: accName, type: accType, initial_balance: Number(accInit) || 0 });
    setAccName(""); setAccInit(""); setShowAddAcc(false); await loadAll();
  };
  const deleteAccount = async (id: string) => { await supabase.from("accounts").delete().eq("id", id); await loadAll(); };
  const deleteTx = async (id: string) => { await supabase.from("transactions").delete().eq("id", id); await loadAll(); };
  const addBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bCat || !bLimit) return;
    await supabase.from("budgets").insert({ category: bCat, limit_amount: Number(bLimit) });
    setBCat(""); setBLimit(""); await loadAll();
  };
  const addDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle || !dAmount) return;
    await supabase.from("debts_bills").insert({ kind: dKind, title: dTitle, amount: Number(dAmount) });
    setDTitle(""); setDAmount(""); await loadAll();
  };
  const toggleDebtPaid = async (id: string, current: boolean) => {
    await supabase.from("debts_bills").update({ is_paid: !current }).eq("id", id);
    await loadAll();
  };

  const getCategoryIcon = (cat: string) => {
    const c = cat.toLowerCase();
    if (c.includes("food") || c.includes("drink") || c.includes("cafe")) return <Utensils size={16} />;
    if (c.includes("transport") || c.includes("taxi")) return <Car size={16} />;
    if (c.includes("shop")) return <ShoppingBag size={16} />;
    if (c.includes("bill")) return <Zap size={16} />;
    if (c.includes("salary") || c.includes("invest")) return <Briefcase size={16} />;
    return <Coins size={16} />;
  };
  if (authChecking) return <div className="min-h-screen flex items-center justify-center bg-[#1A1D21] text-white font-bold">InOut.</div>;

  if (!user) {
    return (
      <div className="min-h-screen w-full flex flex-col justify-between bg-[#1A1D21] p-6 text-white">
        <div className="max-w-md mx-auto w-full pt-2"><span className="font-extrabold text-lg tracking-tight">InOut.</span></div>
        <div className="max-w-md mx-auto w-full flex flex-col items-center my-4">
          <svg viewBox="0 0 240 200" className="w-52 h-44">
            <ellipse cx="120" cy="42" rx="72" ry="18" fill="#ffffff" />
            <path d="M48 42 C60 85, 102 95, 106 125 L134 125 C138 95, 180 85, 192 42 Z" fill="#ffffff" />
            <ellipse cx="120" cy="42" rx="64" ry="13" fill="#1A1D21" />
            <circle cx="114" cy="142" r="3" fill="#ffffff" /><circle cx="127" cy="148" r="2.5" fill="#ffffff" /><circle cx="118" cy="158" r="3.5" fill="#ffffff" />
            <g transform="translate(96, 166)"><ellipse cx="24" cy="12" rx="22" ry="10" fill="#ffffff" stroke="#1A1D21" strokeWidth="2.5" /><text x="24" y="15" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1A1D21">Rp</text></g>
            <g transform="translate(132, 174)"><ellipse cx="20" cy="10" rx="18" ry="8" fill="#ffffff" stroke="#1A1D21" strokeWidth="2" /><text x="20" y="13" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1A1D21">$</text></g>
          </svg>
          <h1 className="text-2xl font-extrabold tracking-tight mt-2">Finance App</h1>
          <p className="text-xs text-neutral-400 mt-1">Record cashflow instantly via AI chat</p>
        </div>
        <form onSubmit={handleAuth} className="w-full max-w-md mx-auto bg-white text-[#1A1D21] p-6 rounded-[32px] shadow-2xl space-y-3.5">
          {authError && <p className="text-xs bg-rose-50 text-rose-600 p-2.5 rounded-xl text-center font-medium">{authError}</p>}
          <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F3F4F6] text-sm focus:outline-none" />
          <input type="password" required placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F3F4F6] text-sm focus:outline-none" />
          <button type="submit" className="w-full bg-[#1A1D21] text-white font-bold py-3.5 rounded-2xl text-sm">{isSignUp ? "Create Account" : "Sign In"}</button>
          <p className="text-center text-xs text-neutral-400">
            {isSignUp ? "Already have an account?" : "New to InOut.?"}{" "}
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-[#1A1D21] font-extrabold underline">{isSignUp ? "Sign In" : "Sign Up"}</button>
          </p>
        </form>
      </div>
    );
  }
  const totalInit = accounts.reduce((a, b) => a + Number(b.initial_balance), 0);
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
  const balance = totalInit + totalIncome - totalExpense;
  const accountBalances = accounts.map((acc) => {
    const inc = transactions.filter((t) => t.account?.toLowerCase() === acc.name.toLowerCase() && t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
    const exp = transactions.filter((t) => t.account?.toLowerCase() === acc.name.toLowerCase() && t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
    return { ...acc, currentBalance: Number(acc.initial_balance) + inc - exp };
  });
  const categoryMap: Record<string, number> = {};
  transactions.filter((t) => t.type === "expense").forEach((t) => { categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount); });
  const categoryBreakdown = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);
  const monthsShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;
  const thisMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const lastMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(lastMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const thisMonthInc = transactions.filter((t) => t.type === "income" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dailyPattern = dayNames.map((day, idx) => ({ day, sum: transactions.filter((t) => t.type === "expense" && new Date(t.created_at).getDay() === idx).reduce((a, b) => a + Number(b.amount), 0) }));
  const maxPattern = Math.max(...dailyPattern.map((d) => d.sum), 1);
  const wavePoints = dailyPattern.map((d, i) => `${(i / 6) * 300},${68 - (d.sum / maxPattern) * 50}`).join(" ");
  const displayedTx = selectedCat === "All" ? transactions : transactions.filter((t) => t.category.toLowerCase() === selectedCat.toLowerCase());
  const filteredTx = transactions.filter((t) => (t.note?.toLowerCase().includes(search.toLowerCase()) || t.category?.toLowerCase().includes(search.toLowerCase())) && (filterType === "all" || t.type === filterType));
  const bgMain = darkMode ? "bg-[#121417] text-neutral-100" : "bg-white text-[#1A1D21]";
  const softBox = darkMode ? "bg-[#1E2126] border-neutral-800" : "bg-[#F3F4F6] border-transparent";

  return (
    <div className={`${bgMain} min-h-screen w-full pb-28 transition-colors`}>
      <div className="max-w-3xl mx-auto px-5 pt-6">
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2">
            {tab !== "dashboard" && <button onClick={() => setTab("dashboard")} className="p-1.5 rounded-full hover:bg-neutral-500/10"><ChevronLeft size={20} /></button>}
            <span className="font-extrabold text-xl tracking-tight">InOut.</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setDarkMode(!darkMode)} className={`${softBox} p-2 rounded-full`}>{darkMode ? <Sun size={16} /> : <Moon size={16} />}</button>
            <button onClick={() => supabase.auth.signOut()} className={`${softBox} p-2 rounded-full`}><LogOut size={16} /></button>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {[{ id: "dashboard", label: "My Dashboard" }, { id: "analytics", label: "Balance & Analytics" }, { id: "history", label: "History" }, { id: "budget", label: "Budgets" }, { id: "debts", label: "Bills" }].map((item) => (
            <button key={item.id} onClick={() => setTab(item.id as TabType)} className={`${tab === item.id ? "bg-[#1A1D21] text-white dark:bg-white dark:text-[#1A1D21]" : `${softBox} text-neutral-500`} px-4 py-2 rounded-full text-xs font-bold transition shrink-0`}>{item.label}</button>
          ))}
        </div>

        {tab === "dashboard" && (
          <div className="space-y-6">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">My Dashboard</h1>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-11 rounded-xl bg-[#1A1D21] text-white p-2 flex flex-col justify-between shadow-md shrink-0">
                  <div className="w-3 h-2.5 rounded-xs bg-amber-300/80" />
                  <span className="text-[8px] font-bold tracking-widest self-end">INOUT</span>
                </div>
                <div>
                  <p className="font-extrabold text-sm md:text-base tracking-tight">Rp {balance.toLocaleString("id-ID")}</p>
                  <p className="text-xs text-neutral-400">{accounts.length > 0 ? `${accounts.length} Active Accounts` : "Total Net Balance"}</p>
                </div>
              </div>
              <button onClick={() => setShowAddAcc(!showAddAcc)} className={`px-3 py-2 rounded-2xl text-xs font-bold flex items-center gap-1 ${softBox}`}><Plus size={14} /> Account</button>
            </div>

            {showAddAcc && (
              <form onSubmit={addAccount} className={`p-4 rounded-3xl space-y-2.5 ${softBox}`}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input type="text" required placeholder="Bank / E-Wallet (BCA, GoPay)" value={accName} onChange={(e) => setAccName(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs focus:outline-none" />
                  <select value={accType} onChange={(e) => setAccType(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs focus:outline-none"><option value="Bank">Bank</option><option value="E-Wallet">E-Wallet</option><option value="Cash">Cash</option></select>
                  <input type="number" placeholder="Initial Balance Rp" value={accInit} onChange={(e) => setAccInit(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs focus:outline-none" />
                </div>
                <div className="flex justify-between items-center pt-1">
                  <div className="flex gap-1.5 flex-wrap">
                    {accountBalances.map((a) => (<span key={a.id} className="text-[11px] bg-white dark:bg-neutral-900 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1.5">{a.name}: Rp {a.currentBalance.toLocaleString("id-ID")}<button type="button" onClick={() => deleteAccount(a.id)} className="text-rose-500">×</button></span>))}
                  </div>
                  <button type="submit" className="bg-[#1A1D21] text-white px-4 py-2 rounded-xl text-xs font-bold">Save</button>
                </div>
              </form>
            )}

            <div className="flex gap-3 overflow-x-auto pb-2">
              <button onClick={() => setSelectedCat("All")} className={`min-w-[96px] p-4 rounded-[24px] flex flex-col items-center justify-center gap-1.5 transition shrink-0 ${selectedCat === "All" ? "bg-[#1A1D21] text-white shadow-xl" : `${softBox} text-neutral-700 dark:text-neutral-300`}`}>
                <Coins size={18} className="mb-1 opacity-80" /><span className="font-extrabold text-xs">Rp {(totalExpense / 1000).toFixed(0)}k</span><span className="text-[11px] opacity-60">All Out</span>
              </button>
              {categoryBreakdown.map(([cat, amt]) => (
                <button key={cat} onClick={() => setSelectedCat(cat)} className={`min-w-[96px] p-4 rounded-[24px] flex flex-col items-center justify-center gap-1.5 transition shrink-0 ${selectedCat === cat ? "bg-[#1A1D21] text-white shadow-xl" : `${softBox} text-neutral-700 dark:text-neutral-300`}`}>
                  <div className="mb-1 opacity-80">{getCategoryIcon(cat)}</div><span className="font-extrabold text-xs">Rp {(amt / 1000).toFixed(0)}k</span><span className="text-[11px] opacity-60">{cat}</span>
                </button>
              ))}
            </div>

            <div className="pt-2">
              <svg viewBox="0 0 300 85" className="w-full h-24 overflow-visible">
                <polyline fill="none" stroke={darkMode ? "#ffffff" : "#1A1D21"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={wavePoints} />
                <circle cx="150" cy="48" r="2.5" fill={darkMode ? "#fff" : "#1A1D21"} /><circle cx="146" cy="58" r="3.5" fill={darkMode ? "#fff" : "#1A1D21"} /><circle cx="154" cy="67" r="2" fill={darkMode ? "#fff" : "#1A1D21"} /><circle cx="150" cy="76" r="4" fill={darkMode ? "#fff" : "#1A1D21"} />
              </svg>
              <div className="flex justify-between items-center mt-2">
                {monthsShort.slice(Math.max(0, selectedMonthIdx - 2), Math.min(12, selectedMonthIdx + 4)).map((m) => {
                  const idx = monthsShort.indexOf(m);
                  return <button key={m} onClick={() => setSelectedMonthIdx(idx)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${idx === selectedMonthIdx ? "bg-[#1A1D21] text-white dark:bg-white dark:text-[#1A1D21]" : "text-neutral-400"}`}>{m}</button>;
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center"><h2 className="font-bold text-sm">{selectedCat === "All" ? "Recent Activity" : `${selectedCat} Expenses`}</h2><button onClick={() => setTab("history")} className="text-xs text-neutral-400 font-semibold">View All</button></div>
              <div className="space-y-2.5">
                {displayedTx.slice(0, 5).map((t) => (
                  <div key={t.id} className="flex justify-between items-center py-2 border-b border-neutral-100 dark:border-neutral-800/80">
                    <div className="flex items-center gap-3.5"><div className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0">{getCategoryIcon(t.category)}</div><div><p className="font-bold text-sm">{t.note}</p><p className="text-[11px] text-neutral-400">{new Date(t.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} • {t.account || "Cash"}</p></div></div>
                    <div className="flex items-center gap-2.5"><p className={`font-extrabold text-sm ${t.type === "income" ? "text-emerald-600" : ""}`}>{t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}</p><button onClick={() => deleteTx(t.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "analytics" && (
          <div className="-mx-5 bg-[#1A1D21] text-white pt-6 rounded-t-[32px] space-y-6">
            <div className="flex flex-col items-center text-center px-6 space-y-2">
              <div className="w-16 h-16 rounded-full border-2 border-white flex items-center justify-center shadow-lg"><span className="font-extrabold text-xl">$</span></div>
              <h2 className="text-lg font-bold pt-1">Balance & Analytics</h2>
              <p className="text-[11px] text-neutral-400">Net Balance across {accounts.length} accounts</p>
              <p className="text-3xl font-extrabold tracking-tight pb-2">Rp {balance.toLocaleString("id-ID")}</p>
            </div>
            <div className={`rounded-t-[32px] p-6 space-y-6 ${bgMain}`}>
              <div className="space-y-3">
                <h3 className="font-bold text-sm">Monthly Comparison</h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className={`p-3 rounded-2xl ${softBox}`}><p className="text-[10px] text-neutral-400">Last Month</p><p className="font-bold text-xs mt-1">Rp {lastMonthExp.toLocaleString("id-ID")}</p></div>
                  <div className={`p-3 rounded-2xl ${softBox}`}><p className="text-[10px] text-neutral-400">This Month Out</p><p className="font-bold text-xs mt-1 text-rose-500">Rp {thisMonthExp.toLocaleString("id-ID")}</p></div>
                  <div className={`p-3 rounded-2xl ${softBox}`}><p className="text-[10px] text-neutral-400">This Month In</p><p className="font-bold text-xs mt-1 text-emerald-500">Rp {thisMonthInc.toLocaleString("id-ID")}</p></div>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="font-bold text-sm">Category Breakdown</h3>
                {categoryBreakdown.map(([cat, amt]) => {
                  const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                  return (<div key={cat} className="space-y-1.5"><div className="flex justify-between text-xs font-bold"><span>{cat} ({pct}%)</span><span>Rp {amt.toLocaleString("id-ID")}</span></div><div className={`w-full h-2 rounded-full overflow-hidden ${softBox}`}><div className="h-full bg-[#1A1D21] dark:bg-white rounded-full" style={{ width: `${pct}%` }} /></div></div>);
                })}
              </div>
              <div className="space-y-3">
                <h3 className="font-bold text-sm">Daily Spending Pattern</h3>
                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                  {dailyPattern.map((d) => (<div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end"><div className="w-full max-w-[26px] bg-[#1A1D21] dark:bg-white rounded-t-lg" style={{ height: `${Math.max((d.sum / maxPattern) * 100, 8)}%` }} /><span className="text-[11px] font-semibold text-neutral-400">{d.day}</span></div>))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "history" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-full ${softBox}`}><Search size={15} className="text-neutral-400" /><input type="text" placeholder="Search activity..." value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent text-xs w-full focus:outline-none" /></div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`px-4 py-2.5 rounded-full text-xs font-bold ${softBox}`}><option value="all">All</option><option value="income">Income</option><option value="expense">Expense</option></select>
            </div>
            <div className="space-y-2">
              {filteredTx.map((t) => (
                <div key={t.id} className="py-2.5 flex justify-between items-center border-b border-neutral-100 dark:border-neutral-800/70">
                  <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0">{getCategoryIcon(t.category)}</div><div><p className="font-bold text-sm">{t.note}</p><p className="text-[11px] text-neutral-400">{t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-GB")}</p></div></div>
                  <div className="flex items-center gap-2.5"><p className={`font-extrabold text-sm ${t.type === "income" ? "text-emerald-600" : ""}`}>{t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}</p><button onClick={() => deleteTx(t.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "budget" && (
          <div className="space-y-4">
            <form onSubmit={addBudget} className={`p-4 rounded-[28px] space-y-3 ${softBox}`}>
              <h2 className="font-bold text-sm">Set Monthly Budget</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="text" placeholder="Category (Food & Drink)" value={bCat} onChange={(e) => setBCat(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs" />
                <input type="number" placeholder="Limit Rp (1000000)" value={bLimit} onChange={(e) => setBLimit(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs" />
                <button type="submit" className="bg-[#1A1D21] text-white rounded-2xl py-2.5 text-xs font-bold">Save</button>
              </div>
            </form>
            <div className="space-y-3">
              {budgets.map((b) => {
                const used = transactions.filter((t) => t.type === "expense" && t.category?.toLowerCase() === b.category.toLowerCase()).reduce((a, c) => a + Number(c.amount), 0);
                const pct = Math.min((used / Number(b.limit_amount)) * 100, 100);
                return (<div key={b.id} className={`p-4 rounded-[24px] ${softBox}`}><div className="flex justify-between text-xs font-bold mb-2"><span>{b.category}</span><span>Rp {used.toLocaleString("id-ID")} / Rp {Number(b.limit_amount).toLocaleString("id-ID")}</span></div><div className="w-full bg-neutral-500/10 h-2 rounded-full overflow-hidden"><div className={`h-full rounded-full ${pct > 85 ? "bg-rose-500" : "bg-[#1A1D21] dark:bg-white"}`} style={{ width: `${pct}%` }} /></div></div>);
              })}
            </div>
          </div>
        )}

        {tab === "debts" && (
          <div className="space-y-4">
            <form onSubmit={addDebt} className={`p-4 rounded-[28px] space-y-3 ${softBox}`}>
              <h2 className="font-bold text-sm">Debts, Receivables & Bills</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select value={dKind} onChange={(e) => setDKind(e.target.value as "debt" | "receivable" | "bill")} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs"><option value="bill">Bill</option><option value="debt">My Debt</option><option value="receivable">Receivable</option></select>
                <input type="text" placeholder="Title (Internet / John)" value={dTitle} onChange={(e) => setDTitle(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs" />
                <input type="number" placeholder="Amount Rp" value={dAmount} onChange={(e) => setDAmount(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 text-xs" />
                <button type="submit" className="bg-[#1A1D21] text-white rounded-2xl py-2.5 text-xs font-bold">Add</button>
              </div>
            </form>
            <div className="space-y-2.5">
              {debts.map((d) => (
                <div key={d.id} className={`p-4 rounded-2xl flex justify-between items-center ${softBox}`}>
                  <div><span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white dark:bg-neutral-900 mr-2">{d.kind}</span><span className={`font-bold text-sm ${d.is_paid ? "line-through opacity-40" : ""}`}>{d.title}</span><p className="text-sm font-extrabold mt-1">Rp {Number(d.amount).toLocaleString("id-ID")}</p></div>
                  <button onClick={() => toggleDebtPaid(d.id, d.is_paid)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${d.is_paid ? "bg-emerald-500/15 text-emerald-600" : "bg-[#1A1D21] text-white"}`}>{d.is_paid ? "Paid ✓" : "Mark Paid"}</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="fixed bottom-0 left-0 right-0 p-3 z-50">
        <div className={`max-w-3xl mx-auto p-1.5 rounded-full border shadow-xl flex items-center gap-2 ${darkMode ? "bg-[#1E2126] border-neutral-800" : "bg-white border-neutral-200"}`}>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={loading ? "Recording..." : "Type: Coffee 25k via GoPay..."} disabled={loading} className="flex-1 bg-transparent px-4 py-2 text-xs md:text-sm focus:outline-none" />
          <button type="submit" disabled={loading} className="bg-[#1A1D21] text-white p-2.5 rounded-full hover:opacity-80 disabled:opacity-50"><Send size={16} /></button>
        </div>
      </form>
    </div>
  );
}
