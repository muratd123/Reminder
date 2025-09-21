import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  Settings, 
  User, 
  Bell, 
  Globe, 
  Save,
  Check,
  AlertCircle,
  ArrowLeft
} from "lucide-react";
import { User as UserType } from "@shared/schema";
import { useFarcaster, FarcasterUser } from "@/lib/farcaster";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { useLocation } from "wouter";

// Common timezone options
const TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Europe/Istanbul", label: "Istanbul (GMT+3)" },
  { value: "Europe/London", label: "London (GMT+0/+1)" },
  { value: "America/New_York", label: "New York (GMT-5/-4)" },
  { value: "America/Los_Angeles", label: "Los Angeles (GMT-8/-7)" },
  { value: "Asia/Tokyo", label: "Tokyo (GMT+9)" },
  { value: "Asia/Dubai", label: "Dubai (GMT+4)" },
];

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState<FarcasterUser | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [timezone, setTimezone] = useState("UTC");
  const [hasChanges, setHasChanges] = useState(false);
  
  const { sdk, isReady } = useFarcaster();
  const { toast } = useToast();
  const queryClient = useQueryClient();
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

  // Fetch user data by FID to get internal user ID and settings
  const { data: userData, isLoading: userLoading } = useQuery<UserType>({
    queryKey: [`/api/users/farcaster/${currentUser?.fid}`],
    enabled: !!currentUser?.fid,
  });

  // Initialize form values when user data loads
  useEffect(() => {
    if (userData) {
      setDisplayName(userData.displayName);
      setNotifications(userData.notificationsEnabled);
      setTimezone(userData.timezone);
      setHasChanges(false);
    }
  }, [userData]);

  // Update user settings mutation
  const updateUserMutation = useMutation({
    mutationFn: async (updates: Partial<UserType>) => {
      if (!userData?.id) throw new Error("User ID not found");
      const response = await apiRequest("PATCH", `/api/users/${userData.id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Your preferences have been saved successfully.",
      });
      setHasChanges(false);
      // Invalidate user data to refetch
      queryClient.invalidateQueries({ queryKey: [`/api/users/farcaster/${currentUser?.fid}`] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "An error occurred while updating settings.",
        variant: "destructive",
      });
      console.error("Settings update error:", error);
    },
  });

  // Track changes
  useEffect(() => {
    if (userData) {
      const hasFormChanges = 
        displayName !== userData.displayName ||
        notifications !== userData.notificationsEnabled ||
        timezone !== userData.timezone;
      setHasChanges(hasFormChanges);
    }
  }, [displayName, notifications, timezone, userData]);

  const handleSave = async () => {
    if (!hasChanges || !userData) return;

    const updates: Partial<UserType> = {};
    
    if (displayName !== userData.displayName) {
      updates.displayName = displayName;
    }
    if (notifications !== userData.notificationsEnabled) {
      updates.notificationsEnabled = notifications;
    }
    if (timezone !== userData.timezone) {
      updates.timezone = timezone;
    }

    updateUserMutation.mutate(updates);
  };

  const handleReset = () => {
    if (userData) {
      setDisplayName(userData.displayName);
      setNotifications(userData.notificationsEnabled);
      setTimezone(userData.timezone);
      setHasChanges(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-6 w-48"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-80 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser || !userData) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-12 text-center">
              <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">User Not Found</h2>
              <p className="text-muted-foreground">
                Cannot access your Farcaster account information. Please ensure you are in the Farcaster Mini App environment.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="mr-2"
              data-testid="back-button"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Settings className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold">Settings</h1>
          </div>
          {hasChanges && (
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="default"
                onClick={handleReset}
                disabled={updateUserMutation.isPending}
                data-testid="reset-settings"
              >
                Cancel
              </Button>
              <Button 
                size="default"
                onClick={handleSave}
                disabled={updateUserMutation.isPending || !hasChanges}
                data-testid="save-settings"
              >
                {updateUserMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Account Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="w-5 h-5" />
                <span>Account Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your display name"
                  data-testid="input-display-name"
                />
              </div>
              
              <Separator />
              
              <div className="space-y-2">
                <Label>Farcaster Information</Label>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Username:</span>
                    <Badge variant="outline">@{userData.farcasterUsername}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">FID:</span>
                    <Badge variant="outline">{userData.farcasterFid}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Registration Date:</span>
                    <span>{format(new Date(userData.createdAt), "dd MMM yyyy", { locale: enUS })}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="w-5 h-5" />
                <span>Notification Settings</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="notifications">Enable Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive Farcaster notifications for your reminders
                  </p>
                </div>
                <Switch
                  id="notifications"
                  checked={notifications}
                  onCheckedChange={setNotifications}
                  data-testid="switch-notifications"
                />
              </div>
              
              {notifications && (
                <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-center space-x-2 text-green-700 dark:text-green-400">
                    <Check className="w-4 h-4" />
                    <span className="text-sm font-medium">Notifications Active</span>
                  </div>
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                    You will receive timely notifications for your reminders.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Timezone Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Globe className="w-5 h-5" />
                <span>Time Zone</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="timezone">Select Your Time Zone</Label>
                <Select value={timezone} onValueChange={setTimezone} data-testid="select-timezone">
                  <SelectTrigger>
                    <SelectValue placeholder="Select time zone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="text-blue-700 dark:text-blue-400">
                  <p className="text-sm font-medium">In Selected Time Zone</p>
                  <p className="text-xs">
                    {new Intl.DateTimeFormat('en-US', {
                      timeZone: timezone,
                      hour12: false,
                      year: 'numeric',
                      month: 'long',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    }).format(new Date())} ({timezone})
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Save Changes Banner */}
        {hasChanges && (
          <Card className="mt-6 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  <div>
                    <p className="text-sm font-medium text-orange-700 dark:text-orange-400">
                      Unsaved Changes
                    </p>
                    <p className="text-xs text-orange-600 dark:text-orange-500">
                      Don't forget to save your changes.
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="outline" 
                    size="default"
                    onClick={handleReset}
                    disabled={updateUserMutation.isPending}
                    data-testid="reset-settings-banner"
                  >
                    Cancel
                  </Button>
                  <Button 
                    size="default"
                    onClick={handleSave}
                    disabled={updateUserMutation.isPending || !hasChanges}
                    data-testid="save-settings-banner"
                  >
                    {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
