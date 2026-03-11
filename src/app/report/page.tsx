"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileDown, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface ReportData {
  participantCount: number;
  activityCount: number;
  totalVotes: number;
  topActivity: { title: string; votes: number } | null;
  rankings: { title: string; votes: number }[];
}

export default function ReportPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const reportRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();
  const { toast } = useToast();

  const fetchReport = async () => {
    setLoading(true);

    const { data: activitiesData } = await supabase
      .from("activities")
      .select("id, title");

    const { data: votesData } = await supabase
      .from("votes")
      .select("activity_id, user_id");

    const voteCounts = new Map<string, number>();
    const uniqueVoterIds = new Set<string>();
    (votesData || []).forEach((v) => {
      voteCounts.set(v.activity_id, (voteCounts.get(v.activity_id) || 0) + 1);
      uniqueVoterIds.add(v.user_id);
    });

    const rankings = (activitiesData || [])
      .map((a) => ({
        title: a.title,
        votes: voteCounts.get(a.id) || 0,
      }))
      .sort((a, b) => b.votes - a.votes);

    const totalVotes = (votesData || []).length;

    setData({
      participantCount: uniqueVoterIds.size,
      activityCount: activitiesData?.length || 0,
      totalVotes,
      topActivity: rankings[0] || null,
      rankings: rankings.slice(0, 10),
    });

    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const exportPDF = async () => {
    if (!reportRef.current) return;

    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png", 1.0);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const ratio = canvas.width / canvas.height;
      const imgW = ratio * maxH > maxW ? maxW : ratio * maxH;
      const imgH = imgW / ratio;

      pdf.addImage(imgData, "PNG", margin, margin, imgW, Math.min(imgH, maxH));
      pdf.save("团建投票决策报告.pdf");
      toast({ title: "PDF 导出成功", variant: "success" });
    } catch (err) {
      toast({ title: "导出失败", variant: "destructive" });
    }
  };

  return (
    <div className="container py-8 px-4">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">团建建议报告</h1>
          <p className="text-muted-foreground mt-1">系统自动生成的团建决策报告</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchReport} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            刷新
          </Button>
          <Button onClick={exportPDF} disabled={loading || !data}>
            <FileDown className="h-4 w-4 mr-2" />
            导出 PDF
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      ) : data ? (
        <div ref={reportRef} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>参与人数</CardTitle>
              <CardDescription>参与投票的员工总数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold">{data.participantCount}</p>
              <p className="text-muted-foreground">人</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>活动数量</CardTitle>
              <CardDescription>提交的团建建议总数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold">{data.activityCount}</p>
              <p className="text-muted-foreground">个</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>投票统计</CardTitle>
              <CardDescription>总投票数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold">{data.totalVotes}</p>
              <p className="text-muted-foreground">票</p>
            </CardContent>
          </Card>

          {data.topActivity && (
            <Card className="border-primary/50">
              <CardHeader>
                <CardTitle>推荐团建方案</CardTitle>
                <CardDescription>得票第一名</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-semibold">{data.topActivity.title}</p>
                <p className="text-muted-foreground mt-1">
                  {data.topActivity.votes} 票
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>完整排行榜</CardTitle>
              <CardDescription>按票数排序</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {data.rankings.map((item, i) => (
                  <li
                    key={i}
                    className="flex justify-between items-center py-2 border-b last:border-0"
                  >
                    <span>
                      {i + 1}. {item.title}
                    </span>
                    <span className="font-medium">{item.votes} 票</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            暂无数据
          </CardContent>
        </Card>
      )}
    </div>
  );
}
