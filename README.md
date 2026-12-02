# 쿠리만쥬의 생맥주 한 잔

Next.js App Router, React, TypeScript로 구성한 브라우저 게임입니다.

## 로컬 실행

Node.js 22 이상에서 압축을 푼 뒤 `package.json`이 있는 폴더에서 실행하세요.

```sh
npm ci
npm run dev
```

기본 주소는 http://localhost:3000 입니다.

## 프로젝트 구조

| 위치 | 역할 |
| --- | --- |
| `app/page.tsx`, `app/layout.tsx` | 생맥주 메인 페이지, 공통 레이아웃 |
| `components/game/` | Canvas, 게임 조작부, 결과창을 구성하는 React 컴포넌트 |
| `lib/game/` | 기존 JavaScript 게임 진행, 점수 계산, Canvas 렌더링과 조작 이벤트 |
| `public/assets/` | 배경, 캐릭터와 소품 이미지 |

React는 화면 구조를 렌더링합니다. 브라우저에서 초기화된 게임 컨트롤러가 Canvas를 갱신하고 버튼, 점수와 결과창을 제어합니다. 최고 점수와 진행 단계는 기존 localStorage 키에 저장되며, 데이터는 같은 브라우저와 동일한 주소에서 이어집니다.

## 배포

`npm run build`로 생성된 `out/`을 정적 호스팅에 배포하세요. Next.js 서버나 데이터베이스가 필요하지 않습니다.

## 시음 음원

효과음을 켜면 잔이 카운터에 닿아 손에서 놓이는 프레임에 ‘캬’ 음원이 재생됩니다. `public/assets/audio/cheer.wav`는 원본 MP3의 1.750초부터 사용하며, 편집본에서 첫 소리까지 약 5ms가 남아 있습니다.
