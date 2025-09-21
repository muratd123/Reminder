import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnalyticsSkeleton } from "@/components/skeletons/analytics-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart3, 
  TrendingUp, 
  Calendar, 
  Users, 
  Activity,
  Clock,
  Target,
  Flame,
  ArrowLeft
} from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { ReminderWithCategory, Category, User } from "@shared/schema";
import { useFarcaster, FarcasterUser } from "@/lib/farcaster";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { useLocation } from "wouter";

export default function AnalyticsPage() {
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

  // Fetch user data by FID to get internal user ID
  const { data: userData, isLoading: userLoading } = useQuery<User>({
    queryKey: [`/api/users/farcaster/${currentUser?.fid}`],
    enabled: !!currentUser?.fid,
  });

  // Fetch user's reminders using internal user ID
  const { data: allReminders = [], isLoading: remindersLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ['/api/users', userData?.id, 'reminders'],
    enabled: !!userData?.id,
  });

  // Fetch active reminders using internal user ID
  const { data: activeReminders = [], isLoading: activeLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: [`/api/users/${userData?.id}/reminders?active=true`],
    enabled: !!userData?.id,
  });

  // Fetch categories for statistics
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Fetch trending reminders
  const { data: trendingReminders = [], isLoading: trendingLoading } = useQuery<ReminderWithCategory[]>({
    queryKey: ["/api/reminders/trending?limit=5"],
  });

  const isLoading = userLoading || remindersLoading || activeLoading || categoriesLoading || trendingLoading;

  // Calculate statistics
  const stats = {
    totalReminders: allReminders.length,
    activeReminders: activeReminders.length,
    completedReminders: allReminders.filter(r => !r.isActive).length,
    thisWeekReminders: activeReminders.filter(r => {
      const reminderDate = new Date(r.eventTime);
      const weekFromNow = new Date();
      weekFromNow.setDate(weekFromNow.getDate() + 7);
      return reminderDate <= weekFromNow;
    }).length,
  };

  // Category distribution
  const categoryStats = categories.map(category => {
    const count = allReminders.filter(r => r.categoryId === category.id).length;
    return {
      name: category.name,
      value: count,
      color: category.color,
      icon: category.icon,
    };
  }).filter(cat => cat.value > 0);

  // Priority distribution
  const priorityStats = [
    { name: "High", value: allReminders.filter(r => r.priority === "high").length, color: "#ef4444" },
    { name: "Medium", value: allReminders.filter(r => r.priority === "medium").length, color: "#f59e0b" },
    { name: "Low", value: allReminders.filter(r => r.priority === "low").length, color: "#10b981" },
  ].filter(p => p.value > 0);

  // Activity over time (last 7 days)
  const activityData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayReminders = allReminders.filter(r => {
      const reminderDate = new Date(r.createdAt);
      return reminderDate.toDateString() === date.toDateString();
    }).length;
    
    activityData.push({
      date: format(date, "dd/MM", { locale: enUS }),
      reminders: dayReminders,
    });
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "medium": return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
      case "low": return "bg-green-500/10 text-green-700 dark:text-green-400";
      default: return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-7xl mx-auto">
          <AnalyticsSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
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
          <BarChart3 className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Analytics</h1>
          <Badge variant="outline" className="ml-auto">
            {userData?.displayName || currentUser?.displayName || "User"}
          </Badge>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card data-testid="stat-total-reminders">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Calendar className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.totalReminders}</p>
                  <p className="text-sm text-muted-foreground">Total Reminders</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-active-reminders">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Activity className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.activeReminders}</p>
                  <p className="text-sm text-muted-foreground">Active Reminders</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-completed-reminders">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Target className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.completedReminders}</p>
                  <p className="text-sm text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-week-reminders">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Clock className="w-8 h-8 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.thisWeekReminders}</p>
                  <p className="text-sm text-muted-foreground">This Week</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts and Analytics */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
            <TabsTrigger value="categories" data-testid="tab-categories">Categories</TabsTrigger>
            <TabsTrigger value="trending" data-testid="tab-trending">Trend</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Priority Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {priorityStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          dataKey="value"
                          data={priorityStats}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={120}
                          paddingAngle={5}
                        >
                          {priorityStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                      No data available
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Activity Timeline */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Last 7 Days Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={activityData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="reminders" stroke="hsl(var(--primary))" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="categories" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Category Distribution Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Category Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {categoryStats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={categoryStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                      No data available
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Category List */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Kategori Detayları</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {categoryStats.length > 0 ? (
                    categoryStats.map((category) => (
                      <div key={category.name} className="flex items-center justify-between p-3 rounded-lg border" data-testid={`category-${category.name.toLowerCase()}`}>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                            <i className={`${category.icon} text-primary text-sm`} />
                          </div>
                          <span className="font-medium">{category.name}</span>
                        </div>
                        <Badge variant="outline">{category.value} hatırlatıcı</Badge>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      You haven't created any reminders yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="trending" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Flame className="w-5 h-5" />
                  <span>Trending Reminders</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Most followed reminders in the community
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {trendingReminders.length > 0 ? (
                  trendingReminders.map((reminder, index) => (
                    <div key={reminder.id} className="flex items-center space-x-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors" data-testid={`trending-${index}`}>
                      <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-lg">
                        <span className="text-sm font-bold text-primary">#{index + 1}</span>
                      </div>
                      <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                        <i className={`${reminder.category.icon} text-primary text-sm`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm truncate">{reminder.title}</h3>
                        <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                          <span>{reminder.category.name}</span>
                          <span>•</span>
                          <Badge className={`text-xs ${getPriorityColor(reminder.priority)}`}>
                            {reminder.priority}
                          </Badge>
                          <span>•</span>
                          <div className="flex items-center space-x-1">
                            <Users className="w-3 h-3" />
                            <span>{reminder.followersCount || 0} followers</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(reminder.eventTime), "dd MMM", { locale: enUS })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No trending reminders found yet
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
