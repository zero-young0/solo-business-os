# Solo Business OS 배포 가이드

## 현재 배포 설정

- Framework: Vite + React + TypeScript
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `dist`
- Vercel 설정 파일: `vercel.json`

`vercel.json`에 build command와 output directory를 명시해두었기 때문에 Vercel에서 자동 감지되더라도 같은 설정으로 배포됩니다.

## GitHub에 올린 뒤 Vercel에서 배포하기

1. GitHub에 프로젝트를 push합니다.
2. [Vercel Dashboard](https://vercel.com/dashboard)에 로그인합니다.
3. 우측 상단의 `Add New...` 버튼을 누릅니다.
4. `Project`를 선택합니다.
5. `Import Git Repository` 영역에서 GitHub 계정을 연결합니다.
6. `solo-business-os` 저장소를 찾고 `Import` 버튼을 누릅니다.
7. 설정 화면에서 아래 값을 확인합니다.
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
8. 환경변수는 아직 필요하지 않으므로 비워둡니다.
9. `Deploy` 버튼을 누릅니다.
10. 배포가 끝나면 Vercel이 제공하는 `https://...vercel.app` 주소를 열어 확인합니다.

## 배포 후 동작 방식

이 MVP는 로그인과 DB 없이 브라우저의 localStorage에 데이터를 저장합니다.

- 사용자 A와 사용자 B가 같은 링크에 접속해도 데이터는 각자의 브라우저 안에 따로 저장됩니다.
- 같은 사용자가 다른 브라우저, 다른 기기, 시크릿 모드로 접속하면 데이터가 공유되지 않습니다.
- 브라우저 캐시/사이트 데이터 삭제, 시크릿 모드 종료, 브라우저 저장소 정리, 기기 변경 시 데이터가 사라질 수 있습니다.
- 중요한 데이터는 설정 탭의 `현재 데이터 CSV로 내보내기` 버튼으로 백업하는 것을 권장합니다.

## 테스트 공유 문구 예시

아래 링크로 들어가서 바로 써보면 됩니다.
로그인 없이 사용할 수 있고, 입력한 데이터는 각자 브라우저에 따로 저장돼서 서로 섞이지 않습니다.
다만 브라우저 캐시나 사이트 데이터를 삭제하면 내용이 사라질 수 있으니, 테스트 중 중요한 데이터는 설정 탭에서 CSV로 백업해 주세요.

## 다음 단계

- Supabase/Firebase 로그인과 DB 저장
- CSV 가져오기 컬럼 매핑 UI 고도화
- 중복 거래 감지
- 엑셀 `.xlsx` 내보내기
