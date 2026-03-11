"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ActivityCard } from "@/components/activity-card";
import { Skeleton } from "@/components/ui/skeleton";

interface ActivityWithCreator {
  id: string;
  title: string;
  description: string | null;
  creator_id: string;
  created_at: string;
  vote_count: number;
  creator: { name: string; avatar: string | null } | null;
}

export default function HomePage() {
  const [activities, setActivities] = useState<ActivityWithCreator[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const fetchActivities = async () => {
    const { data: activitiesData } = await supabase
      .from("activities")
      .select("id, title, description, creator_id, created_at")
      .order("created_at", { ascending: false });

    if (!activitiesData) {
      setLoading(false);
      return;
    }

    const ids = activitiesData.map((a) => a.id);
    const { data: votesData } = await supabase
      .from("votes")
      .select("activity_id")
      .in("activity_id", ids);

    const voteCounts = new Map<string, number>();
    (votesData || []).forEach((v) => {
      voteCounts.set(v.activity_id, (voteCounts.get(v.activity_id) || 0) + 1);
    });

    const creatorIds = [...new Set(activitiesData.map((a) => a.creator_id))];
    const { data: usersData } = await supabase
      .from("users")
      .select("id, name, avatar")
      .in("id", creatorIds);

    const usersMap = new Map((usersData || []).map((u) => [u.id, u]));

    const result: ActivityWithCreator[] = activitiesData.map((a) => ({
      ...a,
      vote_count: voteCounts.get(a.id) || 0,
      creator: usersMap.get(a.creator_id) || null,
    }));

    setActivities(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchActivities();

    const channel = supabase
      .channel("activities-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "activities" }, fetchActivities)
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, fetchActivities)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="container py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">团建活动</h1>
        <p className="text-muted-foreground mt-1">浏览并投票支持您喜欢的团建方案</p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
          <p className="text-lg">暂无团建活动</p>
          <p className="text-sm mt-2">快来创建第一个活动建议吧！</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} onUpdate={fetchActivities} />
          ))}
        </div>
      )}
    </div>
  );
}
