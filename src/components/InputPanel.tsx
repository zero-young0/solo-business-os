import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Download, FileUp, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import {
  BusinessData,
  BusinessSettings,
  Category,
  CategoryLevel,
  Client,
  ClientStatus,
  CsvTransactionInput,
  Expense,
  ExpenseType,
  GoalBasis,
  Importance,
  PaymentStatus,
  ProcessingType,
  TaxType,
  Todo,
  TodoStatus,
  TodoType,
  Transaction,
} from "../types";

const today = () => new Date().toISOString().slice(0, 10);
const importance: Importance[] = ["낮음", "보통", "높음", "핵심"];
const clientStatuses: ClientStatus[] = ["진행중", "보류", "종료", "잠재고객"];
const taxTypes: TaxType[] = ["원천징수 3.3%", "부가세 포함", "부가세 별도", "세금계산서 발행", "현금/기타", "미정"];
const paymentStatuses: PaymentStatus[] = ["입금 완료", "일부 입금", "미입금", "정산 대기"];
const processingTypes: ProcessingType[] = [
  "최종금액 입금형",
  "원천징수 후 입금형",
  "부가세 별도 처리형",
  "내가 별도 신고/처리 필요",
  "광고비/외주비 포함",
  "기타",
];
const expenseTypes: ExpenseType[] = ["구독료", "장비", "외주비", "광고비", "교통비", "교육비", "자료구입", "기타"];
const todoStatuses: TodoStatus[] = ["예정", "진행중", "완료", "보류"];
const todoTypes: TodoType[] = ["정산", "세금", "콘텐츠", "제안", "영업", "운영", "성장관리"];

