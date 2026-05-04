import { BusinessData, Category, Transaction } from "../types";
import { getCurrentMonthKey } from "./format";

export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function getCategoryName(categories: Category[], id: string) {
  return categories.find((category) => category.id === id)?.name ?? "미지정";
}

export function getClientName(data: BusinessData, clientId: string) {
  return data.clients.find((client) => client.id === clientId)?.name ?? "미지정";
}

export function getMonthlyTransactions(transactions: Transaction[]) {
  const monthKey = getCurrentMonthKey();
  return transactions.filter((transaction) => transaction.date.startsWith(monthKey));
}

export function calculateEstimatedTax(transaction: Transaction) {
  if (transaction.taxType === "원천징수 3.3%") return transaction.contractAmount * 0.033;
  if (transaction.taxType === "부가세 포함") return transaction.contractAmount / 11;
  if (transaction.taxType === "부가세 별도" || transaction.taxType === "세금계산서 발행") {
    return transaction.contractAmount * 0.1;
  }
  return 0;
}

export function getDashboardMetrics(data: BusinessData) {
  const monthlyTransactions = getMonthlyTransactions(data.transactions);
  const monthlyExpenses = data.expenses.filter((expense) => expense.date.startsWith(getCurrentMonthKey()));
  const contractTotal = sum(monthlyTransactions.map((transaction) => transaction.contractAmount));
  const receivedTotal = sum(monthlyTransactions.map((transaction) => transaction.receivedAmount));
  const incomeForGoal = data.settings.goalBasis === "received" ? receivedTotal : contractTotal;
  const goalRate = data.settings.monthlyRevenueTarget > 0 ? (incomeForGoal / data.settings.monthlyRevenueTarget) * 100 : 0;
  const receivableTotal = sum(
    data.transactions.map((transaction) => Math.max(transaction.contractAmount - transaction.receivedAmount, 0)),
  );
  const estimatedTax = sum(monthlyTransactions.map(calculateEstimatedTax));
  const expenses = sum(monthlyExpenses.map((expense) => expense.amount));
  const profitRate = receivedTotal > 0 ? ((receivedTotal - expenses - estimatedTax) / receivedTotal) * 100 : 0;
  const activeProjects = new Set(
    data.transactions
      .filter((transaction) => transaction.paymentStatus !== "입금 완료")
      .map((transaction) => transaction.projectName),
  ).size;
  const now = new Date();
  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 7);
  const dueThisWeek = data.todos.filter((todo) => {
    const dueDate = new Date(todo.dueDate);
    return todo.status !== "완료" && dueDate >= now && dueDate <= weekEnd;
  }).length;

  return {
    contractTotal,
    receivedTotal,
    incomeForGoal,
    goalRate,
    monthlyRevenueTarget: data.settings.monthlyRevenueTarget,
    receivableTotal,
    estimatedTax,
    netProfit: receivedTotal - expenses - estimatedTax,
    expenses,
    profitRate,
    activeProjects,
    dueThisWeek,
  };
}

export function groupAmount(items: { key: string; amount: number }[]) {
  const grouped = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.key] = (acc[item.key] ?? 0) + item.amount;
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([label, amount]) => ({ label, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function buildAnalysis(data: BusinessData) {
  return {
    byClient: groupAmount(
      data.transactions.map((transaction) => ({ key: getClientName(data, transaction.clientId), amount: transaction.contractAmount })),
    ),
    byMajor: groupAmount(
      data.transactions.map((transaction) => ({ key: getCategoryName(data.categories, transaction.majorCategoryId), amount: transaction.contractAmount })),
    ),
    byMiddle: groupAmount(
      data.transactions.map((transaction) => ({ key: getCategoryName(data.categories, transaction.middleCategoryId), amount: transaction.contractAmount })),
    ),
    byMinor: groupAmount(
      data.transactions.map((transaction) => ({ key: getCategoryName(data.categories, transaction.minorCategoryId), amount: transaction.contractAmount })),
    ),
    byPaymentStatus: groupAmount(data.transactions.map((transaction) => ({ key: transaction.paymentStatus, amount: transaction.contractAmount }))),
    byProcessingType: groupAmount(data.transactions.map((transaction) => ({ key: transaction.processingType, amount: transaction.contractAmount }))),
    byMonth: groupAmount(data.transactions.map((transaction) => ({ key: transaction.date.slice(0, 7), amount: transaction.contractAmount }))).sort((a, b) =>
      a.label.localeCompare(b.label),
    ),
    byExpenseType: groupAmount(data.expenses.map((expense) => ({ key: expense.type, amount: expense.amount }))),
    todoRatio: groupAmount(data.todos.map((todo) => ({ key: todo.status === "완료" ? "완료" : "미완료", amount: 1 }))),
  };
}
