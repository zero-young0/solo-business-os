export type CategoryLevel = "major" | "middle" | "minor";

export type Category = {
  id: string;
  level: CategoryLevel;
  name: string;
};

export type ClientStatus = "진행중" | "보류" | "종료" | "잠재고객";
export type Importance = "낮음" | "보통" | "높음" | "핵심";

export type Client = {
  id: string;
  name: string;
  contactName: string;
  contact: string;
  contractType: string;
  importance: Importance;
  memo: string;
  status: ClientStatus;
};

export type TaxType = "원천징수 3.3%" | "부가세 포함" | "부가세 별도" | "세금계산서 발행" | "현금/기타" | "미정";
export type PaymentStatus = "입금 완료" | "일부 입금" | "미입금" | "정산 대기";
export type ProcessingType =
  | "최종금액 입금형"
  | "원천징수 후 입금형"
  | "부가세 별도 처리형"
  | "내가 별도 신고/처리 필요"
  | "광고비/외주비 포함"
  | "기타";

export type Transaction = {
  id: string;
  date: string;
  clientId: string;
  projectName: string;
  majorCategoryId: string;
  middleCategoryId: string;
  minorCategoryId: string;
  contractAmount: number;
  receivedAmount: number;
  taxType: TaxType;
  paymentStatus: PaymentStatus;
  processingType: ProcessingType;
  memo: string;
};

export type ExpenseType = "구독료" | "장비" | "외주비" | "광고비" | "교통비" | "교육비" | "자료구입" | "기타";

export type Expense = {
  id: string;
  date: string;
  title: string;
  amount: number;
  type: ExpenseType;
  projectName: string;
  isFixed: boolean;
  memo: string;
};

export type TodoStatus = "예정" | "진행중" | "완료" | "보류";
export type TodoType = "정산" | "세금" | "콘텐츠" | "제안" | "영업" | "운영" | "성장관리";

export type Todo = {
  id: string;
  title: string;
  clientId: string;
  projectName: string;
  importance: Importance;
  dueDate: string;
  status: TodoStatus;
  type: TodoType;
  memo?: string;
  generatedFrom?: string;
};

export type GoalBasis = "contract" | "received";

export type BusinessSettings = {
  monthlyRevenueTarget: number;
  goalBasis: GoalBasis;
};

export type CsvTransactionInput = {
  date: string;
  clientName: string;
  projectName: string;
  contractAmount: number;
  receivedAmount: number;
  majorCategoryName?: string;
  middleCategoryName?: string;
  minorCategoryName?: string;
  memo: string;
};

export type BusinessData = {
  categories: Category[];
  clients: Client[];
  transactions: Transaction[];
  expenses: Expense[];
  todos: Todo[];
  settings: BusinessSettings;
};
