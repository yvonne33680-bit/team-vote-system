# 公司团建投票系统 - 部署指南

## 一、Supabase 配置

### 1. 创建 Supabase 项目

1. 访问 [https://supabase.com](https://supabase.com) 注册/登录
2. 点击 **New Project**
3. 填写项目名称，设置数据库密码，选择区域（建议 Singapore 或 Tokyo）
4. 等待项目创建完成

### 2. 执行建表 SQL

1. 进入项目 → **SQL Editor**
2. 新建 Query，复制 `supabase/schema.sql` 全部内容
3. 点击 **Run** 执行

### 3. 获取 API 密钥

1. 进入 **Project Settings** → **API**
2. 复制 **Project URL** 和 **anon public** Key
3. 填入 `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
```

### 4. 配置 Authentication

1. 进入 **Authentication** → **Providers**
2. **Email** 保持启用
3. 关闭 **Confirm email**（可选，方便快速登录）
4. 保存

### 5. 创建管理员

管理员账号：**admin**，密码：**admin123**

- 首次使用时，在登录页选择「账号密码登录」
- 姓名填：`admin`，密码填：`admin123`
- 点击登录，系统会自动注册并设为管理员

---

## 二、Vercel 部署

### 1. 推送代码到 GitHub

```bash
cd company-team-vote
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/company-team-vote.git
git push -u origin main
```

### 2. 在 Vercel 部署

1. 访问 [https://vercel.com](https://vercel.com) 登录
2. **Add New** → **Project**
3. 导入 GitHub 仓库 `company-team-vote`
4. **Environment Variables** 添加：
   - `NEXT_PUBLIC_SUPABASE_URL` = 你的 Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = 你的 anon key
5. 点击 **Deploy**

### 3. 配置 Supabase 回调 URL

1. 进入 Supabase **Authentication** → **URL Configuration**
2. 添加 **Redirect URLs**：
   - `https://你的项目.vercel.app/**`
   - `https://你的项目.vercel.app/api/auth/callback`

### 4. 获取公网链接

部署完成后，Vercel 会提供：

```
https://company-team-vote.vercel.app
```

（或你自定义的域名）

---

## 三、微信授权配置（可选）

若需微信内一键授权登录：

### 1. 微信开放平台 / 公众号

1. 注册 [微信开放平台](https://open.weixin.qq.com/) 或 公众号
2. 创建网站应用，获取 AppID、AppSecret
3. 配置授权回调域：`你的域名.vercel.app`

### 2. Supabase 配置微信

1. Supabase 目前不直接支持微信 OAuth
2. 方案：使用第三方 Auth 服务（如 Authing、Clerk）或自建微信登录 API，再与 Supabase 联合

### 3. 当前方案

系统已支持 **账号密码登录**，员工输入姓名+密码即可使用，无需微信配置。
微信内打开时可正常使用。

---

## 四、本地开发

```bash
# 安装依赖
npm install

# 复制环境变量
cp .env.example .env.local
# 编辑 .env.local 填入 Supabase 密钥

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

---

## 五、访问方式

员工可通过以下方式访问：

- 手机浏览器：直接打开链接
- 微信：将链接分享到聊天，点击打开
- 电脑浏览器：直接打开

无需下载 App，支持任意网络环境。
