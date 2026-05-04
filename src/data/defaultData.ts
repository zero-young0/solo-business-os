import { BusinessData, Category } from "../types";

const today = new Date();
const yyyyMm = today.toISOString().slice(0, 7);

const makeCategories = (level: Category["level"], names: string[]) =>
  names.map((name) => ({
    id: `${level}-${name}`,
    level,
    name,
  }));

export const defaultData: BusinessData = {
  settings: {
    monthlyRevenueTarget: 8000000,
    goalBasis: "contract",
  },
  categories: [
    ...makeCategories("major", ["마케팅 대행", "콘텐츠 제작", "단발 광고", "컨설팅", "강의/교육", "제휴/협업", "기타"]),
    ...makeCategories("middle", ["월 정기 운영", "프로젝트 단위", "1회성 작업", "성과형", "패키지형", "단순 업로드", "전략 기획"]),
    ...makeCategories("minor", [
      "블로그 콘텐츠",
      "인스타그램 콘텐츠",
      "릴스/숏폼",
      "상세페이지 기획",
      "브랜드 전략",
      "키워드 분석",
      "촬영",
      "제안서/기획서 작성",
      "광고 리뷰",
      "체험단/협찬 콘텐츠",
      "기타",
    ]),
  ],
  clients: [
    {
      id: "client-blue-studio",
      name: "블루스튜디오",
      contactName: "김민지",
      contact: "minji@example.com",
      contractType: "월 정기 운영",
      importance: "핵심",
      memo: "콘텐츠 운영과 광고 리뷰를 함께 진행",
      status: "진행중",
    },
    {
      id: "client-urban-lab",
      name: "어반랩",
      contactName: "이준호",
      contact: "010-0000-0000",
      contractType: "프로젝트 단위",
      importance: "높음",
      memo: "브랜드 전략 제안 후 후속 미팅 예정",
      status: "잠재고객",
    },
  ],
  transactions: [
    {
      id: "tx-1",
      date: `${yyyyMm}-03`,
      clientId: "client-blue-studio",
      projectName: "5월 인스타그램 운영",
      majorCategoryId: "major-마케팅 대행",
      middleCategoryId: "middle-월 정기 운영",
      minorCategoryId: "minor-인스타그램 콘텐츠",
      contractAmount: 2200000,
      receivedAmount: 2200000,
      taxType: "세금계산서 발행",
      paymentStatus: "입금 완료",
      processingType: "부가세 별도 처리형",
      memo: "정기 운영비",
    },
    {
      id: "tx-2",
      date: `${yyyyMm}-10`,
      clientId: "client-urban-lab",
      projectName: "브랜드 전략 컨설팅",
      majorCategoryId: "major-컨설팅",
      middleCategoryId: "middle-전략 기획",
      minorCategoryId: "minor-브랜드 전략",
      contractAmount: 1500000,
      receivedAmount: 500000,
      taxType: "원천징수 3.3%",
      paymentStatus: "일부 입금",
      processingType: "원천징수 후 입금형",
      memo: "잔금 확인 필요",
    },
  ],
  expenses: [
    {
      id: "exp-1",
      date: `${yyyyMm}-05`,
      title: "디자인 툴 구독",
      amount: 55000,
      type: "구독료",
      projectName: "",
      isFixed: true,
      memo: "월 고정비",
    },
    {
      id: "exp-2",
      date: `${yyyyMm}-12`,
      title: "촬영 보조 외주",
      amount: 300000,
      type: "외주비",
      projectName: "5월 인스타그램 운영",
      isFixed: false,
      memo: "",
    },
  ],
  todos: [
    {
      id: "todo-1",
      title: "블루스튜디오 콘텐츠 캘린더 점검",
      clientId: "client-blue-studio",
      projectName: "5월 인스타그램 운영",
      importance: "높음",
      dueDate: `${yyyyMm}-20`,
      status: "진행중",
      type: "콘텐츠",
    },
  ],
};
