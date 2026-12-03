"use client";

import { useRef } from "react";

const channels = [
  { id: "effect-volume", label: "효과음", initialVolume: 0 },
  { id: "music-volume", label: "배경음악", initialVolume: 50 },
];

export function AudioSettings() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" id="sound" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        환경설정
      </button>
      <dialog ref={dialog} className="information-dialog audio-settings" aria-labelledby="audio-settings-title">
        <form method="dialog" className="information-heading">
          <h2 id="audio-settings-title">환경설정</h2>
          <button type="submit">닫기</button>
        </form>
        {channels.map(({ id, label, initialVolume }) => (
          <div className="volume-setting" key={id}>
            <label htmlFor={id}>{label}</label>
            <output id={id + "-value"} htmlFor={id} aria-hidden="true">{initialVolume}%</output>
            <input id={id} type="range" min={0} max={100} defaultValue={initialVolume} />
          </div>
        ))}
        <p id="audio-status" role="status" hidden />
      </dialog>
    </>
  );
}
