import {
  pgTable,
  uuid,
  timestamp,
  text,
  integer,
} from "drizzle-orm/pg-core";

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at").defaultNow(),
  scenarioId: text("scenario_id").notNull(),
  status: text("status").default("active"), // active, completed
});

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").references(() => sessions.id),
  speaker: text("speaker").notNull(), // 'user' | 'ai'
  content: text("content").notNull(),
  comfortScore: integer("comfort_score"), // 1-10, only for AI messages
  interestScore: integer("interest_score"), // 1-10, only for AI messages
  timestamp: timestamp("timestamp").defaultNow(),
});

export const scenarios = pgTable("scenarios", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  characterName: text("character_name").notNull(),
  characterDescription: text("character_description").notNull(),
  setting: text("setting").notNull(),
  characterImageUrl: text("character_image_url"),
  systemPrompt: text("system_prompt").notNull(),
  summary: text("summary").notNull(), // User-facing summary
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type Scenario = typeof scenarios.$inferSelect;
export type NewScenario = typeof scenarios.$inferInsert;