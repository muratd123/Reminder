import { type ReminderWithCategory } from "@shared/schema";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";

/**
 * Generate a Farcaster cast message for sharing a reminder
 */
export function generateReminderCastText(reminder: ReminderWithCategory): string {
  const eventDate = format(new Date(reminder.eventTime), "PPP 'at' p", { locale: enUS });
  
  const categoryEmoji = getCategoryEmoji(reminder.category.name);
  const priorityText = reminder.priority === 'high' ? '🔥 ' : '';
  
  return `${priorityText}${categoryEmoji} ${reminder.title}

📅 ${eventDate}
🏷️ ${reminder.category.name}

Set your crypto reminder with RemindCrypto ⏰
#crypto #${reminder.category.name.toLowerCase().replace(/\s+/g, '')} #reminder`;
}

/**
 * Get emoji based on category name
 */
function getCategoryEmoji(categoryName: string): string {
  switch (categoryName.toLowerCase()) {
    case 'mint':
      return '🪙';
    case 'launch':
      return '🚀';
    case 'airdrop':
      return '🪂';
    case 'governance':
      return '🗳️';
    case 'staking':
      return '🔒';
    case 'pre-sale':
    case 'presale':
      return '💰';
    default:
      return '⚡';
  }
}

/**
 * Share a reminder via Farcaster
 */
export async function shareReminderToFarcaster(
  reminder: ReminderWithCategory,
  farcasterSDK: any
): Promise<{ success: boolean; error?: string }> {
  try {
    const castText = generateReminderCastText(reminder);
    
    // Use Farcaster SDK to share text (simpler approach without frame)
    if (farcasterSDK.shareText) {
      await farcasterSDK.shareText(castText);
    } else if (farcasterSDK.actions?.openCompose) {
      await farcasterSDK.actions.openCompose({ text: castText });
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(castText);
      throw new Error('Farcaster sharing not available. Text copied to clipboard.');
    }
    
    return { success: true };
  } catch (error) {
    console.error('Failed to share reminder to Farcaster:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to share reminder'
    };
  }
}