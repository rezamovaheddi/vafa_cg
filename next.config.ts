import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  images: { qualities: [75, 88] },
};
export default createNextIntlPlugin("./src/config/request.ts")(config);
