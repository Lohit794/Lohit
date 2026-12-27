import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const enquiries = sqliteTable("pdf_requests", {
  email: text("email").primaryKey().notNull(),
  requestedAt: integer("requested_at", { mode: "timestamp" }).notNull(),
}, (row) => [index("by_request_time").on(row.requestedAt)]);
