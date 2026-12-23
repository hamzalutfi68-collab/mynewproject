import type { NextConfig } from "next";

// كل صفحاتنا بتقرأ بيانات زبون معيّن، فما في تخزين مؤقت مشترك بينهم (cacheComponents مطفي عن قصد).
const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;
