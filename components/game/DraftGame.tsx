"use client";

import { useEffect, useRef } from "react";
import { AudioSettings } from "./AudioSettings";
import { GameControls } from "./GameControls";
import { GameInformation } from "./GameInformation";
import { StageResult } from "./StageResult";

export function DraftGame({ draft = true }: { draft?: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import("../../lib/game/controller.mjs").then(({ mountGame }) => {
      if (!cancelled) dispose = mountGame(element);
    }).catch(() => {
      if (!cancelled) element.querySelector("#msg")!.textContent = "게임을 불러오지 못했어요. 새로고침해 주세요.";
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [draft]);

  return (
    <div className="game-root" ref={root}>
      <main className={draft ? "draft-game" : undefined}>
        <header><span>현빗 포장마차</span><AudioSettings /></header>
        <div className="heading">
          <div><small id="order">첫 번째 잔</small><h1>{draft ? "생맥주 한 잔" : "쿠리만쥬의 첫 잔"}</h1></div>
          <div className="record">최고 점수<strong id="best">—</strong></div>
        </div>
        <canvas id="scene" width={900} height={900} aria-label="쿠리만쥬가 포장마차 카운터에서 기다립니다."></canvas>
        <GameControls draft={draft} />
        <GameInformation />
      </main>
      {draft && <StageResult />}
    </div>
  );
}
