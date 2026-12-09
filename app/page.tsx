"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Send, Wallet, ArrowDownCircle, ArrowUpCircle } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchTransactions = async () => {
    const { data } = await supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setTransactions(data);
  };

  useEffect(() => {
    fetchTransactions();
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
      await fetchTransactions();
    }
    setLoading(false);
  };

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const balance = totalIncome - totalExpense;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 max-w-md mx-auto shadow-lg">
      {/* Header & Saldo */}
      <div className="bg-emerald-600 text-white p-6 rounded-b-3xl shadow-md">
        <div className="flex items-center gap-2 text-emerald-100 text-sm mb-1">
          <Wallet size={16} />
          <span>Sisa Saldo Anda</span>
        </div>
        <h1 className="text-3xl font-bold mb-4">
          Rp {balance.toLocaleString("id-ID")}
        </h1>

        <div className="grid grid-cols-2 gap-3 bg-emerald-700/50 p-3 rounded-2xl text-sm">
          <div className="flex items-center gap-2">
            <ArrowDownCircle className="text-emerald-300" size={20} />
            <div>
              <p className="text-emerald-200 text-xs">Pemasukan</p>
              <p className="font-semibold">Rp {totalIncome.toLocaleString("id-ID")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpCircle className="text-rose-300" size={20} />
            <div>
              <p className="text-emerald-200 text-xs">Pengeluaran</p>
              <p className="font-semibold">Rp {totalExpense.toLocaleString("id-ID")}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Riwayat Transaksi */}
      <div className="p-4">
        <h2 className="font-semibold text-slate-700 mb-3">Transaksi Terbaru</h2>
        <div className="space-y-2.5">
          {transactions.length === 0 && (
            <p className="text-center text-slate-400 text-sm py-8">
              Belum ada catatan. Ketik chat di bawah, misal: &quot;Beli kopi 25rb&quot;
            </p>
          )}
          {transactions.map((t) => (
            <div
              key={t.id}
              className="bg-white p-3.5 rounded-xl border border-slate-100 flex justify-between items-center shadow-sm"
            >
              <div>
                <p className="font-medium text-slate-800">{t.note}</p>
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {t.category}
                </span>
              </div>
              <p
                className={`font-bold ${
                  t.type === "income" ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {t.type === "income" ? "+" : "-"}Rp{" "}
                {Number(t.amount).toLocaleString("id-ID")}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Kolom Chat Melayang di Bawah */}
      <form
        onSubmit={handleSend}
        className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-200 p-3 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik: Makan siang 35rb..."
          className="flex-1 bg-slate-100 rounded-full px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-emerald-600 text-white p-2.5 rounded-full hover:bg-emerald-700 disabled:opacity-50"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
