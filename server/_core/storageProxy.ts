import type { Express } from "express";
import { ENV } from "./env";
import { sdk } from "./sdk";
import { storageGetSignedUrl } from "../storage";

export function registerStorageProxy(app: Express) {
  app.get("/api/task-photo/*", async (req, res) => {
    const key = ((req.params as Record<string, string>)[0] ?? "").replace(/^\/+/, "");
    if (!key) {
      res.status(400).send("Missing task photo key");
      return;
    }
    try {
      await sdk.authenticateRequest(req);
      const signedUrl = await storageGetSignedUrl(key);
      const photoResponse = await fetch(signedUrl);
      if (!photoResponse.ok) {
        console.error(`[TaskPhotoProxy] storage fetch failed: ${photoResponse.status}`);
        res.status(photoResponse.status === 404 ? 404 : 502).send("Task photo unavailable");
        return;
      }
      const bytes = Buffer.from(await photoResponse.arrayBuffer());
      res.status(200).set({
        "Content-Type": photoResponse.headers.get("content-type") || "application/octet-stream",
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      }).send(bytes);
    } catch (err) {
      console.error("[TaskPhotoProxy] failed:", err);
      res.status(401).send("Unauthorized task photo request");
    }
  });

  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }

    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}
