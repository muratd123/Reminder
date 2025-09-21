import { type User, type InsertUser, type Category, type InsertCategory, type Reminder, type InsertReminder, type ReminderFollow, type InsertReminderFollow, type ReminderWithCategory, type NotificationToken, type InsertNotificationToken } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByFarcasterFid(fid: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Category operations
  getCategories(): Promise<Category[]>;
  getCategory(id: string): Promise<Category | undefined>;
  getCategoryByName(name: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;

  // Reminder operations
  getReminder(id: string): Promise<ReminderWithCategory | undefined>;
  getRemindersByUser(userId: string): Promise<ReminderWithCategory[]>;
  getActiveRemindersByUser(userId: string): Promise<ReminderWithCategory[]>;
  getArchivedRemindersByUser(userId: string): Promise<ReminderWithCategory[]>;
  getRecentRemindersByUser(userId: string, limit?: number): Promise<ReminderWithCategory[]>;
  getTrendingReminders(limit?: number): Promise<ReminderWithCategory[]>;
  searchReminders(userId: string, query: string, categoryId?: string): Promise<ReminderWithCategory[]>;
  createReminder(reminder: InsertReminder): Promise<Reminder>;
  updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder | undefined>;
  deleteReminder(id: string): Promise<boolean>;
  archiveExpiredReminders(userId: string): Promise<number>;

  // Reminder follow operations
  followReminder(follow: InsertReminderFollow): Promise<ReminderFollow>;
  unfollowReminder(userId: string, reminderId: string): Promise<boolean>;
  isFollowingReminder(userId: string, reminderId: string): Promise<boolean>;
  getReminderFollowersCount(reminderId: string): Promise<number>;

  // Notification token operations
  createNotificationToken(token: InsertNotificationToken): Promise<NotificationToken>;
  getNotificationTokensByUser(userId: string): Promise<NotificationToken[]>;
  getNotificationTokenByFid(farcasterFid: string): Promise<NotificationToken | undefined>;
  updateNotificationToken(id: string, updates: Partial<InsertNotificationToken>): Promise<NotificationToken | undefined>;
  deactivateNotificationTokensByFid(farcasterFid: string): Promise<boolean>;
  getActiveNotificationTokens(): Promise<NotificationToken[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private categories: Map<string, Category>;
  private reminders: Map<string, Reminder>;
  private reminderFollows: Map<string, ReminderFollow>;
  private notificationTokens: Map<string, NotificationToken>;

  constructor() {
    this.users = new Map();
    this.categories = new Map();
    this.reminders = new Map();
    this.reminderFollows = new Map();
    this.notificationTokens = new Map();
    this.initializeDefaultCategories();
  }

  private initializeDefaultCategories() {
    const defaultCategories: InsertCategory[] = [
      { name: "Mint", icon: "fas fa-coins", color: "from-purple-500 to-indigo-600", description: "NFT and token minting events" },
      { name: "Launch", icon: "fas fa-rocket", color: "from-emerald-500 to-teal-600", description: "Protocol and project launches" },
      { name: "Airdrop", icon: "fas fa-gift", color: "from-amber-500 to-orange-600", description: "Token airdrops and distribution" },
      { name: "Governance", icon: "fas fa-vote-yea", color: "from-pink-500 to-rose-600", description: "DAO voting and governance proposals" },
      { name: "Staking", icon: "fas fa-chart-line", color: "from-blue-500 to-cyan-600", description: "Staking rewards and unlock events" },
      { name: "Pre-sale", icon: "fas fa-tag", color: "from-violet-500 to-purple-600", description: "Private sales and early access events" },
    ];

    defaultCategories.forEach(cat => {
      this.createCategory(cat);
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByFarcasterFid(fid: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.farcasterFid === fid);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      avatarUrl: insertUser.avatarUrl || null,
      timezone: insertUser.timezone || "UTC",
      notificationsEnabled: insertUser.notificationsEnabled ?? true,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;

    const updatedUser: User = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Category operations
  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async getCategory(id: string): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async getCategoryByName(name: string): Promise<Category | undefined> {
    return Array.from(this.categories.values()).find(cat => cat.name === name);
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const id = randomUUID();
    const category: Category = { 
      ...insertCategory, 
      id,
      description: insertCategory.description || null
    };
    this.categories.set(id, category);
    return category;
  }

  // Reminder operations
  async getReminder(id: string): Promise<ReminderWithCategory | undefined> {
    const reminder = this.reminders.get(id);
    if (!reminder) return undefined;

    const category = this.categories.get(reminder.categoryId);
    if (!category) return undefined;

    const followersCount = await this.getReminderFollowersCount(id);
    
    return {
      ...reminder,
      category,
      followersCount,
    };
  }

  async getRemindersByUser(userId: string): Promise<ReminderWithCategory[]> {
    const userReminders = Array.from(this.reminders.values())
      .filter(reminder => reminder.userId === userId);

    return this.enrichRemindersWithCategories(userReminders, userId);
  }

  async getActiveRemindersByUser(userId: string): Promise<ReminderWithCategory[]> {
    // Lazy archiving: mark expired non-recurring reminders as inactive
    await this.archiveExpiredReminders(userId);
    
    const userReminders = Array.from(this.reminders.values())
      .filter(reminder => reminder.userId === userId && reminder.isActive && reminder.eventTime > new Date())
      .sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());

    return this.enrichRemindersWithCategories(userReminders, userId);
  }

  async getArchivedRemindersByUser(userId: string): Promise<ReminderWithCategory[]> {
    // Lazy archiving before returning archived reminders
    await this.archiveExpiredReminders(userId);
    
    const userReminders = Array.from(this.reminders.values())
      .filter(reminder => reminder.userId === userId && !reminder.isActive)
      .sort((a, b) => b.eventTime.getTime() - a.eventTime.getTime()); // Most recent first

    return this.enrichRemindersWithCategories(userReminders, userId);
  }

  async archiveExpiredReminders(userId: string): Promise<number> {
    const now = new Date();
    let archivedCount = 0;
    
    for (const reminder of Array.from(this.reminders.values())) {
      if (reminder.userId === userId && 
          reminder.isActive && 
          !reminder.isRecurring && 
          reminder.eventTime < now) {
        this.reminders.set(reminder.id, { ...reminder, isActive: false });
        archivedCount++;
      }
    }
    
    return archivedCount;
  }

  async getRecentRemindersByUser(userId: string, limit = 10): Promise<ReminderWithCategory[]> {
    const userReminders = Array.from(this.reminders.values())
      .filter(reminder => reminder.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);

    return this.enrichRemindersWithCategories(userReminders, userId);
  }

  async getTrendingReminders(limit = 10): Promise<ReminderWithCategory[]> {
    const followCounts = new Map<string, number>();
    
    // Count followers for each reminder
    Array.from(this.reminderFollows.values()).forEach(follow => {
      const count = followCounts.get(follow.reminderId) || 0;
      followCounts.set(follow.reminderId, count + 1);
    });

    // Sort reminders by follower count
    const trendingReminders = Array.from(this.reminders.values())
      .filter(reminder => reminder.isActive)
      .sort((a, b) => (followCounts.get(b.id) || 0) - (followCounts.get(a.id) || 0))
      .slice(0, limit);

    return this.enrichRemindersWithCategories(trendingReminders);
  }

  async searchReminders(userId: string, query: string, categoryId?: string): Promise<ReminderWithCategory[]> {
    const lowerQuery = query.toLowerCase();
    const userReminders = Array.from(this.reminders.values())
      .filter(reminder => {
        const matchesUser = reminder.userId === userId;
        const matchesQuery = reminder.title.toLowerCase().includes(lowerQuery) || 
                           (reminder.description && reminder.description.toLowerCase().includes(lowerQuery));
        const matchesCategory = !categoryId || reminder.categoryId === categoryId;
        
        return matchesUser && matchesQuery && matchesCategory;
      });

    return this.enrichRemindersWithCategories(userReminders, userId);
  }

  async createReminder(insertReminder: InsertReminder): Promise<Reminder> {
    const id = randomUUID();
    const now = new Date();
    const reminder: Reminder = {
      ...insertReminder,
      id,
      description: insertReminder.description || null,
      recurringPattern: insertReminder.recurringPattern || null,
      customData: insertReminder.customData || null,
      isRecurring: insertReminder.isRecurring ?? false,
      isActive: insertReminder.isActive ?? true,
      createdAt: now,
      updatedAt: now,
      notificationSent: false,
    };
    this.reminders.set(id, reminder);
    return reminder;
  }

  async updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder | undefined> {
    const reminder = this.reminders.get(id);
    if (!reminder) return undefined;

    const updatedReminder: Reminder = {
      ...reminder,
      ...updates,
      updatedAt: new Date(),
    };
    this.reminders.set(id, updatedReminder);
    return updatedReminder;
  }

  async deleteReminder(id: string): Promise<boolean> {
    return this.reminders.delete(id);
  }

  // Reminder follow operations
  async followReminder(insertFollow: InsertReminderFollow): Promise<ReminderFollow> {
    const id = randomUUID();
    const follow: ReminderFollow = {
      ...insertFollow,
      id,
      createdAt: new Date(),
    };
    this.reminderFollows.set(id, follow);
    return follow;
  }

  async unfollowReminder(userId: string, reminderId: string): Promise<boolean> {
    const follow = Array.from(this.reminderFollows.values())
      .find(f => f.userId === userId && f.reminderId === reminderId);
    
    if (!follow) return false;
    return this.reminderFollows.delete(follow.id);
  }

  async isFollowingReminder(userId: string, reminderId: string): Promise<boolean> {
    return Array.from(this.reminderFollows.values())
      .some(f => f.userId === userId && f.reminderId === reminderId);
  }

  async getReminderFollowersCount(reminderId: string): Promise<number> {
    return Array.from(this.reminderFollows.values())
      .filter(f => f.reminderId === reminderId).length;
  }

  // Notification token operations
  async createNotificationToken(insertToken: InsertNotificationToken): Promise<NotificationToken> {
    const id = randomUUID();
    const now = new Date();
    const token: NotificationToken = {
      ...insertToken,
      id,
      isActive: insertToken.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.notificationTokens.set(id, token);
    return token;
  }

  async getNotificationTokensByUser(userId: string): Promise<NotificationToken[]> {
    return Array.from(this.notificationTokens.values())
      .filter(token => token.userId === userId && token.isActive);
  }

  async getNotificationTokenByFid(farcasterFid: string): Promise<NotificationToken | undefined> {
    return Array.from(this.notificationTokens.values())
      .find(token => token.farcasterFid === farcasterFid && token.isActive);
  }

  async updateNotificationToken(id: string, updates: Partial<InsertNotificationToken>): Promise<NotificationToken | undefined> {
    const token = this.notificationTokens.get(id);
    if (!token) return undefined;

    const updatedToken: NotificationToken = { 
      ...token, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.notificationTokens.set(id, updatedToken);
    return updatedToken;
  }

  async deactivateNotificationTokensByFid(farcasterFid: string): Promise<boolean> {
    let found = false;
    const tokens = Array.from(this.notificationTokens.values());
    for (const token of tokens) {
      if (token.farcasterFid === farcasterFid && token.isActive) {
        const updatedToken = { ...token, isActive: false, updatedAt: new Date() };
        this.notificationTokens.set(token.id, updatedToken);
        found = true;
      }
    }
    return found;
  }

  async getActiveNotificationTokens(): Promise<NotificationToken[]> {
    return Array.from(this.notificationTokens.values())
      .filter(token => token.isActive);
  }

  private async enrichRemindersWithCategories(reminders: Reminder[], userId?: string): Promise<ReminderWithCategory[]> {
    const enriched: ReminderWithCategory[] = [];

    for (const reminder of reminders) {
      const category = this.categories.get(reminder.categoryId);
      if (!category) continue;

      const followersCount = await this.getReminderFollowersCount(reminder.id);
      const isFollowing = userId ? await this.isFollowingReminder(userId, reminder.id) : false;

      enriched.push({
        ...reminder,
        category,
        followersCount,
        isFollowing,
      });
    }

    return enriched;
  }
}

export const storage = new MemStorage();
