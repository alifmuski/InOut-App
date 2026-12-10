"use client";
import { useState, useEffect } from "react";
import { createClient, User } from "@supabase/supabase-js";
import {
  Send, ArrowDownLeft, ArrowUpRight, Trash2, Plus, LogOut,
  Search, Sun, Moon, PieChart, CreditCard, Receipt, LayoutGrid, BarChart3, ChevronLeft, Calendar
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type TabType = "dashboard" | "analytics" | "history" | "budget" | "debts";

interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  account?: string;
  note: string;
  created_at: string;
}

interface Account { id: string; name: string; type?: string; initial_balance: number; }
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
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [activityFilter, setActivityFilter] = useState<"expense" | "all">("expense");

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
    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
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
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({ message: input }),
    });
    if (res.ok) { setInput(""); await loadAll(); }
    setLoading(false);
  };

  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName) return;
    await supabase.from("accounts").insert({
      name: accName,
      type: accType,
      initial_balance: Number(accInit) || 0,
    });
    setAccName(""); setAccInit(""); setShowAddAcc(false);
    await loadAll();
  };

  const deleteAccount = async (id: string) => {
    await supabase.from("accounts").delete().eq("id", id);
    setActiveCardIdx(0);
    await loadAll();
  };

  const deleteTx = async (id: string) => {
    await supabase.from("transactions").delete().eq("id", id);
    await loadAll();
  };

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

  if (authChecking) return <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] text-neutral-900 font-semibold">Loading InOut...</div>;

  if (!user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F8F9FA] p-5 text-neutral-900">
        <form onSubmit={handleAuth} className="w-full max-w-sm bg-white border border-neutral-200/80 p-7 rounded-[32px] shadow-xl shadow-neutral-200/50 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2">
            <img src="/icon-512.png" alt="InOut" className="w-14 h-14 rounded-2xl shadow-md" />
            <h1 className="text-2xl font-extrabold tracking-tight">InOut</h1>
            <p className="text-xs text-neutral-400">Minimalist AI Finance Tracker</p>
          </div>
          {authError && <p className="text-xs bg-rose-50 text-rose-600 p-3 rounded-2xl text-center">{authError}</p>}
          <div className="space-y-3">
            <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3.5 rounded-2xl bg-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900" />
            <input type="password" required placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3.5 rounded-2xl bg-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900" />
          </div>
          <button type="submit" className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-semibold py-3.5 rounded-full text-sm transition shadow-lg shadow-neutral-900/20">
            {isSignUp ? "Create Account" : "Sign In"}
          </button>
          <p className="text-center text-xs text-neutral-400">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-neutral-900 font-bold underline">
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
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

  const selectedAccount = accountBalances[activeCardIdx] || null;
  const displayedBalance = selectedAccount ? selectedAccount.currentBalance : balance;

  // Analytics Data
  const categoryMap: Record<string, number> = {};
  transactions.filter((t) => t.type === "expense").forEach((t) => {
    categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount);
  });
  const categoryBreakdown = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);

  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;

  const thisMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const lastMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(lastMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const thisMonthInc = transactions.filter((t) => t.type === "income" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dailyPattern = dayNames.map((day, idx) => {
    const sum = transactions
      .filter((t) => t.type === "expense" && new Date(t.created_at).getDay() === idx)
      .reduce((a, b) => a + Number(b.amount), 0);
    return { day, sum };
  });
  const maxPattern = Math.max(...dailyPattern.map((d) => d.sum), 1);

  // Koordinat Kurva SVG (Smooth Spline Wave) ala gambar referensi
  const points = dailyPattern.map((d, i) => {
    const x = (i / 6) * 300;
    const y = 70 - (d.sum / maxPattern) * 52;
    return `${x},${y}`;
  });
  const polylinePoints = points.join(" ");

  const filteredTx = transactions.filter((t) => {
    const matchSearch = t.note?.toLowerCase().includes(search.toLowerCase()) || t.category?.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || t.type === filterType;
    return matchSearch && matchType;
  });

  const bgMain = darkMode ? "bg-neutral-950 text-neutral-100" : "bg-[#F8F9FA] text-neutral-900";
  const cardSurface = darkMode ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)]";

  const navItems: { id: TabType; label: string; icon: typeof LayoutGrid }[] = [
    { id: "dashboard", label: "Cards", icon: LayoutGrid },
    { id: "analytics", label: "Activity", icon: BarChart3 },
    { id: "history", label: "History", icon: Receipt },
    { id: "budget", label: "Budgets", icon: PieChart },
    { id: "debts", label: "Bills", icon: CreditCard },
  ];

  return (
    <div className={`min-h-screen w-full pb-32 transition-colors ${bgMain}`}>
      <div className="max-w-3xl mx-auto px-5 pt-6">
        {/* Top Minimalist Header ala Neobank */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => setTab("dashboard")}
            className={`w-10 h-10 rounded-full flex items-center justify-center border ${darkMode ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-200/70"}`}
          >
            {tab === "dashboard" ? <LayoutGrid size={17} /> : <ChevronLeft size={18} />}
          </button>

          <span className="font-bold text-sm tracking-tight">
            {tab === "dashboard" ? "InOut Wallet" : tab === "analytics" ? "Financial Activity" : tab === "history" ? "All Transactions" : tab === "budget" ? "Monthly Budgets" : "Debts & Bills"}
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`w-10 h-10 rounded-full flex items-center justify-center border ${darkMode ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-200/70"}`}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center font-bold text-xs shadow"
              title="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        {/* Navigation Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5 no-scrollbar">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition shrink-0 ${
                  active
                    ? darkMode ? "bg-white text-neutral-950" : "bg-neutral-900 text-white shadow-md shadow-neutral-900/15"
                    : darkMode ? "bg-neutral-900 text-neutral-400" : "bg-white text-neutral-500 border border-neutral-200/60"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "dashboard" && (
          <div className="space-y-6">
            {/* Centered Balance Header */}
            <div className="text-center space-y-1">
              <p className="text-xs font-medium text-neutral-400">
                {selectedAccount ? `${selectedAccount.name} Balance` : "Total Net Balance"}
              </p>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                Rp {displayedBalance.toLocaleString("id-ID")}
              </h1>
            </div>

            {/* Black Physical Card Hero ala Gambar */}
            <div className="space-y-3">
              <div className="bg-[#111111] text-white p-6 rounded-[28px] shadow-2xl shadow-neutral-900/20 relative overflow-hidden">
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center -space-x-2">
                    <span className="w-6 h-6 rounded-full bg-white/90 inline-block" />
                    <span className="w-6 h-6 rounded-full bg-white/30 inline-block" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-neutral-300">
                      {selectedAccount ? selectedAccount.type || "CARD" : "ALL ACCOUNTS"}
                    </span>
                    {selectedAccount && (
                      <button onClick={() => deleteAccount(selectedAccount.id)} className="text-neutral-500 hover:text-rose-400">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="font-mono text-base md:text-lg tracking-[0.2em] text-neutral-200 mb-7">
                  {selectedAccount ? `${selectedAccount.name.toUpperCase()} •••• 2847` : "TOTAL •••• •••• 2026"}
                </p>

                <div className="flex justify-between items-end text-xs">
                  <div>
                    <p className="text-neutral-500 text-[10px] mb-0.5">Account Holder</p>
                    <p className="font-semibold text-neutral-200">{user.email?.split("@")[0]}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-neutral-500 text-[10px] mb-0.5">Income / Expense</p>
                    <p className="font-semibold text-emerald-400">
                      +{totalIncome.toLocaleString("id-ID")} <span className="text-rose-400">/ -{totalExpense.toLocaleString("id-ID")}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Carousel Dots & Add Account Button */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5">
                  {accountBalances.map((acc, idx) => (
                    <button
                      key={acc.id}
                      onClick={() => setActiveCardIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        activeCardIdx === idx ? "w-5 bg-neutral-900 dark:bg-white" : "w-1.5 bg-neutral-300 dark:bg-neutral-700"
                      }`}
                      title={acc.name}
                    />
                  ))}
                </div>
                <button
                  onClick={() => setShowAddAcc(!showAddAcc)}
                  className="text-xs font-bold flex items-center gap-1 text-neutral-600 dark:text-neutral-300 hover:opacity-75"
                >
                  <Plus size={14} /> Add Card / E-Wallet
                </button>
              </div>

              {showAddAcc && (
                <form onSubmit={addAccount} className={`p-4 rounded-3xl border grid grid-cols-1 sm:grid-cols-4 gap-2 ${cardSurface}`}>
                  <input type="text" required placeholder="Name (BCA, GoPay)" value={accName} onChange={(e) => setAccName(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs focus:outline-none" />
                  <select value={accType} onChange={(e) => setAccType(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs focus:outline-none">
                    <option value="Bank">Bank</option>
                    <option value="E-Wallet">E-Wallet</option>
                    <option value="Cash">Cash</option>
                  </select>
                  <input type="number" placeholder="Initial Rp" value={accInit} onChange={(e) => setAccInit(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs focus:outline-none" />
                  <button type="submit" className="bg-neutral-900 text-white rounded-2xl py-2.5 text-xs font-bold">Save</button>
                </form>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-sm">Recent Activity</h2>
                <button onClick={() => setTab("history")} className="text-xs text-neutral-400 font-semibold hover:text-neutral-900">View All</button>
              </div>
              <div className="space-y-2.5">
                {transactions.slice(0, 6).map((t) => (
                  <div key={t.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardSurface}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0">
                        {t.type === "income" ? <ArrowDownLeft size={17} className="text-emerald-400" /> : <ArrowUpRight size={17} />}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{t.note}</p>
                        <p className="text-[11px] text-neutral-400">{t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <p className={`font-bold text-sm ${t.type === "income" ? "text-emerald-600" : ""}`}>
                        {t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}
                      </p>
                      <button onClick={() => deleteTx(t.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "analytics" && (
          <div className="space-y-5">
            <div className={`p-1.5 rounded-full grid grid-cols-2 border ${darkMode ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-200/60"}`}>
              <button onClick={() => setActivityFilter("expense")} className={`py-2.5 rounded-full text-xs font-bold transition ${activityFilter === "expense" ? "bg-[#111111] text-white shadow" : "text-neutral-400"}`}>Expenditures</button>
              <button onClick={() => setActivityFilter("all")} className={`py-2.5 rounded-full text-xs font-bold transition ${activityFilter === "all" ? "bg-[#111111] text-white shadow" : "text-neutral-400"}`}>All Cashflow</button>
            </div>

            <div className={`p-6 rounded-[28px] border text-center space-y-4 ${cardSurface}`}>
              <div>
                <p className="text-xs text-neutral-400 font-medium">{activityFilter === "expense" ? "Total Expenditures" : "This Month Net Flow"}</p>
                <h2 className="text-2xl md:text-3xl font-extrabold mt-1">Rp {(activityFilter === "expense" ? totalExpense : thisMonthInc - thisMonthExp).toLocaleString("id-ID")}</h2>
              </div>
              <div className="pt-2">
                <svg viewBox="0 0 300 85" className="w-full h-24 overflow-visible">
                  <polyline fill="none" stroke={darkMode ? "#ffffff" : "#111111"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polylinePoints} />
                  {dailyPattern.map((d, i) => {
                    const cx = (i / 6) * 300;
                    const cy = 70 - (d.sum / maxPattern) * 52;
                    return <circle key={d.day} cx={cx} cy={cy} r="3.5" fill={darkMode ? "#ffffff" : "#111111"} />;
                  })}
                </svg>
                <div className="flex justify-between text-[11px] font-semibold text-neutral-400 px-1">
                  {dailyPattern.map((d) => (<span key={d.day}>{d.day}</span>))}
                </div>
              </div>
            </div>

            <div className={`p-5 rounded-[28px] border space-y-3 ${cardSurface}`}>
              <h3 className="font-bold text-sm">Monthly Comparison</h3>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-neutral-500/5"><p className="text-[11px] text-neutral-400">Last Month</p><p className="font-bold text-xs md:text-sm mt-1">Rp {lastMonthExp.toLocaleString("id-ID")}</p></div>
                <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-600"><p className="text-[11px]">This Month Exp</p><p className="font-bold text-xs md:text-sm mt-1">Rp {thisMonthExp.toLocaleString("id-ID")}</p></div>
                <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600"><p className="text-[11px]">This Month Inc</p><p className="font-bold text-xs md:text-sm mt-1">Rp {thisMonthInc.toLocaleString("id-ID")}</p></div>
              </div>
            </div>

            <div className={`p-5 rounded-[28px] border space-y-3.5 ${cardSurface}`}>
              <h3 className="font-bold text-sm">Category Breakdown</h3>
              {categoryBreakdown.length === 0 && <p className="text-xs text-neutral-400">No expense data yet.</p>}
              {categoryBreakdown.map(([cat, amt]) => {
                const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold"><span>{cat} ({pct}%)</span><span>Rp {amt.toLocaleString("id-ID")}</span></div>
                    <div className="w-full h-2 bg-neutral-500/10 rounded-full overflow-hidden"><div className="h-full bg-[#111111] dark:bg-white rounded-full" style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "history" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-full border ${cardSurface}`}>
                <Search size={15} className="text-neutral-400" />
                <input type="text" placeholder="Search activity..." value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent text-xs w-full focus:outline-none" />
              </div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`px-4 py-2.5 rounded-full border text-xs font-semibold ${cardSurface}`}>
                <option value="all">All</option><option value="income">Income</option><option value="expense">Expense</option>
              </select>
            </div>
            <div className="space-y-2.5">
              {filteredTx.map((t) => (
                <div key={t.id} className={`p-3.5 rounded-2xl border flex justify-between items-center ${cardSurface}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shrink-0">
                      {t.type === "income" ? <ArrowDownLeft size={17} className="text-emerald-400" /> : <ArrowUpRight size={17} />}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{t.note}</p>
                      <p className="text-[11px] text-neutral-400">{t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-GB")}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <p className={`font-bold text-sm ${t.type === "income" ? "text-emerald-600" : ""}`}>{t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}</p>
                    <button onClick={() => deleteTx(t.id)} className="text-neutral-300 hover:text-rose-500"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "budget" && (
          <div className="space-y-4">
            <form onSubmit={addBudget} className={`p-4 rounded-[28px] border space-y-3 ${cardSurface}`}>
              <h2 className="font-bold text-sm">Set Monthly Budget</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="text" placeholder="Category (Food & Drink)" value={bCat} onChange={(e) => setBCat(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs" />
                <input type="number" placeholder="Limit Rp (1000000)" value={bLimit} onChange={(e) => setBLimit(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs" />
                <button type="submit" className="bg-neutral-900 text-white rounded-2xl py-2.5 text-xs font-bold">Save</button>
              </div>
            </form>
            <div className="space-y-3">
              {budgets.map((b) => {
                const used = transactions.filter((t) => t.type === "expense" && t.category?.toLowerCase() === b.category.toLowerCase()).reduce((a, c) => a + Number(c.amount), 0);
                const pct = Math.min((used / Number(b.limit_amount)) * 100, 100);
                return (
                  <div key={b.id} className={`p-4 rounded-[24px] border ${cardSurface}`}>
                    <div className="flex justify-between text-xs font-bold mb-2"><span>{b.category}</span><span>Rp {used.toLocaleString("id-ID")} / Rp {Number(b.limit_amount).toLocaleString("id-ID")}</span></div>
                    <div className="w-full bg-neutral-500/10 h-2 rounded-full overflow-hidden"><div className={`h-full rounded-full ${pct > 85 ? "bg-rose-500" : "bg-[#111111] dark:bg-white"}`} style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "debts" && (
          <div className="space-y-4">
            <form onSubmit={addDebt} className={`p-4 rounded-[28px] border space-y-3 ${cardSurface}`}>
              <h2 className="font-bold text-sm">Debts, Receivables & Bills</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select value={dKind} onChange={(e) => setDKind(e.target.value as "debt" | "receivable" | "bill")} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs">
                  <option value="bill">Bill</option><option value="debt">My Debt</option><option value="receivable">Receivable</option>
                </select>
                <input type="text" placeholder="Title (Internet / John)" value={dTitle} onChange={(e) => setDTitle(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs" />
                <input type="number" placeholder="Amount Rp" value={dAmount} onChange={(e) => setDAmount(e.target.value)} className="px-3.5 py-2.5 rounded-2xl bg-neutral-500/10 text-xs" />
                <button type="submit" className="bg-neutral-900 text-white rounded-2xl py-2.5 text-xs font-bold">Add</button>
              </div>
            </form>
            <div className="space-y-2.5">
              {debts.map((d) => (
                <div key={d.id} className={`p-4 rounded-2xl border flex justify-between items-center ${cardSurface}`}>
                  <div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-neutral-500/10 mr-2">{d.kind}</span>
                    <span className={`font-bold text-sm ${d.is_paid ? "line-through opacity-40" : ""}`}>{d.title}</span>
                    <p className="text-sm font-extrabold mt-1">Rp {Number(d.amount).toLocaleString("id-ID")}</p>
                  </div>
                  <button onClick={() => toggleDebtPaid(d.id, d.is_paid)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${d.is_paid ? "bg-emerald-500/15 text-emerald-600" : "bg-[#111111] text-white"}`}>{d.is_paid ? "Paid ✓" : "Mark Paid"}</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="fixed bottom-0 left-0 right-0 p-3 z-50">
        <div className={`max-w-3xl mx-auto p-1.5 rounded-full border shadow-xl flex items-center gap-2 ${darkMode ? "bg-neutral-900 border-neutral-800" : "bg-white border-neutral-200/80"}`}>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={loading ? "Recording..." : "Type: Coffee 25k via GoPay..."} disabled={loading} className="flex-1 bg-transparent px-4 py-2 text-xs md:text-sm focus:outline-none" />
          <button type="submit" disabled={loading} className="bg-[#111111] text-white p-2.5 rounded-full hover:opacity-80 disabled:opacity-50"><Send size={16} /></button>
        </div>
      </form>
    </div>
  );
}
