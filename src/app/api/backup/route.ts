import { db } from "@/db";
import { books, parts, printLogs, settingsKv } from "@/db/schema";

export async function GET() {
  const [b, p, l, s] = await Promise.all([db.select().from(books), db.select().from(parts), db.select().from(printLogs), db.select().from(settingsKv)]);
  return Response.json({ exportedAt: new Date().toISOString(), books: b, parts: p, logs: l, settings: s });
}
export async function POST(req: Request) {
  const body = await req.json();
  if (body.books?.length) {
    await db.delete(parts); await db.delete(books);
    for (const b of body.books) await db.insert(books).values({ id: b.id, title: b.title, teacher: b.teacher, stage: b.stage, grade: b.grade, subject: b.subject, badges: b.badges, printNote: b.printNote, isFavorite: b.isFavorite, printCount: b.printCount, totalPages: b.totalPages, thumbnail: b.thumbnail });
    for (const p of body.parts || []) await db.insert(parts).values({ id: p.id, bookId: p.bookId, title: p.title, fromPage: p.fromPage, toPage: p.toPage, pageCount: p.pageCount, binding: p.binding, colorMode: p.colorMode, duplex: p.duplex, thumbnail: p.thumbnail, fileName: p.fileName });
  }
  return Response.json({ ok: true, restored: body.books?.length || 0 });
}
