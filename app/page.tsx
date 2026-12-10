"use client";
import { useState, useEffect } from "react";
import { createClient, User } from "@supabase/supabase-js";
import {
  Send, Plus, ArrowUpRight, ArrowDownLeft, Receipt, Home as HomeIcon,
  BarChart3, Wallet, CreditCard, ChevronLeft, Trash2, LogOut, Sparkles, Target, Plane, GraduationCap
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type ScreenType = "home" | "goal_detail" | "analytics" | "history" | "accounts";
interface Transaction { id: string; type: "income" | "expense"; amount: number; category: string; account?: string; note: string; created_at: string; }
interface Account { id: string; name: string; type?: string; initial_balance: number; }
interface Goal { id: string; title: string; subtitle: string; saved_amount: number; target_amount: number; months_left: string; color: string; }

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [screen, setScreen] = useState<ScreenType>("home");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [selectedAccIdx, setSelectedAccIdx] = useState(0);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [depositAmt, setDepositAmt] = useState("");
  const addGoalDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoal || !depositAmt) return;
    await supabase.from("goals").update({ saved_amount: Number(activeGoal.saved_amount) + Number(depositAmt) }).eq("id", activeGoal.id);
    setDepositAmt("");
    await loadAll();
  };
  const [modalMode, setModalMode] = useState<"" | "topup" | "send" | "withdraw" | "new_goal" | "goal_topup" | "new_acc">("");
  const [mTitle, setMTitle] = useState("");
  const [mAmount, setMAmount] = useState("");
  const [mSub, setMSub] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null); setAuthChecking(false);
      if (session?.user) void loadAll();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) void loadAll();
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault(); setAuthError("");
    const { error } = isSignUp ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const loadAll = async () => {
    const [txRes, accRes, goalRes] = await Promise.all([
      supabase.from("transactions").select("*").order("created_at", { ascending: false }),
      supabase.from("accounts").select("*"),
      supabase.from("goals").select("*"),
    ]);
    if (txRes.data) setTransactions(txRes.data as Transaction[]);
    if (accRes.data) setAccounts(accRes.data as Account[]);
    if (goalRes.data) {
      const gList = goalRes.data as Goal[];
      setGoals(gList);
      if (activeGoal) setActiveGoal(gList.find((g) => g.id === activeGoal.id) || null);
    }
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

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(mAmount) || 0;
    const accName = accounts[selectedAccIdx]?.name || "Cash";
    if (modalMode === "topup" && amt > 0) {
      await supabase.from("transactions").insert({ type: "income", amount: amt, category: "Top Up", account: accName, note: mTitle || "Balance Top Up" });
    } else if ((modalMode === "send" || modalMode === "withdraw") && amt > 0) {
      await supabase.from("transactions").insert({ type: "expense", amount: amt, category: modalMode === "send" ? "Transfer" : "Withdraw", account: accName, note: mTitle || (modalMode === "send" ? "Send Money" : "Cash Withdraw") });
    } else if (modalMode === "new_goal" && mTitle && amt > 0) {
      const colors = ["emerald", "amber", "blue"];
      await supabase.from("goals").insert({ title: mTitle, subtitle: mSub || "Let us achieve this goal!", target_amount: amt, saved_amount: 0, months_left: "12 months to go", color: colors[goals.length % 3] });
    } else if (modalMode === "goal_topup" && activeGoal && amt > 0) {
      await supabase.from("goals").update({ saved_amount: Number(activeGoal.saved_amount) + amt }).eq("id", activeGoal.id);
      await supabase.from("transactions").insert({ type: "expense", amount: amt, category: "Goal Saving", account: accName, note: `Goal top up: ${activeGoal.title}` });
    } else if (modalMode === "new_acc" && mTitle) {
      await supabase.from("accounts").insert({ name: mTitle, type: mSub || "Bank", initial_balance: amt });
    }
    setModalMode(""); setMTitle(""); setMAmount(""); setMSub("");
    await loadAll();
  };

  const deleteTx = async (id: string) => { await supabase.from("transactions").delete().eq("id", id); await loadAll(); };
  const deleteGoal = async (id: string) => { await supabase.from("goals").delete().eq("id", id); setScreen("home"); await loadAll(); };

  if (authChecking) return <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] font-bold">Loading...</div>;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] p-5 text-[#1D1E20]">
        <form onSubmit={handleAuth} className="w-full max-w-sm bg-white p-7 rounded-[32px] shadow-xl space-y-4">
          <div className="flex items-center gap-3">
            <img src="/icon-512.png" alt="InOut" className="w-11 h-11 rounded-2xl" />
            <div><h1 className="text-xl font-extrabold">InOut</h1><p className="text-xs text-neutral-400">Smart Goals & AI Finance</p></div>
          </div>
          {authError && <p className="text-xs bg-rose-50 text-rose-600 p-2.5 rounded-xl">{authError}</p>}
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F6F7F9] text-sm focus:outline-none" />
          <input type="password" required placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-[#F6F7F9] text-sm focus:outline-none" />
          <button type="submit" className="w-full bg-[#1D1E20] text-white font-bold py-3.5 rounded-full text-sm">{isSignUp ? "Create Account" : "Sign In"}</button>
          <p className="text-center text-xs text-neutral-400">{isSignUp ? "Have an account?" : "New here?"} <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-[#1D1E20] font-bold underline">{isSignUp ? "Sign In" : "Sign Up"}</button></p>
        </form>
      </div>
    );
  }

  const accountBalances = accounts.map((acc) => {
    const inc = transactions.filter((t) => t.account?.toLowerCase() === acc.name.toLowerCase() && t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
    const exp = transactions.filter((t) => t.account?.toLowerCase() === acc.name.toLowerCase() && t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
    return { ...acc, currentBalance: Number(acc.initial_balance) + inc - exp };
  });
  const activeAcc = accountBalances[selectedAccIdx] || null;
  const totalInit = accounts.reduce((a, b) => a + Number(b.initial_balance), 0);
  const totalIncome = transactions.filter((t) => t.type === "income").reduce((a, b) => a + Number(b.amount), 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + Number(b.amount), 0);
  const shownBalance = activeAcc ? activeAcc.currentBalance : totalInit + totalIncome - totalExpense;
  const userName = user.email?.split("@")[0] || "User";

  const months6 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
  const barHeights = [40, 65, 50, 85, 60, 75];

  const getGoalStyle = (color: string, idx: number) => {
    if (color === "amber" || idx % 3 === 1) return { bg: "bg-amber-100 text-amber-600", bar: "bg-amber-400", Icon: Plane };
    if (color === "blue" || idx % 3 === 2) return { bg: "bg-sky-100 text-sky-600", bar: "bg-sky-500", Icon: GraduationCap };
    return { bg: "bg-emerald-100 text-emerald-600", bar: "bg-emerald-500", Icon: Target };
  };

  return (
    <div className="min-h-screen w-full bg-[#F6F7F9] text-[#1D1E20] pb-36">
      <div className="max-w-lg mx-auto px-5 pt-6">
        {screen === "home" && (
          <div className="space-y-6">
            {/* Header Welcome, [Name] */}
            <div className="flex justify-between items-center">
              <h1 className="text-xl font-extrabold tracking-tight capitalize">Welcome, {userName}</h1>
              <div className="flex items-center gap-2">
                <button onClick={() => setModalMode("new_acc")} className="p-2 rounded-full bg-white shadow-xs text-neutral-600" title="Add Account"><Wallet size={17} /></button>
                <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-full bg-white shadow-xs text-neutral-600" title="Logout"><LogOut size={17} /></button>
              </div>
            </div>

            {/* Dark Balance Card + 4 Circular Action Buttons */}
            <div className="bg-[#1D1E20] text-white p-6 rounded-[30px] shadow-2xl shadow-neutral-900/15 space-y-6">
              <div className="flex flex-col items-center text-center space-y-1.5">
                <button
                  onClick={() => accountBalances.length > 0 && setSelectedAccIdx((selectedAccIdx + 1) % (accountBalances.length + 1))}
                  className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-[11px] font-semibold text-neutral-200"
                >
                  <span className="w-3.5 h-2.5 rounded-xs bg-emerald-400 inline-block" />
                  <span>{activeAcc ? `${activeAcc.name} •••• 4291` : "All Accounts •••• 4291"}</span>
                </button>
                <p className="text-xs text-neutral-400 pt-1">My Balance</p>
                <h2 className="text-3xl font-extrabold tracking-tight">Rp {shownBalance.toLocaleString("id-ID")}</h2>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: "Top up", icon: Plus, action: () => setModalMode("topup") },
                  { label: "Send", icon: ArrowUpRight, action: () => setModalMode("send") },
                  { label: "Withdraw", icon: ArrowDownLeft, action: () => setModalMode("withdraw") },
                  { label: "History", icon: Receipt, action: () => setScreen("history") },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <button key={btn.label} onClick={btn.action} className="flex flex-col items-center gap-2 group">
                      <div className="w-12 h-12 rounded-full bg-white text-[#1D1E20] flex items-center justify-center shadow-md group-hover:scale-105 transition">
                        <Icon size={20} />
                      </div>
                      <span className="text-[11px] font-medium text-neutral-300">{btn.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Your Goals Section */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-base">Your goals</h3>
                <button onClick={() => setModalMode("new_goal")} className="text-xs font-semibold text-neutral-400 hover:text-[#1D1E20]">+ Add goal &gt;</button>
              </div>

              {goals.length === 0 && (
                <div onClick={() => setModalMode("new_goal")} className="bg-white p-5 rounded-[24px] text-center cursor-pointer border border-dashed border-neutral-300">
                  <p className="text-xs font-bold">No saving goals yet</p>
                  <p className="text-[11px] text-neutral-400 mt-1">Tap here to create House deposit, Tokyo trip, etc.</p>
                </div>
              )}

              {goals.map((g, idx) => {
                const st = getGoalStyle(g.color, idx);
                const pct = Math.min(Math.round((Number(g.saved_amount) / Math.max(Number(g.target_amount), 1)) * 100), 100);
                const GoalIcon = st.Icon;
                return (
                  <div
                    key={g.id}
                    onClick={() => { setActiveGoal(g); setScreen("goal_detail"); }}
                    className="bg-white p-4 rounded-[24px] shadow-[0_6px_24px_rgba(0,0,0,0.03)] space-y-3 cursor-pointer hover:scale-[1.01] transition"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${st.bg}`}><GoalIcon size={16} /></div>
                        <span className="font-bold text-sm">{g.title}</span>
                      </div>
                      <span className="text-neutral-300 text-xs">&gt;</span>
                    </div>
                    <div className="flex justify-between text-xs font-extrabold">
                      <span>Rp {Number(g.saved_amount).toLocaleString("id-ID")}</span>
                      <span className="text-neutral-400 font-semibold">Rp {Number(g.target_amount).toLocaleString("id-ID")}</span>
                    </div>
                    <div className="w-full h-2 bg-[#F6F7F9] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-[11px] text-neutral-400 font-medium">
                      <span>{g.months_left}</span>
                      <span className="font-bold text-[#1D1E20]">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {screen === "goal_detail" && activeGoal && (
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen("home")} className="p-2 rounded-full bg-white"><ChevronLeft size={18} /></button>
              <span className="font-bold text-sm">Goals Detail</span>
              <button onClick={() => deleteGoal(activeGoal.id)} className="p-2 rounded-full bg-white text-rose-500"><Trash2 size={16} /></button>
            </div>

            <div className="bg-white p-5 rounded-[28px] space-y-4 shadow-xs">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center"><Target size={20} /></div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600">Active Goal</span>
              </div>
              <div>
                <h2 className="font-extrabold text-lg">{activeGoal.title}</h2>
                <p className="text-xs text-neutral-400">Saved Rp {Number(activeGoal.saved_amount).toLocaleString("id-ID")} of Rp {Number(activeGoal.target_amount).toLocaleString("id-ID")}</p>
              </div>
              <div className="w-full h-2.5 bg-[#F6F7F9] rounded-full overflow-hidden">
                <div className="h-full bg-[#1D1E20] rounded-full" style={{ width: `${Math.min((Number(activeGoal.saved_amount) / Number(activeGoal.target_amount)) * 100, 100)}%` }} />
              </div>
              <form onSubmit={addGoalDeposit} className="flex gap-2 pt-1">
                <input type="number" required placeholder="Add deposit Rp..." value={depositAmt} onChange={(e) => setDepositAmt(e.target.value)} className="flex-1 px-4 py-2.5 rounded-2xl bg-[#F6F7F9] text-xs focus:outline-none" />
                <button type="submit" className="bg-[#1D1E20] text-white px-4 py-2.5 rounded-2xl text-xs font-bold">+ Save</button>
              </form>
            </div>
          </div>
        )}

      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200/70 px-4 py-2.5 z-50">
        <div className="max-w-md mx-auto space-y-2">
          <form onSubmit={handleSend} className="flex items-center gap-2 bg-[#F6F7F9] p-1 rounded-full">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={loading ? "Recording..." : "AI Chat: Coffee 25k via GoPay..."} disabled={loading} className="flex-1 bg-transparent px-3.5 py-1.5 text-xs focus:outline-none" />
            <button type="submit" disabled={loading} className="bg-[#1D1E20] text-white p-2 rounded-full"><Send size={14} /></button>
          </form>
          <div className="flex justify-around items-center text-[11px] font-bold pt-0.5">
            <button onClick={() => setScreen("home")} className={screen === "home" ? "text-[#1D1E20]" : "text-neutral-400"}>Home</button>
            <button onClick={() => setScreen("analytics")} className={screen === "analytics" ? "text-[#1D1E20]" : "text-neutral-400"}>Analytics</button>
            <button onClick={() => setScreen("history")} className={screen === "history" ? "text-[#1D1E20]" : "text-neutral-400"}>History</button>
          </div>
        </div>
      </div>
    </div>
  );
}
