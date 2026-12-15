import { Suspense } from "react";
import { TargetsPage } from "@/components/targets-page";

export default function DailyPage() {
  return <Suspense><TargetsPage period="day" /></Suspense>;
}
