"use client";
import { useState, useEffect } from "react";
import { createClient, User } from "@supabase/supabase-js";
import {
  Send, Wallet, ArrowDownCircle, ArrowUpCircle, Trash2, Plus, LogOut,
  Search, Sun, Moon, PieChart, CreditCard, Receipt, LayoutDashboard, BarChart3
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
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [loading, setLoading] = useState(false);

  // Form tambah Akun Finansial (Bank / E-Wallet)
  const [showAddAcc, setShowAddAcc] = useState(false);
  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState("Bank");
  const [accInit, setAccInit] = useState("");

  // Form Budget & Debts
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

  if (authChecking) return <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">Loading InOut...</div>;

  if (!user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 p-4 text-slate-100">
        <form onSubmit={handleAuth} className="w-full max-w-sm bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <img src="/icon-512.png" alt="InOut" className="w-11 h-11 rounded-2xl" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">InOut Finance</h1>
              <p className="text-xs text-slate-400">Track money effortlessly via AI chat</p>
            </div>
          </div>
          {authError && <p className="text-xs bg-rose-500/20 text-rose-300 p-2.5 rounded-xl">{authError}</p>}
          <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <input type="password" required placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl text-sm transition">
            {isSignUp ? "Create Account" : "Sign In"}
          </button>
          <p className="text-center text-xs text-slate-400">
            {isSignUp ? "Already have an account?" : "New to InOut?"}{" "}
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-emerald-400 font-semibold underline">
              {isSignUp ? "Sign In" : "Sign Up Free"}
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

  // Analytics 1: Category Breakdown
  const categoryMap: Record<string, number> = {};
  transactions.filter((t) => t.type === "expense").forEach((t) => {
    categoryMap[t.category] = (categoryMap[t.category] || 0) + Number(t.amount);
  });
  const categoryBreakdown = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]);

  // Analytics 2: Monthly Comparison (This Month vs Last Month)
  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;

  const thisMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const lastMonthExp = transactions.filter((t) => t.type === "expense" && t.created_at?.startsWith(lastMonthKey)).reduce((a, b) => a + Number(b.amount), 0);
  const thisMonthInc = transactions.filter((t) => t.type === "income" && t.created_at?.startsWith(thisMonthKey)).reduce((a, b) => a + Number(b.amount), 0);

  // Analytics 3: Daily Spending Pattern (Mon - Sun average/total)
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dailyPattern = dayNames.map((day, idx) => {
    const sum = transactions
      .filter((t) => t.type === "expense" && new Date(t.created_at).getDay() === idx)
      .reduce((a, b) => a + Number(b.amount), 0);
    return { day, sum };
  });
  const maxPattern = Math.max(...dailyPattern.map((d) => d.sum), 1);

  const filteredTx = transactions.filter((t) => {
    const matchSearch = t.note?.toLowerCase().includes(search.toLowerCase()) || t.category?.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || t.type === filterType;
    return matchSearch && matchType;
  });

  const bgMain = darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900";
  const cardBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200/70";
  const navItems: { id: TabType; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Home", icon: LayoutDashboard },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "history", label: "History", icon: Receipt },
    { id: "budget", label: "Budgets", icon: PieChart },
    { id: "debts", label: "Bills", icon: CreditCard },
  ];

  return (
    <div className={`min-h-screen w-full pb-28 transition-colors ${bgMain}`}>
      <div className="bg-emerald-600 text-white px-5 pt-6 pb-7 rounded-b-3xl shadow-md">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2.5">
              <img src="/icon-512.png" alt="InOut" className="w-8 h-8 rounded-xl shadow" />
              <span className="font-bold tracking-tight text-base">InOut</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full bg-emerald-700/60 hover:bg-emerald-700">
                {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-full bg-emerald-700/60 hover:bg-rose-600" title="Sign Out">
                <LogOut size={16} />
              </button>
            </div>
          </div>

          <p className="text-emerald-100 text-xs font-medium">Total Net Balance</p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-0.5 mb-5">Rp {balance.toLocaleString("id-ID")}</h1>

          <div className="grid grid-cols-2 gap-3 bg-emerald-700/50 p-3.5 rounded-2xl text-sm">
            <div className="flex items-center gap-2.5">
              <ArrowDownCircle className="text-emerald-300 shrink-0" size={22} />
              <div>
                <p className="text-emerald-200 text-xs">Total Income</p>
                <p className="font-bold">Rp {totalIncome.toLocaleString("id-ID")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <ArrowUpCircle className="text-rose-300 shrink-0" size={22} />
              <div>
                <p className="text-emerald-200 text-xs">Total Expense</p>
                <p className="font-bold">Rp {totalExpense.toLocaleString("id-ID")}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 mt-5 text-[11px] font-semibold">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} onClick={() => setTab(item.id)} className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl transition ${tab === item.id ? "bg-white text-emerald-700 shadow" : "bg-emerald-700/40 text-emerald-100"}`}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        {tab === "dashboard" && (
          <>
            <div>
              <div className="flex justify-between items-center mb-2.5">
                <h2 className="font-bold text-sm">Financial Accounts</h2>
                <button onClick={() => setShowAddAcc(!showAddAcc)} className="flex items-center gap-1 text-xs bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-semibold">
                  <Plus size={14} /> Add Account
                </button>
              </div>

              {showAddAcc && (
                <form onSubmit={addAccount} className={`p-3.5 rounded-2xl border mb-3 grid grid-cols-1 sm:grid-cols-4 gap-2 ${cardBg}`}>
                  <input type="text" required placeholder="Name (e.g. BCA, GoPay)" value={accName} onChange={(e) => setAccName(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                  <select value={accType} onChange={(e) => setAccType(e.target.value)} className={`px-3 py-2 rounded-xl border text-sm ${cardBg}`}>
                    <option value="Bank">Bank</option>
                    <option value="E-Wallet">E-Wallet</option>
                    <option value="Cash">Cash</option>
                  </select>
                  <input type="number" placeholder="Initial Balance Rp" value={accInit} onChange={(e) => setAccInit(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                  <button type="submit" className="bg-emerald-600 text-white rounded-xl py-2 text-sm font-semibold">Save</button>
                </form>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {accountBalances.length === 0 && (
                  <p className="col-span-full text-xs opacity-60">No accounts yet. Click &quot;+ Add Account&quot; to add your Bank or E-Wallet.</p>
                )}
                {accountBalances.map((acc) => (
                  <div key={acc.id} className={`p-3.5 rounded-2xl border shadow-sm relative group ${cardBg}`}>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">{acc.type || "Account"}</span>
                      <button onClick={() => deleteAccount(acc.id)} className="opacity-30 hover:opacity-100 text-rose-500"><Trash2 size={13} /></button>
                    </div>
                    <p className="text-xs font-semibold mt-1.5 opacity-80">{acc.name}</p>
                    <p className="font-extrabold text-base mt-0.5">Rp {acc.currentBalance.toLocaleString("id-ID")}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2.5">
                <h2 className="font-bold text-sm">Recent Transactions</h2>
                <button onClick={() => setTab("history")} className="text-xs text-emerald-600 font-semibold">View All</button>
              </div>
              <div className="space-y-2.5">
                {transactions.slice(0, 5).map((t) => (
                  <div key={t.id} className={`p-3.5 rounded-xl border flex justify-between items-center shadow-sm ${cardBg}`}>
                    <div>
                      <p className="font-semibold text-sm">{t.note}</p>
                      <div className="flex gap-1.5 mt-1">
                        <span className="text-[11px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full font-medium">{t.category}</span>
                        <span className="text-[11px] bg-slate-500/10 px-2 py-0.5 rounded-full opacity-75">{t.account || "Cash"}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className={`font-bold text-sm ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                        {t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}
                      </p>
                      <button onClick={() => deleteTx(t.id)} className="opacity-40 hover:opacity-100 text-rose-500"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "analytics" && (
          <div className="space-y-5">
            <div className={`p-4 rounded-2xl border shadow-sm space-y-3 ${cardBg}`}>
              <h2 className="font-bold text-sm">Monthly Comparison</h2>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-slate-500/5">
                  <p className="text-[11px] opacity-60">Last Month Exp</p>
                  <p className="font-bold text-sm mt-1">Rp {lastMonthExp.toLocaleString("id-ID")}</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600">
                  <p className="text-[11px] opacity-80">This Month Exp</p>
                  <p className="font-bold text-sm mt-1">Rp {thisMonthExp.toLocaleString("id-ID")}</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600">
                  <p className="text-[11px] opacity-80">This Month Inc</p>
                  <p className="font-bold text-sm mt-1">Rp {thisMonthInc.toLocaleString("id-ID")}</p>
                </div>
              </div>
            </div>

            <div className={`p-4 rounded-2xl border shadow-sm space-y-3 ${cardBg}`}>
              <h2 className="font-bold text-sm">Category Breakdown</h2>
              {categoryBreakdown.length === 0 && <p className="text-xs opacity-60">No expense data yet.</p>}
              {categoryBreakdown.map(([cat, amt]) => {
                const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{cat} ({pct}%)</span>
                      <span>Rp {amt.toLocaleString("id-ID")}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-500/15 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`p-4 rounded-2xl border shadow-sm ${cardBg}`}>
              <h2 className="font-bold text-sm mb-4">Daily Spending Pattern (By Day of Week)</h2>
              <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
                {dailyPattern.map((d) => (
                  <div key={d.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full max-w-[28px] bg-emerald-500 rounded-t-lg transition-all" style={{ height: `${Math.max((d.sum / maxPattern) * 100, 8)}%` }} />
                    <span className="text-[11px] font-medium opacity-70">{d.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "history" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border ${cardBg}`}>
                <Search size={16} className="opacity-50" />
                <input type="text" placeholder="Search notes or categories..." value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent text-sm w-full focus:outline-none" />
              </div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`px-3 py-2 rounded-xl border text-sm ${cardBg}`}>
                <option value="all">All</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div className="space-y-2">
              {filteredTx.map((t) => (
                <div key={t.id} className={`p-3.5 rounded-xl border flex justify-between items-center ${cardBg}`}>
                  <div>
                    <p className="font-semibold text-sm">{t.note}</p>
                    <p className="text-xs opacity-60">{t.category} • {t.account || "Cash"} • {new Date(t.created_at).toLocaleDateString("en-US")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className={`font-bold text-sm ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                      {t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}
                    </p>
                    <button onClick={() => deleteTx(t.id)} className="text-rose-500 opacity-60 hover:opacity-100"><Trash2 size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "budget" && (
          <div className="space-y-4">
            <form onSubmit={addBudget} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <h2 className="font-bold text-sm">Set Category Budget</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input type="text" placeholder="Category (e.g. Food & Drink)" value={bCat} onChange={(e) => setBCat(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                <input type="number" placeholder="Limit Rp (e.g. 1000000)" value={bLimit} onChange={(e) => setBLimit(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                <button type="submit" className="bg-emerald-600 text-white rounded-xl py-2 text-sm font-semibold">Save Budget</button>
              </div>
            </form>
            <div className="space-y-3">
              {budgets.map((b) => {
                const used = transactions.filter((t) => t.type === "expense" && t.category?.toLowerCase() === b.category.toLowerCase()).reduce((a, c) => a + Number(c.amount), 0);
                const pct = Math.min((used / Number(b.limit_amount)) * 100, 100);
                return (
                  <div key={b.id} className={`p-4 rounded-2xl border ${cardBg}`}>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span>{b.category}</span>
                      <span>Rp {used.toLocaleString("id-ID")} / Rp {Number(b.limit_amount).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="w-full bg-slate-500/15 h-2.5 rounded-full overflow-hidden">
                      <div className={`h-full ${pct > 85 ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "debts" && (
          <div className="space-y-4">
            <form onSubmit={addDebt} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <h2 className="font-bold text-sm">Track Debts, Receivables & Bills</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select value={dKind} onChange={(e) => setDKind(e.target.value as "debt" | "receivable" | "bill")} className={`px-3 py-2 rounded-xl border text-sm ${cardBg}`}>
                  <option value="bill">Bill</option>
                  <option value="debt">My Debt</option>
                  <option value="receivable">Receivable</option>
                </select>
                <input type="text" placeholder="Title (e.g. Internet / John)" value={dTitle} onChange={(e) => setDTitle(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                <input type="number" placeholder="Amount Rp" value={dAmount} onChange={(e) => setDAmount(e.target.value)} className="px-3 py-2 rounded-xl border bg-transparent text-sm" />
                <button type="submit" className="bg-emerald-600 text-white rounded-xl py-2 text-sm font-semibold">Add</button>
              </div>
            </form>
            <div className="space-y-2">
              {debts.map((d) => (
                <div key={d.id} className={`p-3.5 rounded-xl border flex justify-between items-center ${cardBg}`}>
                  <div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 mr-2">{d.kind}</span>
                    <span className={`font-semibold text-sm ${d.is_paid ? "line-through opacity-50" : ""}`}>{d.title}</span>
                    <p className="text-sm font-bold mt-1">Rp {Number(d.amount).toLocaleString("id-ID")}</p>
                  </div>
                  <button onClick={() => toggleDebtPaid(d.id, d.is_paid)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${d.is_paid ? "bg-emerald-500/20 text-emerald-600" : "bg-slate-500/15"}`}>
                    {d.is_paid ? "Paid ✓" : "Mark Paid"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className={`fixed bottom-0 left-0 right-0 border-t p-3 z-50 ${darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
        <div className="max-w-5xl mx-auto flex gap-2">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={loading ? "AI is recording..." : "Chat: Coffee 25k via GoPay..."} disabled={loading} className={`flex-1 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${darkMode ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-900"}`} />
          <button type="submit" disabled={loading} className="bg-emerald-600 text-white p-2.5 rounded-full hover:bg-emerald-700 disabled:opacity-50"><Send size={18} /></button>
        </div>
      </form>
    </div>
  );
}
