/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/**" },
      { protocol: "https", hostname: "wx.qlogo.cn", pathname: "/**" },
      { protocol: "https", hostname: "thirdwx.qlogo.cn", pathname: "/**" },
    ],
  },
};

module.exports = nextConfig;
