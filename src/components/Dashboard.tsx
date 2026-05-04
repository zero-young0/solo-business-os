import { AlertCircle, CheckSquare, FileText, Folder, Percent, Target, TrendingUp, Wallet } from "lucide-react";
import { BusinessData } from "../types";
import { getDashboardMetrics } from "../utils/analytics";
import { formatCurrency } from "../utils/format";

function ProgressBar({ value, tone = "blue" }: { value: number; tone?: string }) {
  return (
    <div className={`kpi-progress ${tone}`}>
      <div style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }} />
    </div>
  );
}

export function Dashboard({ data }: { data: BusinessData }) {
  const metrics = getDashboardMetrics(data);
  const cards = [
    {
      label: "월 목표 달성률",
      value: `${Math.round(metrics.goalRate)}%`,
      sub: `${formatCurrency(metrics.incomeForGoal)} / ${formatCurrency(metrics.monthlyRevenueTarget)}`,
      icon: Target,
      tone: "blue",
      progress: metrics.goalRate,
    },
    {
      label: "지출 대비 수익률",
      value: `${Math.round(metrics.profitRate)}%`,
      sub: `순수익 ${formatCurrency(metrics.netProfit)}`,
      icon: Percent,
      tone: metrics.profitRate >= 50 ? "green" : "orange",
      progress: metrics.profitRate,
    },
    { label: "이번 달 계약금액", value: formatCurrency(metrics.contractTotal), icon: TrendingUp, tone: "blue" },
    { label: "이번 달 실제 입금액", value: formatCurrency(metrics.receivedTotal), icon: Wallet, tone: "green" },
    { label: "미수금", value: formatCurrency(metrics.receivableTotal), icon: AlertCircle, tone: "red" },
    { label: "예상 세금/공제액", value: formatCurrency(metrics.estimatedTax), icon: FileText, tone: "orange" },
    { label: "순수익", value: formatCurrency(metrics.netProfit), icon: TrendingUp, tone: "green" },
    { label: "진행중 프로젝트", value: `${metrics.activeProjects}개`, icon: Folder, tone: "blue" },
    { label: "이번 주 마감 투두", value: `${metrics.dueThisWeek}개`, icon: CheckSquare, tone: "orange" },
  ];

  return (
    <section className="dashboard">
      <div className="section-title">
        <div>
          <p className="eyebrow">요약</p>
          <h2>이번 달 운영 현황</h2>
        </div>
      </div>
      <div className="kpi-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article className="kpi-card" key={card.label}>
              <div className={`kpi-icon ${card.tone}`}>
                <Icon size={18} />
              </div>
              <div>
                <p>{card.label}</p>
                <strong>{card.value}</strong>
                {"sub" in card && <small>{card.sub}</small>}
                {typeof card.progress === "number" && <ProgressBar value={card.progress} tone={card.tone} />}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
