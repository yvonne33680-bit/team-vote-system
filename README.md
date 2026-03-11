# 公司团建活动投票与决策系统

企业级团建投票系统，支持提交建议、投票、评论、实时统计与 PDF 报告导出。

## 技术栈

- **前端**: Next.js 14 (App Router), TailwindCSS, shadcn/ui, Recharts
- **后端**: Next.js API Routes
- **数据库**: Supabase (PostgreSQL)
- **认证**: Supabase Auth

## 功能

- 微信 / 账号登录
- 团建活动卡片展示、投票、评论
- 实时排行榜、统计图
- 团建建议报告、PDF 导出
- 个人中心、管理员后台

## 快速开始

```bash
npm install
cp .env.example .env.local
# 编辑 .env.local 填入 Supabase 配置
npm run dev
```

## 部署

详见 [DEPLOYMENT.md](./DEPLOYMENT.md)

## 管理员

- 账号: `admin`
- 密码: `admin123`

首次登录时使用账号密码登录，输入以上信息即可自动创建管理员。

## 环境变量

| 变量 | 说明 |
|------|------|
| NEXT_PUBLIC_SUPABASE_URL | Supabase 项目 URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase anon key |

## 许可

MIT
