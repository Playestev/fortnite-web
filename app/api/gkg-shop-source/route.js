import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

const PUBLISHED_SHOP_API = "https://gankergames.app/api/shop";

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const requestedLanguage = requestUrl.searchParams.get("lang");
  const language = requestedLanguage === "en" ? "en" : "es-419";
  const upstreamUrl = new URL(PUBLISHED_SHOP_API);

  upstreamUrl.searchParams.set("lang", language);
  upstreamUrl.searchParams.set("_", String(Date.now()));

  try {
    const response = await fetch(upstreamUrl, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache",
      },
    });

    const text = await response.text();

    if (!response.ok) {
      return NextResponse.json(
        { error: "No se pudo obtener la tienda publicada." },
        { status: response.status }
      );
    }

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con la fuente de fechas de la tienda." },
      { status: 502 }
    );
  }
}
