import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";

// One row per saved tracker. The site uses a single shared row with id "shared".
export const trackerState = pgTable("tracker_state", {
  id: text().primaryKey(),
  data: jsonb().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
