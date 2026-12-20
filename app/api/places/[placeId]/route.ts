import { NextResponse } from "next/server";
import { getPlaceDetails, PlacesApiError } from "@/lib/places/client";

export const maxDuration = 15;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ placeId: string }> },
) {
  const { placeId } = await params;

  try {
    const restaurant = await getPlaceDetails(placeId);
    if (!restaurant) {
      return NextResponse.json(
        { error: "Restaurant not found.", code: "NOT_FOUND" },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { restaurant },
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
      { error: "Unexpected error loading place details.", code: "UPSTREAM_ERROR" },
      { status: 500 },
    );
  }
}
