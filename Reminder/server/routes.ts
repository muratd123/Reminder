import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertReminderSchema, insertReminderFollowSchema } from "@shared/schema";
import { z } from "zod";
import { parseWebhookEvent, verifyAppKeyWithNeynar } from "@farcaster/miniapp-node";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // User routes
  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.get("/api/users/farcaster/:fid", async (req, res) => {
    try {
      const user = await storage.getUserByFarcasterFid(req.params.fid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Category routes
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Failed to get categories" });
    }
  });

  app.get("/api/categories/:id", async (req, res) => {
    try {
      const category = await storage.getCategory(req.params.id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      res.status(500).json({ message: "Failed to get category" });
    }
  });

  // Reminder routes
  // Trending route must come before the :id route to avoid parameter collision
  app.get("/api/reminders/trending", async (req, res) => {
    try {
      const { limit } = req.query;
      const limitNum = limit ? parseInt(limit as string) : undefined;
      const reminders = await storage.getTrendingReminders(limitNum);
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get trending reminders" });
    }
  });

  app.get("/api/reminders/:id", async (req, res) => {
    try {
      const reminder = await storage.getReminder(req.params.id);
      if (!reminder) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      res.json(reminder);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reminder" });
    }
  });

  app.get("/api/users/:userId/reminders", async (req, res) => {
    try {
      const { active, recent, archived, limit } = req.query;
      let reminders;

      if (archived === "true") {
        reminders = await storage.getArchivedRemindersByUser(req.params.userId);
      } else if (active === "true") {
        reminders = await storage.getActiveRemindersByUser(req.params.userId);
      } else if (recent === "true") {
        const limitNum = limit ? parseInt(limit as string) : undefined;
        reminders = await storage.getRecentRemindersByUser(req.params.userId, limitNum);
      } else {
        reminders = await storage.getRemindersByUser(req.params.userId);
      }

      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reminders" });
    }
  });

  app.get("/api/users/:userId/reminders/search", async (req, res) => {
    try {
      const { q: query, category } = req.query;
      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Query parameter is required" });
      }

      const reminders = await storage.searchReminders(
        req.params.userId,
        query,
        category as string | undefined
      );
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Failed to search reminders" });
    }
  });

  app.post("/api/reminders", async (req, res) => {
    try {
      const reminderData = insertReminderSchema.parse(req.body);
      const reminder = await storage.createReminder(reminderData);
      res.status(201).json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid reminder data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create reminder" });
    }
  });

  app.patch("/api/reminders/:id", async (req, res) => {
    try {
      const updates = insertReminderSchema.partial().parse(req.body);
      const reminder = await storage.updateReminder(req.params.id, updates);
      if (!reminder) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      res.json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update reminder" });
    }
  });

  app.delete("/api/reminders/:id", async (req, res) => {
    try {
      const success = await storage.deleteReminder(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete reminder" });
    }
  });

  // Reminder follow routes
  app.post("/api/reminders/:reminderId/follow", async (req, res) => {
    try {
      const followData = insertReminderFollowSchema.parse({
        userId: req.body.userId,
        reminderId: req.params.reminderId,
      });
      const follow = await storage.followReminder(followData);
      res.status(201).json(follow);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid follow data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to follow reminder" });
    }
  });

  app.delete("/api/reminders/:reminderId/follow", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ message: "userId is required" });
      }

      const success = await storage.unfollowReminder(userId, req.params.reminderId);
      if (!success) {
        return res.status(404).json({ message: "Follow relationship not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to unfollow reminder" });
    }
  });

  app.get("/api/reminders/:reminderId/followers/count", async (req, res) => {
    try {
      const count = await storage.getReminderFollowersCount(req.params.reminderId);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Failed to get followers count" });
    }
  });

  // Raw body middleware for webhook verification
  app.use('/api/webhook', express.raw({ type: 'application/json' }));

  // Farcaster webhook endpoint for notifications
  app.post("/api/webhook", async (req, res) => {
    try {
      console.log("Received webhook event");
      
      // Parse and verify the webhook event with raw body
      const parsedData = await parseWebhookEvent({
        body: req.body.toString(),
        headers: req.headers
      }, verifyAppKeyWithNeynar);
      const { fid } = parsedData;
      
      console.log("Parsed webhook event:", parsedData);

      // Find the user by Farcaster FID
      const user = await storage.getUserByFarcasterFid(fid.toString());
      if (!user) {
        console.warn(`User not found for FID: ${fid}`);
        return res.status(200).json({ message: "User not found but event processed" });
      }

      switch (parsedData.event) {
        case "miniapp_added":
        case "notifications_enabled":
          if ('notificationDetails' in parsedData && parsedData.notificationDetails) {
            // Deactivate existing tokens for this FID
            await storage.deactivateNotificationTokensByFid(fid.toString());
            
            // Create new notification token
            await storage.createNotificationToken({
              userId: user.id,
              farcasterFid: fid.toString(),
              token: parsedData.notificationDetails.token,
              url: parsedData.notificationDetails.url,
            });
            
            console.log(`Notification token saved for FID: ${fid}`);
          }
          break;

        case "miniapp_removed":
        case "notifications_disabled":
          // Deactivate all tokens for this FID
          await storage.deactivateNotificationTokensByFid(fid.toString());
          console.log(`Notification tokens deactivated for FID: ${fid}`);
          break;

        default:
          console.warn(`Unknown webhook event: ${parsedData.event}`);
      }

      res.status(200).json({ message: "Webhook processed successfully" });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
