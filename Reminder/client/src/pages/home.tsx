import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ReminderSkeleton } from "@/components/skeletons/reminder-skeleton";
import { ReminderCard } from "@/components/reminder-card";
import { CountdownTimer } from "@/components/countdown-timer";
import { SearchFilter } from "@/components/search-filter";
import { ReminderModal } from "@/components/reminder-modal";
import { useTheme } from "@/hooks/use-theme";
import { useFarcaster } from "@/lib/farcaster";
import { detectUserTimezone, formatTimeInTimezone, getTimezoneOffset } from "@/lib/timezone";
import { apiRequest } from "@/lib/queryClient";
import { Moon, Sun, Clock, Globe, Calendar, BarChart3, Settings, Archive } from "lucide-react";
import { Link, useLocation } from "wouter";
import { type ReminderWithCategory, type Category, type User, type InsertReminder } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { shareReminderToFarcaster } from "@/lib/farcaster-sharing";

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const { sdk: farcasterSDK } = useFarcaster();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userTimezone, setUserTimezone] = useState(detectUserTimezone());
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>();

  // Initialize Farcaster and get current user
  useEffect(() => {
    const initializeFarcaster = async () => {
      try {
        await farcasterSDK.init();
        const farcasterUser = await farcasterSDK.getCurrentUser();
        
        if (farcasterUser) {
          // Try to get existing user or create new one
          try {
            const response = await fetch(`/api/users/farcaster/${farcasterUser.fid}`);
            if (response.ok) {
              const user = await response.json();
              setCurrentUser(user);
            } else {
              // Create new user
              const newUser = await apiRequest("POST", "/api/users", {
                farcasterUsername: farcasterUser.username,
                farcasterFid: farcasterUser.fid,
                displayName: farcasterUser.displayName,
                avatarUrl: farcasterUser.pfpUrl,
                timezone: userTimezone,
              });
              const user = await newUser.json();
              setCurrentUser(user);
            }
          } catch (error) {
            console.error("Failed to initialize user:", error);
            toast({
              title: "Authentication Error",
              description: "Failed to initialize user session. Please try refreshing the page.",
              variant: "destructive",
            });
          }
        }
      } catch (error) {
        console.error("Failed to initialize Farcaster SDK:", error);
        toast({
          title: "Connection Error",
          description: "Failed to connect to Farcaster. Some features may be limited.",
          variant: "destructive",
        });
      }
    };

    initializeFarcaster();
  }, [farcasterSDK, userTimezone, toast]);

  // Fetch categories
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    enabled: true,
  });

  // Fetch active reminders
  const { data: activeReminders = [], isLoading: activeRemindersLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ["/api/users", currentUser?.id, "reminders"],
    queryFn: async () => {
      if (!currentUser) return [];
      const response = await fetch(`/api/users/${currentUser.id}/reminders?active=true`);
      if (!response.ok) throw new Error("Failed to fetch reminders");
      return response.json();
    },
    enabled: !!currentUser,
  });



  // Search reminders
  const { data: searchResults = [], isLoading: searchLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ["/api/users", currentUser?.id, "reminders", "search", searchQuery, selectedCategoryFilter],
    queryFn: async () => {
      if (!currentUser || !searchQuery.trim()) return [];
      const params = new URLSearchParams({ q: searchQuery.trim() });
      if (selectedCategoryFilter) params.set("category", selectedCategoryFilter);
      
      const response = await fetch(`/api/users/${currentUser.id}/reminders/search?${params}`);
      if (!response.ok) throw new Error("Failed to search reminders");
      return response.json();
    },
    enabled: !!currentUser && !!searchQuery.trim(),
  });

  // Create reminder mutation
  const createReminderMutation = useMutation({
    mutationFn: async (reminderData: InsertReminder) => {
      const response = await apiRequest("POST", "/api/reminders", reminderData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id, "reminders"] });
      toast({
        title: "Reminder Created",
        description: "Your reminder has been successfully created.",
      });
    },
    onError: (error) => {
      console.error("Failed to create reminder:", error);
      toast({
        title: "Error",
        description: "Failed to create reminder. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreateReminder = async (reminderData: InsertReminder) => {
    if (!currentUser) {
      toast({
        title: "Authentication Required",
        description: "Please connect your Farcaster account to create reminders.",
        variant: "destructive",
      });
      return;
    }

    return createReminderMutation.mutateAsync(reminderData);
  };


  const handleSearch = (query: string, categoryId?: string) => {
    setSearchQuery(query);
    setSelectedCategoryFilter(categoryId);
  };

  const handleViewDetails = (reminder: ReminderWithCategory) => {
    toast({
      title: reminder.title,
      description: `Viewing details for ${reminder.title}. Detail modal would open here.`,
    });
  };

  const handleShare = async (reminder: ReminderWithCategory) => {
    try {
      const result = await shareReminderToFarcaster(reminder, farcasterSDK);
      if (result.success) {
        toast({
          title: "Shared Successfully",
          description: `${reminder.title} has been shared to Farcaster!`,
        });
      } else {
        throw new Error(result.error || 'Failed to share');
      }
    } catch (error) {
      console.error('Failed to share reminder:', error);
      toast({
        title: "Share Failed",
        description: "Failed to share reminder. Please try again.",
        variant: "destructive",
      });
    }
  };

  const currentTime = new Date();
  const formattedTime = formatTimeInTimezone(currentTime, userTimezone, 'p');
  const formattedDate = formatTimeInTimezone(currentTime, userTimezone, 'PPP');
  const timezoneOffset = getTimezoneOffset(userTimezone);

  // Apply category filtering to active reminders when no search query
  const filteredActiveReminders = selectedCategoryFilter 
    ? activeReminders.filter(reminder => reminder.category.name.toLowerCase() === selectedCategoryFilter.toLowerCase())
    : activeReminders;

  const displayedReminders = searchQuery.trim() ? searchResults : filteredActiveReminders;
  const isLoading = searchQuery.trim() ? searchLoading : activeRemindersLoading;

  // Navigation helper
  const isActiveRoute = (route: string) => {
    if (route === "/" && location === "/") return true;
    if (route !== "/" && location.startsWith(route)) return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 py-3 max-w-4xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
                <span className="text-sm font-bold text-primary-foreground">R</span>
              </div>
              <h1 className="text-lg font-bold text-primary">Reminder</h1>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                data-testid="theme-toggle"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              
              {currentUser && (
                <div className="flex items-center space-x-1" data-testid="user-profile">
                  {currentUser.avatarUrl ? (
                    <img 
                      src={currentUser.avatarUrl} 
                      alt={currentUser.displayName}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-xs text-primary-foreground font-medium">
                        {currentUser.displayName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium hidden sm:inline">{currentUser.displayName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Minimal Quick Actions */}
      {currentUser && (
        <section className="container mx-auto px-4 py-4 max-w-4xl">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* New Reminder Button - Enhanced */}
            <ReminderModal
              categories={categories}
              userId={currentUser.id}
              onSubmit={handleCreateReminder}
              trigger={
                <Button 
                  size="lg" 
                  className="flex-1 bg-gradient-to-r from-primary via-primary/90 to-primary/80 hover:from-primary/90 hover:via-primary/80 hover:to-primary/70 text-primary-foreground font-semibold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-200 border border-primary/20"
                  data-testid="new-reminder-button"
                >
                  <span className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-primary-foreground/20 rounded-lg flex items-center justify-center">
                      <span className="text-lg font-bold">+</span>
                    </div>
                    <span className="text-lg">Add New Reminder</span>
                  </span>
                </Button>
              }
            />
            
            {/* Today's Count */}
            <div className="flex items-center justify-center gap-2 px-4 py-3 bg-accent/50 rounded-lg">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium" data-testid="today-count">
                {activeReminders?.filter(reminder => {
                  const todayInTimezone = new Date().toLocaleDateString('en-CA', { timeZone: userTimezone });
                  const eventDateInTimezone = new Date(reminder.eventTime).toLocaleDateString('en-CA', { timeZone: userTimezone });
                  return eventDateInTimezone === todayInTimezone;
                }).length || 0} today
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Minimal Search - Always available */}
      {!categoriesLoading && (
        <SearchFilter
          categories={categories}
          onSearch={handleSearch}
        />
      )}

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-20 max-w-4xl">
        {/* Minimal Timezone Display */}
        <div className="mb-6 flex items-center justify-between p-3 bg-accent/30 rounded-lg">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium" data-testid="current-time">{formattedTime}</span>
            <span className="text-xs text-muted-foreground" data-testid="user-timezone">({timezoneOffset})</span>
          </div>
          <span className="text-xs text-muted-foreground" data-testid="current-date">{formattedDate}</span>
        </div>

        {/* Active Reminders */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">
              {searchQuery.trim() ? "Search Results" : "Active Reminders"}
            </h2>
            <span className="text-sm text-muted-foreground" data-testid="active-count">
              {displayedReminders.length} {searchQuery.trim() ? "found" : "active"}
            </span>
          </div>

          {isLoading ? (
            <ReminderSkeleton count={3} />
          ) : displayedReminders.length > 0 ? (
            <div className="space-y-4">
              {displayedReminders.map((reminder) => (
                <ReminderCard
                  key={reminder.id}
                  reminder={reminder}
                  onViewDetails={handleViewDetails}
                  onShare={handleShare}
                />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <div className="text-muted-foreground">
                {searchQuery.trim() ? (
                  <>
                    <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">No reminders found</p>
                    <p className="text-sm">Try adjusting your search terms or filters.</p>
                  </>
                ) : (
                  <>
                    <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">No active reminders</p>
                    <p className="text-sm">Create your first crypto event reminder to get started!</p>
                  </>
                )}
              </div>
            </Card>
          )}
        </div>

      </main>


      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-sm border-t border-border z-30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-around py-3">
            <Button 
              asChild
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                isActiveRoute("/") 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="nav-home"
            >
              <Link href="/" aria-current={isActiveRoute("/") ? "page" : undefined}>
                <Clock className="w-5 h-5" />
                <span className="text-xs font-medium">Home</span>
              </Link>
            </Button>
            <Button 
              asChild
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                isActiveRoute("/calendar") 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="nav-calendar"
            >
              <Link href="/calendar" aria-current={isActiveRoute("/calendar") ? "page" : undefined}>
                <Calendar className="w-5 h-5" />
                <span className="text-xs">Calendar</span>
              </Link>
            </Button>
            <Button 
              asChild
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                isActiveRoute("/analytics") 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="nav-analytics"
            >
              <Link href="/analytics" aria-current={isActiveRoute("/analytics") ? "page" : undefined}>
                <BarChart3 className="w-5 h-5" />
                <span className="text-xs">Analytics</span>
              </Link>
            </Button>
            <Button 
              asChild
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                isActiveRoute("/archive") 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="nav-archive"
            >
              <Link href="/archive" aria-current={isActiveRoute("/archive") ? "page" : undefined}>
                <Archive className="w-5 h-5" />
                <span className="text-xs">Archive</span>
              </Link>
            </Button>
            <Button 
              asChild
              variant="ghost" 
              className={`flex flex-col items-center space-y-1 transition-colors ${
                isActiveRoute("/settings") 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid="nav-settings"
            >
              <Link href="/settings" aria-current={isActiveRoute("/settings") ? "page" : undefined}>
                <Settings className="w-5 h-5" />
                <span className="text-xs">Settings</span>
              </Link>
            </Button>
          </div>
        </div>
      </nav>
    </div>
  );
}
