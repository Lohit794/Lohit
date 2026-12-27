import { sqliteTable as table, text, integer, index, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core";

export const sessions = table("sessions", {
  id: text().primaryKey(),
  browser: text().notNull(),
  lane: text().notNull(),
  partner: text(),
  initiator: integer().notNull().default(0),
  created: integer().notNull(),
  seen: integer().notNull(),
  ended: integer(),
  packets: integer().notNull().default(0)
}, t => [
  index("available").on(t.lane, t.ended, t.partner, t.seen),
  index("joined").on(t.browser, t.created),
  index("active").on(t.seen),
  index("paired").on(t.partner)
]);

export const signals = table("signals", {
  seq: integer().primaryKey({autoIncrement:true}),
  sender: text().notNull(),
  serial: integer().notNull(),
  payload: text().notNull(),
  sent: integer().notNull()
}, t=>[
  uniqueIndex("packet").on(t.sender,t.serial),
  index("expiry").on(t.sent)
]);

export const blocks = table("blocks", {
  actor: text().notNull(),
  subject: text().notNull(),
  created: integer().notNull(),
}, t=>[primaryKey({columns:[t.actor,t.subject]})]);

export const reports = table("reports", {
  session: text().primaryKey(),
  reporter: text().notNull(),
  reported: text().notNull(),
  reason: text().notNull(),
  submitted: integer().notNull(),
}, t=>[index("flagged").on(t.reported,t.submitted)]);
