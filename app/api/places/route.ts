import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PlacesApiError,
  searchNearbyRestaurants,
  searchRestaurantsByText,
} from "@/lib/places/client";

export const maxDuration = 15;

const querySchema = z.object({
  q: z.string().trim().max(120).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(100).max(10000).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    q: searchParams.get("q") ?? undefined,
    lat: searchParams.get("lat") ?? undefined,
    lng: searchParams.get("lng") ?? undefined,
    radius: searchParams.get("radius") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid search parameters.", code: "INVALID_REQUEST" },
      { status: 400 },
    );
  }

  const { q, lat, lng, radius } = parsed.data;
  const hasCoords = typeof lat === "number" && typeof lng === "number";

  if (!q && !hasCoords) {
    return NextResponse.json(
      {
        error: "Provide either a search query (name or postcode) or coordinates.",
        code: "INVALID_REQUEST",
      },
      { status: 400 },
    );
  }

  try {
    const restaurants = q
      ? await searchRestaurantsByText({
          query: q,
          latitude: hasCoords ? lat : undefined,
          longitude: hasCoords ? lng : undefined,
        })
      : await searchNearbyRestaurants({
          latitude: lat!,
          longitude: lng!,
          radiusMetres: radius,
        });

    return NextResponse.json(
      { restaurants, mode: q ? "text" : "nearby" },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (err) {
    if (err instanceof PlacesApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { error: "Unexpected error searching places.", code: "UPSTREAM_ERROR" },
      { status: 500 },
    );
  }
}
