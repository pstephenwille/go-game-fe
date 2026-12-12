import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import {
  contentSecurityPolicy,
  REFERRER_POLICY,
} from "./infra/security-headers.ts";

const PREVIEW_MODE = "production";

/** Lets `vite preview` send the headers CloudFront sends, so a local copy is checked against them. */
function previewHeaders() {
  const settings = loadEnv(PREVIEW_MODE, process.cwd(), "VITE_");
  const serviceUrls = [
    settings.VITE_PLAYERS_API_URL,
    settings.VITE_GAMEPLAY_API_URL,
    settings.VITE_GAMEPLAY_WEBSOCKET_URL,
  ].filter(Boolean);
  return {
    "content-security-policy": contentSecurityPolicy(serviceUrls),
    "x-content-type-options": "nosniff",
    "referrer-policy": REFERRER_POLICY,
  };
}

export default defineConfig({
  plugins: [tailwindcss(), react()],
  optimizeDeps: { exclude: ["@pstephenwille/go-game-engine"] },
  preview: { headers: previewHeaders() },
});
