import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, isSameDay, isToday } from "date-fns";
import { enUS } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar as CalendarIcon, Clock, ArrowLeft } from "lucide-react";
import { ReminderWithCategory } from "@shared/schema";
import { useFarcaster, FarcasterUser } from "@/lib/farcaster";
import { useLocation } from "wouter";

export default function CalendarPage() {
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [currentUser, setCurrentUser] = useState<FarcasterUser | null>(null);
  const { sdk, isReady } = useFarcaster();
  const [, setLocation] = useLocation();

  // Get current user when SDK is ready
  useEffect(() => {
    const getCurrentUser = async () => {
      if (isReady) {
        const user = await sdk.getCurrentUser();
        setCurrentUser(user);
      }
    };
    getCurrentUser();
  }, [sdk, isReady]);

  // Fetch active reminders
  const { data: reminders = [], isLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ["/api/reminders?active=true"],
    enabled: !!currentUser,
  });

  // Group reminders by date
  const remindersByDate = reminders.reduce((acc, reminder) => {
    const dateKey = format(new Date(reminder.eventTime), "yyyy-MM-dd");
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(reminder);
    return acc;
  }, {} as Record<string, ReminderWithCategory[]>);

  // Get days with reminders
  const daysWithReminders = Object.keys(remindersByDate).map(
    (dateStr) => new Date(dateStr)
  );

  // Get reminders for selected date
  const selectedDateReminders = selectedDate
    ? remindersByDate[format(selectedDate, "yyyy-MM-dd")] || []
    : [];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "medium":
        return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "low":
        return "bg-green-500/10 text-green-700 dark:text-green-400";
      default:
        return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-6 w-48"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="h-96 bg-muted rounded"></div>
              </div>
              <div className="h-96 bg-muted rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center space-x-3 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            className="mr-2"
            data-testid="back-button"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <CalendarIcon className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Calendar View</h1>
          <Badge variant="outline" className="ml-auto">
            {reminders.length} active reminders
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Crypto Event Calendar</CardTitle>
              <p className="text-sm text-muted-foreground">
                Select a date to view your reminders
              </p>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                locale={enUS}
                className="w-full"
                modifiers={{
                  hasReminders: daysWithReminders,
                  today: [new Date()],
                }}
                modifiersStyles={{
                  hasReminders: {
                    background: "hsl(var(--primary))",
                    color: "hsl(var(--primary-foreground))",
                    fontWeight: "bold",
                  },
                }}
                data-testid="calendar-view"
              />
            </CardContent>
          </Card>

          {/* Sidebar - Selected Date Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>
                  {selectedDate
                    ? format(selectedDate, "d MMMM yyyy", { locale: enUS })
                    : "Select Date"}
                </span>
              </CardTitle>
              {selectedDate && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDate(undefined)}
                  className="w-fit"
                  data-testid="clear-date-selection"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {!selectedDate ? (
                <div className="text-center py-8">
                  <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    Select a date from the calendar to view events
                  </p>
                </div>
              ) : selectedDateReminders.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    No events on this date
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-3">
                    {selectedDateReminders
                      .sort((a, b) => new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime())
                      .map((reminder) => (
                        <div
                          key={reminder.id}
                          className="p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer"
                          data-testid={`reminder-${reminder.id}`}
                        >
                          <div className="flex items-start space-x-3">
                            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center mt-0.5">
                              <i className={`${reminder.category.icon} text-primary text-sm`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                <h3 className="font-medium text-sm truncate">
                                  {reminder.title}
                                </h3>
                                <Badge
                                  className={`text-xs ${getPriorityColor(reminder.priority)}`}
                                  data-testid={`priority-${reminder.priority}`}
                                >
                                  {reminder.priority}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mb-2">
                                {reminder.category.name}
                              </p>
                              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                <span>
                                  {format(new Date(reminder.eventTime), "HH:mm")}
                                </span>
                                {isToday(new Date(reminder.eventTime)) && (
                                  <Badge variant="outline" className="text-xs">
                                    Today
                                  </Badge>
                                )}
                              </div>
                              {reminder.description && (
                                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                                  {reminder.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
