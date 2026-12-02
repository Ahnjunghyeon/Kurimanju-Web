export function GameControls({ draft }: { draft: boolean }) {
  return (
    <section aria-label="게임 조작">
      <div className="feedback" role="status" aria-live="polite" aria-atomic="true">
        <span id="badge" hidden></span>
        <h2 id="msg">포장마차를 여는 중…</h2>
        <p id="hint">잔 위에 거품이 오를 자리를 남겨 주세요.</p>
        <div id="receipt" hidden></div>
        <p id="taste-tip" hidden></p>
      </div>
      {draft && <>
      <p id="tap-help" className="tap-help" hidden>가운데 레버를 아래로 내리면 맥주가 나오고, 위로 올리면 거품이 나와요.</p>
      <div id="tap-controls" className="tap-controls" role="group" aria-label="생맥주 따르기" aria-describedby="tap-help" hidden>
        <button type="button" id="beer-pour" className="tap-pour beer-pour" aria-pressed="false" disabled>맥주 따르기</button>
        <button type="button" id="lever" className="lever" aria-label="따르기 레버. 아래로 맥주, 위로 거품" disabled><span aria-hidden="true"></span></button>
        <button type="button" id="foam-pour" className="tap-pour foam-pour" aria-pressed="false" disabled>거품 올리기</button>
      </div>
      </>}
      <div className={draft ? "round-actions" : undefined}>
        <button type="button" id="action" disabled>준비 중…</button>
        <button type="button" id="extra" hidden></button>
      </div>
      {!draft && <a className="version-link" href="/">생맥주 게임 열기</a>}
    </section>
  );
}
