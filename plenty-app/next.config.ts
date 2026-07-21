import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next's dev server only accepts requests whose Host header matches "localhost"
  // out of the box; anything else (a LAN IP, a tunnel hostname) gets served a page
  // that looks fine but never hydrates (no interactivity, no console error). The
  // tunnel domains are covered here; a LAN IP must be added explicitly below (see
  // README "Toegang geven aan je testgroep").
  allowedDevOrigins: [
    // "192.168.1.23", // uncomment and fill in your machine's LAN IP if you test that way
    "*.ngrok-free.app",
    "*.ngrok-free.dev",
    "*.ngrok.io",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
