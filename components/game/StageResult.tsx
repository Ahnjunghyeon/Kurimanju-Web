export function StageResult() {
  return (
  <dialog id="stage-result" className="stage-result" aria-labelledby="stage-result-title" aria-describedby="stage-result-note">
    <div className="stage-result-inner">
      <p id="stage-result-capacity" className="stage-result-capacity"></p>
      <h2 id="stage-result-title"></h2>
      <p id="stage-result-score" className="stage-result-score"></p>
      <p id="stage-result-breakdown" className="stage-result-breakdown"></p>
      <p id="stage-result-note" className="stage-result-note"></p>
      <button type="button" id="stage-result-next" className="stage-result-next" autoFocus></button>
      <form method="dialog">
        <button type="submit" className="stage-result-close">결과 닫기</button>
      </form>
    </div>
  </dialog>
  );
}
