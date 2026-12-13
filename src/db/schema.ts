import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  teacher: text("teacher").notNull().default(""),
  stage: text("stage").notNull().default("المرحلة الثانوية"),
  grade: text("grade").notNull().default("الثالث الثانوي"),
  subject: text("subject").notNull().default("رياضيات"),
  badges: jsonb("badges").$type<string[]>().default([]),
  printNote: text("print_note").default(""),
  isFavorite: boolean("is_favorite").default(false),
  printCount: integer("print_count").default(0),
  totalPages: integer("total_pages").default(0),
  thumbnail: text("thumbnail").default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

export const parts = pgTable("parts", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").references(() => books.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  fromPage: integer("from_page").default(1),
  toPage: integer("to_page").default(10),
  pageCount: integer("page_count").default(10),
  binding: text("binding").default("سلك بلاستيك"),
  colorMode: text("color_mode").default("أبيض وأسود"),
  duplex: boolean("duplex").default(true),
  thumbnail: text("thumbnail").default(""),
  fileName: text("file_name").default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

export const printLogs = pgTable("print_logs", {
  id: serial("id").primaryKey(),
  partTitle: text("part_title").notNull(),
  bookTitle: text("book_title").default(""),
  sheets: integer("sheets").default(0),
  cost: integer("cost").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const settingsKv = pgTable("settings_kv", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
});
