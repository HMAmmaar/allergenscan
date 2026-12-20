import type { Metadata } from "next";
import { SAMPLE_RESTAURANT_SUMMARIES } from "@/lib/mocks/sample-data";
import { NearbyScreen } from "@/components/restaurants/NearbyScreen";

export const metadata: Metadata = {
  title: "Nearby",
};

export default function NearbyPage() {
  return <NearbyScreen restaurants={SAMPLE_RESTAURANT_SUMMARIES} />;
}
