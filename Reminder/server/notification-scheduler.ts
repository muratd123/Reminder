import { storage } from "./storage";
import { type NotificationToken } from "@shared/schema";

class NotificationScheduler {
  private intervalId: NodeJS.Timeout | null = null;
  private readonly checkInterval = 60000; // Check every minute

  start(): void {
    if (this.intervalId) {
      console.log("Notification scheduler is already running");
      return;
    }

    console.log("Starting notification scheduler...");
    this.intervalId = setInterval(() => {
      this.checkAndSendNotifications().catch(error => {
        console.error("Error in notification scheduler:", error);
      });
    }, this.checkInterval);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log("Notification scheduler stopped");
    }
  }

  private async checkAndSendNotifications(): Promise<void> {
    try {
      const now = new Date();
      console.log(`Checking for due reminders at ${now.toISOString()}`);
      
      // Note: In a real implementation with a proper database, you would query
      // for reminders that are due and haven't been notified yet.
      // For this demo with in-memory storage, this is a simplified implementation.
      
      console.log("Notification scheduler running - reminder checking logic would go here");
    } catch (error) {
      console.error("Error checking for due reminders:", error);
    }
  }

  private async sendReminderNotification(reminder: any): Promise<void> {
    try {
      // Get notification tokens for the user
      const tokens = await storage.getNotificationTokensByUser(reminder.userId);
      
      if (tokens.length === 0) {
        console.log(`No notification tokens found for user ${reminder.userId}`);
        return;
      }

      const notificationTitle = `🚨 ${reminder.category.name} Alert`;
      const notificationBody = `${reminder.title} is happening now!`;
      const targetUrl = `${process.env.APP_URL || ""}?reminder=${reminder.id}`;

      for (const token of tokens) {
        await this.sendNotificationToToken(token, {
          notificationId: `reminder-${reminder.id}-${Date.now()}`,
          title: notificationTitle,
          body: notificationBody,
          targetUrl,
        });
      }

      // Mark reminder as notified
      await storage.updateReminder(reminder.id, { notificationSent: true });
      console.log(`Sent notification for reminder: ${reminder.title}`);
    } catch (error) {
      console.error(`Error sending notification for reminder ${reminder.id}:`, error);
    }
  }

  private async sendNotificationToToken(
    token: NotificationToken,
    notification: {
      notificationId: string;
      title: string;
      body: string;
      targetUrl: string;
    }
  ): Promise<void> {
    try {
      const response = await fetch(token.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...notification,
          tokens: [token.token],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Failed to send notification: ${response.status} ${errorText}`);
        
        // If token is invalid, deactivate it
        if (response.status === 400 || response.status === 401) {
          await storage.updateNotificationToken(token.id, { isActive: false });
          console.log(`Deactivated invalid notification token for FID: ${token.farcasterFid}`);
        }
        return;
      }

      const result = await response.json();
      console.log("Notification sent successfully:", result);

      // Handle invalid tokens from the response
      if (result.invalidTokens && result.invalidTokens.includes(token.token)) {
        await storage.updateNotificationToken(token.id, { isActive: false });
        console.log(`Deactivated invalid notification token: ${token.token}`);
      }
    } catch (error) {
      console.error("Error sending notification to token:", error);
    }
  }
}

export const notificationScheduler = new NotificationScheduler();