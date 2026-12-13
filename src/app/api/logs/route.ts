import { db } from "@/db";
import { printLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const logs = await db.select().from(printLogs).orderBy(printLogs.id);
  return Response.json(logs);
}
export async function POST(req: Request) {
  const body = await req.json();
  const [row] = await db.insert(printLogs).values({ partTitle: body.partTitle, bookTitle: body.bookTitle || "", sheets: body.sheets, cost: body.cost }).returning();
  return Response.json(row);
}
export async function DELETE(req: Request) {
  const { id } = await req.json();
  await db.delete(printLogs).where(eq(printLogs.id, id));
  return Response.json({ ok: true });
}
