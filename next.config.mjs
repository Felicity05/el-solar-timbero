const receiptFiles = [
  "./node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2",
  "./node_modules/@fontsource/orelega-one/files/orelega-one-latin-400-normal.woff2",
  "./public/artwork/timbero/el_solar_timbero_logo.png",
  "./public/artwork/homepage-havana-scene-v2.png",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  outputFileTracingIncludes: {
    "/api/stripe/webhook": receiptFiles,
    "/tickets/**/*": receiptFiles,
    "/admin/**/*": receiptFiles,
  },
  // Node handles SMTP and Fontkit's file-relative assets.
  serverExternalPackages: ["nodemailer", "fontkit"],
  async headers() {
    return [
      { source: "/admin/:path*", headers: [
        { key: "Cache-Control", value: "private, no-store, max-age=0" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      ] },
      {
        source: "/check-in/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Permissions-Policy", value: "camera=(self)" },
        ],
      },
      {
        source: "/tickets/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
  logging: {
    // Next 16 logs Server Function arguments by default in development.
    // Purchase credentials and attendee payloads must never enter those logs.
    serverFunctions: false,
    // Stripe can append a client secret to its return URL.
    incomingRequests: { ignore: [/\/ticket\/return/, /\/tickets\//] },
  },
  allowedDevOrigins: ["192.168.4.210"],
};

export default nextConfig;
