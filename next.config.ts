import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // سرور توسعه روی همه هاست‌ها پاسخ می‌دهد (پشت گیت‌وی پیش‌نمایش)
  async headers() {
    return [
      {
        source: "/((?!api).*)",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
};

export default nextConfig;
