import { Suspense } from "react";
import { TargetsPage } from "@/components/targets-page";

export default function WeeklyPage() {
  return <Suspense><TargetsPage period="week" /></Suspense>;
}