type Props = {
  data: BusinessData;
  categoriesByLevel: Record<CategoryLevel, Category[]>;
  clients: Client[];
  settings: BusinessSettings;
  addCategory: (category: Omit<Category, "id">) => void;
  updateCategory: (id: string, name: string) => void;
  deleteCategory: (id: string) => void;
  addClient: (client: Omit<Client, "id">) => void;
  addTransaction: (transaction: Omit<Transaction, "id">) => void;
  addExpense: (expense: Omit<Expense, "id">) => void;
  addTodo: (todo: Omit<Todo, "id">) => void;
  updateSettings: (settings: Partial<BusinessSettings>) => void;
  importCsvTransactions: (rows: CsvTransactionInput[]) => void;
  resetData: () => void;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function parseAmount(value: FormDataEntryValue | string | null) {
  return Number(String(value ?? "").replace(/[^\d.-]/g, "")) || 0;
}

function formatAmount(value: string | number) {
  const numeric = String(value).replace(/[^\d.-]/g, "");
  if (!numeric) return "";
  return Number(numeric).toLocaleString("ko-KR");
}

function MoneyInput({
  name,
  defaultValue = 0,
  placeholder = "예: 200,000",
  onCommit,
}: {
  name: string;
  defaultValue?: number;
  placeholder?: string;
  onCommit?: (value: number) => void;
}) {
  const [displayValue, setDisplayValue] = useState(defaultValue ? formatAmount(defaultValue) : "");
  const numericValue = parseAmount(displayValue);

  return (
    <>
      <input
        inputMode="numeric"
        value={displayValue}
        placeholder={placeholder}
        onBlur={() => onCommit?.(numericValue)}
        onChange={(event) => setDisplayValue(formatAmount(event.target.value))}
      />
      <input type="hidden" name={name} value={numericValue} />
    </>
  );
}

function Options({ title, items, note }: { title: string; items: string[]; note?: string }) {
  return (
    <section className="settings-section">
      <div className="settings-section-title">
        <h3>{title}</h3>
        {note && <span>{note}</span>}
      </div>
      <div className="settings-chip-list">
        {items.map((item) => (
          <span className="settings-chip" key={item}>
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;

  for (const char of line) {
    if (char === "\"") quoted = !quoted;
    else if (char === "," && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }

  cells.push(cell.trim());
  return cells;
}

function inferColumn(headers: string[], candidates: string[]) {
  return headers.findIndex((header) => candidates.some((candidate) => header.toLowerCase().includes(candidate)));
}

function parseCsv(text: string): CsvTransactionInput[] {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((header) => header.trim());
  const indexes = {
    date: inferColumn(headers, ["날짜", "date"]),
    amount: inferColumn(headers, ["계약", "금액", "amount", "sales"]),
    received: inferColumn(headers, ["입금", "received", "paid"]),
    client: inferColumn(headers, ["클라이언트", "거래처", "client"]),
    project: inferColumn(headers, ["프로젝트", "project", "항목"]),
    major: inferColumn(headers, ["대분류", "major"]),
    middle: inferColumn(headers, ["중분류", "middle"]),
    minor: inferColumn(headers, ["소분류", "minor"]),
    memo: inferColumn(headers, ["메모", "memo", "비고"]),
  };

  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const contractAmount = parseAmount(cells[indexes.amount] ?? "0");
    const receivedAmount = indexes.received >= 0 ? parseAmount(cells[indexes.received]) : contractAmount;

    return {
      date: cells[indexes.date] || today(),
      clientName: cells[indexes.client] || "미지정 클라이언트",
      projectName: cells[indexes.project] || "CSV 가져오기 거래",
      contractAmount,
      receivedAmount,
      majorCategoryName: indexes.major >= 0 ? cells[indexes.major] : undefined,
      middleCategoryName: indexes.middle >= 0 ? cells[indexes.middle] : undefined,
      minorCategoryName: indexes.minor >= 0 ? cells[indexes.minor] : undefined,
      memo: indexes.memo >= 0 ? cells[indexes.memo] : "CSV 가져오기",
    };
  });
}

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, "\"\"")}"`;
  return text;
}

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportAllData(data: BusinessData) {
  const stamp = new Date().toISOString().slice(0, 10);

  downloadCsv(`solo-os-transactions-${stamp}.csv`, data.transactions.map((item) => ({
    id: item.id,
    date: item.date,
    clientId: item.clientId,
    projectName: item.projectName,
    contractAmount: item.contractAmount,
    receivedAmount: item.receivedAmount,
    taxType: item.taxType,
    paymentStatus: item.paymentStatus,
    processingType: item.processingType,
    memo: item.memo,
  })));

  downloadCsv(`solo-os-expenses-${stamp}.csv`, data.expenses.map((item) => ({
    id: item.id,
    date: item.date,
    title: item.title,
    amount: item.amount,
    type: item.type,
    projectName: item.projectName,
    isFixed: item.isFixed,
    memo: item.memo,
  })));

  downloadCsv(`solo-os-clients-${stamp}.csv`, data.clients.map((item) => ({
    id: item.id,
    name: item.name,
    contactName: item.contactName,
    contact: item.contact,
    contractType: item.contractType,
    importance: item.importance,
    status: item.status,
    memo: item.memo,
  })));

  downloadCsv(`solo-os-todos-${stamp}.csv`, data.todos.map((item) => ({
    id: item.id,
    title: item.title,
    clientId: item.clientId,
    projectName: item.projectName,
    importance: item.importance,
    dueDate: item.dueDate,
    status: item.status,
    type: item.type,
    memo: item.memo ?? "",
  })));
}

export function InputPanel(props: Props) {
  const [tab, setTab] = useState("거래");
  const firstClient = props.clients[0]?.id ?? "";
  const firstMajor = props.categoriesByLevel.major[0]?.id ?? "";
  const firstMiddle = props.categoriesByLevel.middle[0]?.id ?? "";
  const firstMinor = props.categoriesByLevel.minor[0]?.id ?? "";
  const [categoryLevel, setCategoryLevel] = useState<CategoryLevel>("major");
  const [categoryName, setCategoryName] = useState("");
  const [csvRows, setCsvRows] = useState<CsvTransactionInput[]>([]);
  const [csvFileName, setCsvFileName] = useState("");

  const csvTotal = useMemo(() => csvRows.reduce((total, row) => total + row.contractAmount, 0), [csvRows]);

  const submit = (event: FormEvent<HTMLFormElement>, handler: (form: FormData) => void) => {
    event.preventDefault();
    handler(new FormData(event.currentTarget));
    event.currentTarget.reset();
  };

  const handleCsvFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvRows(parseCsv(await file.text()));
  };

  return (
    <aside className="input-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">입력 패널</p>
          <h1>Solo Business OS</h1>
        </div>
        <button className="icon-button" type="button" onClick={props.resetData} title="예시 데이터로 초기화">
          <RotateCcw size={17} />
        </button>
      </div>

      <nav className="tabs" aria-label="입력 섹션">
        {["거래", "지출", "투두", "클라이언트", "설정"].map((item) => (
          <button key={item} className={tab === item ? "active" : ""} type="button" onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </nav>

      {tab === "거래" && (
        <form className="form-grid" onSubmit={(event) => submit(event, (form) => props.addTransaction({
          date: String(form.get("date")),
          clientId: String(form.get("clientId")),
          projectName: String(form.get("projectName")),
          majorCategoryId: String(form.get("majorCategoryId")),
          middleCategoryId: String(form.get("middleCategoryId")),
          minorCategoryId: String(form.get("minorCategoryId")),
          contractAmount: parseAmount(form.get("contractAmount")),
          receivedAmount: parseAmount(form.get("receivedAmount")),
          taxType: String(form.get("taxType")) as TaxType,
          paymentStatus: String(form.get("paymentStatus")) as PaymentStatus,
          processingType: String(form.get("processingType")) as ProcessingType,
          memo: String(form.get("memo")),
        }))}>
          <Field label="날짜"><input name="date" type="date" defaultValue={today()} /></Field>
          <Field label="클라이언트"><select name="clientId" defaultValue={firstClient}>{props.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></Field>
          <Field label="프로젝트명"><input name="projectName" placeholder="5월 콘텐츠 운영" required /></Field>
          <Field label="계약금액"><MoneyInput name="contractAmount" /></Field>
          <Field label="입금금액"><MoneyInput name="receivedAmount" /></Field>
          <Field label="대분류"><select name="majorCategoryId" defaultValue={firstMajor}>{props.categoriesByLevel.major.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="중분류"><select name="middleCategoryId" defaultValue={firstMiddle}>{props.categoriesByLevel.middle.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="소분류"><select name="minorCategoryId" defaultValue={firstMinor}>{props.categoriesByLevel.minor.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="세금 처리"><select name="taxType">{taxTypes.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="입금 상태"><select name="paymentStatus">{paymentStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="처리 방식"><select name="processingType">{processingTypes.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="메모"><textarea name="memo" rows={3} placeholder="계약 조건, 정산 메모" /></Field>
          <button className="primary-button full" type="submit"><Save size={16} /> 거래 저장</button>
        </form>
      )}

      {tab === "지출" && (
        <form className="form-grid" onSubmit={(event) => submit(event, (form) => props.addExpense({
          date: String(form.get("date")),
          title: String(form.get("title")),
          amount: parseAmount(form.get("amount")),
          type: String(form.get("type")) as ExpenseType,
          projectName: String(form.get("projectName")),
          isFixed: form.get("isFixed") === "on",
          memo: String(form.get("memo")),
        }))}>
          <Field label="날짜"><input name="date" type="date" defaultValue={today()} /></Field>
          <Field label="항목명"><input name="title" required placeholder="디자인 툴 구독" /></Field>
          <Field label="금액"><MoneyInput name="amount" /></Field>
          <Field label="지출 유형"><select name="type">{expenseTypes.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="연결 프로젝트"><input name="projectName" placeholder="선택 입력" /></Field>
          <label className="check-field"><input name="isFixed" type="checkbox" /> 고정비</label>
          <Field label="메모"><textarea name="memo" rows={3} /></Field>
          <button className="primary-button full" type="submit"><Save size={16} /> 지출 저장</button>
        </form>
      )}

      {tab === "투두" && (
        <form className="form-grid" onSubmit={(event) => submit(event, (form) => props.addTodo({
          title: String(form.get("title")),
          clientId: String(form.get("clientId")),
          projectName: String(form.get("projectName")),
          importance: String(form.get("importance")) as Importance,
          dueDate: String(form.get("dueDate")),
          status: String(form.get("status")) as TodoStatus,
          type: String(form.get("type")) as TodoType,
        }))}>
          <Field label="할 일 제목"><input name="title" required placeholder="정산 확인하기" /></Field>
          <Field label="관련 클라이언트"><select name="clientId" defaultValue={firstClient}>{props.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></Field>
          <Field label="관련 프로젝트"><input name="projectName" placeholder="선택 입력" /></Field>
          <Field label="중요도"><select name="importance">{importance.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="마감일"><input name="dueDate" type="date" defaultValue={today()} /></Field>
          <Field label="상태"><select name="status">{todoStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="유형"><select name="type">{todoTypes.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <button className="primary-button full" type="submit"><Save size={16} /> 투두 저장</button>
        </form>
      )}

      {tab === "클라이언트" && (
        <form className="form-grid" onSubmit={(event) => submit(event, (form) => props.addClient({
          name: String(form.get("name")),
          contactName: String(form.get("contactName")),
          contact: String(form.get("contact")),
          contractType: String(form.get("contractType")),
          importance: String(form.get("importance")) as Importance,
          memo: String(form.get("memo")),
          status: String(form.get("status")) as ClientStatus,
        }))}>
          <Field label="클라이언트명"><input name="name" required /></Field>
          <Field label="담당자명"><input name="contactName" /></Field>
          <Field label="연락처"><input name="contact" /></Field>
          <Field label="계약 유형"><input name="contractType" placeholder="월 정기 운영" /></Field>
          <Field label="중요도"><select name="importance">{importance.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="상태"><select name="status">{clientStatuses.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="메모"><textarea name="memo" rows={3} /></Field>
          <button className="primary-button full" type="submit"><Save size={16} /> 클라이언트 저장</button>
        </form>
      )}

      {tab === "설정" && (
        <div className="settings-panel">
          <section className="settings-section backup-notice">
            <strong>데이터 저장 안내</strong>
            <p>
              이 앱은 현재 개인 브라우저(localStorage)에 데이터가 저장됩니다. 브라우저 캐시 삭제 시 데이터가 사라질 수 있으니,
              중요 데이터는 백업(엑셀 내보내기)을 권장합니다.
            </p>
          </section>

          <section className="settings-section">
            <div className="settings-section-title">
              <div>
                <h3>월 매출 목표</h3>
                <p>대시보드의 월 목표 달성률 계산 기준입니다.</p>
              </div>
            </div>
            <div className="inline-form goal-form">
              <MoneyInput name="monthlyTarget" defaultValue={props.settings.monthlyRevenueTarget} onCommit={(value) => props.updateSettings({ monthlyRevenueTarget: value })} />
              <select value={props.settings.goalBasis} onChange={(event) => props.updateSettings({ goalBasis: event.target.value as GoalBasis })}>
                <option value="contract">계약금액 기준</option>
                <option value="received">실제 입금액 기준</option>
              </select>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-title">
              <div>
                <h3>데이터 백업/가져오기</h3>
                <p>CSV로 백업하거나, 기존 엑셀/가계부 CSV를 거래 데이터로 가져올 수 있습니다.</p>
              </div>
            </div>
            <button className="secondary-button" type="button" onClick={() => exportAllData(props.data)}>
              <Download size={16} /> 현재 데이터 CSV로 내보내기
            </button>
            <label className="csv-upload">
              <FileUp size={16} />
              CSV 파일 선택
              <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} />
            </label>
            {csvRows.length > 0 && (
              <div className="csv-preview">
                <div className="csv-preview-head">
                  <span>{csvFileName}</span>
                  <b>{csvRows.length}건 · {csvTotal.toLocaleString("ko-KR")}원</b>
                </div>
                <div className="csv-preview-list">
                  {csvRows.slice(0, 5).map((row, index) => (
                    <div key={`${row.date}-${row.projectName}-${index}`}>
                      <span>{row.date} · {row.clientName}</span>
                      <b>{row.projectName}</b>
                      <em>{row.contractAmount.toLocaleString("ko-KR")}원</em>
                    </div>
                  ))}
                </div>
                <button className="primary-button" type="button" onClick={() => {
                  props.importCsvTransactions(csvRows);
                  setCsvRows([]);
                  setCsvFileName("");
                }}>
                  확인 후 가져오기
                </button>
              </div>
            )}
          </section>

          <section className="settings-section">
            <div className="settings-section-title">
              <div>
                <h3>일 유형 기본값</h3>
                <p>대분류, 중분류, 소분류는 바로 추가, 수정, 삭제할 수 있습니다.</p>
              </div>
            </div>
            <div className="inline-form">
              <select value={categoryLevel} onChange={(event) => setCategoryLevel(event.target.value as CategoryLevel)}>
                <option value="major">대분류</option>
                <option value="middle">중분류</option>
                <option value="minor">소분류</option>
              </select>
              <input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="새 항목명" />
              <button className="secondary-button" type="button" onClick={() => {
                if (!categoryName.trim()) return;
                props.addCategory({ level: categoryLevel, name: categoryName.trim() });
                setCategoryName("");
              }}><Plus size={15} /> 추가</button>
            </div>
          </section>

          {(["major", "middle", "minor"] as CategoryLevel[]).map((level) => (
            <section key={level} className="settings-section">
              <div className="settings-section-title">
                <h3>{level === "major" ? "대분류" : level === "middle" ? "중분류" : "소분류"}</h3>
              </div>
              <div className="category-list">
                {props.categoriesByLevel[level].map((category) => (
                  <div className="category-row" key={category.id}>
                    <input value={category.name} onChange={(event) => props.updateCategory(category.id, event.target.value)} />
                    <button type="button" className="icon-button subtle" onClick={() => props.deleteCategory(category.id)} title="삭제">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <Options title="처리 방식" items={processingTypes} note="구조 준비" />
          <Options title="세금 처리 방식" items={taxTypes} note="구조 준비" />
          <Options title="입금 상태" items={paymentStatuses} note="구조 준비" />
          <Options title="투두 유형" items={todoTypes} note="구조 준비" />
        </div>
      )}
    </aside>
  );
}
