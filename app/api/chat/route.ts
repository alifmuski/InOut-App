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
      supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.from("budgets").select("*"),
      supabase.from("accounts").select("*"),
    ]);

    const contextSummary = JSON.stringify({
      accounts: accRes.data || [],
      budgets: budRes.data || [],
      recentTransactions: txRes.data || [],
    });

    const prompt = `You are InOut AI, a personal finance assistant in Indonesia.
User financial context: ${contextSummary}
User input: "${message || "Scan receipt image"}"

Decide the user intent:
1. If the user is recording a transaction OR uploaded a receipt image, extract it and return ONLY valid JSON:
{"action":"record","type":"expense"|"income","amount":number,"category":"Food & Drink"|"Transport"|"Shopping"|"Bills & Utilities"|"Entertainment"|"Health"|"Education"|"Salary"|"Investment"|"Others","account":"Cash"|"BCA"|"GoPay"|"OVO"|"Dana"|"Mandiri"|"Other","note":"short description","reply":"short confirmation in Indonesian"}
2. If the user is asking a question or consulting about their finances, budgets, or spending, calculate accurately from the context and return ONLY valid JSON:
{"action":"chat","reply":"helpful concise answer in Indonesian with Rp formatting"}`;

    const contents: any[] = [prompt];
    if (imageBase64) {
      contents.push({ inlineData: { data: imageBase64, mimeType: mimeType || "image/jpeg" } });
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
    });

    const raw = (response.text || "").replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(raw);

    if (parsed.action === "record" && parsed.amount > 0) {
      return NextResponse.json({
        action: "preview",
        preview: {
          type: parsed.type === "income" ? "income" : "expense",
          amount: Math.round(Number(parsed.amount)),
          category: parsed.category || "Others",
          account: parsed.account || "Cash",
          note: parsed.note || message || "Receipt scan",
        },
        reply: "Ditemukan 1 transaksi. Silakan review dan konfirmasi.",
      });
    }

    return NextResponse.json({ action: "chat", reply: parsed.reply || "Berhasil diproses!" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error" }, { status: 500 });
  }
}
