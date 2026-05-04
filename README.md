# Solo Business OS MVP

프리랜서/1인 사업자를 위한 폐쇄형 개인 사업 운영 대시보드 MVP입니다. 거래, 지출, 클라이언트, 투두, 카테고리를 입력하고 핵심 KPI와 분석 모듈을 한 화면에서 확인합니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://127.0.0.1:5173` 또는 Vite가 안내하는 로컬 주소를 엽니다.

## 빌드

```bash
npm run build
```

## 구조

- `src/types.ts`: 사업 데이터 타입 정의
- `src/data/defaultData.ts`: 기본 카테고리, 예시 클라이언트, 거래, 지출, 투두 데이터
- `src/hooks/useBusinessData.ts`: React state와 localStorage 저장소, 자동 투두 생성 규칙
- `src/utils/analytics.ts`: KPI와 분석 모듈 계산 로직
- `src/utils/format.ts`: 금액과 날짜 포맷 유틸
- `src/components/InputPanel.tsx`: 좌측 입력 패널
- `src/components/Dashboard.tsx`: 우측 상단 KPI 카드
- `src/components/AnalysisModules.tsx`: 우측 하단 분석 카드 모듈
- `src/styles.css`: 디자인 시스템과 레이아웃 스타일

## 확장 방향

현재 저장소는 `useBusinessData` 훅 내부에서 localStorage를 사용합니다. Supabase나 Firebase로 확장할 때는 이 훅을 API 저장소 어댑터로 교체하고, `types.ts`와 `analytics.ts`는 그대로 유지하는 방향이 가장 단순합니다.
