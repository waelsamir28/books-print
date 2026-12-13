import { db } from "@/db";
import { parts } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const body = await req.json();
  const [row] = await db.insert(parts).values({
    bookId: body.bookId, title: body.title, fromPage: body.fromPage, toPage: body.toPage,
    pageCount: body.pageCount, binding: body.binding, colorMode: body.colorMode, duplex: !!body.duplex,
    thumbnail: body.thumbnail || "", fileName: body.fileName || "",
  }).returning();
  return Response.json(row);
}
export async function DELETE(req: Request) {
  const { id } = await req.json();
  await db.delete(parts).where(eq(parts.id, id));
  return Response.json({ ok: true });
}
