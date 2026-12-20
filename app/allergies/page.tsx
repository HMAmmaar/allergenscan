import type { Metadata } from "next";
import { MyAllergiesScreen } from "@/components/allergens/MyAllergiesScreen";

export const metadata: Metadata = {
  title: "My Allergies",
};

export default function AllergiesPage() {
  return <MyAllergiesScreen />;
}
