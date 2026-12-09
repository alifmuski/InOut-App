import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { message } = await req.json();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Ekstrak transaksi keuangan dari teks: "${message}". 
      Aturan:
      - type: "income" jika pemasukan/gaji/terima uang, selain itu "expense".
      - account: deteksi bank/e-wallet jika disebut (misal: BCA, Mandiri, BRI, GoPay, OVO, DANA, ShopeePay, Tunai). Jika tidak disebut, isi "Tunai".
      - category: pilih kategori singkat (Makanan, Transportasi, Belanja, Tagihan, Hiburan, Gaji, Investasi, Lainnya).`,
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
          required: ["type", "amount", "category", "account", "note"],
        },
      },
    });

    const parsed = JSON.parse(response.text!);

    // Pastikan akun terdaftar di tabel accounts
    await supabase
      .from("accounts")
      .upsert({ name: parsed.account, initial_balance: 0 }, { onConflict: "name", ignoreDuplicates: true });

    const { data, error } = await supabase
      .from("transactions")
      .insert([parsed])
      .select()
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
