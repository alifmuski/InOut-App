"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Send, Wallet, ArrowDownCircle, ArrowUpCircle, Trash2,
  Search, Sun, Moon, PieChart, CreditCard, Receipt, LayoutDashboard
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type TabType = "dashboard" | "history" | "budget" | "debts";

interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  account?: string;
  note: string;
  created_at: string;
}

interface Account {
  id: string;
  name: string;
  initial_balance: number;
}

interface Budget {
  id: string;
  category: string;
  limit_amount: number;
}

interface DebtBill {
  id: string;
  kind: "hutang" | "piutang" | "tagihan";
  title: string;
  amount: number;
  is_paid: boolean;
}

export default function Home() {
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

  const [bCat, setBCat] = useState("");
  const [bLimit, setBLimit] = useState("");
  const [dKind, setDKind] = useState<"hutang" | "piutang" | "tagihan">("tagihan");
  const [dTitle, setDTitle] = useState("");
  const [dAmount, setDAmount] = useState("");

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

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: input }),
    });
    if (res.ok) {
      setInput("");
      await loadAll();
    }
    setLoading(false);
  };

  const deleteTx = async (id: string) => {
    await supabase.from("transactions").delete().eq("id", id);
    await loadAll();
  };

  const addBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bCat || !bLimit) return;
    await supabase.from("budgets").upsert({ category: bCat, limit_amount: Number(bLimit) }, { onConflict: "category" });
    setBCat("");
    setBLimit("");
    await loadAll();
  };

  const addDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle || !dAmount) return;
    await supabase.from("debts_bills").insert({ kind: dKind, title: dTitle, amount: Number(dAmount) });
    setDTitle("");
    setDAmount("");
    await loadAll();
  };

  const toggleDebtPaid = async (id: string, current: boolean) => {
    await supabase.from("debts_bills").update({ is_paid: !current }).eq("id", id);
    await loadAll();
  };

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
  const balance = totalIncome - totalExpense;

  const accountBalances = accounts.map((acc) => {
    const inc = transactions.filter((t) => t.account === acc.name && t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
    const exp = transactions.filter((t) => t.account === acc.name && t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
    return { ...acc, currentBalance: Number(acc.initial_balance) + inc - exp };
  });

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split("T")[0];
    const dayExpense = transactions
      .filter((t) => t.type === "expense" && t.created_at?.startsWith(dateStr))
      .reduce((a, b) => a + Number(b.amount), 0);
    return { label: d.toLocaleDateString("id-ID", { weekday: "short" }), amount: dayExpense };
  });
  const max7Day = Math.max(...last7Days.map((d) => d.amount), 1);

  const filteredTx = transactions.filter((t) => {
    const matchSearch =
      t.note?.toLowerCase().includes(search.toLowerCase()) ||
      t.category?.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === "all" || t.type === filterType;
    return matchSearch && matchType;
  });

  const bgMain = darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900";
  const cardBg = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200/70";

  const navItems: { id: TabType; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "history", label: "History", icon: Receipt },
    { id: "budget", label: "Budget", icon: PieChart },
    { id: "debts", label: "Hutang/Tagihan", icon: CreditCard },
  ];

  return (
    <div className={`min-h-screen w-full pb-28 transition-colors ${bgMain}`}>
      {/* Header Full Width */}
      <div className="bg-emerald-600 text-white px-5 pt-6 pb-8 rounded-b-3xl shadow-md">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2 text-emerald-100 text-sm">
              <Wallet size={18} />
              <span className="font-medium">Total Saldo Semua Akun</span>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-full bg-emerald-700/60 hover:bg-emerald-700"
              title="Ganti Tema"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-5">
            Rp {balance.toLocaleString("id-ID")}
          </h1>

          <div className="grid grid-cols-2 gap-3 bg-emerald-700/50 p-3.5 rounded-2xl text-sm">
            <div className="flex items-center gap-2.5">
              <ArrowDownCircle className="text-emerald-300 shrink-0" size={22} />
              <div>
                <p className="text-emerald-200 text-xs">Total Pemasukan</p>
                <p className="font-semibold">Rp {totalIncome.toLocaleString("id-ID")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <ArrowUpCircle className="text-rose-300 shrink-0" size={22} />
              <div>
                <p className="text-emerald-200 text-xs">Total Pengeluaran</p>
                <p className="font-semibold">Rp {totalExpense.toLocaleString("id-ID")}</p>
              </div>
            </div>
          </div>

          {/* Menu Navigasi Fitur */}
          <div className="grid grid-cols-4 gap-2 mt-5 text-xs font-medium">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl transition ${
                    active ? "bg-white text-emerald-700 shadow" : "bg-emerald-700/40 text-emerald-100"
                  }`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Konten Utama Responsif */}
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        {tab === "dashboard" && (
          <>
            {/* Akun Finansial */}
            <div>
              <h2 className="font-semibold mb-2.5 text-sm opacity-80">Akun Finansial</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {accountBalances.map((acc) => (
                  <div key={acc.id} className={`p-3.5 rounded-2xl border shadow-sm ${cardBg}`}>
                    <p className="text-xs opacity-60">{acc.name}</p>
                    <p className="font-bold text-base mt-0.5">
                      Rp {acc.currentBalance.toLocaleString("id-ID")}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Grafik Pengeluaran 7 Hari */}
            <div className={`p-4 rounded-2xl border shadow-sm ${cardBg}`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-semibold text-sm">Pengeluaran 7 Hari Terakhir</h2>
                <span className="text-xs text-emerald-600 font-semibold">
                  Rp {last7Days.reduce((a, b) => a + b.amount, 0).toLocaleString("id-ID")}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                {last7Days.map((d, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                                        <div
                      className="w-full max-w-[28px] bg-emerald-500 rounded-t-lg transition-all"
                      style={{ height: `${Math.max((d.amount / max7Day) * 100, 8)}%` }}
                      title={`Rp ${d.amount.toLocaleString("id-ID")}`}
                    />
                    <span className="text-[11px] opacity-60">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2.5">
                <h2 className="font-semibold text-sm opacity-80">Transaksi Terbaru</h2>
                <button onClick={() => setTab("history")} className="text-xs text-emerald-600 font-medium">
                  Lihat Semua
                </button>
              </div>
              <div className="space-y-2.5">
                {transactions.slice(0, 5).map((t) => (
                  <div key={t.id} className={`p-3.5 rounded-xl border flex justify-between items-center shadow-sm ${cardBg}`}>
                    <div>
                      <p className="font-medium">{t.note}</p>
                      <div className="flex gap-1.5 mt-1">
                        <span className="text-[11px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full">
                          {t.category}
                        </span>
                        <span className="text-[11px] bg-slate-500/10 px-2 py-0.5 rounded-full opacity-75">
                          {t.account || "Tunai"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className={`font-bold ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                        {t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}
                      </p>
                      <button onClick={() => deleteTx(t.id)} className="opacity-40 hover:opacity-100 text-rose-500">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "history" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border ${cardBg}`}>
                <Search size={16} className="opacity-50" />
                <input
                  type="text"
                  placeholder="Cari catatan atau kategori..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-transparent text-sm w-full focus:outline-none"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className={`px-3 py-2 rounded-xl border text-sm ${cardBg}`}
              >
                <option value="all">Semua</option>
                <option value="income">Masuk</option>
                <option value="expense">Keluar</option>
              </select>
            </div>

            <div className="space-y-2">
              {filteredTx.map((t) => (
                <div key={t.id} className={`p-3.5 rounded-xl border flex justify-between items-center ${cardBg}`}>
                  <div>
                    <p className="font-medium">{t.note}</p>
                    <p className="text-xs opacity-60">
                      {t.category} • {t.account || "Tunai"} • {new Date(t.created_at).toLocaleDateString("id-ID")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className={`font-bold ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                      {t.type === "income" ? "+" : "-"}Rp {Number(t.amount).toLocaleString("id-ID")}
                    </p>
                    <button onClick={() => deleteTx(t.id)} className="text-rose-500 opacity-60 hover:opacity-100">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "budget" && (
          <div className="space-y-4">
            <form onSubmit={addBudget} className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
              <h2 className="font-semibold text-sm">Atur Batas Budget Kategori</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Kategori (misal: Makanan)"
                  value={bCat}
                  onChange={(e) => setBCat(e.target.value)}
                  className="px-3 py-2 rounded-xl border bg-transparent text-sm"
                />
                <input
                  type="number"
                  placeholder="Batas Rp (misal: 1000000)"
                  value={bLimit}
                  onChange={(e) => setBLimit(e.target.value)}
                  className="px-3 py-2 rounded-xl border bg-transparent text-sm"
                />
                <button type="submit" className="bg-emerald-600 text-white rounded-xl py-2 text-sm font-medium">
                  Simpan Budget
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {budgets.map((b) => {
                const used = transactions
                  .filter((t) => t.type === "expense" && t.category?.toLowerCase() === b.category.toLowerCase())
                  .reduce((a, c) => a + Number(c.amount), 0);
                const pct = Math.min((used / Number(b.limit_amount)) * 100, 100);
                return (
                  <div key={b.id} className={`p-4 rounded-2xl border ${cardBg}`}>
                    <div className="flex justify-between text-sm font-medium mb-1.5">
                      <span>{b.category}</span>
                      <span>
                        Rp {used.toLocaleString("id-ID")} / Rp {Number(b.limit_amount).toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${pct > 85 ? "bg-rose-500" : "bg-emerald-500"}`}
                        style={{ width: `${pct}%` }}
                      />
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
              <h2 className="font-semibold text-sm">Catat Hutang, Piutang & Tagihan Rutin</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={dKind}
                  onChange={(e) => setDKind(e.target.value as "hutang" | "piutang" | "tagihan")}
                  className={`px-3 py-2 rounded-xl border text-sm ${cardBg}`}
                >
                  <option value="tagihan">Tagihan</option>
                  <option value="hutang">Hutang Saya</option>
                  <option value="piutang">Piutang (Orang Pinjam)</option>
                </select>
                <input
                  type="text"
                  placeholder="Keterangan (misal: Listrik / Budi)"
                  value={dTitle}
                  onChange={(e) => setDTitle(e.target.value)}
                  className="px-3 py-2 rounded-xl border bg-transparent text-sm"
                />
                <input
                  type="number"
                  placeholder="Nominal Rp"
                  value={dAmount}
                  onChange={(e) => setDAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl border bg-transparent text-sm"
                />
                <button type="submit" className="bg-emerald-600 text-white rounded-xl py-2 text-sm font-medium">
                  Tambah
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {debts.map((d) => (
                <div key={d.id} className={`p-3.5 rounded-xl border flex justify-between items-center ${cardBg}`}>
                  <div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 mr-2">
                      {d.kind}
                    </span>
                    <span className={`font-medium ${d.is_paid ? "line-through opacity-50" : ""}`}>{d.title}</span>
                    <p className="text-sm font-bold mt-1">Rp {Number(d.amount).toLocaleString("id-ID")}</p>
                  </div>
                  <button
                    onClick={() => toggleDebtPaid(d.id, d.is_paid)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      d.is_paid ? "bg-emerald-500/20 text-emerald-600" : "bg-slate-200 dark:bg-slate-800"
                    }`}
                  >
                    {d.is_paid ? "Lunas ✓" : "Tandai Lunas"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className={`fixed bottom-0 left-0 right-0 border-t p-3 z-50 ${
          darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
        }`}
      >
        <div className="max-w-5xl mx-auto flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? "AI sedang mencatat..." : "Chat: Beli kopi 25rb pakai GoPay..."}
            disabled={loading}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 ${darkMode ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-900"}`}
          />
          <button type="submit" disabled={loading} className="bg-emerald-600 text-white p-2.5 rounded-full hover:bg-emerald-700 disabled:opacity-50"><Send size={18} /></button>
        </div>
      </form>
    </div>
  );
}
