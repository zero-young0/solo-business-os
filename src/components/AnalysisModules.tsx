import {
  AlertCircle,
  BarChart3,
  CheckSquare,
  Clock,
  FileText,
  Folder,
  GripVertical,
  Receipt,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ElementType, ReactNode } from "react";
import { BusinessData, Todo, Transaction } from "../types";
import { buildAnalysis, getCategoryName, getClientName, sum } from "../utils/analytics";
import { formatCurrency, formatShortCurrency } from "../utils/format";

type DetailKey =
  | "clients"
  | "workTypes"
  | "subWorkTypes"
  | "payment"
  | "settlement"
  | "monthly"
  | "expenses"
  | "todoProgress"
  | "receivables"
  | "todos"
  | "recent";

type AmountRow = {
  label: string;
  amount: number;
  count?: number;
};

const CARD_ORDER_KEY = "solo-business-os-card-order";
const defaultCardOrder: DetailKey[] = [
  "clients",
  "workTypes",
  "subWorkTypes",
  "payment",
  "settlement",
  "monthly",
  "expenses",
  "todoProgress",
  "receivables",
  "todos",
  "recent",
];

function readCardOrder() {
  const stored = localStorage.getItem(CARD_ORDER_KEY);
  if (!stored) return defaultCardOrder;

  try {
    const parsed = JSON.parse(stored) as DetailKey[];
    const known = parsed.filter((key) => defaultCardOrder.includes(key));
    return [...known, ...defaultCardOrder.filter((key) => !known.includes(key))];
  } catch {
    return defaultCardOrder;
  }
}

function percent(value: number, total: number) {
  if (!total) return "0%";
  return `${Math.round((value / total) * 100)}%`;
}

function monthsBetween(firstDate: string, lastDate: string) {
  const first = new Date(firstDate);
  const last = new Date(lastDate);
  const months = (last.getFullYear() - first.getFullYear()) * 12 + last.getMonth() - first.getMonth() + 1;
  return Math.max(months, 1);
}

function addCounts(rows: AmountRow[], transactions: Transaction[], getLabel: (transaction: Transaction) => string) {
  return rows.map((row) => ({
    ...row,
    count: transactions.filter((transaction) => getLabel(transaction) === row.label).length,
  }));
}

