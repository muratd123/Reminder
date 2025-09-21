import { useCountdown, formatCountdown, getProgressRingColor } from "@/hooks/use-countdown";
import { cn } from "@/lib/utils";

interface CountdownTimerProps {
  targetDate: Date;
  startDate?: Date;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
  format?: "long" | "short" | "minimal";
  className?: string;
}

export function CountdownTimer({
  targetDate,
  startDate,
  size = "md",
  showProgress = true,
  format = "long",
  className,
}: CountdownTimerProps) {
  // Ensure targetDate is a Date object (convert from string if needed)
  const normalizedTargetDate = targetDate instanceof Date ? targetDate : new Date(targetDate);
  const normalizedStartDate = startDate instanceof Date ? startDate : startDate ? new Date(startDate) : undefined;
  
  const countdown = useCountdown(normalizedTargetDate, normalizedStartDate);
  const progressColor = getProgressRingColor(countdown);
  
  const sizeConfig = {
    sm: { ring: "w-12 h-12", text: "text-xs", time: "text-sm" },
    md: { ring: "w-16 h-16", text: "text-xs", time: "text-lg" },
    lg: { ring: "w-20 h-20", text: "text-sm", time: "text-xl" },
  };

  const config = sizeConfig[size];
  const strokeDasharray = `${countdown.progress}, 100`;
  const displayText = formatCountdown(countdown, format);

  return (
    <div className={cn("flex items-center space-x-4", className)} data-testid="countdown-timer">
      {showProgress && (
        <div className={cn("relative", config.ring)} data-testid="progress-ring">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
            <path
              className="text-muted stroke-current"
              strokeWidth="2"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={cn("stroke-current progress-ring", progressColor)}
              strokeWidth="2"
              fill="none"
              strokeDasharray={strokeDasharray}
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn("font-bold", progressColor, config.text)} data-testid="progress-text">
              {countdown.days > 0 ? `${countdown.days}d` : 
               countdown.hours > 0 ? `${countdown.hours}h` : 
               `${countdown.minutes}m`}
            </span>
          </div>
        </div>
      )}
      
      <div>
        <div className={cn("font-bold", countdown.isExpired ? "text-destructive" : "text-foreground", config.time)} data-testid="countdown-display">
          {displayText}
        </div>
        <div className="text-sm text-muted-foreground" data-testid="event-time">
          {normalizedTargetDate.toLocaleDateString()} {normalizedTargetDate.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            timeZoneName: 'short'
          })}
        </div>
      </div>
    </div>
  );
}
