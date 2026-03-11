"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

interface MyActivity {
  id: string;
  title: string;
  vote_count: number;
}

interface MyVote {
  activity_id: string;
  title: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<{ name: string; avatar: string | null } | null>(null);
  const [myActivities, setMyActivities] = useState<MyActivity[]>([]);
  const [myVotes, setMyVotes] = useState<MyVote[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) {
        router.replace("/login?redirect=/profile");
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("name, avatar")
        .eq("id", authUser.id)
        .single();

      setUser({
        name: profile?.name || authUser.email || "用户",
        avatar: profile?.avatar || null,
      });

      const { data: activitiesData } = await supabase
        .from("activities")
        .select("id, title")
        .eq("creator_id", authUser.id);

      const activityIds = (activitiesData || []).map((a) => a.id);

      const { data: votesData } = await supabase
        .from("votes")
        .select("activity_id")
        .eq("user_id", authUser.id);

      const votedIds = [...new Set((votesData || []).map((v) => v.activity_id))];

      const { data: allVotes } = await supabase
        .from("votes")
        .select("activity_id")
        .in("activity_id", activityIds.length ? activityIds : ["none"]);

      const voteCounts = new Map<string, number>();
      (allVotes || []).forEach((v) => {
        voteCounts.set(v.activity_id, (voteCounts.get(v.activity_id) || 0) + 1);
      });

      setMyActivities(
        (activitiesData || []).map((a) => ({
          id: a.id,
          title: a.title,
          vote_count: voteCounts.get(a.id) || 0,
        }))
      );

      if (votedIds.length > 0) {
        const { data: votedActivities } = await supabase
          .from("activities")
          .select("id, title")
          .in("id", votedIds);

        setMyVotes(
          (votedActivities || []).map((a) => ({
            activity_id: a.id,
            title: a.title,
          }))
        );
      } else {
        setMyVotes([]);
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container py-8 px-4">
        <Skeleton className="h-32 w-full rounded-xl mb-6" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container py-8 px-4 max-w-2xl">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={user.avatar || undefined} />
            <AvatarFallback className="text-2xl">{user.name.slice(0, 1)}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-muted-foreground">个人中心</p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>我提交的活动</CardTitle>
            <CardDescription>您创建的团建建议</CardDescription>
          </CardHeader>
          <CardContent>
            {myActivities.length === 0 ? (
              <p className="text-muted-foreground py-4">暂无</p>
            ) : (
              <ul className="space-y-2">
                {myActivities.map((a) => (
                  <li
                    key={a.id}
                    className="flex justify-between items-center py-2 border-b last:border-0"
                  >
                    <Link
                      href="/"
                      className="hover:underline truncate flex-1"
                    >
                      {a.title}
                    </Link>
                    <span className="text-sm text-muted-foreground ml-2">
                      {a.vote_count} 票
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>我投票的活动</CardTitle>
            <CardDescription>您已投票支持的团建建议</CardDescription>
          </CardHeader>
          <CardContent>
            {myVotes.length === 0 ? (
              <p className="text-muted-foreground py-4">暂无</p>
            ) : (
              <ul className="space-y-2">
                {myVotes.map((v) => (
                  <li
                    key={v.activity_id}
                    className="py-2 border-b last:border-0"
                  >
                    <Link href="/" className="hover:underline truncate block">
                      {v.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
