import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const BEST_TRACKS_ID = "virtual:vogue-best-tracks";
const RESOLVED_BEST_TRACKS_ID = `\0${BEST_TRACKS_ID}`;
const rootDir = path.dirname(fileURLToPath(import.meta.url));
const bestTracksDir = path.join(rootDir, "public", "music", "best");

function probeDuration(filePath) {
  try {
    const output = execFileSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
      { encoding: "utf8", timeout: 60000 },
    ).trim();
    const duration = Number.parseFloat(output);
    return Number.isFinite(duration) && duration > 0
      ? Math.round(duration * 100) / 100
      : undefined;
  } catch {
    return undefined;
  }
}

function readBestTracks() {
  if (!fs.existsSync(bestTracksDir)) return [];

  return fs
    .readdirSync(bestTracksDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.mp3$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "ru", { numeric: true, sensitivity: "base" }))
    .map((fileName) => {
      const stem = fileName.replace(/\.mp3$/i, "");
      const numbered = stem.match(/^\d+(?:[._-]\s*|\s+)(.+)$/u);
      const displayName = numbered ? numbered[1] : stem;
      const separatorIndex = displayName.indexOf(" - ");
      const artist = separatorIndex >= 0 ? displayName.slice(0, separatorIndex) : null;
      const title = separatorIndex >= 0 ? displayName.slice(separatorIndex + 3) : displayName;
      const relativePath = `music/best/${fileName}`;
      const duration = probeDuration(path.join(bestTracksDir, fileName));

      return {
        id: relativePath,
        src: `/${relativePath}`,
        fileName,
        displayName,
        title,
        artist,
        releaseType: "best",
        releaseTitle: "VOGUE TOP TRACKS",
        ...(duration ? { duration } : {}),
      };
    });
}

function bestTracksPlugin() {
  return {
    name: "vogue-best-tracks",
    resolveId(id) {
      if (id === BEST_TRACKS_ID) return RESOLVED_BEST_TRACKS_ID;
    },
    load(id) {
      if (id === RESOLVED_BEST_TRACKS_ID) {
        return `export default ${JSON.stringify(readBestTracks())};`;
      }
    },
    configureServer(server) {
      server.watcher.add(bestTracksDir);
      server.watcher.on("all", (event, filePath) => {
        if (
          path.dirname(path.resolve(filePath)) === bestTracksDir
          && /\.mp3$/i.test(filePath)
          && (event === "add" || event === "unlink")
        ) {
          const module = server.moduleGraph.getModuleById(RESOLVED_BEST_TRACKS_ID);
          if (module) server.moduleGraph.invalidateModule(module);
          server.ws.send({ type: "full-reload" });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), bestTracksPlugin()],
  server: {
    host: "0.0.0.0",
    allowedHosts: ["recess-frostlike-kettle.ngrok-free.dev"],
  },
});
