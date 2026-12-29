/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The round "N" button covered the timeline while developing. Errors still show.
  devIndicators: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        // Everything but the built scripts, styles and fonts: their names change with every
        // release, so Next.js lets browsers keep those for good.
        source: "/((?!_next/static).*)",
        headers: [
          {
            key: "Cache-Control",
            // Always checked for a newer version, but "no-store" would also stop browsers from
            // showing the page instantly on Back.
            value: "no-cache, must-revalidate",
          },
        ],
      },
      // Pictures change rarely, so let browsers keep them for a day.
      ...["work", "projects", "logos"].map((folder) => ({
        source: `/${folder}/:path*`,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      })),
    ];
  },
};

export default nextConfig;

