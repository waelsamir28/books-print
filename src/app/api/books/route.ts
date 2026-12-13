import { db } from "@/db";
import { books, parts } from "@/db/schema";
import { eq } from "drizzle-orm";

const SEED = [
  { title: "الفيزياء المتكاملة - الصف الثالث الثانوي", teacher: "م/ أحمد سامي", stage: "المرحلة الثانوية", grade: "الثالث الثانوي", subject: "فيزياء", badges: ["نسخة 2026","محلولة","ألوان"], printNote: "اطبع الغلاف ألوان", isFavorite: true, printCount: 142, totalPages: 320 },
  { title: "الكيمياء العضوية - شرح وتدريبات", teacher: "د/ محمود رضا", stage: "المرحلة الثانوية", grade: "الثالث الثانوي", subject: "كيمياء", badges: ["نسخة 2026","بدون إجابات"], printNote: "ص 15 ملغية", isFavorite: true, printCount: 98, totalPages: 210 },
  { title: "الرياضيات - التفاضل والتكامل", teacher: "م/ محمد الشاذلي", stage: "المرحلة الثانوية", grade: "الثالث الثانوي", subject: "رياضيات", badges: ["محلولة","Booklet كتيب"], printNote: "", isFavorite: true, printCount: 176, totalPages: 280 },
  { title: "الأحياء - علم الخلية", teacher: "أ/ سارة عبد الله", stage: "المرحلة الثانوية", grade: "الثاني الثانوي", subject: "أحياء", badges: ["ألوان","نسخة 2026"], printNote: "اطبع الرسومات ألوان", isFavorite: false, printCount: 64, totalPages: 180 },
  { title: "اللغة العربية - النحو والصرف", teacher: "أ/ خالد النجار", stage: "المرحلة الإعدادية", grade: "الثالث الإعدادي", subject: "لغة عربية", badges: ["محلولة"], printNote: "", isFavorite: false, printCount: 52, totalPages: 150 },
  { title: "العلوم المتكاملة - الصف الأول الإعدادي", teacher: "م/ هبة فؤاد", stage: "المرحلة الإعدادية", grade: "الأول الإعدادي", subject: "علوم", badges: ["نسخة 2026","بدون إجابات"], printNote: "اطبع الغلاف ألوان", isFavorite: true, printCount: 87, totalPages: 190 },
  { title: "الرياضيات - الصف السادس الابتدائي", teacher: "أ/ عمر فاروق", stage: "المرحلة الابتدائية", grade: "السادس الابتدائي", subject: "رياضيات", badges: ["محلولة","ألوان"], printNote: "", isFavorite: false, printCount: 41, totalPages: 220 },
  { title: "اللغة الإنجليزية - Grammar Master", teacher: "Mr. Karim Adel", stage: "المرحلة الثانوية", grade: "الثاني الثانوي", subject: "لغة إنجليزية", badges: ["Booklet كتيب","نسخة 2026"], printNote: "ص 42-43 ملغية", isFavorite: false, printCount: 73, totalPages: 260 },
  { title: "التاريخ - الحضارة المصرية", teacher: "أ/ ياسر حلمي", stage: "المرحلة الثانوية", grade: "الأول الثانوي", subject: "تاريخ", badges: ["محلولة"], printNote: "", isFavorite: false, printCount: 29, totalPages: 140 },
  { title: "الفيزياء - الصف الثاني الثانوي", teacher: "م/ أحمد سامي", stage: "المرحلة الثانوية", grade: "الثاني الثانوي", subject: "فيزياء", badges: ["بدون إجابات","نسخة 2026"], printNote: "اطبع الغلاف ألوان", isFavorite: false, printCount: 58, totalPages: 240 },
  { title: "الرياضيات - الصف الثالث الإعدادي", teacher: "م/ محمد الشاذلي", stage: "المرحلة الإعدادية", grade: "الثالث الإعدادي", subject: "رياضيات", badges: ["محلولة","Booklet كتيب"], printNote: "", isFavorite: true, printCount: 121, totalPages: 200 },
  { title: "العلوم - الصف الرابع الابتدائي", teacher: "م/ هبة فؤاد", stage: "المرحلة الابتدائية", grade: "الرابع الابتدائي", subject: "علوم", badges: ["ألوان"], printNote: "اطبع الغلاف ألوان", isFavorite: false, printCount: 33, totalPages: 160 },
];

async function ensureSeed() {
  const existing = await db.select().from(books);
  if (existing.length > 0) return;
  for (const b of SEED) {
    const [row] = await db.insert(books).values(b).returning();
    const p1 = Math.ceil(b.totalPages / 2);
    await db.insert(parts).values([
      { bookId: row.id, title: `${b.subject} - الجزء الأول`, fromPage: 1, toPage: p1, pageCount: p1, binding: "سلك بلاستيك", colorMode: b.badges.includes("ألوان") ? "ألوان" : "أبيض وأسود", duplex: true },
      { bookId: row.id, title: `${b.subject} - الجزء الثاني`, fromPage: p1 + 1, toPage: b.totalPages, pageCount: b.totalPages - p1, binding: "سلك بلاستيك", colorMode: b.badges.includes("ألوان") ? "ألوان" : "أبيض وأسود", duplex: true },
    ]);
  }
}

export async function GET() {
  await ensureSeed();
  const all = await db.select().from(books).orderBy(books.id);
  const allParts = await db.select().from(parts);
  return Response.json({ books: all, parts: allParts });
}

export async function POST(req: Request) {
  const body = await req.json();
  const [row] = await db.insert(books).values({
    title: body.title, teacher: body.teacher || "", stage: body.stage, grade: body.grade, subject: body.subject,
    badges: body.badges || [], printNote: body.printNote || "", isFavorite: !!body.isFavorite, totalPages: body.totalPages || 0, thumbnail: body.thumbnail || "",
  }).returning();
  return Response.json(row);
}

export async function PATCH(req: Request) {
  const body = await req.json();
  if (body.action === "incrementPrint") {
    const [row] = await db.update(books).set({ printCount: (body.current || 0) + 1 }).where(eq(books.id, body.id)).returning();
    return Response.json(row);
  }
  if (body.action === "toggleFav") {
    const [row] = await db.update(books).set({ isFavorite: !body.current }).where(eq(books.id, body.id)).returning();
    return Response.json(row);
  }
  const [row] = await db.update(books).set({ ...body }).where(eq(books.id, body.id)).returning();
  return Response.json(row);
}

export async function DELETE(req: Request) {
  const { id } = await req.json();
  await db.delete(parts).where(eq(parts.bookId, id));
  await db.delete(books).where(eq(books.id, id));
  return Response.json({ ok: true });
}
