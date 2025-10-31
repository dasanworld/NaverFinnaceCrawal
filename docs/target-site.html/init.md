제목: 네이버 파이낸스 기사 크롤러 프로젝트 초기 세팅 요청
 
당신은 Node.js 기반 백엔드 및 데이터 엔지니어링 전문가입니다. 아래 요구사항에 맞춰 크롤러 프로젝트의 초기 설계를 단계별로 진행해 주세요.

1. 프로젝트 목표 (The "What")
 - 대상 사이트: A 뉴스 (URL: `https://example-news.com/economy`)
 - 수집 데이터: 경제 섹션의 기사 목록에서 **1) 기사 제목, 2) 기사 요약, 3) 기사 원문 링크(URL)**
 - 최종 결과물: 수집된 데이터를 `Article[]` 타입 배열로 반환하고, 이를 `articles.json` 파일로 저장합니다.
2. 기술 스택 (The "How")
 - `node.js`, `typescript`
 - `pnpm` (패키지 매니저)
 - `axios` (HTTP 요청)
 - `cheerio` (HTML 파싱)
 - `vitest` (테스트 프레임워크)
 - `eslint` (TBD)
3. 핵심 요구사항 (Constraints & Rules)
 - 에러 처리: `axios` 요청 시 4xx, 5xx 에러 및 네트워크 타임아웃을 처리하고 명확한 로그를 남겨야 합니다.
 - 데이터 타입: 수집될 `Article` 데이터의 TypeScript 인터페이스를 정의해야 합니다.
 - 테스트: 실제 네트워크 요청 없이 핵심 로직(HTML 파싱)을 테스트할 수 있어야 합니다. (Mock HTML 기반 단위 테스트)


먼저 이 프로젝트의 구조를 설계해주세요
또한, 이에 필요한 `package.json`의 `dependencies`와 `devDependencies`를 `pnpm` 기준으로 작성하고, `typecheck`, `lint`, `test`, `build` 스크립트 명령어를 채워주세요.