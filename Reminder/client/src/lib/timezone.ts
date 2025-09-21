import { format, formatInTimeZone, toZonedTime } from 'date-fns-tz';
import { formatDistanceToNow } from 'date-fns';

export interface TimeZoneInfo {
  value: string;
  label: string;
  offset: string;
}

export const commonTimezones: TimeZoneInfo[] = [
  { value: 'America/New_York', label: 'Eastern Time (ET)', offset: 'UTC-5/-4' },
  { value: 'America/Chicago', label: 'Central Time (CT)', offset: 'UTC-6/-5' },
  { value: 'America/Denver', label: 'Mountain Time (MT)', offset: 'UTC-7/-6' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)', offset: 'UTC-8/-7' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)', offset: 'UTC±0' },
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)', offset: 'UTC±0/+1' },
  { value: 'Europe/Paris', label: 'Central European Time (CET)', offset: 'UTC+1/+2' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)', offset: 'UTC+9' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST)', offset: 'UTC+8' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)', offset: 'UTC+10/+11' },
];

export function detectUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    console.warn('Failed to detect timezone:', error);
    return 'UTC';
  }
}

export function getTimezoneInfo(timezone: string): TimeZoneInfo | undefined {
  return commonTimezones.find(tz => tz.value === timezone);
}

export function formatTimeInTimezone(date: Date, timezone: string, formatStr: string = 'PPpp'): string {
  try {
    // Handle special 'relative' format
    if (formatStr === 'relative') {
      return formatDistanceToNow(date, { addSuffix: true });
    }
    return formatInTimeZone(date, timezone, formatStr);
  } catch (error) {
    console.warn('Failed to format time in timezone:', error);
    return format(date, formatStr);
  }
}

export function getTimezonesForDisplay(userTimezone: string): TimeZoneInfo[] {
  const detected = getTimezoneInfo(userTimezone);
  const result = detected ? [detected] : [];
  
  // Add UTC if not already present
  if (!result.some(tz => tz.value === 'UTC')) {
    result.push(commonTimezones.find(tz => tz.value === 'UTC')!);
  }
  
  return result;
}

export function getCurrentTimeInTimezone(timezone: string): Date {
  try {
    return toZonedTime(new Date(), timezone);
  } catch (error) {
    console.warn('Failed to get current time in timezone:', error);
    return new Date();
  }
}

export function getTimezoneOffset(timezone: string): string {
  try {
    const now = new Date();
    const offsetMinutes = -toZonedTime(now, timezone).getTimezoneOffset();
    const hours = Math.floor(Math.abs(offsetMinutes) / 60);
    const minutes = Math.abs(offsetMinutes) % 60;
    const sign = offsetMinutes >= 0 ? '+' : '-';
    return `UTC${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  } catch (error) {
    console.warn('Failed to get timezone offset:', error);
    return 'UTC±0';
  }
}
