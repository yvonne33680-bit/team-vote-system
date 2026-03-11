"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ThumbsUp, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";

interface ActivityWithCreator {
  id: string;
  title: string;
  description: string | null;
  creator_id: string;
  created_at: string;
  vote_count: number;
  creator: { name: string; avatar: string | null } | null;
}

interface CommentType {
  id: string;
  content: string;
  created_at: string;
  user: { name: string; avatar: string | null } | null;
}

export function ActivityCard({
  activity,
  onUpdate,
}: {
  activity: ActivityWithCreator;
  onUpdate: () => void;
}) {
  const [comments, setComments] = useState<CommentType[]>([]);
  const [commentOpen, setCommentOpen] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [voting, setVoting] = useState(false);
  const supabase = createClient();
  const { toast } = useToast();

  const loadComments = async () => {
    const { data: commentsData } = await supabase
      .from("comments")
      .select("id, content, created_at, user_id")
      .eq("activity_id", activity.id)
      .order("created_at", { ascending: false });

    if (!commentsData?.length) {
      setComments([]);
      return;
    }

    const userIds = [...new Set(commentsData.map((c) => c.user_id))];
    const { data: usersData } = await supabase
      .from("users")
      .select("id, name, avatar")
      .in("id", userIds);

    const usersMap = new Map((usersData || []).map((u) => [u.id, u]));

    const normalized: CommentType[] = commentsData.map((c) => ({
      id: c.id,
      content: c.content,
      created_at: c.created_at,
      user: usersMap.get(c.user_id) || null,
    }));

    setComments(normalized);
  };

  const handleVote = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "请先登录", variant: "destructive" });
      return;
    }
    setVoting(true);
    const { error } = await supabase.from("votes").insert({
      user_id: user.id,
      activity_id: activity.id,
    });
    setVoting(false);
    if (error) {
      if (error.code === "23505") {
        toast({ title: "您已经投过票了", variant: "destructive" });
      } else {
        toast({ title: "投票失败", variant: "destructive" });
      }
      return;
    }
    toast({ title: "投票成功", variant: "success" });
    onUpdate();
  };

  const handleComment = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast({ title: "请先登录", variant: "destructive" });
      return;
    }
    if (!newComment.trim()) return;
    setLoading(true);
    const { error } = await supabase.from("comments").insert({
      user_id: user.id,
      activity_id: activity.id,
      content: newComment.trim(),
    });
    setLoading(false);
    if (error) {
      toast({ title: "评论失败", variant: "destructive" });
      return;
    }
    setNewComment("");
    loadComments();
    toast({ title: "评论成功", variant: "success" });
  };

  const openComments = () => {
    setCommentOpen(true);
    loadComments();
  };

  return (
    <>
      <Card className="transition-all hover:shadow-lg hover:-translate-y-0.5">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-lg line-clamp-2">{activity.title}</CardTitle>
            <div className="flex items-center gap-1 text-sm text-muted-foreground shrink-0">
              <ThumbsUp className="h-4 w-4" />
              <span>{activity.vote_count}</span>
            </div>
          </div>
          {activity.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {activity.description}
            </p>
          )}
          <div className="flex items-center gap-2 pt-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={activity.creator?.avatar || undefined} />
              <AvatarFallback className="text-xs">
                {activity.creator?.name?.slice(0, 1) || "?"}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">
              {activity.creator?.name || "未知"}
            </span>
          </div>
        </CardHeader>
        <CardFooter className="flex gap-2 pt-0">
          <Button
            size="sm"
            className="flex-1"
            onClick={handleVote}
            disabled={voting}
          >
            <ThumbsUp className="h-4 w-4 mr-1" />
            投票
          </Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={openComments}>
            <MessageCircle className="h-4 w-4 mr-1" />
            评论
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={commentOpen} onOpenChange={setCommentOpen}>
        <DialogContent className="max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>评论 - {activity.title}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-4">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3 p-3 rounded-lg bg-muted/50">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={c.user?.avatar || undefined} />
                  <AvatarFallback>{c.user?.name?.slice(0, 1) || "?"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{c.user?.name || "匿名"}</p>
                  <p className="text-sm text-muted-foreground">{c.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(c.created_at)}
                  </p>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-center text-muted-foreground py-8">暂无评论</p>
            )}
          </div>
          <div className="flex gap-2 pt-4 border-t">
            <Input
              placeholder="写下您的评论..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleComment()}
            />
            <Button onClick={handleComment} disabled={loading}>
              发送
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
