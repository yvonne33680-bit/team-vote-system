"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Mail, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const [mode, setMode] = useState<"choice" | "wechat" | "account">("choice");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const supabase = createClient();
  const { toast } = useToast();

  const isWechat = typeof window !== "undefined" && /MicroMessenger/i.test(navigator.userAgent);

  const handleWechatLogin = async () => {
    setLoading(true);
    try {
      // 微信内打开时，使用 Supabase 的 OAuth
      // 需要配置微信开放平台或公众号，此处提供 OTP 作为备选
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "wechat",
      });
      if (error) {
        // 微信 OAuth 需在微信开放平台配置，未配置时提示使用账号登录
        toast({
          title: "微信登录暂未开放",
          description: "请使用账号密码登录，或联系管理员配置微信开放平台",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
      if (data?.url) window.location.href = data.url;
    } catch {
      toast({
        title: "登录失败",
        description: "请使用账号密码登录",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const handleAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password) {
      toast({ title: "请输入姓名和密码", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      // 使用邮箱格式：name@team.vote 作为 Supabase Auth 标识
      const email = `${name.toLowerCase().replace(/\s/g, "")}@team.vote`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        // 可能是首次登录，尝试注册
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name },
          },
        });
        if (signUpError) {
          toast({
            title: "登录失败",
            description: error.message === "Invalid login credentials" ? "姓名或密码错误" : error.message,
            variant: "destructive",
          });
          setLoading(false);
          return;
        }
      }

      // 确保 users 表有记录，管理员账号设置为 admin
      const userId = data?.user?.id;
      const isAdmin = name.trim().toLowerCase() === "admin";
      if (userId) {
        await supabase.from("users").upsert(
          {
            id: userId,
            name: name.trim(),
            avatar: null,
            is_admin: isAdmin,
          },
          { onConflict: "id" }
        );
      }

      toast({ title: "登录成功", variant: "success" });
      router.push(redirect);
      router.refresh();
    } catch {
      toast({ title: "登录失败", variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="container flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl">公司团建投票系统</CardTitle>
          <CardDescription>请选择登录方式</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === "choice" && (
            <>
              {isWechat && (
                <Button
                  className="w-full h-12 text-base"
                  size="lg"
                  onClick={handleWechatLogin}
                  disabled={loading}
                >
                  <MessageCircle className="mr-2 h-5 w-5" />
                  微信授权登录
                </Button>
              )}
              <Button
                variant={isWechat ? "outline" : "default"}
                className="w-full h-12 text-base"
                size="lg"
                onClick={() => setMode("account")}
              >
                <Mail className="mr-2 h-5 w-5" />
                账号密码登录
              </Button>
              {isWechat && (
                <p className="text-xs text-center text-muted-foreground">
                  微信内打开可一键授权，获取头像昵称
                </p>
              )}
            </>
          )}

          {mode === "account" && (
            <form onSubmit={handleAccountLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">姓名</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    placeholder="请输入您的姓名"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="请输入密码"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                首次登录将自动注册，请牢记密码
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setMode("choice")}
                >
                  返回
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  {loading ? "登录中..." : "登录"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
