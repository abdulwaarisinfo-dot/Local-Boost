import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL || "http://localhost:3000";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms"],
        disallow: [
          "/dashboard",
          "/onboarding",
          "/login",
          "/register",
          "/r/",
          "/admin/",
          "/businesses/",
          "/demo",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
