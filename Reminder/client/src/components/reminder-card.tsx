import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CountdownTimer } from "./countdown-timer";
import { MoreVertical, Users, Share2 } from "lucide-react";
import { type ReminderWithCategory } from "@shared/schema";
import { cn } from "@/lib/utils";
import { useFarcaster } from "@/lib/farcaster";
import { shareReminderToFarcaster } from "@/lib/farcaster-sharing";

interface ReminderCardProps {
  reminder: ReminderWithCategory;
  onViewDetails: (reminder: ReminderWithCategory) => void;
  onMenuClick?: (reminder: ReminderWithCategory) => void;
  onShare?: (reminder: ReminderWithCategory) => void;
  className?: string;
}

export function ReminderCard({ reminder, onViewDetails, onMenuClick, onShare, className }: ReminderCardProps) {
  const { sdk: farcasterSDK } = useFarcaster();
  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'priority-high text-white';
      case 'medium':
        return 'priority-medium text-white';
      case 'low':
        return 'priority-low text-white';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const getCategoryStyle = (categoryName: string) => {
    switch (categoryName.toLowerCase()) {
      case 'mint':
        return 'gradient-mint';
      case 'launch':
        return 'gradient-launch';
      case 'airdrop':
        return 'gradient-airdrop';
      case 'governance':
        return 'gradient-governance';
      case 'staking':
        return 'gradient-staking';
      case 'pre-sale':
        return 'gradient-presale';
      default:
        return 'bg-primary';
    }
  };

  return (
    <Card className={cn("mb-4 hover:shadow-lg transition-all", className)} data-testid={`reminder-card-${reminder.id}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start space-x-4">
            <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", getCategoryStyle(reminder.category.name))}>
              <i className={cn(reminder.category.icon, "text-white text-lg")} />
            </div>
            <div>
              <h3 className="font-semibold text-lg" data-testid="reminder-title">{reminder.title}</h3>
              {reminder.description && (
                <p className="text-muted-foreground text-sm" data-testid="reminder-description">{reminder.description}</p>
              )}
              <div className="flex items-center space-x-2 mt-2">
                <Badge className={cn("text-xs px-2 py-1 rounded-full font-medium", getPriorityStyle(reminder.priority))} data-testid="priority-badge">
                  {reminder.priority.charAt(0).toUpperCase() + reminder.priority.slice(1)} Priority
                </Badge>
                <Badge variant="secondary" className="text-xs px-2 py-1 rounded-full" data-testid="category-badge">
                  {reminder.category.name}
                </Badge>
                {reminder.followersCount !== undefined && reminder.followersCount > 0 && (
                  <Badge variant="outline" className="text-xs px-2 py-1 rounded-full flex items-center space-x-1" data-testid="followers-badge">
                    <Users className="w-3 h-3" />
                    <span>{reminder.followersCount}</span>
                  </Badge>
                )}
              </div>
            </div>
          </div>
          {onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onMenuClick(reminder)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="reminder-menu-button"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between">
          <CountdownTimer
            targetDate={reminder.eventTime}
            size="md"
            showProgress={true}
            format="long"
          />
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (onShare) {
                  onShare(reminder);
                } else {
                  // Fallback to direct sharing with Farcaster SDK
                  const result = await shareReminderToFarcaster(reminder, farcasterSDK);
                  if (!result.success) {
                    console.error('Failed to share reminder:', result.error);
                  }
                }
              }}
              className="text-muted-foreground hover:text-foreground"
              data-testid="share-button"
            >
              <Share2 className="w-4 h-4" />
            </Button>
            
            <Button
              onClick={() => onViewDetails(reminder)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                reminder.priority === 'high' 
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              )}
              data-testid="view-details-button"
            >
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
