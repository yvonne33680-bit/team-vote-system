"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2, Users, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AdminActivity {
  id: string;
  title: string;
  comment_count: number;
  vote_count: number;
}

interface AdminComment {
  id: string;
  content: string;
  activity_title: string;
}

interface AdminUser {
  id: string;
  name: string;
  created_at: string;
}

export default function AdminPage() {
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const { toast } = useToast();

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login?redirect=/admin");
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("is_admin")
        .eq("id", user.id)
        .single();

      const admin = profile?.is_admin === true;
      if (!admin) {
        toast({ title: "无权限", variant: "destructive" });
        router.replace("/");
        setLoading(false);
        return;
      }

      setIsAdmin(true);

      const { data: settings } = await supabase
        .from("settings")
        .select("value")
        .eq("key", "vote_deadline")
        .single();

      const val = settings?.value as string | null;
      if (val && val !== "null") {
        try {
          const d = new Date(val);
          setDeadline(d.toISOString().slice(0, 16));
        } catch {}
      }
    };

    checkAdmin();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    const fetchAll = async () => {
      const { data: activitiesData } = await supabase
        .from("activities")
        .select("id, title");

      const { data: votesData } = await supabase.from("votes").select("activity_id");
      const voteCounts = new Map<string, number>();
      (votesData || []).forEach((v) => {
        voteCounts.set(v.activity_id, (voteCounts.get(v.activity_id) || 0) + 1);
      });

      const { data: commentsData } = await supabase
        .from("comments")
        .select("id, content, activity_id");

      const commentCounts = new Map<string, number>();
      const activityTitles = new Map<string, string>();
      (activitiesData || []).forEach((a) => activityTitles.set(a.id, a.title));
      (commentsData || []).forEach((c) => {
        commentCounts.set(c.activity_id, (commentCounts.get(c.activity_id) || 0) + 1);
      });

      setActivities(
        (activitiesData || []).map((a) => ({
          id: a.id,
          title: a.title,
          vote_count: voteCounts.get(a.id) || 0,
          comment_count: commentCounts.get(a.id) || 0,
        }))
      );

      setComments(
        (commentsData || []).map((c) => ({
          id: c.id,
          content: c.content,
          activity_title: activityTitles.get(c.activity_id) || "未知",
        }))
      );

      const { data: usersData } = await supabase
        .from("users")
        .select("id, name, created_at")
        .order("created_at", { ascending: false });

      setUsers(usersData || []);
      setLoading(false);
    };

    fetchAll();
  }, [isAdmin]);

  const deleteActivity = async (id: string) => {
    if (!confirm("确定删除此活动？")) return;
    const { error } = await supabase.from("activities").delete().eq("id", id);
    if (error) {
      toast({ title: "删除失败", variant: "destructive" });
      return;
    }
    toast({ title: "已删除" });
    setActivities((prev) => prev.filter((a) => a.id !== id));
  };

  const deleteComment = async (id: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) {
      toast({ title: "删除失败", variant: "destructive" });
      return;
    }
    toast({ title: "已删除" });
    setComments((prev) => prev.filter((c) => c.id !== id));
  };

  const saveDeadline = async () => {
    const val = deadline ? new Date(deadline).toISOString() : null;
    const { error } = await supabase
      .from("settings")
      .upsert(
        { key: "vote_deadline", value: val },
        { onConflict: "key" }
      );

    if (error) {
      toast({ title: "保存失败", variant: "destructive" });
      return;
    }
    toast({ title: "已保存" });
  };

  if (loading) return <div className="container py-8">加载中...</div>;
  if (!isAdmin) return null;

  return (
    <div className="container py-8 px-4">
      <h1 className="text-3xl font-bold mb-8">管理后台</h1>

      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>投票截止时间</CardTitle>
            <CardDescription>设置投票截止日期，空表示不限制</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 space-y-2">
              <Label>截止时间</Label>
              <Input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <Button onClick={saveDeadline} className="self-end">保存</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              活动管理
            </CardTitle>
            <CardDescription>删除不当活动</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {activities.map((a) => (
                <div
                  key={a.id}
                  className="flex justify-between items-center py-2 border-b"
                >
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {a.vote_count} 票 · {a.comment_count} 评论
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteActivity(a.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>评论管理</CardTitle>
            <CardDescription>删除不当评论</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="flex justify-between items-center py-2 border-b gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm truncate">{c.content}</p>
                    <p className="text-xs text-muted-foreground">{c.activity_title}</p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteComment(c.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              用户列表
            </CardTitle>
            <CardDescription>已注册用户</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center py-2 border-b"
                >
                  <p className="font-medium">{u.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString("zh-CN")}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
