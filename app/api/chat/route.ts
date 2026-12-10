import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const authHeader = req.headers.get("Authorization") || "";

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

    const { message } = await req.json();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Extract financial transaction from this text (can be English or Indonesian): "${message}".
      Rules:
      - type: "income" if earning/salary/received money, otherwise "expense".
      - account: detect bank/e-wallet if mentioned (e.g., BCA, Mandiri, BRI, GoPay, OVO, DANA, ShopeePay, Cash). Default to "Cash" if unspecified.
      - category: choose a clean English category (Food & Drink, Transport, Shopping, Bills, Entertainment, Salary, Investment, Other).
      - note: translate or summarize the item cleanly in English.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ["income", "expense"] },
            amount: { type: Type.NUMBER },
            category: { type: Type.STRING },
            account: { type: Type.STRING },
            note: { type: Type.STRING },
          },
          required: ["type", "amount", "category", "note", "account"],
        },
      },
    });

    const parsed = JSON.parse(response.text!);

    // Cek apakah akun sudah ada milik user ini, jika belum buatkan otomatis
    const { data: existingAcc } = await supabase
      .from("accounts")
      .select("id")
      .eq("user_id", user.id)
      .ilike("name", parsed.account)
      .maybeSingle();

    if (!existingAcc) {
      await supabase.from("accounts").insert({
        user_id: user.id,
        name: parsed.account,
        type: ["GoPay", "OVO", "DANA", "ShopeePay"].some((w) => parsed.account.toLowerCase().includes(w.toLowerCase())) ? "E-Wallet" : "Bank",
        initial_balance: 0,
      });
    }

    const { data, error } = await supabase
      .from("transactions")
      .insert([{ ...parsed, user_id: user.id }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
