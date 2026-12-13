import { db } from "@/db";
import { settingsKv } from "@/db/schema";
import { eq } from "drizzle-orm";

export const DEFAULTS: Record<string, string> = {
  libraryName: "مكتبة النور",
  phone: "01222355769",
  foxitPath: "C:\\Program Files\\Foxit Software\\Foxit PDF Reader\\FoxitPDFReader.exe",
  printerName: "HP LaserJet Pro M404",
  priceBwSingle: "0.75", priceBwDuplex: "1.25", priceColorSingle: "3", priceColorDuplex: "5",
  wireSmall: "10", wireMedium: "15", wireLarge: "20", staple: "5", coverPlastic: "5",
  teacherDiscount: "20", rounding: "5", theme: "dark", watchFolder: "D:\\ALG-BOOKS\\Watch",
  dbPath: "D:\\ALG-BOOKS\\Data",
};

export async function GET() {
  const rows = await db.select().from(settingsKv);
  const map: Record<string, string> = { ...DEFAULTS };
  rows.forEach(r => { map[r.key] = r.value; });
  return Response.json(map);
}
export async function PUT(req: Request) {
  const body = await req.json();
  for (const [k, v] of Object.entries(body)) {
    const existing = await db.select().from(settingsKv).where(eq(settingsKv.key, k));
    if (existing.length) await db.update(settingsKv).set({ value: String(v) }).where(eq(settingsKv.key, k));
    else await db.insert(settingsKv).values({ key: k, value: String(v) });
  }
  return Response.json({ ok: true });
}
