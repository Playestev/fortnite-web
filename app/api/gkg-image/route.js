import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TRUSTED_IMAGE_DOMAINS = [
  "fortnite-api.com",
  "api-fortnite.com",
  "fortniteapi.io",
  "epicgames.com",
  "unrealengine.com",
];

function isTrustedImageUrl(value) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return false;

    const hostname = url.hostname.toLowerCase();
    return TRUSTED_IMAGE_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

function errorResponse(message, status) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function GET(request) {
  const sourceUrl = new URL(request.url).searchParams.get("url") || "";

  if (!sourceUrl) {
    return errorResponse("Falta el parametro url.", 400);
  }

  if (!isTrustedImageUrl(sourceUrl)) {
    return errorResponse("Origen de imagen no permitido.", 403);
  }

  let timedOut = false;

  try {
    const controller = new AbortController();
    const connectionTimeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 8000);

    let upstream;

    try {
      upstream = await fetch(sourceUrl, {
        cache: "force-cache",
        next: { revalidate: 60 * 60 * 24 * 7 },
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8",
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(connectionTimeout);
    }

    if (!upstream.ok) {
      return errorResponse(
        `La imagen de origen respondio con ${upstream.status}.`,
        upstream.status === 404 ? 404 : 502
      );
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return errorResponse("La URL no devolvio una imagen valida.", 415);
    }

    const headers = {
      "Content-Type": contentType,
      // El navegador conserva la imagen un dia. Vercel la comparte durante
      // siete dias y puede servir una copia anterior mientras la actualiza.
      "Cache-Control":
        "public, max-age=86400, stale-while-revalidate=604800, immutable",
      "CDN-Cache-Control":
        "public, max-age=604800, stale-while-revalidate=2592000",
      "Vercel-CDN-Cache-Control":
        "public, max-age=604800, stale-while-revalidate=2592000",
      "X-Content-Type-Options": "nosniff",
    };

    // Se transmite al navegador conforme llegan los bytes. Antes se esperaba
    // a descargar el PNG completo en el servidor, lo que prolongaba el spinner.
    return new NextResponse(upstream.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    return errorResponse(
      timedOut
        ? "La imagen de origen tardo demasiado en responder."
        : "No se pudo descargar la imagen de origen.",
      timedOut ? 504 : 502
    );
  }
}
