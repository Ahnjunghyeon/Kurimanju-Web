import type { Metadata } from "next";
import { DraftGame } from "../../components/game/DraftGame";

export const metadata: Metadata = { title: "쿠리만쥬의 첫 잔 · 병맥주" };

export default function BottleGamePage() {
  return <DraftGame draft={false} />;
}
