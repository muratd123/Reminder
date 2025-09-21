import { useState, useEffect, useCallback } from 'react';

interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  isExpired: boolean;
  progress: number; // 0-100 percentage for progress ring
}

export function useCountdown(targetDate: Date | string, startDate?: Date | string): CountdownTime {
  const calculateTimeLeft = useCallback(() => {
    const now = new Date().getTime();
    // Ensure targetDate is a Date object
    const targetDateObj = targetDate instanceof Date ? targetDate : new Date(targetDate);
    const target = targetDateObj.getTime();
    const difference = target - now;

    if (difference <= 0) {
      return {
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalSeconds: 0,
        isExpired: true,
        progress: 100,
      };
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);
    const totalSeconds = Math.floor(difference / 1000);

    // Calculate progress (assumes a 7-day window if no start date provided)
    let progress = 0;
    if (startDate) {
      const startDateObj = startDate instanceof Date ? startDate : new Date(startDate);
      const totalDuration = target - startDateObj.getTime();
      const elapsed = now - startDateObj.getTime();
      progress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
    } else {
      // Fallback: assume progress based on how close we are to the target
      const maxDays = 7;
      progress = Math.min(100, Math.max(0, (maxDays - days) / maxDays * 100));
    }

    return {
      days,
      hours,
      minutes,
      seconds,
      totalSeconds,
      isExpired: false,
      progress,
    };
  }, [targetDate, startDate]);

  const [timeLeft, setTimeLeft] = useState<CountdownTime>(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [calculateTimeLeft]);

  return timeLeft;
}

export function formatCountdown(time: CountdownTime, format: 'long' | 'short' | 'minimal' = 'long'): string {
  if (time.isExpired) {
    return 'Expired';
  }

  switch (format) {
    case 'short':
      if (time.days > 0) return `${time.days}d ${time.hours}h`;
      if (time.hours > 0) return `${time.hours}h ${time.minutes}m`;
      return `${time.minutes}m ${time.seconds}s`;
    
    case 'minimal':
      if (time.days > 0) return `${time.days}d`;
      if (time.hours > 0) return `${time.hours}h`;
      return `${time.minutes}m`;
    
    case 'long':
    default:
      const parts = [];
      if (time.days > 0) parts.push(`${time.days}d`);
      if (time.hours > 0) parts.push(`${time.hours}h`);
      if (time.minutes > 0) parts.push(`${time.minutes}m`);
      if (time.seconds > 0 && time.days === 0) parts.push(`${time.seconds}s`);
      return parts.join(' ') || '0s';
  }
}

export function getCountdownColor(time: CountdownTime): string {
  if (time.isExpired) return 'text-destructive';
  if (time.totalSeconds < 3600) return 'text-red-500'; // Less than 1 hour
  if (time.totalSeconds < 86400) return 'text-orange-500'; // Less than 1 day
  return 'text-primary';
}

export function getProgressRingColor(time: CountdownTime): string {
  if (time.isExpired) return 'text-destructive';
  if (time.totalSeconds < 3600) return 'text-red-500';
  if (time.totalSeconds < 86400) return 'text-orange-500';
  return 'text-primary';
}
