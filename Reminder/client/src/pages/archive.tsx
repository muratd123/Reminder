import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTheme } from "@/hooks/use-theme";
import { useFarcaster } from "@/lib/farcaster";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Archive, Clock, Trash2, RotateCcw, Calendar } from "lucide-react";
import { useLocation } from "wouter";
import { type ReminderWithCategory, type User } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";

export default function ArchivePage() {
  const { sdk: farcasterSDK } = useFarcaster();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Initialize Farcaster and get current user
  useEffect(() => {
    const initializeFarcaster = async () => {
      try {
        await farcasterSDK.init();
        const farcasterUser = await farcasterSDK.getCurrentUser();
        
        if (farcasterUser) {
          try {
            const response = await fetch(`/api/users/farcaster/${farcasterUser.fid}`);
            if (response.ok) {
              const user = await response.json();
              setCurrentUser(user);
            }
          } catch (error) {
            console.error("Failed to get user:", error);
          }
        }
      } catch (error) {
        console.error("Failed to initialize Farcaster SDK:", error);
      }
    };

    initializeFarcaster();
  }, [farcasterSDK]);

  // Fetch archived reminders
  const { data: archivedReminders = [], isLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ["/api/users", currentUser?.id, "reminders", "archived"],
    queryFn: async () => {
      if (!currentUser) return [];
      const response = await fetch(`/api/users/${currentUser.id}/reminders?archived=true`);
      if (!response.ok) throw new Error("Failed to fetch archived reminders");
      return response.json();
    },
    enabled: !!currentUser,
  });

  // Unarchive mutation
  const unarchiveMutation = useMutation({
    mutationFn: async (reminderId: string) => {
      const response = await apiRequest("PATCH", `/api/reminders/${reminderId}`, {
        isActive: true
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id, "reminders"] });
      toast({
        title: "Reminder Unarchived",
        description: "Reminder has been moved back to active reminders.",
      });
    },
    onError: (error) => {
      console.error("Failed to unarchive reminder:", error);
      toast({
        title: "Error",
        description: "Failed to unarchive reminder. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (reminderId: string) => {
      const response = await apiRequest("DELETE", `/api/reminders/${reminderId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id, "reminders"] });
      toast({
        title: "Reminder Deleted",
        description: "Reminder has been permanently deleted.",
      });
    },
    onError: (error) => {
      console.error("Failed to delete reminder:", error);
      toast({
        title: "Error",
        description: "Failed to delete reminder. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleUnarchive = (reminderId: string) => {
    unarchiveMutation.mutate(reminderId);
  };

  const handleDelete = (reminderId: string) => {
    if (confirm("Are you sure you want to permanently delete this reminder?")) {
      deleteMutation.mutate(reminderId);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Back Button */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-sm border-b border-border">
        <div className="container mx-auto px-4 py-3 max-w-4xl">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="flex items-center space-x-2"
              data-testid="back-to-home"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            
            <div className="flex items-center space-x-2">
              <Archive className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold text-primary">Archive</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="space-y-6">
          {/* Archive Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>Archived Reminders</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                These are your completed or expired reminders. You can unarchive them or delete them permanently.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-2">
                  <Archive className="w-4 h-4 text-muted-foreground" />
                  <span>{archivedReminders.length} archived reminders</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Archived Reminders List */}
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2 mb-2" />
                    <Skeleton className="h-3 w-1/4" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : archivedReminders.length === 0 ? (
            <Card>
              <CardContent className="py-12">
                <div className="text-center">
                  <Archive className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Archived Reminders</h3>
                  <p className="text-muted-foreground">
                    Your completed or expired reminders will appear here.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {archivedReminders.map((reminder) => (
                <Card key={reminder.id} className="group hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-lg">{reminder.title}</h3>
                          <Badge variant="secondary" className="text-xs">
                            {reminder.category.name}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            Archived
                          </Badge>
                        </div>
                        
                        {reminder.description && (
                          <p className="text-sm text-muted-foreground">{reminder.description}</p>
                        )}
                        
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {format(new Date(reminder.eventTime), "MMM dd, yyyy 'at' h:mm a", { locale: enUS })}
                            </span>
                          </div>
                          
                          <Badge variant="outline" className="text-xs">
                            Priority: {reminder.priority}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUnarchive(reminder.id)}
                          disabled={unarchiveMutation.isPending}
                          className="flex items-center space-x-1"
                          data-testid={`unarchive-reminder-${reminder.id}`}
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Unarchive</span>
                        </Button>
                        
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(reminder.id)}
                          disabled={deleteMutation.isPending}
                          className="flex items-center space-x-1"
                          data-testid={`delete-reminder-${reminder.id}`}
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}