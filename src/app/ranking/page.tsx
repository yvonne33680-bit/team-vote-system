"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Medal, Award } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface RankItem {
  id: string;
  title: string;
  vote_count: number;
  creator_name: string;
}

export default function RankingPage() {
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetch = async () => {
      const { data: activitiesData } = await supabase
        .from("activities")
        .select("id, title, creator_id")
        .order("created_at", { ascending: false });

      if (!activitiesData?.length) {
        setLoading(false);
        return;
      }

      const { data: votesData } = await supabase
        .from("votes")
        .select("activity_id")
        .in("activity_id", activitiesData.map((a) => a.id));

      const voteCounts = new Map<string, number>();
      (votesData || []).forEach((v) => {
        voteCounts.set(v.activity_id, (voteCounts.get(v.activity_id) || 0) + 1);
      });

      const creatorIds = [...new Set(activitiesData.map((a) => a.creator_id))];
      const { data: usersData } = await supabase
        .from("users")
        .select("id, name")
        .in("id", creatorIds);

      const usersMap = new Map((usersData || []).map((u) => [u.id, u]));

      const ranked: RankItem[] = activitiesData
        .map((a) => ({
          id: a.id,
          title: a.title,
          vote_count: voteCounts.get(a.id) || 0,
          creator_name: usersMap.get(a.creator_id)?.name || "未知",
        }))
        .sort((a, b) => b.vote_count - a.vote_count);

      setItems(ranked);
      setLoading(false);
    };

    fetch();

    const channel = supabase
      .channel("ranking-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, fetch)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const getIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-8 w-8 text-amber-500" />;
    if (index === 1) return <Medal className="h-8 w-8 text-slate-400" />;
    if (index === 2) return <Award className="h-8 w-8 text-amber-700" />;
    return null;
  };

  return (
    <div className="container py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">投票排行榜</h1>
        <p className="text-muted-foreground mt-1">按票数排序的团建活动</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            暂无投票数据
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <Card
              key={item.id}
              className={
                index < 3
                  ? "border-l-4 border-l-primary"
                  : ""
              }
            >
              <CardContent className="flex items-center gap-4 p-6">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-muted">
                  {getIcon(index) || (
                    <span className="text-lg font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.creator_name} · {item.vote_count} 票
                  </p>
                </div>
                <div className="text-2xl font-bold text-primary">
                  {item.vote_count}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
