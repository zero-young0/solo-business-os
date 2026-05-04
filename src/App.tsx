import { Database } from "lucide-react";
import { AnalysisModules } from "./components/AnalysisModules";
import { Dashboard } from "./components/Dashboard";
import { InputPanel } from "./components/InputPanel";
import { useBusinessData } from "./hooks/useBusinessData";

export function App() {
  const store = useBusinessData();

  return (
    <div className="app-shell">
      <InputPanel
        data={store.data}
        categoriesByLevel={store.categoriesByLevel}
        clients={store.data.clients}
        settings={store.data.settings}
        addCategory={store.addCategory}
        updateCategory={store.updateCategory}
        deleteCategory={store.deleteCategory}
        addClient={store.addClient}
        addTransaction={store.addTransaction}
        addExpense={store.addExpense}
        addTodo={store.addTodo}
        updateSettings={store.updateSettings}
        importCsvTransactions={store.importCsvTransactions}
        resetData={store.resetData}
      />

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">폐쇄형 개인 대시보드</p>
            <h2>재무, 클라이언트, 할 일을 한 화면에서 운영하세요.</h2>
          </div>
          <div className="storage-badge">
            <Database size={16} />
            localStorage MVP
          </div>
        </header>

        <section className="app-notice">
          이 앱은 현재 개인 브라우저(localStorage)에 데이터가 저장됩니다. 브라우저 캐시 삭제 시 데이터가 사라질 수 있으니,
          중요 데이터는 백업(엑셀 내보내기)을 권장합니다.
        </section>

        <Dashboard data={store.data} />
        <AnalysisModules data={store.data} updateTodoStatus={store.updateTodoStatus} />
      </main>
    </div>
  );
}
