import type { Metadata } from "next";
import { ScanMenuScreen } from "@/components/scanner/ScanMenuScreen";

export const metadata: Metadata = {
  title: "Scan Menu",
};

export default function ScanPage() {
  return <ScanMenuScreen />;
}
