import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Invalid user" }, { status: 401 });

    const { message, imageBase64, mimeType } = await req.json();
    const [txRes, budRes, accRes] = await Promise.all([
      supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(25),
      supabase.from("budgets").select("*"),
      supabase.from("accounts").select("*"),
    ]);

    const userAccounts = (accRes.data || []).map((a) => a.name);
    const contextSummary = JSON.stringify({
      availableAccounts: userAccounts.length > 0 ? userAccounts : ["Cash"],
      budgets: budRes.data || [],
      recentTransactions: txRes.data || [],
    });

    const prompt = `You are InOut AI, a personal finance assistant in Indonesia.
User financial context: ${contextSummary}
User input: "${message || "Scan receipt image"}"

Decide the user intent and return JSON:
1. If the user is recording a transaction OR uploaded a receipt image:
{"action":"record","type":"expense"|"income","amount":number,"category":"Food & Drink"|"Transport"|"Shopping"|"Bills & Utilities"|"Entertainment"|"Health"|"Education"|"Salary"|"Investment"|"Others","account":"match one of availableAccounts if mentioned, otherwise Cash","note":"short clean description"}
2. If the user is asking a question or consulting about their finances/budgets:
{"action":"chat","reply":"helpful concise answer in Indonesian with Rp formatting"}`;

    const contents: unknown[] = [prompt];
    if (imageBase64) {
      contents.push({ inlineData: { data: imageBase64, mimeType: mimeType || "image/jpeg" } });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents as never,
      config: { responseMimeType: "application/json" },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "AI tidak mengembalikan format transaksi." }, { status: 422 });
    }
    const parsed = JSON.parse(jsonMatch[0]);

    if (parsed.action === "record" && Number(parsed.amount) > 0) {
      return NextResponse.json({
        action: "preview",
        preview: {
          type: parsed.type === "income" ? "income" : "expense",
          amount: Math.round(Number(parsed.amount)),
          category: parsed.category || "Others",
          account: parsed.account || userAccounts[0] || "Cash",
          note: parsed.note || message || "Transaction",
        },
        reply: "Ditemukan 1 transaksi. Silakan review dan konfirmasi.",
      });
    }

    return NextResponse.json({ action: "chat", reply: parsed.reply || "Tidak dapat memproses pesan." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan pada AI";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
