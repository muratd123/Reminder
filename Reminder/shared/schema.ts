import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  farcasterUsername: text("farcaster_username").notNull().unique(),
  farcasterFid: text("farcaster_fid").notNull().unique(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  timezone: text("timezone").notNull().default("UTC"),
  notificationsEnabled: boolean("notifications_enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  description: text("description"),
});

export const reminders = pgTable("reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  categoryId: varchar("category_id").notNull().references(() => categories.id),
  title: text("title").notNull(),
  description: text("description"),
  eventTime: timestamp("event_time").notNull(),
  priority: text("priority").notNull().default("medium"), // high, medium, low
  isRecurring: boolean("is_recurring").notNull().default(false),
  recurringPattern: text("recurring_pattern"), // daily, weekly, monthly
  isActive: boolean("is_active").notNull().default(true),
  notificationSent: boolean("notification_sent").notNull().default(false),
  customData: text("custom_data"), // JSON string for additional event-specific data
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const reminderFollows = pgTable("reminder_follows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reminderId: varchar("reminder_id").notNull().references(() => reminders.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notificationTokens = pgTable("notification_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  farcasterFid: text("farcaster_fid").notNull(),
  token: text("token").notNull(),
  url: text("url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
});

export const insertReminderSchema = createInsertSchema(reminders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  notificationSent: true,
}).extend({
  eventTime: z.string().transform((str) => new Date(str)),
  priority: z.enum(["high", "medium", "low"]),
  recurringPattern: z.enum(["daily", "weekly", "monthly"]).optional(),
});

export const insertReminderFollowSchema = createInsertSchema(reminderFollows).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationTokenSchema = createInsertSchema(notificationTokens).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type Reminder = typeof reminders.$inferSelect;

export type InsertReminderFollow = z.infer<typeof insertReminderFollowSchema>;
export type ReminderFollow = typeof reminderFollows.$inferSelect;

export type InsertNotificationToken = z.infer<typeof insertNotificationTokenSchema>;
export type NotificationToken = typeof notificationTokens.$inferSelect;

export type ReminderWithCategory = Reminder & {
  category: Category;
  followersCount?: number;
  isFollowing?: boolean;
};
