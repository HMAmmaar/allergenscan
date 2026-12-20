import { NextResponse } from "next/server";
import { fetchPlacePhotoMedia, PlacesApiError } from "@/lib/places/client";

export const maxDuration = 15;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name")?.trim();
  const maxWidthRaw = searchParams.get("maxWidthPx");
  const maxWidthPx = maxWidthRaw ? Number(maxWidthRaw) : 800;

  if (!name) {
    return NextResponse.json(
      { error: "Photo resource name is required.", code: "INVALID_REQUEST" },
      { status: 400 },
    );
  }

  try {
    const { contentType, bytes } = await fetchPlacePhotoMedia(
      name,
      Number.isFinite(maxWidthPx) ? maxWidthPx : 800,
    );

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        // Short transient cache only; never persisted long-term per Google Maps Platform ToS.
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof PlacesApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { error: "Unable to load photo.", code: "UPSTREAM_ERROR" },
      { status: 502 },
    );
  }
}