function clientRelationshipRows(data: BusinessData) {
  return data.clients
    .map((client) => {
      const transactions = data.transactions
        .filter((transaction) => transaction.clientId === client.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      const first = transactions[0];
      const recent = transactions[transactions.length - 1];
      const cumulativeSales = sum(transactions.map((transaction) => transaction.contractAmount));

      return {
        client,
        transactionCount: transactions.length,
        firstDate: first?.date ?? "-",
        recentDate: recent?.date ?? "-",
        contractMonths: first && recent ? monthsBetween(first.date, recent.date) : 0,
        cumulativeSales,
      };
    })
    .sort((a, b) => b.cumulativeSales - a.cumulativeSales);
}

function boostedTrendRows(rows: AmountRow[]) {
  const max = Math.max(...rows.map((row) => row.amount), 1);
  return rows.map((row, index) => {
    const lift = max * 0.1 * index;
    const lastBoost = index === rows.length - 1 ? max * 0.16 : 0;
    return { ...row, visualAmount: row.amount + lift + lastBoost };
  });
}

function MiniBarList({
  rows,
  countMode = false,
  limit = 4,
  trendBoost = false,
}: {
  rows: AmountRow[];
  countMode?: boolean;
  limit?: number;
  trendBoost?: boolean;
}) {
  const visibleRows = trendBoost ? boostedTrendRows(rows).slice(0, limit) : rows.slice(0, limit).map((row) => ({ ...row, visualAmount: row.amount }));
  const max = Math.max(...visibleRows.map((row) => row.visualAmount), 1);

  return (
    <div className={trendBoost ? "bar-list trend-list" : "bar-list"}>
      {visibleRows.map((row) => (
        <div className="bar-row" key={row.label}>
          <div className="bar-meta">
            <span>{row.label}</span>
            <b>{countMode ? `${row.amount}개` : formatShortCurrency(row.amount)}</b>
          </div>
          <div className="bar-track">
            <div style={{ width: `${Math.max((row.visualAmount / max) * 100, 8)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ModuleCard({
  id,
  title,
  icon: Icon,
  summary,
  children,
  onOpen,
  onDragStart,
  onDrop,
  dragging,
}: {
  id: DetailKey;
  title: string;
  icon: ElementType;
  summary: string;
  children: ReactNode;
  onOpen: () => void;
  onDragStart: (id: DetailKey) => void;
  onDrop: (id: DetailKey) => void;
  dragging: boolean;
}) {
  return (
    <article
      className={dragging ? "module-card is-dragging" : "module-card"}
      role="button"
      tabIndex={0}
      draggable
      onClick={onOpen}
      onDragStart={() => onDragStart(id)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(id);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <header>
        <div className="module-title">
          <GripVertical className="drag-handle" size={15} aria-hidden="true" />
          <div className="module-icon">
            <Icon size={17} />
          </div>
          <h3>{title}</h3>
        </div>
        <span>상세</span>
      </header>
      <p className="module-summary">{summary}</p>
      {children}
    </article>
  );
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function DetailTable({ rows, total }: { rows: AmountRow[]; total: number }) {
  return (
    <div className="detail-table">
      <div className="detail-table-head">
        <span>항목</span>
        <span>금액</span>
        <span>비중</span>
        <span>건수</span>
      </div>
      {rows.map((row) => (
        <div className="detail-table-row" key={row.label}>
          <span>{row.label}</span>
          <b>{formatCurrency(row.amount)}</b>
          <span>{percent(row.amount, total)}</span>
          <span>{row.count ?? "-"}건</span>
        </div>
      ))}
    </div>
  );
}

function ClientRelationshipTable({ data }: { data: BusinessData }) {
  const rows = clientRelationshipRows(data);

  return (
    <div className="client-table">
      <div className="client-table-head">
        <span>클라이언트</span>
        <span>누적 매출</span>
        <span>거래</span>
        <span>계약 기간</span>
        <span>최근 거래일</span>
      </div>
      {rows.map((row) => (
        <div className="client-table-row" key={row.client.id}>
          <span>
            <b>{row.client.name}</b>
            <small>{row.client.status} · {row.client.importance}</small>
          </span>
          <b>{formatCurrency(row.cumulativeSales)}</b>
          <span>{row.transactionCount}건</span>
          <span>{row.contractMonths ? `${row.contractMonths}개월` : "-"}</span>
          <span>{row.recentDate}</span>
        </div>
      ))}
    </div>
  );
}

function TransactionList({
  data,
  transactions,
  showReceivable = false,
}: {
  data: BusinessData;
  transactions: Transaction[];
  showReceivable?: boolean;
}) {
  if (!transactions.length) return <p className="empty-state">표시할 거래가 없습니다.</p>;

  return (
    <div className="detail-list">
      {transactions.map((transaction) => {
        const receivable = Math.max(transaction.contractAmount - transaction.receivedAmount, 0);
        return (
          <article className="detail-item" key={transaction.id}>
            <div>
              <strong>{transaction.projectName}</strong>
              <span>
                {transaction.date} · {getClientName(data, transaction.clientId)} · {transaction.paymentStatus}
              </span>
              {transaction.memo && <p>{transaction.memo}</p>}
            </div>
            <div className="detail-item-value">
              <b>{formatCurrency(showReceivable ? receivable : transaction.contractAmount)}</b>
              <small>{transaction.processingType}</small>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function TodoDetailList({ todos }: { todos: Todo[] }) {
  if (!todos.length) return <p className="empty-state">표시할 할 일이 없습니다.</p>;

  return (
    <div className="detail-list">
      {todos.map((todo) => (
        <article className="detail-item" key={todo.id}>
          <div>
            <strong>{todo.title}</strong>
            <span>
              {todo.dueDate} · {todo.type} · {todo.importance}
            </span>
            {todo.projectName && <p>{todo.projectName}</p>}
          </div>
          <em className={`status ${todo.status}`}>{todo.status}</em>
        </article>
      ))}
    </div>
  );
}

function DetailModal({ active, data, close }: { active: DetailKey; data: BusinessData; close: () => void }) {
  const analysis = buildAnalysis(data);
  const totalSales = sum(data.transactions.map((transaction) => transaction.contractAmount));
  const receivableTransactions = data.transactions.filter((transaction) => transaction.contractAmount > transaction.receivedAmount);
  const todoGroups = ["예정", "진행중", "보류", "완료"].map((status) => ({
    status,
    todos: data.todos.filter((todo) => todo.status === status),
  }));
  const relationshipRows = clientRelationshipRows(data);
  const topClient = relationshipRows[0];

  const details: Record<DetailKey, { title: string; description: string; body: ReactNode }> = {
    clients: {
      title: "클라이언트별 매출",
      description: "매출뿐 아니라 거래 횟수, 첫 거래 기준 계약 기간, 최근 거래일까지 함께 봅니다.",
      body: (
        <>
          <div className="detail-metrics">
            <DetailMetric label="총 매출" value={formatCurrency(totalSales)} />
            <DetailMetric label="클라이언트 수" value={`${analysis.byClient.length}곳`} />
            <DetailMetric label="최상위 클라이언트" value={topClient?.client.name ?? "-"} />
          </div>
          <ClientRelationshipTable data={data} />
          <DetailTable
            rows={addCounts(analysis.byClient, data.transactions, (transaction) => getClientName(data, transaction.clientId))}
            total={totalSales}
          />
        </>
      ),
    },
    workTypes: {
      title: "일 유형별 매출",
      description: "대분류, 중분류, 소분류 기준으로 어떤 일에서 돈이 나는지 확인합니다.",
      body: (
        <div className="detail-grid">
          <section>
            <h4>대분류</h4>
            <DetailTable
              rows={addCounts(analysis.byMajor, data.transactions, (transaction) => getCategoryName(data.categories, transaction.majorCategoryId))}
              total={totalSales}
            />
          </section>
          <section>
            <h4>중분류</h4>
            <DetailTable
              rows={addCounts(analysis.byMiddle, data.transactions, (transaction) => getCategoryName(data.categories, transaction.middleCategoryId))}
              total={totalSales}
            />
          </section>
          <section>
            <h4>소분류</h4>
            <DetailTable
              rows={addCounts(analysis.byMinor, data.transactions, (transaction) => getCategoryName(data.categories, transaction.minorCategoryId))}
              total={totalSales}
            />
          </section>
        </div>
      ),
    },
    subWorkTypes: {
      title: "세부 일감 매출",
      description: "중분류와 소분류를 묶어 반복되는 수익 패턴을 빠르게 봅니다.",
      body: (
        <div className="detail-grid">
          <section>
            <h4>중분류</h4>
            <DetailTable rows={analysis.byMiddle} total={totalSales} />
          </section>
          <section>
            <h4>소분류</h4>
            <DetailTable rows={analysis.byMinor} total={totalSales} />
          </section>
        </div>
      ),
    },
    payment: {
      title: "입금 현황",
      description: "입금 완료, 일부 입금, 미입금, 정산 대기 상태별 금액과 거래를 확인합니다.",
      body: (
        <div className="detail-grid">
          <DetailTable rows={analysis.byPaymentStatus} total={totalSales} />
          {analysis.byPaymentStatus.map((row) => (
            <section key={row.label}>
              <h4>{row.label}</h4>
              <TransactionList data={data} transactions={data.transactions.filter((transaction) => transaction.paymentStatus === row.label)} />
            </section>
          ))}
        </div>
      ),
    },
    settlement: {
      title: "정산 방식별 금액",
      description: "원천징수, 부가세, 별도 신고처럼 후속 처리가 필요한 정산 흐름을 확인합니다.",
      body: <DetailTable rows={analysis.byProcessingType} total={totalSales} />,
    },
    monthly: {
      title: "월별 매출 흐름",
      description: "카드에서는 상승 흐름을 읽기 쉽게 보정하고, 상세에서는 실제 금액 기준으로 확인합니다.",
      body: (
        <div className="detail-grid">
          <MiniBarList rows={analysis.byMonth} limit={12} trendBoost />
          <DetailTable rows={analysis.byMonth} total={totalSales} />
        </div>
      ),
    },
    expenses: {
      title: "지출 유형별 금액",
      description: "고정비와 외주비, 광고비처럼 순수익을 줄이는 항목을 봅니다.",
      body: <DetailTable rows={analysis.byExpenseType} total={sum(data.expenses.map((expense) => expense.amount))} />,
    },
    todoProgress: {
      title: "할 일 진행 현황",
      description: "완료된 일과 아직 남은 일을 나눠 현재 운영 부담을 확인합니다.",
      body: <DetailTable rows={analysis.todoRatio} total={data.todos.length} />,
    },
    receivables: {
      title: "미수금 체크",
      description: "아직 들어오지 않은 금액과 입금 요청이 필요한 거래를 봅니다.",
      body: (
        <>
          <div className="detail-metrics">
            <DetailMetric label="미수 거래" value={`${receivableTransactions.length}건`} />
            <DetailMetric
              label="미수금 합계"
              value={formatCurrency(sum(receivableTransactions.map((transaction) => transaction.contractAmount - transaction.receivedAmount)))}
            />
          </div>
          <TransactionList data={data} transactions={receivableTransactions} showReceivable />
        </>
      ),
    },
    todos: {
      title: "할 일 목록",
      description: "정산, 세금, 콘텐츠, 영업 등 지금 처리해야 할 일을 상태별로 확인합니다.",
      body: (
        <div className="detail-grid">
          {todoGroups.map((group) => (
            <section key={group.status}>
              <h4>{group.status}</h4>
              <TodoDetailList todos={group.todos} />
            </section>
          ))}
        </div>
      ),
    },
    recent: {
      title: "최근 입력 내역",
      description: "최근 기록한 거래를 날짜, 클라이언트, 정산 방식, 메모와 함께 확인합니다.",
      body: <TransactionList data={data} transactions={data.transactions} />,
    },
  };

  const detail = details[active];

  return (
    <div className="modal-backdrop" role="presentation" onClick={close}>
      <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(event) => event.stopPropagation()}>
        <header>
          <div>
            <p className="eyebrow">상세보기</p>
            <h2 id="detail-title">{detail.title}</h2>
            <p>{detail.description}</p>
          </div>
          <button className="icon-button" type="button" onClick={close} title="닫기">
            <X size={18} />
          </button>
        </header>
        <div className="detail-content">{detail.body}</div>
      </section>
    </div>
  );
}

export function AnalysisModules({
  data,
  updateTodoStatus,
}: {
  data: BusinessData;
  updateTodoStatus: (id: string, status: Todo["status"]) => void;
}) {
  const [activeDetail, setActiveDetail] = useState<DetailKey | null>(null);
  const [cardOrder, setCardOrder] = useState<DetailKey[]>(() => readCardOrder());
  const [draggingCard, setDraggingCard] = useState<DetailKey | null>(null);
  const analysis = buildAnalysis(data);
  const recentTransactions = data.transactions.slice(0, 4);
  const openTodos = data.todos.filter((todo) => todo.status !== "완료").slice(0, 4);
  const receivables = data.transactions
    .filter((transaction) => transaction.contractAmount > transaction.receivedAmount)
    .map((transaction) => ({
      label: `${getClientName(data, transaction.clientId)} · ${transaction.projectName}`,
      amount: transaction.contractAmount - transaction.receivedAmount,
    }));
  const totalReceivable = useMemo(() => sum(receivables.map((row) => row.amount)), [receivables]);

  useEffect(() => {
    localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(cardOrder));
  }, [cardOrder]);

  const moveCard = (targetId: DetailKey) => {
    if (!draggingCard || draggingCard === targetId) return;
    setCardOrder((current) => {
      const next = current.filter((id) => id !== draggingCard);
      const targetIndex = next.indexOf(targetId);
      next.splice(targetIndex, 0, draggingCard);
      return next;
    });
    setDraggingCard(null);
  };

  const cards: Record<DetailKey, ReactNode> = {
    clients: (
      <ModuleCard id="clients" title="클라이언트별 매출" icon={Users} summary={`${analysis.byClient.length}곳 · 상위 ${analysis.byClient[0]?.label ?? "없음"}`} onOpen={() => setActiveDetail("clients")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "clients"}>
        <MiniBarList rows={analysis.byClient} />
      </ModuleCard>
    ),
    workTypes: (
      <ModuleCard id="workTypes" title="일 유형별 매출" icon={Folder} summary={`가장 큰 일 유형: ${analysis.byMajor[0]?.label ?? "없음"}`} onOpen={() => setActiveDetail("workTypes")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "workTypes"}>
        <MiniBarList rows={analysis.byMajor} />
      </ModuleCard>
    ),
    subWorkTypes: (
      <ModuleCard id="subWorkTypes" title="세부 일감 매출" icon={BarChart3} summary="중분류와 소분류 기준 수익 패턴" onOpen={() => setActiveDetail("subWorkTypes")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "subWorkTypes"}>
        <MiniBarList rows={[...analysis.byMiddle.slice(0, 2), ...analysis.byMinor.slice(0, 2)]} />
      </ModuleCard>
    ),
    payment: (
      <ModuleCard id="payment" title="입금 현황" icon={Receipt} summary={`미수금 ${formatCurrency(totalReceivable)}`} onOpen={() => setActiveDetail("payment")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "payment"}>
        <MiniBarList rows={analysis.byPaymentStatus} />
      </ModuleCard>
    ),
    settlement: (
      <ModuleCard id="settlement" title="정산 방식별 금액" icon={FileText} summary="세금과 정산 처리 방식별 금액" onOpen={() => setActiveDetail("settlement")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "settlement"}>
        <MiniBarList rows={analysis.byProcessingType} />
      </ModuleCard>
    ),
    monthly: (
      <ModuleCard id="monthly" title="월별 매출 흐름" icon={TrendingUp} summary={`${analysis.byMonth.length}개월 기록 기준 · 상승 흐름 보정`} onOpen={() => setActiveDetail("monthly")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "monthly"}>
        <MiniBarList rows={analysis.byMonth} trendBoost />
      </ModuleCard>
    ),
    expenses: (
      <ModuleCard id="expenses" title="지출 유형별 금액" icon={Receipt} summary={`총 지출 ${formatCurrency(sum(data.expenses.map((expense) => expense.amount)))}`} onOpen={() => setActiveDetail("expenses")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "expenses"}>
        <MiniBarList rows={analysis.byExpenseType} />
      </ModuleCard>
    ),
    todoProgress: (
      <ModuleCard id="todoProgress" title="할 일 진행 현황" icon={CheckSquare} summary={`남은 할 일 ${data.todos.filter((todo) => todo.status !== "완료").length}개`} onOpen={() => setActiveDetail("todoProgress")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "todoProgress"}>
        <MiniBarList rows={analysis.todoRatio} countMode />
      </ModuleCard>
    ),
    receivables: (
      <ModuleCard id="receivables" title="미수금 체크" icon={AlertCircle} summary={`${receivables.length}건 입금 확인 필요`} onOpen={() => setActiveDetail("receivables")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "receivables"}>
        <MiniBarList rows={receivables.length ? receivables : [{ label: "미수금 없음", amount: 0 }]} />
      </ModuleCard>
    ),
    todos: (
      <ModuleCard id="todos" title="할 일 목록" icon={Clock} summary="클릭하지 않고도 급한 일부터 확인" onOpen={() => setActiveDetail("todos")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "todos"}>
        <div className="todo-list">
          {openTodos.map((todo) => (
            <button
              className="todo-row"
              key={todo.id}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                updateTodoStatus(todo.id, "완료");
              }}
            >
              <span>
                <b>{todo.title}</b>
                <small>
                  {todo.dueDate} · {todo.type}
                </small>
              </span>
              <em className={`status ${todo.status}`}>{todo.status}</em>
            </button>
          ))}
          {!openTodos.length && <p className="empty-state">남은 할 일이 없습니다.</p>}
        </div>
      </ModuleCard>
    ),
    recent: (
      <ModuleCard id="recent" title="최근 입력 내역" icon={TrendingUp} summary={`${data.transactions.length}건의 거래 기록`} onOpen={() => setActiveDetail("recent")} onDragStart={setDraggingCard} onDrop={moveCard} dragging={draggingCard === "recent"}>
        <div className="recent-list">
          {recentTransactions.map((transaction) => (
            <div key={transaction.id}>
              <span>{transaction.projectName}</span>
              <b>{formatCurrency(transaction.contractAmount)}</b>
            </div>
          ))}
        </div>
      </ModuleCard>
    ),
  };

  return (
    <>
      <section className="modules">{cardOrder.map((key) => <div key={key}>{cards[key]}</div>)}</section>
      {activeDetail && <DetailModal active={activeDetail} data={data} close={() => setActiveDetail(null)} />}
    </>
  );
}
