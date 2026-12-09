import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY kosong / tidak terbaca");
    }

    const ai = new GoogleGenAI({ apiKey });
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { message } = await req.json();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Ubah catatan keuangan ini menjadi data terstruktur. Jika tidak disebut pemasukan/gaji/dapat uang, anggap pengeluaran. Kalimat: "${message}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ["income", "expense"] },
            amount: { type: Type.NUMBER },
            category: { type: Type.STRING },
            note: { type: Type.STRING },
          },
          required: ["type", "amount", "category", "note"],
        },
      },
    });

    const parsed = JSON.parse(response.text!);

    const { data, error } = await supabase
      .from("transactions")
      .insert([parsed])
      .select()
      .single();

    if (error) throw new Error("Supabase error: " + error.message);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    console.error("=== DETAIL ERROR ===", err.message || err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
