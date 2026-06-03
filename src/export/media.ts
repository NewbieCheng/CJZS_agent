import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import http from "node:http";

const REFERERS: Record<string, string> = {
  douyin: "https://www.douyin.com/",
  xiaohongshu: "https://www.xiaohongshu.com/",
};

type MediaItem = { url: string; folder: "images" | "attachments"; name: string };

function parseUrls(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((u) => typeof u === "string" && u.startsWith("http"));
  const s = String(value).trim();
  if (!s) return [];
  return s.split(/\r?\n/).map((u) => u.trim()).filter((u) => u.startsWith("http"));
}

function extFromUrl(url: string, fallback: string): string {
  try {
    const p = new URL(url).pathname;
    const m = p.match(/\.(jpe?g|png|gif|webp|mp4|mov|m4a)(\?|$)/i);
    if (m) return m[1].toLowerCase();
  } catch {}
  return fallback;
}

function fetchUrl(url: string, referer?: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https") ? https : http;
    const req = lib.get(
      url,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          ...(referer ? { Referer: referer } : {}),
        },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fetchUrl(res.headers.location, referer).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          res.resume();
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on("error", reject);
    req.setTimeout(60000, () => {
      req.destroy();
      reject(new Error("timeout"));
    });
  });
}

export function collectMediaFromRecords(
  platform: string,
  records: Record<string, unknown>[]
): MediaItem[] {
  const items: MediaItem[] = [];
  const referer = REFERERS[platform];

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const id =
      String(row.note_id ?? row.aweme_id ?? row.video_id ?? row.id ?? i).replace(/[^\w-]/g, "_") || String(i);

    const cover = row.note_cover ?? row.video_cover ?? row.cover_url ?? row.cover;
    if (cover && typeof cover === "string" && cover.startsWith("http")) {
      items.push({
        url: cover,
        folder: "images",
        name: `${id}_cover.${extFromUrl(cover, "jpg")}`,
      });
    }

    const images = parseUrls(row.image_urls);
    images.forEach((url, j) => {
      items.push({
        url,
        folder: "images",
        name: `${id}_img${j + 1}.${extFromUrl(url, "jpg")}`,
      });
    });

    const video =
      row.video_play_url ?? row.video_url ?? row.download_url ?? row.video_download_url;
    if (video && typeof video === "string" && video.startsWith("http")) {
      items.push({
        url: video,
        folder: "attachments",
        name: `${id}_video.${extFromUrl(video, "mp4")}`,
      });
    }

    const audio = row.music_url ?? row.audio_url;
    if (audio && typeof audio === "string" && audio.startsWith("http")) {
      items.push({
        url: audio,
        folder: "attachments",
        name: `${id}_audio.${extFromUrl(audio, "m4a")}`,
      });
    }

    void referer;
  }

  return items;
}

export async function downloadMedia(
  platform: string,
  records: Record<string, unknown>[],
  baseDir: string
): Promise<{ downloaded: number; errors: string[] }> {
  const referer = REFERERS[platform];
  const items = collectMediaFromRecords(platform, records);
  const errors: string[] = [];
  let downloaded = 0;

  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);

    const dir = path.join(baseDir, item.folder);
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, item.name);

    try {
      const buf = await fetchUrl(item.url, referer);
      fs.writeFileSync(dest, buf);
      downloaded++;
    } catch (e) {
      errors.push(`${item.url} → ${(e as Error).message}`);
    }
  }

  if (errors.length) {
    fs.writeFileSync(path.join(baseDir, "download-errors.log"), errors.join("\n"), "utf-8");
  }

  return { downloaded, errors };
}
