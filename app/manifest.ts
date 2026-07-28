import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Milk Yeller",
    short_name: "Milk Yeller",
    description: "A quiet portfolio and journal for photography and writing.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f0e8",
    theme_color: "#f3f0e8",
  };
}
