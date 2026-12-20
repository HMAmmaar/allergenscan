import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSampleVenueByPlaceId } from "@/lib/mocks/sample-data";
import { RestaurantDetailScreen } from "@/components/restaurants/RestaurantDetailScreen";

type RouteProps = {
  params: Promise<{ placeId: string }>;
};

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { placeId } = await params;
  const venue = getSampleVenueByPlaceId(decodeURIComponent(placeId));
  return {
    title: venue ? venue.restaurant.name : "Restaurant not found",
  };
}

export default async function RestaurantDetailPage({ params }: RouteProps) {
  const { placeId } = await params;
  const venue = getSampleVenueByPlaceId(decodeURIComponent(placeId));

  if (!venue) {
    notFound();
  }

  return (
    <RestaurantDetailScreen
      restaurant={venue.restaurant}
      analysis={venue.analysis}
    />
  );
}
