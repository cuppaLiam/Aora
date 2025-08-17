import {
  pgTable,
  uuid,
  timestamp,
  text,
  integer,
} from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  scenarioId: text("scenario_id").notNull(),
  status: text("status").default("active").notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .references(() => sessions.id, { onDelete: "cascade" })
    .notNull(),
  speaker: text("speaker").notNull(),
  content: text("content").notNull(),
  comfortScore: integer("comfort_score"),
  interestScore: integer("interest_score"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const scenarios = pgTable("scenarios", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  characterName: text("character_name").notNull(),
  characterDescription: text("character_description").notNull(),
  setting: text("setting").notNull(),
  characterImageUrl: text("character_image_url"),
  systemPrompt: text("system_prompt").notNull(),
  summary: text("summary"),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type Scenario = typeof scenarios.$inferSelect;
export type NewScenario = typeof scenarios.$inferInsert;