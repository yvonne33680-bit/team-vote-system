"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function CreatePage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login?redirect=/create");
      }
    };
    checkAuth();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "请先登录", variant: "destructive" });
      router.push("/login?redirect=/create");
      return;
    }
    if (!title.trim()) {
      toast({ title: "请输入活动名称", variant: "destructive" });
      return;
    }

    setLoading(true);

    await supabase.from("users").upsert(
      { id: user.id, name: user.user_metadata?.display_name || user.email || "用户", avatar: user.user_metadata?.avatar_url },
      { onConflict: "id" }
    );

    const { error } = await supabase.from("activities").insert({
      title: title.trim(),
      description: description.trim() || null,
      creator_id: user.id,
    });

    setLoading(false);

    if (error) {
      toast({ title: "提交失败", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "提交成功", variant: "success" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="container max-w-2xl py-8 px-4">
      <Card>
        <CardHeader>
          <CardTitle>新建团建建议</CardTitle>
          <CardDescription>提交您的团建活动创意，让大家投票支持</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">活动名称 *</Label>
              <Input
                id="title"
                placeholder="例如：海边烧烤派对"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">活动描述</Label>
              <Textarea
                id="description"
                placeholder="简要描述活动内容、时间、地点等..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" disabled={loading}>
                {loading ? "提交中..." : "提交"}
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/">取消</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
