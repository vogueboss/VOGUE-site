// Serves files under /music/* with HTTP Range support.
//
// Cloudflare Pages static assets ignore the Range header and always respond
// with 200 OK and the full file. To make audio seeking work, this Function
// fetches the asset through env.ASSETS.fetch(), then slices the requested
// bytes and returns 206 Partial Content (or 416 for invalid ranges).

const MUSIC_PREFIX = "/music/";

function buildAssetUrl(requestUrl) {
  const url = new URL(requestUrl);
  if (!url.pathname.startsWith(MUSIC_PREFIX)) return null;

  let rest = url.pathname.slice(MUSIC_PREFIX.length);
  // Allow a single trailing slash, but not empty segments inside the path.
  if (rest.endsWith("/")) rest = rest.slice(0, -1);
  if (rest === "") return null;

  const rawSegments = rest.split("/");
  const encodedSegments = [];

  for (const raw of rawSegments) {
    if (raw === "") return null;

    let decoded;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return null;
    }

    // Reject path traversal and any decoded path separators or control chars.
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      decoded.includes("\0") ||
      decoded.includes("\r") ||
      decoded.includes("\n")
    ) {
      return null;
    }

    encodedSegments.push(encodeURIComponent(decoded));
  }

  // Drop the query string: asset lookup does not use it.
  return new URL(MUSIC_PREFIX + encodedSegments.join("/"), url.origin);
}

function parseRange(header, size) {
  const value = header.trim();

  // Only a single "bytes" range is supported.
  if (!/^bytes=/i.test(value)) return null;
  const spec = value.slice(6).trim();
  if (spec === "" || spec.includes(",")) return null;

  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return null;

  const startStr = match[1];
  const endStr = match[2];
  if (startStr === "" && endStr === "") return null;
  if (size <= 0) return null;

  let start;
  let end;

  if (startStr === "") {
    // Suffix range: bytes=-N (last N bytes).
    const suffix = Number(endStr);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startStr);
    if (!Number.isFinite(start) || start < 0 || start >= size) return null;

    if (endStr === "") {
      end = size - 1;
    } else {
      end = Number(endStr);
      if (!Number.isFinite(end) || end < start) return null;
      if (end >= size) end = size - 1;
    }
  }

  return { start, end };
}

// Pages serves index.html (SPA fallback) for missing assets. Under /music/*
// a missing file must be 404, not a partial HTML page.
function isSpaFallback(response, url) {
  if (!response.ok) return false;
  const type = (response.headers.get("Content-Type") || "").toLowerCase();
  if (!type.startsWith("text/html")) return false;
  const path = url.pathname.toLowerCase();
  return !path.endsWith(".html") && !path.endsWith(".htm");
}

function notFound() {
  return new Response("Not Found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

function makeBaseHeaders(response) {
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("transfer-encoding");
  headers.set("Accept-Ranges", "bytes");
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/octet-stream");
  return headers;
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  }

  const assetUrl = buildAssetUrl(request.url);
  if (!assetUrl) {
    return new Response("Bad Request", { status: 400 });
  }

  const rangeHeader = request.headers.get("Range");
  const isHead = request.method === "HEAD";

  // No Range header: serve the asset as usual (supports ETag / 304, streaming).
  if (rangeHeader === null) {
    if (!isHead) {
      const assetResponse = await env.ASSETS.fetch(
        new Request(assetUrl.toString(), {
          method: "GET",
          headers: request.headers,
        })
      );
      if (isSpaFallback(assetResponse, assetUrl)) {
        if (assetResponse.body) await assetResponse.body.cancel();
        return notFound();
      }
      const headers = new Headers(assetResponse.headers);
      headers.delete("transfer-encoding");
      headers.set("Accept-Ranges", "bytes");
      return new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    // HEAD: the runtime drops the body and keeps Content-Length, so fetch the
    // asset to learn its size (Pages does not always send Content-Length).
    const assetResponse = await env.ASSETS.fetch(
      new Request(assetUrl.toString(), { method: "GET", headers: request.headers })
    );
    const headers = new Headers(assetResponse.headers);
    headers.delete("content-encoding");
    headers.delete("transfer-encoding");
    headers.delete("content-length");
    headers.set("Accept-Ranges", "bytes");
    if (isSpaFallback(assetResponse, assetUrl)) {
      if (assetResponse.body) await assetResponse.body.cancel();
      return notFound();
    }
    if (!assetResponse.ok) {
      return new Response(null, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }
    const data = await assetResponse.arrayBuffer();
    headers.set("Content-Length", String(data.byteLength));
    return new Response(null, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  }

  // Range request: Pages ignores Range on assets, so fetch the whole asset
  // (no client Range/validators) and slice the needed bytes in memory.
  const fullResponse = await env.ASSETS.fetch(
    new Request(assetUrl.toString(), { method: "GET" })
  );

  if (isSpaFallback(fullResponse, assetUrl)) {
    if (fullResponse.body) await fullResponse.body.cancel();
    return notFound();
  }

  if (!fullResponse.ok) {
    return new Response(null, {
      status: fullResponse.status,
      statusText: fullResponse.statusText,
      headers: makeBaseHeaders(fullResponse),
    });
  }

  const data = new Uint8Array(await fullResponse.arrayBuffer());
  const size = data.byteLength;
  const headers = makeBaseHeaders(fullResponse);
  const range = parseRange(rangeHeader, size);

  if (range === null) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }

  const { start, end } = range;
  const slice = data.slice(start, end + 1);
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(slice.byteLength));

  return new Response(isHead ? null : slice, { status: 206, headers });
}
