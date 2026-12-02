"use client";

import { useRef } from "react";

export function GameInformation() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <footer className="game-information">
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        이용약관 · 개인정보 · 저작권
      </button>
      <dialog ref={dialog} className="information-dialog" aria-labelledby="information-title">
        <form method="dialog" className="information-heading">
          <h2 id="information-title">게임 이용 안내</h2>
          <button type="submit" autoFocus>닫기</button>
        </form>
        <article>
          <h3>이용약관</h3>
          <p>현빗 포장마차는 맥주 따르기를 체험하는 무료 미니게임입니다. 게임 점수는 게임 진행에만 사용됩니다.</p>
          <h3>개인정보 안내</h3>
          <p>게임은 회원가입이나 이름·이메일 입력을 요구하지 않습니다. 최고 점수, 진행 단계, 음량 설정은 브라우저에 저장되며 게임에서 별도로 서버에 전송하지 않습니다. 해당 사이트의 브라우저 데이터를 지우면 기록도 삭제됩니다.</p>
          <p>배포 환경에 따라 호스팅 서비스가 접속 정보를 처리할 수 있습니다.</p>
          <h3>저작권 및 출처</h3>
          <p>이 게임은 치이카와의 쿠리만쥬를 참고해 만든 비공식 팬 프로젝트입니다. 원작 캐릭터와 음원에 대한 권리는 각 권리자에게 있습니다.</p>
          <p>배경음은 제공된 파일 ‘Island Kurimanju’를 사용합니다. 시음 효과음은 제공된 녹음을 편집해 사용합니다. 음원의 권리자 및 공개 배포에 대한 이용 허락 여부는 확인되지 않았습니다.</p>
        </article>
      </dialog>
    </footer>
  );
}
