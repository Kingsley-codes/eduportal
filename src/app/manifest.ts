import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "School Portal",
    short_name: "School",
    description: "Your school community, learning and services in one place.",
    start_url: "/",
    display: "standalone",
    background_color: "#fcf9f5",
    theme_color: "#521f35",
    icons: [{ src: "/school-campus.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
