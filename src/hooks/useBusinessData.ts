import { useEffect, useMemo, useState } from "react";
import { defaultData } from "../data/defaultData";
import {
  BusinessData,
  BusinessSettings,
  Category,
  Client,
  CsvTransactionInput,
  Expense,
  Todo,
  Transaction,
} from "../types";

const STORAGE_KEY = "solo-business-os-data";

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function hydrateData(data: Partial<BusinessData>): BusinessData {
  return {
    ...defaultData,
    ...data,
    settings: {
      ...defaultData.settings,
      ...data.settings,
    },
    categories: data.categories?.length ? data.categories : defaultData.categories,
    clients: data.clients ?? defaultData.clients,
    transactions: data.transactions ?? defaultData.transactions,
    expenses: data.expenses ?? defaultData.expenses,
    todos: data.todos ?? defaultData.todos,
  };
}

function readStoredData(): BusinessData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return defaultData;

  try {
    return hydrateData(JSON.parse(stored) as Partial<BusinessData>);
  } catch {
    return defaultData;
  }
}

function dueInDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function makeGeneratedTodos(transaction: Transaction): Todo[] {
  const todos: Todo[] = [];
  const base = {
    clientId: transaction.clientId,
    projectName: transaction.projectName,
    importance: "높음" as const,
    status: "예정" as const,
  };

  if (transaction.paymentStatus === "미입금") {
    todos.push({
      ...base,
      id: createId("todo"),
      title: `${transaction.projectName} 입금 요청하기`,
      dueDate: dueInDays(2),
      type: "정산",
      generatedFrom: transaction.id,
    });
  }

  if (transaction.processingType === "내가 별도 신고/처리 필요") {
    todos.push({
      ...base,
      id: createId("todo"),
      title: `${transaction.projectName} 세금 처리 확인하기`,
      dueDate: dueInDays(5),
      type: "세금",
      generatedFrom: transaction.id,
    });
  }

  if (transaction.paymentStatus !== "입금 완료") {
    todos.push({
      ...base,
      id: createId("todo"),
      title: `${transaction.projectName} 작업 진행상황 확인하기`,
      dueDate: dueInDays(7),
      type: "운영",
      generatedFrom: transaction.id,
    });
  }

  return todos;
}

function findCategoryId(categories: Category[], level: Category["level"], name?: string) {
  const levelCategories = categories.filter((category) => category.level === level);
  if (!name) return levelCategories[0]?.id ?? "";
  return levelCategories.find((category) => category.name === name)?.id ?? levelCategories[0]?.id ?? "";
}

export function useBusinessData() {
  const [data, setData] = useState<BusinessData>(() => readStoredData());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const categoriesByLevel = useMemo(
    () => ({
      major: data.categories.filter((category) => category.level === "major"),
      middle: data.categories.filter((category) => category.level === "middle"),
      minor: data.categories.filter((category) => category.level === "minor"),
    }),
    [data.categories],
  );

  return {
    data,
    categoriesByLevel,
    updateSettings: (settings: Partial<BusinessSettings>) =>
      setData((current) => ({
        ...current,
        settings: {
          ...current.settings,
          ...settings,
        },
      })),
    addCategory: (category: Omit<Category, "id">) =>
      setData((current) => ({ ...current, categories: [...current.categories, { ...category, id: createId(category.level) }] })),
    updateCategory: (id: string, name: string) =>
      setData((current) => ({
        ...current,
        categories: current.categories.map((category) => (category.id === id ? { ...category, name } : category)),
      })),
    deleteCategory: (id: string) => setData((current) => ({ ...current, categories: current.categories.filter((category) => category.id !== id) })),
    addClient: (client: Omit<Client, "id">) =>
      setData((current) => ({ ...current, clients: [...current.clients, { ...client, id: createId("client") }] })),
    addTransaction: (transaction: Omit<Transaction, "id">) =>
      setData((current) => {
        const nextTransaction = { ...transaction, id: createId("tx") };
        return {
          ...current,
          transactions: [nextTransaction, ...current.transactions],
          todos: [...makeGeneratedTodos(nextTransaction), ...current.todos],
        };
      }),
    addExpense: (expense: Omit<Expense, "id">) =>
      setData((current) => ({ ...current, expenses: [{ ...expense, id: createId("exp") }, ...current.expenses] })),
    addTodo: (todo: Omit<Todo, "id">) =>
      setData((current) => ({ ...current, todos: [{ ...todo, id: createId("todo") }, ...current.todos] })),
    updateTodoStatus: (id: string, status: Todo["status"]) =>
      setData((current) => ({ ...current, todos: current.todos.map((todo) => (todo.id === id ? { ...todo, status } : todo)) })),
    importCsvTransactions: (rows: CsvTransactionInput[]) =>
      setData((current) => {
        const clients = [...current.clients];
        const transactions: Transaction[] = rows.map((row) => {
          let client = clients.find((item) => item.name === row.clientName);
          if (!client) {
            client = {
              id: createId("client-import"),
              name: row.clientName || "미지정 클라이언트",
              contactName: "",
              contact: "",
              contractType: "CSV 가져오기",
              importance: "보통",
              memo: "CSV 가져오기로 생성",
              status: "진행중",
            };
            clients.push(client);
          }

          return {
            id: createId("tx-import"),
            date: row.date,
            clientId: client.id,
            projectName: row.projectName || "CSV 가져오기 거래",
            majorCategoryId: findCategoryId(current.categories, "major", row.majorCategoryName),
            middleCategoryId: findCategoryId(current.categories, "middle", row.middleCategoryName),
            minorCategoryId: findCategoryId(current.categories, "minor", row.minorCategoryName),
            contractAmount: row.contractAmount,
            receivedAmount: row.receivedAmount,
            taxType: "미정",
            paymentStatus: row.receivedAmount >= row.contractAmount ? "입금 완료" : row.receivedAmount > 0 ? "일부 입금" : "미입금",
            processingType: "기타",
            memo: row.memo,
          };
        });

        return {
          ...current,
          clients,
          transactions: [...transactions, ...current.transactions],
        };
      }),
    resetData: () => setData(defaultData),
  };
}
