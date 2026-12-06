"use client";

import React, { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Home,
  Receipt,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Tags,
  LogOut,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  ArrowDownLeft,
  ArrowUpRight,
  X,
  ChevronRight,
  MoreHorizontal,
  ShoppingBag,
  Upload,
  ArrowUpDown,
} from "lucide-react";

type Item = {
  id: string;
  [key: string]: any;
};

type Data = {
  transactions: Item[];
  bills: Item[];
  categories: Item[];
  investments: Item[];
  investmentSnapshots: Item[];
  cards: Item[];
  cardPurchases: Item[];
  accountSettings: Item[];
};

const EMPTY_DATA: Data = {
  transactions: [],
  bills: [],
  categories: [],
  investments: [],
  investmentSnapshots: [],
  cards: [],
  cardPurchases: [],
  accountSettings: [],
};

const CHART_COLORS = [
  "#6d5dfc",
  "#20b8a6",
  "#f59e0b",
  "#ef6688",
  "#4388df",
  "#9b70d6",
  "#7a8798",
];

const MAIN_NAV = [
  { label: "Home", id: "overview", Icon: Home },
  { label: "Gastos", id: "transactions", Icon: Receipt },
  { label: "Investimentos", id: "investments", Icon: TrendingUp },
  { label: "Contas a pagar", id: "bills", Icon: CalendarDays },
] as const;

const EXTRA_NAV = [
  { label: "Cartões", id: "cards", Icon: CreditCard },
  { label: "Categorias", id: "categories", Icon: Tags },
] as const;

const FIELD_LABELS: Record<string, string> = {
  date: "Data",
  dueDate: "Pagamento",
  purchaseDate: "Compra",
  description: "Descrição",
  category: "Categoria",
  amount: "Valor",
  payer: "Responsável",
  status: "Situação",
  name: "Nome",
  type: "Tipo",
  institution: "Instituição",
  currentValue: "Saldo",
  closingDay: "Fecha dia",
  dueDay: "Vence dia",
  limit: "Limite",
  installments: "Parcelas",
  recurrence: "Recorrência",
  kind: "Aplicação",
};

const money = (value: number) =>
  Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const today = () => new Date().toLocaleDateString("en-CA");
const currentMonth = () => today().slice(0, 7);

function addMonths(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatDayMonth(yearMonth: string, day: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), lastDay);
  return `${String(safeDay).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

function toIsoDate(yearMonth: string, day: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), lastDay);
  return `${y}-${String(m).padStart(2, "0")}-${String(safeDay).padStart(
    2,
    "0"
  )}`;
}

function getMonthDiff(purchaseDate: string, targetMonth: string): number {
  if (!purchaseDate || !targetMonth) return 0;
  const [pYear, pMonth] = purchaseDate.slice(0, 7).split("-").map(Number);
  const [tYear, tMonth] = targetMonth.slice(0, 7).split("-").map(Number);
  if (!pYear || !pMonth || !tYear || !tMonth) return 0;
  return (tYear - pYear) * 12 + (tMonth - pMonth);
}

function getCardCycleInfo(card: Item | undefined, targetMonth: string) {
  if (!card) return null;
  const closingDay = Number(card.closingDay || 0);
  const dueDay = Number(card.dueDay || 0);
  if (!closingDay || !dueDay) return null;

  // Se vence em dia menor/igual ao fechamento (ex: fecha 25, vence 05), o fechamento foi no mês anterior
  const dueOffset = dueDay > closingDay ? 0 : 1;
  const closingMonth = addMonths(targetMonth, -dueOffset);
  const startMonth = addMonths(closingMonth, -1);

  const prevCloseDate = new Date(toIsoDate(closingMonth, closingDay) + "T12:00:00");
  prevCloseDate.setDate(prevCloseDate.getDate() - 1);
  const endPeriodDay = prevCloseDate.getDate();
  const endPeriodMonth = `${prevCloseDate.getFullYear()}-${String(
    prevCloseDate.getMonth() + 1
  ).padStart(2, "0")}`;

  const startLabel = formatDayMonth(startMonth, closingDay);
  const endLabel = formatDayMonth(endPeriodMonth, endPeriodDay);
  const closeLabel = formatDayMonth(closingMonth, closingDay);
  const dueLabel = formatDayMonth(targetMonth, dueDay);

  const fullCloseIso = toIsoDate(closingMonth, closingDay);
  const fullDueIso = toIsoDate(targetMonth, dueDay);
  const todayIso = today();

  let statusText = "Fatura aberta";
  let statusClass = "open";

  if (todayIso > fullDueIso) {
    statusText = "Encerrada";
    statusClass = "past";
  } else if (todayIso >= fullCloseIso) {
    statusText = `Fatura fechada · Pagar dia ${dueLabel}`;
    statusClass = "closed";
  } else {
    statusText = `Aberta · Fecha dia ${closeLabel}`;
    statusClass = "open";
  }

  return {
    periodLabel: `${startLabel} a ${endLabel} (fecha ${closeLabel})`,
    dueLabel,
    statusText,
    statusClass,
  };
}

function resizeIconFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 96;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject("Erro no canvas");
        ctx.drawImage(img, 0, 0, size, size);
        resolve(canvas.toDataURL("image/png", 0.85));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Dashboard() {
  const [data, setData] = useState<Data>(EMPTY_DATA);
  const [section, setSection] = useState("overview");
  const [month, setMonth] = useState(currentMonth());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});

  // Estados da Home e Modais Gerais
  const [hideBalance, setHideBalance] = useState(false);
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [balanceInput, setBalanceInput] = useState("");
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickType, setQuickType] = useState<"expense" | "income">("expense");

  // Modais de Investimentos, Contas e Categorias
  const [investModal, setInvestModal] = useState<null | "new" | "movement">(
    null
  );
  const [movementType, setMovementType] = useState<
    "aporte" | "valorizacao" | "queda"
  >("aporte");
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  // Estados específicos da Tela de Cartões
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [cardModal, setCardModal] = useState<
    null | "purchase" | "newCard" | "manageCards"
  >(null);
  const [purchaseMode, setPurchaseMode] = useState<
    "installment" | "subscription"
  >("installment");
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(
    null
  );
  const [serviceIconPreview, setServiceIconPreview] = useState<string>("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`/api/data?month=${month}`);
      if (response.status === 401) {
        location.href = "/login";
        return;
      }

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);

      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [month]);

  useEffect(() => {
    if (
      data.cards.length > 0 &&
      !data.cards.some((c) => c.id === selectedCardId)
    ) {
      setSelectedCardId(data.cards[0].id);
    }
  }, [data.cards, selectedCardId]);

  async function save(collection: string, values: Record<string, any>) {
    const response = await fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection, data: values }),
    });

    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error);

    setForm({});
    setServiceIconPreview("");
    await load();
  }

  async function update(
    collection: string,
    id: string,
    values: Record<string, any>
  ) {
    const response = await fetch("/api/data", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection, id, data: values }),
    });

    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error);

    setForm({});
    setServiceIconPreview("");
    await load();
  }

  async function remove(collection: string, id: string) {
    if (!confirm("Excluir este registro?")) return;

    const response = await fetch("/api/data", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection, id }),
    });

    if (!response.ok) {
      const payload = await response.json();
      setError(payload.error);
      return;
    }

    load();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    location.href = "/login";
  }

  // --- CÁLCULOS FINANCEIROS ---
  const initialBalance = Number(data.accountSettings?.[0]?.initialBalance || 0);

  const totalAllIncome = data.transactions
    .filter((t) => t.kind === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalAllExpenses = data.transactions
    .filter((t) => t.kind !== "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const currentBankBalance = initialBalance + totalAllIncome - totalAllExpenses;

  const monthTransactions = data.transactions.filter((item) =>
    item.date?.startsWith(month)
  );

  const monthExpensesList = monthTransactions.filter((t) => t.kind !== "income");
  const monthIncomeList = monthTransactions.filter((t) => t.kind === "income");

  const expenses = monthExpensesList.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const incomes = monthIncomeList.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  // --- CÁLCULOS DE CARTÃO ---
  const activeCard =
    data.cards.find((c) => c.id === selectedCardId) || data.cards[0];

  const activeCardCycle = getCardCycleInfo(activeCard, month);

  const activeCardPurchases = activeCard
    ? data.cardPurchases.filter((p) => p.cardId === activeCard.id)
    : data.cardPurchases;

  const monthlyCardCharges = getMonthlyCardItems(
    data.cards.length > 0 ? activeCardPurchases : data.cardPurchases,
    month,
    data.cards
  );

  const cardInstallmentsMonth = cardMonthTotal(
    data.cardPurchases,
    month,
    data.cards
  );

  const activeCardLimit = Number(activeCard?.limit || 0);
  const activeCardUsed = activeCard
    ? getCardUsedLimit(activeCardPurchases, month, data.cards)
    : 0;
  const activeCardAvailable = Math.max(0, activeCardLimit - activeCardUsed);

  const totalAvailableCreditAllCards = data.cards.reduce((sum, card) => {
    const lim = Number(card.limit || 0);
    if (lim <= 0) return sum;
    const purchases = data.cardPurchases.filter((p) => p.cardId === card.id);
    const used = getCardUsedLimit(purchases, month, data.cards);
    return sum + Math.max(0, lim - used);
  }, 0);

  const categoryChart = Object.values(
    monthExpensesList.reduce(
      (acc: Record<string, { name: string; value: number }>, item) => {
        const key = item.category || "Sem categoria";
        acc[key] ??= { name: key, value: 0 };
        acc[key].value += Number(item.amount || 0);
        return acc;
      },
      {}
    )
  );

  const investmentTotal = data.investments.reduce(
    (sum, item) => sum + Number(item.currentValue || 0),
    0
  );

  const snap = data.investmentSnapshots.find((item) => item.month === month);
  const previousValue = Number(snap?.startingValue ?? investmentTotal);
  const variation = investmentTotal - previousValue;

  const pendingBillsTotal = data.bills
    .filter((item) => item.status !== "pago")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const investmentsByTypeChart = Object.values(
    data.investments.reduce(
      (acc: Record<string, { name: string; value: number }>, item) => {
        const key = item.type || "Outros";
        acc[key] ??= { name: key, value: 0 };
        acc[key].value += Number(item.currentValue || 0);
        return acc;
      },
      {}
    )
  );

  // Helpers de formulário
  const setField = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const renderInput = (
    key: string,
    label: string,
    type = "text",
    placeholder = "",
    required = true
  ) => (
    <label>
      {label}
      <input
        required={required}
        type={type}
        step={type === "number" ? "0.01" : undefined}
        value={form[key] || ""}
        onChange={(e) => setField(key, e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  const renderSelect = (key: string, label: string, options: string[]) => (
    <label>
      {label}
      <select
        value={form[key] || options[0] || ""}
        onChange={(e) => setField(key, e.target.value)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );

  const handleSaveInitialBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const desiredBalance = Number(balanceInput.replace(",", "."));
      const calculatedInitial =
        desiredBalance - totalAllIncome + totalAllExpenses;

      await save("accountSettings", { initialBalance: calculatedInitial });
      setBalanceModalOpen(false);
    } catch {
      setError("Erro ao atualizar saldo.");
    }
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save("transactions", {
        kind: quickType,
        date: form.date || today(),
        description: form.description,
        amount: Number(form.amount),
        category:
          quickType === "income"
            ? form.category || "Recebimento"
            : form.category || "Outros",
        paymentMethod: form.paymentMethod || "Pix",
      });
      setQuickModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar.");
    }
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await resizeIconFile(file);
      setServiceIconPreview(base64);
    } catch {
      setError("Não foi possível processar a imagem.");
    }
  };

  const openPurchaseModal = (existing?: Item) => {
    if (existing) {
      const isSub =
        existing.recurrence === "mensal por tempo indeterminado" ||
        existing.recurrence === "mensal por período determinado";
      setEditingPurchaseId(existing.id);
      setPurchaseMode(isSub ? "subscription" : "installment");
      setForm({
        cardId: existing.cardId || activeCard?.id || "",
        description: existing.description || "",
        amount: String(existing.amount || ""),
        purchaseDate: existing.purchaseDate || today(),
        installments: String(existing.installments || 1),
        recurrenceEnd: existing.recurrenceEnd || "",
      });
      setServiceIconPreview(existing.serviceIcon || "");
    } else {
      setEditingPurchaseId(null);
      setPurchaseMode("installment");
      setForm({
        cardId: activeCard?.id || data.cards[0]?.id || "",
        purchaseDate: today(),
        installments: "1",
        recurrenceEnd: "",
      });
      setServiceIconPreview("");
    }
    setCardModal("purchase");
  };

  const openInvestmentMovementModal = (investmentId?: string) => {
    const targetId = investmentId || data.investments[0]?.id || "";
    setMovementType("aporte");
    setForm({
      investmentId: targetId,
      deltaAmount: "",
      movementDate: today(),
    });
    setInvestModal("movement");
  };

  const selectedInvestmentForMovement =
    data.investments.find((i) => i.id === form.investmentId) ||
    data.investments[0];
  const baseInvestmentBalance = Number(
    selectedInvestmentForMovement?.currentValue || 0
  );
  const parsedDelta = Math.abs(Number(form.deltaAmount || 0));
  const signedDelta = movementType === "queda" ? -parsedDelta : parsedDelta;
  const previewInvestmentBalance = Math.max(
    0,
    baseInvestmentBalance + signedDelta
  );

  const pageTitle =
    [...MAIN_NAV, ...EXTRA_NAV].find((item) => item.id === section)?.label ||
    "Home";

  return (
    <div className="app-shell">
      {/* SIDEBAR DESKTOP */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">MF</span>
          <div>
            <b>Meu Financeiro</b>
            <small>Conta & Gestão</small>
          </div>
        </div>

        <nav className="desktop-nav">
          <button
            className="primary quick-add-desktop"
            onClick={() => {
              setForm({});
              setQuickType("expense");
              setQuickModalOpen(true);
            }}
          >
            <Plus size={18} /> Novo lançamento
          </button>

          {MAIN_NAV.map(({ label, id, Icon }) => (
            <button
              key={id}
              className={section === id ? "selected" : ""}
              onClick={() => {
                setSection(id);
                setForm({});
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}

          <div className="nav-divider">Menu Oculto / Extras</div>

          {EXTRA_NAV.map(({ label, id, Icon }) => (
            <button
              key={id}
              className={section === id ? "selected" : ""}
              onClick={() => {
                setSection(id);
                setForm({});
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <button className="logout" onClick={logout} title="Sair">
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">PAINEL PESSOAL</span>
            <h1>{pageTitle}</h1>
          </div>

          <div className="topbar-actions">
            <div className="mobile-sub-pills">
              <button
                className={section === "cards" ? "active" : ""}
                onClick={() => setSection("cards")}
              >
                <CreditCard size={14} /> Cartões
              </button>
              <button
                className={section === "categories" ? "active" : ""}
                onClick={() => setSection("categories")}
              >
                <Tags size={14} /> Categorias
              </button>
            </div>

            <label className="month-picker">
              <span>Mês</span>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </label>
          </div>
        </header>

        {error && (
          <div className="notice">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {loading ? (
          <div className="panel">Carregando seus dados...</div>
        ) : (
          <>
            {/* ================= HOME (ESTILO SANTANDER) ================= */}
            {section === "overview" && (
              <>
                <section className="santander-hero-card">
                  <div className="sh-top-bar">
                    <span className="sh-account-pill">Conta corrente</span>
                    <div className="sh-top-icons">
                      <button
                        type="button"
                        className="sh-ghost-icon"
                        onClick={() => setHideBalance(!hideBalance)}
                        title={hideBalance ? "Mostrar saldo" : "Ocultar saldo"}
                      >
                        {hideBalance ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                      <button
                        type="button"
                        className="sh-ghost-icon"
                        onClick={() => {
                          setBalanceInput(String(currentBankBalance.toFixed(2)));
                          setBalanceModalOpen(true);
                        }}
                        title="Ajustar saldo"
                      >
                        <Pencil size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="sh-center-block">
                    <span className="sh-label">Saldo total</span>
                    <strong className="sh-main-balance">
                      {hideBalance ? "R$ ••••••" : money(currentBankBalance)}
                    </strong>

                    {totalAvailableCreditAllCards > 0 && (
                      <span className="sh-subline">
                        Saldo + Limite:{" "}
                        <b>
                          {hideBalance
                            ? "R$ ••••••"
                            : money(
                                currentBankBalance +
                                  totalAvailableCreditAllCards
                              )}
                        </b>
                      </span>
                    )}

                    <div className="sh-month-flow">
                      <span>
                        Entradas: <b className="pos">+{money(incomes)}</b>
                      </span>
                      <span>•</span>
                      <span>
                        Saídas: <b className="neg">-{money(expenses)}</b>
                      </span>
                    </div>

                    <button
                      type="button"
                      className="sh-extract-link"
                      onClick={() => setSection("transactions")}
                    >
                      Acessar extrato
                    </button>
                  </div>

                  <div className="sh-circle-actions">
                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => {
                        setForm({});
                        setQuickType("income");
                        setQuickModalOpen(true);
                      }}
                    >
                      <span className="sh-circle">
                        <ArrowDownLeft size={22} />
                      </span>
                      <small>Receber</small>
                    </button>

                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => {
                        setForm({});
                        setQuickType("expense");
                        setQuickModalOpen(true);
                      }}
                    >
                      <span className="sh-circle">
                        <ArrowUpRight size={22} />
                      </span>
                      <small>Gastar</small>
                    </button>

                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => setSection("cards")}
                    >
                      <span className="sh-circle">
                        <CreditCard size={21} />
                      </span>
                      <small>Cartões</small>
                    </button>

                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => setSection("investments")}
                    >
                      <span className="sh-circle">
                        <TrendingUp size={21} />
                      </span>
                      <small>Investir</small>
                    </button>
                  </div>
                </section>

                <div className="stats home-stats">
                  <button
                    type="button"
                    className="stat stat-shortcut"
                    onClick={() => setSection("cards")}
                  >
                    <span className="stat-icon">
                      <CreditCard />
                    </span>
                    <div className="stat-shortcut-body">
                      <p>Gastos com parcelas do cartão</p>
                      <strong>{money(cardInstallmentsMonth)}</strong>
                      <span className="shortcut-hint">
                        Abrir cartão <ChevronRight size={14} />
                      </span>
                    </div>
                  </button>

                  <Stat
                    title="Carteira de investimentos"
                    value={money(investmentTotal)}
                    icon={<TrendingUp />}
                  />
                  <Stat
                    title="Contas a pagar (pendentes)"
                    value={money(pendingBillsTotal)}
                    icon={<CalendarDays />}
                  />
                </div>

                <div className="two-col">
                  <section className="panel">
                    <h2>Gastos por categoria</h2>
                    {categoryChart.length ? (
                      <div className="chart">
                        <ResponsiveContainer width="100%" height={280}>
                          <PieChart>
                            <Pie
                              data={categoryChart}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={65}
                              outerRadius={100}
                              paddingAngle={3}
                            >
                              {categoryChart.map((_, index) => (
                                <Cell
                                  key={index}
                                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v: any) => money(Number(v))} />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <Empty>Nenhum gasto neste mês.</Empty>
                    )}
                  </section>

                  <section className="panel">
                    <h2>Resumo do mês</h2>
                    <div className="summary-line">
                      <span>Recebimentos no mês</span>
                      <b className="pos">+{money(incomes)}</b>
                    </div>
                    <div className="summary-line">
                      <span>Gastos pessoais</span>
                      <b>{money(expenses)}</b>
                    </div>
                    <div className="summary-line">
                      <span>Parcelas do cartão</span>
                      <b>{money(cardInstallmentsMonth)}</b>
                    </div>
                    <div className="summary-line">
                      <span>Contas a pagar (pendentes)</span>
                      <b>{money(pendingBillsTotal)}</b>
                    </div>
                  </section>
                </div>

                <section className="panel">
                  <h2>Últimas movimentações</h2>
                  <TransactionsRows
                    items={monthTransactions.slice(0, 6)}
                    remove={remove}
                  />
                </section>
              </>
            )}

            {/* ================= MENU GASTOS ================= */}
            {section === "transactions" && (
              <>
                <section className="santander-hero-card expense-theme">
                  <div className="sh-top-bar">
                    <span className="sh-account-pill">Resumo ({month})</span>
                    <div className="sh-top-icons">
                      <button
                        type="button"
                        className="sh-ghost-icon"
                        onClick={() => setHideBalance(!hideBalance)}
                        title={hideBalance ? "Mostrar valor" : "Ocultar valor"}
                      >
                        {hideBalance ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div className="sh-center-block">
                    <span className="sh-label">Total gasto no mês</span>
                    <strong className="sh-main-balance">
                      {hideBalance ? "R$ ••••••" : money(expenses)}
                    </strong>
                    <span className="sh-subline">
                      {monthExpensesList.length} lançamento(s) registrado(s)
                    </span>
                  </div>

                  <div className="sh-circle-actions two-actions">
                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => {
                        setForm({});
                        setQuickType("expense");
                        setQuickModalOpen(true);
                      }}
                    >
                      <span className="sh-circle">
                        <Plus size={22} />
                      </span>
                      <small>Novo gasto</small>
                    </button>

                    <button
                      type="button"
                      className="sh-circle-item"
                      onClick={() => setSection("categories")}
                    >
                      <span className="sh-circle">
                        <Tags size={20} />
                      </span>
                      <small>Categorias</small>
                    </button>
                  </div>
                </section>

                <section className="panel">
                  <h2>Gastos registrados ({month})</h2>
                  <TransactionsRows
                    items={monthExpensesList}
                    remove={remove}
                  />
                </section>
              </>
            )}

            {/* ================= CONTAS A PAGAR ================= */}
            {section === "bills" && (
              <>
                <div className="section-action-bar">
                  <Stat
                    title="Total pendente a pagar"
                    value={money(pendingBillsTotal)}
                    icon={<CalendarDays />}
                  />
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setForm({ dueDate: today(), status: "pendente" });
                      setBillModalOpen(true);
                    }}
                  >
                    <Plus size={18} /> Nova conta / boleto
                  </button>
                </div>

                <section className="panel">
                  <h2>Contas a pagar</h2>
                  <Rows
                    items={data.bills}
                    remove={remove}
                    collection="bills"
                    fields={["dueDate", "description", "payer", "status", "amount"]}
                  />
                </section>
              </>
            )}

            {/* ================= INVESTIMENTOS ================= */}
            {section === "investments" && (
              <>
                <div className="stats two-stats">
                  <Stat
                    title="Valor atual da carteira"
                    value={money(investmentTotal)}
                    icon={<TrendingUp />}
                  />
                  <Stat
                    title="Variação estimada no mês"
                    value={`${variation >= 0 ? "+" : ""}${money(variation)}`}
                    icon={<TrendingUp />}
                  />
                </div>

                <div className="invest-actions-row">
                  <button
                    type="button"
                    className="primary"
                    disabled={data.investments.length === 0}
                    onClick={() => openInvestmentMovementModal()}
                  >
                    <ArrowUpDown size={18} /> Registrar aporte ou variação
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setForm({ type: "Renda fixa" });
                      setInvestModal("new");
                    }}
                  >
                    <Plus size={18} /> Novo investimento
                  </button>
                </div>

                <section className="panel">
                  <h2>Carteira por tipo</h2>
                  {data.investments.length ? (
                    <div className="chart">
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie
                            data={investmentsByTypeChart}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={60}
                            outerRadius={100}
                          >
                            {data.investments.map((_, index) => (
                              <Cell
                                key={index}
                                fill={CHART_COLORS[index % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: any) => money(Number(v))} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <Empty>Nenhum investimento cadastrado.</Empty>
                  )}

                  {data.investments.length > 0 && (
                    <div className="table-wrap" style={{ marginTop: 12 }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Nome / Tipo</th>
                            <th>Instituição</th>
                            <th>Saldo atual</th>
                            <th>Última alteração</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {data.investments.map((inv) => {
                            const delta = Number(inv.lastChangeAmount || 0);
                            const changeLabel =
                              inv.lastChangeType === "aporte"
                                ? "Aporte"
                                : inv.lastChangeType === "valorizacao"
                                ? "Valorização"
                                : inv.lastChangeType === "queda"
                                ? "Queda"
                                : "";

                            return (
                              <tr key={inv.id}>
                                <td>
                                  <b>{inv.name}</b>
                                  <div className="muted" style={{ fontSize: 11 }}>
                                    {inv.type}
                                  </div>
                                </td>
                                <td>{inv.institution || "—"}</td>
                                <td>
                                  <b>{money(Number(inv.currentValue || 0))}</b>
                                </td>
                                <td>
                                  {delta !== 0 ? (
                                    <span className={delta > 0 ? "pos" : "neg"}>
                                      {delta > 0 ? "+" : ""}
                                      {money(delta)}{" "}
                                      {changeLabel ? `(${changeLabel})` : ""}
                                    </span>
                                  ) : (
                                    <span className="muted">—</span>
                                  )}
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <button
                                    type="button"
                                    className="icon-button"
                                    style={{ color: "#8b7cff" }}
                                    title="Registrar aporte, valorização ou queda"
                                    onClick={() =>
                                      openInvestmentMovementModal(inv.id)
                                    }
                                  >
                                    <ArrowUpDown size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-button"
                                    title="Excluir investimento"
                                    onClick={() => remove("investments", inv.id)}
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="panel">
                  <h2>Base mensal de comparação</h2>
                  <button
                    className="secondary"
                    onClick={async () => {
                      try {
                        await save("investmentSnapshots", {
                          month,
                          startingValue: investmentTotal,
                          recordedAt: today(),
                        });
                      } catch {
                        setError("Não foi possível registrar a base.");
                      }
                    }}
                  >
                    Registrar saldo-base de {month}
                  </button>

                  {snap && (
                    <p className="small">
                      Saldo-base: <b>{money(snap.startingValue)}</b> · Registrado
                      em {snap.recordedAt}
                    </p>
                  )}
                </section>
              </>
            )}

            {/* ================= CARTÕES ================= */}
            {section === "cards" && (
              <div className="credit-screen">
                {data.cards.length > 1 && (
                  <div className="card-switcher">
                    {data.cards.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={activeCard?.id === c.id ? "active" : ""}
                        onClick={() => setSelectedCardId(c.id)}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="visual-credit-card">
                  <div className="vcc-top">
                    <div>
                      <span className="vcc-label">CRÉDITO DISPONÍVEL</span>
                      <strong className="vcc-amount">
                        {activeCard
                          ? activeCardLimit > 0
                            ? money(activeCardAvailable)
                            : "Sem limite definido"
                          : "Nenhum cartão"}
                      </strong>
                      {activeCard && activeCardLimit > 0 && (
                        <small className="vcc-sublimit">
                          Limite: {money(activeCardLimit)} · Fatura ({month}):{" "}
                          <b>
                            {money(
                              cardMonthTotal(
                                activeCardPurchases,
                                month,
                                data.cards
                              )
                            )}
                          </b>
                        </small>
                      )}
                      {activeCardCycle && (
                        <small className="vcc-cycle-period">
                          Período: {activeCardCycle.periodLabel}
                        </small>
                      )}
                    </div>
                    <div className="vcc-top-right">
                      {activeCard && (
                        <span className="vcc-card-name">{activeCard.name}</span>
                      )}
                      {activeCardCycle && (
                        <span
                          className={`vcc-status-badge ${activeCardCycle.statusClass}`}
                        >
                          {activeCardCycle.statusText}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="vcc-chip" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                  <div className="vcc-bottom">
                    <div className="vcc-number">
                      <span>••••</span>
                      <span>••••</span>
                      <span>••••</span>
                      <b>{activeCard?.lastDigits || "4829"}</b>
                    </div>

                    <div className="vcc-dates">
                      {activeCard && (
                        <span>
                          Fecha dia {activeCard.closingDay} · Vence dia{" "}
                          {activeCard.dueDay}
                        </span>
                      )}
                    </div>

                    <div className="vcc-mastercard" aria-hidden="true">
                      <i className="mc-red" />
                      <i className="mc-orange" />
                    </div>
                  </div>
                </div>

                <div className="vcc-actions-grid">
                  <button
                    type="button"
                    className="vcc-action-item"
                    onClick={() => openPurchaseModal()}
                  >
                    <span className="vcc-circle-btn pink">
                      <Plus size={22} />
                    </span>
                    <small>Add Compra</small>
                  </button>

                  <button
                    type="button"
                    className="vcc-action-item"
                    onClick={() => {
                      setForm({});
                      setCardModal("newCard");
                    }}
                  >
                    <span className="vcc-circle-btn blue">
                      <CreditCard size={20} />
                    </span>
                    <small>Novo Cartão</small>
                  </button>

                  <button
                    type="button"
                    className="vcc-action-item"
                    onClick={() => setCardModal("manageCards")}
                  >
                    <span className="vcc-circle-btn green">
                      <MoreHorizontal size={22} />
                    </span>
                    <small>Meus Cartões</small>
                  </button>

                  <button
                    type="button"
                    className="vcc-action-item"
                    disabled={!activeCard}
                    onClick={() => {
                      if (activeCard) remove("cards", activeCard.id);
                    }}
                  >
                    <span className="vcc-circle-btn muted">
                      <Trash2 size={20} />
                    </span>
                    <small>Excluir</small>
                  </button>
                </div>

                <section className="vcc-transactions-section">
                  <div className="vcc-section-head">
                    <div>
                      <h2>
                        Fatura{" "}
                        {activeCardCycle
                          ? `(vence ${activeCardCycle.dueLabel})`
                          : month}
                      </h2>
                      {activeCardCycle && (
                        <small className="muted" style={{ fontSize: 12 }}>
                          Compras entre {activeCardCycle.periodLabel}
                        </small>
                      )}
                    </div>
                    <span>
                      Total:{" "}
                      <b>
                        {money(
                          monthlyCardCharges.reduce(
                            (s, i) => s + i.monthlyCharge,
                            0
                          )
                        )}
                      </b>
                    </span>
                  </div>

                  {monthlyCardCharges.length === 0 ? (
                    <div className="panel">
                      <Empty>
                        Nenhuma parcela ou assinatura cobrada neste período.
                      </Empty>
                    </div>
                  ) : (
                    <div className="vcc-tx-list">
                      {monthlyCardCharges.map((item) => (
                        <div key={item.id} className="vcc-tx-card">
                          <div className="vcc-tx-left">
                            <div className="vcc-service-icon">
                              {item.serviceIcon ? (
                                <img
                                  src={item.serviceIcon}
                                  alt={item.description}
                                />
                              ) : (
                                <ShoppingBag size={20} />
                              )}
                            </div>

                            <div className="vcc-tx-info">
                              <strong>{item.description}</strong>
                              <span>
                                {item.installmentLabel} • {item.purchaseDate}
                              </span>
                            </div>
                          </div>

                          <div className="vcc-tx-right">
                            <strong className="vcc-tx-price">
                              -{money(item.monthlyCharge)}
                            </strong>
                            <button
                              type="button"
                              className="icon-button"
                              style={{ color: "#94a3b8" }}
                              title="Editar compra"
                              onClick={() => openPurchaseModal(item)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-button"
                              title="Excluir compra"
                              onClick={() => remove("cardPurchases", item.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ================= CATEGORIAS ================= */}
            {section === "categories" && (
              <>
                <div className="section-action-bar">
                  <Stat
                    title="Categorias cadastradas"
                    value={String(data.categories.length)}
                    icon={<Tags />}
                  />
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setForm({ kind: "gasto" });
                      setCategoryModalOpen(true);
                    }}
                  >
                    <Plus size={18} /> Nova categoria
                  </button>
                </div>

                <section className="panel">
                  <h2>Suas categorias</h2>
                  <Rows
                    items={data.categories}
                    remove={remove}
                    collection="categories"
                    fields={["name", "kind"]}
                  />
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* ================= MENU INFERIOR MOBILE (5 ITENS COM + CENTRAL) ================= */}
      <nav className="mobile-bottom-nav" aria-label="Navegação principal">
        <button
          className={section === "overview" ? "active" : ""}
          onClick={() => setSection("overview")}
        >
          <Home size={20} />
          <span>Home</span>
        </button>

        <button
          className={section === "transactions" ? "active" : ""}
          onClick={() => setSection("transactions")}
        >
          <Receipt size={20} />
          <span>Gastos</span>
        </button>

        <div className="fab-wrapper">
          <button
            type="button"
            className="fab-add-btn"
            aria-label="Adicionar gasto ou recebimento"
            onClick={() => {
              setForm({});
              setQuickType("expense");
              setQuickModalOpen(true);
            }}
          >
            <Plus size={28} strokeWidth={2.5} />
          </button>
        </div>

        <button
          className={section === "investments" ? "active" : ""}
          onClick={() => setSection("investments")}
        >
          <TrendingUp size={20} />
          <span>Investir</span>
        </button>

        <button
          className={section === "bills" ? "active" : ""}
          onClick={() => setSection("bills")}
        >
          <CalendarDays size={20} />
          <span>Contas</span>
        </button>
      </nav>

      {/* ================= MODAL 1: NOVO LANÇAMENTO (+ GASTOS OU RECEBIMENTOS) ================= */}
      {quickModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setQuickModalOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Novo lançamento</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setQuickModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="tabs modal-tabs">
              <button
                type="button"
                className={quickType === "expense" ? "active expense-tab" : ""}
                onClick={() => setQuickType("expense")}
              >
                - Gasto
              </button>
              <button
                type="button"
                className={quickType === "income" ? "active income-tab" : ""}
                onClick={() => setQuickType("income")}
              >
                + Recebimento
              </button>
            </div>

            <form className="stack" onSubmit={handleQuickSubmit}>
              {renderInput(
                "description",
                quickType === "expense"
                  ? "Com o que você gastou?"
                  : "Origem do recebimento",
                "text",
                quickType === "expense"
                  ? "Ex: Mercado, Uber..."
                  : "Ex: Salário, Pix..."
              )}

              {renderInput("amount", "Valor (R$)", "number", "0,00")}
              {renderInput("date", "Data", "date")}

              {quickType === "expense" &&
                renderSelect(
                  "category",
                  "Categoria",
                  data.categories
                    .map((item) => item.name)
                    .concat(data.categories.length ? [] : ["Outros"])
                )}

              {renderSelect("paymentMethod", "Meio", [
                "Pix",
                "Débito",
                "Dinheiro",
                "Transferência",
                "Outro",
              ])}

              <button
                type="submit"
                className={`primary ${
                  quickType === "income" ? "btn-income" : ""
                }`}
              >
                <Plus size={18} />
                {quickType === "expense"
                  ? "Adicionar gasto"
                  : "Adicionar recebimento"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: AJUSTAR SALDO DA CONTA ================= */}
      {balanceModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setBalanceModalOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ajustar saldo em conta</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setBalanceModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="stack" onSubmit={handleSaveInitialBalance}>
              <label>
                Saldo atual disponível (R$)
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0,00"
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(e.target.value)}
                />
              </label>

              <button type="submit" className="primary">
                Salvar novo saldo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: MOVIMENTAÇÃO DE INVESTIMENTO ================= */}
      {investModal === "movement" && (
        <div className="modal-backdrop" onClick={() => setInvestModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Atualizar valor do investimento</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setInvestModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="three-tabs">
              <button
                type="button"
                className={movementType === "aporte" ? "active income-tab" : ""}
                onClick={() => setMovementType("aporte")}
              >
                + Aporte
              </button>
              <button
                type="button"
                className={
                  movementType === "valorizacao" ? "active income-tab" : ""
                }
                onClick={() => setMovementType("valorizacao")}
              >
                ↗ Valorização
              </button>
              <button
                type="button"
                className={movementType === "queda" ? "active expense-tab" : ""}
                onClick={() => setMovementType("queda")}
              >
                ↘ Queda
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!selectedInvestmentForMovement) return;
                try {
                  await update(
                    "investments",
                    selectedInvestmentForMovement.id,
                    {
                      name: selectedInvestmentForMovement.name,
                      type: selectedInvestmentForMovement.type,
                      institution:
                        selectedInvestmentForMovement.institution || "",
                      currentValue: previewInvestmentBalance,
                      lastChangeType: movementType,
                      lastChangeAmount: signedDelta,
                      lastChangeDate: form.movementDate || today(),
                    }
                  );
                  setInvestModal(null);
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Erro ao atualizar investimento."
                  );
                }
              }}
            >
              <label>
                Investimento
                <select
                  value={
                    form.investmentId ||
                    selectedInvestmentForMovement?.id ||
                    ""
                  }
                  onChange={(e) => setField("investmentId", e.target.value)}
                >
                  {data.investments.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.name} ({inv.institution || inv.type}) —{" "}
                      {money(Number(inv.currentValue || 0))}
                    </option>
                  ))}
                </select>
              </label>

              {renderInput(
                "deltaAmount",
                movementType === "aporte"
                  ? "Quanto você aportou? (R$)"
                  : movementType === "valorizacao"
                  ? "Quanto valorizou? (R$)"
                  : "Quanto caiu? (R$)",
                "number",
                "0,00"
              )}

              {renderInput("movementDate", "Data", "date")}

              <div className="preview-balance-box">
                <div>
                  <small>Saldo atual</small>
                  <span>{money(baseInvestmentBalance)}</span>
                </div>
                <div>
                  <small>Novo saldo</small>
                  <strong className={movementType === "queda" ? "neg" : "pos"}>
                    {money(previewInvestmentBalance)}
                  </strong>
                </div>
              </div>

              <button
                type="submit"
                className={`primary ${
                  movementType !== "queda" ? "btn-income" : ""
                }`}
              >
                {movementType === "aporte" ? (
                  <>
                    <Plus size={18} /> Confirmar aporte
                  </>
                ) : movementType === "valorizacao" ? (
                  <>
                    <TrendingUp size={18} /> Confirmar valorização
                  </>
                ) : (
                  <>
                    <TrendingDown size={18} /> Confirmar queda
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: NOVO INVESTIMENTO ================= */}
      {investModal === "new" && (
        <div className="modal-backdrop" onClick={() => setInvestModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Novo investimento</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setInvestModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await save("investments", {
                    name: form.name,
                    type: form.type || "Renda fixa",
                    currentValue: Number(form.currentValue),
                    institution: form.institution || "",
                  });
                  setInvestModal(null);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Erro ao salvar."
                  );
                }
              }}
            >
              {renderInput(
                "name",
                "Nome do investimento",
                "text",
                "Ex: CDB Santander, Tesouro Selic..."
              )}
              {renderInput("currentValue", "Saldo inicial (R$)", "number", "0,00")}
              {renderSelect("type", "Tipo", [
                "Renda fixa",
                "Ações",
                "FIIs",
                "ETF",
                "Criptomoedas",
                "Fundos",
                "Previdência",
                "Outro",
              ])}
              {renderInput(
                "institution",
                "Instituição / corretora",
                "text",
                "Ex: Santander"
              )}

              <button type="submit" className="primary">
                <Plus size={18} /> Salvar investimento
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: NOVA CONTA A PAGAR ================= */}
      {billModalOpen && (
        <div className="modal-backdrop" onClick={() => setBillModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nova conta a pagar / boleto</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setBillModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await save("bills", {
                    description: form.description,
                    amount: Number(form.amount),
                    dueDate: form.dueDate || today(),
                    status: form.status || "pendente",
                    payer: form.payer || "",
                    notes: form.notes || "",
                  });
                  setBillModalOpen(false);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Erro ao salvar."
                  );
                }
              }}
            >
              {renderInput("description", "Descrição", "text", "Ex: Luz, Internet...")}
              {renderInput("amount", "Valor (R$)", "number", "0,00")}
              {renderInput("dueDate", "Vencimento", "date")}
              {renderInput(
                "payer",
                "Beneficiário (opcional)",
                "text",
                "",
                false
              )}
              {renderSelect("status", "Situação", ["pendente", "pago"])}

              <button type="submit" className="primary">
                <Plus size={18} /> Adicionar conta
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 6: NOVA CATEGORIA ================= */}
      {categoryModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setCategoryModalOpen(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nova categoria</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCategoryModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await save("categories", {
                    name: form.name.trim(),
                    kind: form.kind || "gasto",
                  });
                  setCategoryModalOpen(false);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Erro ao salvar."
                  );
                }
              }}
            >
              {renderInput("name", "Nome da categoria", "text", "Ex: Alimentação")}
              {renderSelect("kind", "Aplicação", ["gasto", "investimento"])}

              <button type="submit" className="primary">
                <Plus size={18} /> Criar categoria
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 7: COMPRA OU ASSINATURA NO CARTÃO ================= */}
      {cardModal === "purchase" && (
        <div className="modal-backdrop" onClick={() => setCardModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {editingPurchaseId ? "Editar cobrança" : "Nova compra no cartão"}
              </h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCardModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="tabs modal-tabs">
              <button
                type="button"
                className={purchaseMode === "installment" ? "active" : ""}
                onClick={() => setPurchaseMode("installment")}
              >
                Compra / Parcelado
              </button>
              <button
                type="button"
                className={purchaseMode === "subscription" ? "active" : ""}
                onClick={() => setPurchaseMode("subscription")}
              >
                Assinatura mensal
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const isSubscription = purchaseMode === "subscription";
                const payload = {
                  cardId: form.cardId || activeCard?.id || data.cards[0]?.id,
                  description: form.description,
                  amount: Number(form.amount),
                  purchaseDate: form.purchaseDate || today(),
                  installments: isSubscription
                    ? 1
                    : Math.max(1, Number(form.installments || 1)),
                  recurrence: isSubscription
                    ? form.recurrenceEnd
                      ? "mensal por período determinado"
                      : "mensal por tempo indeterminado"
                    : "única",
                  recurrenceEnd: isSubscription
                    ? form.recurrenceEnd || null
                    : null,
                  serviceIcon: serviceIconPreview || null,
                };

                try {
                  if (editingPurchaseId) {
                    await update("cardPurchases", editingPurchaseId, payload);
                  } else {
                    await save("cardPurchases", payload);
                  }
                  setEditingPurchaseId(null);
                  setCardModal(null);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Erro ao salvar."
                  );
                }
              }}
            >
              {data.cards.length > 0 && (
                <label>
                  Cartão
                  <select
                    value={form.cardId || activeCard?.id || ""}
                    onChange={(e) => setField("cardId", e.target.value)}
                  >
                    {data.cards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="icon-upload-box">
                <div className="icon-upload-preview">
                  {serviceIconPreview ? (
                    <img src={serviceIconPreview} alt="Prévia" />
                  ) : (
                    <ShoppingBag size={22} />
                  )}
                </div>
                <label className="icon-upload-label">
                  <span>
                    <Upload size={14} /> Anexar ícone do serviço (opcional)
                  </span>
                  <small>Ex: Logo Youtube Premium, Apple, Spotify...</small>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIconUpload}
                  />
                </label>
              </div>

              {renderInput(
                "description",
                "Serviço ou loja",
                "text",
                purchaseMode === "subscription"
                  ? "Ex: YouTube Premium, Spotify..."
                  : "Ex: Mercado Livre, Apple Store..."
              )}

              {purchaseMode === "installment" ? (
                <>
                  {renderInput(
                    "amount",
                    "Valor total da compra (R$)",
                    "number",
                    "0,00"
                  )}
                  <div className="two-inputs-row">
                    {renderInput("purchaseDate", "Data da compra", "date")}
                    {renderInput(
                      "installments",
                      "Número de parcelas",
                      "number",
                      "1"
                    )}
                  </div>
                </>
              ) : (
                <>
                  {renderInput("amount", "Valor mensal (R$)", "number", "16,90")}
                  <div className="two-inputs-row">
                    {renderInput("purchaseDate", "Início da assinatura", "date")}
                    {renderInput(
                      "recurrenceEnd",
                      "Mês final (opcional)",
                      "month",
                      "",
                      false
                    )}
                  </div>
                </>
              )}

              <button type="submit" className="primary">
                <Plus size={18} />
                {editingPurchaseId
                  ? "Salvar alterações"
                  : purchaseMode === "subscription"
                  ? "Salvar assinatura"
                  : "Registrar compra"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 8: NOVO CARTÃO ================= */}
      {cardModal === "newCard" && (
        <div className="modal-backdrop" onClick={() => setCardModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cadastrar novo cartão</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCardModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await save("cards", {
                    name: form.name,
                    lastDigits: form.lastDigits || "4829",
                    closingDay: Number(form.closingDay),
                    dueDay: Number(form.dueDay),
                    limit: form.limit ? Number(form.limit) : null,
                  });
                  setCardModal(null);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Erro ao salvar."
                  );
                }
              }}
            >
              {renderInput(
                "name",
                "Nome do cartão",
                "text",
                "Ex: Santander FREE..."
              )}
              <div className="two-inputs-row">
                {renderInput("lastDigits", "Últimos 4 dígitos", "text", "4829")}
                {renderInput("limit", "Limite total (R$)", "number", "3640")}
              </div>
              <div className="two-inputs-row">
                {renderInput("closingDay", "Dia fechamento", "number", "5")}
                {renderInput("dueDay", "Dia vencimento", "number", "10")}
              </div>

              <button type="submit" className="primary">
                <Plus size={18} /> Salvar cartão
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 9: MEUS CARTÕES ================= */}
      {cardModal === "manageCards" && (
        <div className="modal-backdrop" onClick={() => setCardModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cartões cadastrados</h3>
              <button
                type="button"
                className="icon-button"
                onClick={() => setCardModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <Rows
              items={data.cards}
              remove={remove}
              collection="cards"
              fields={["name", "closingDay", "dueDay", "limit"]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* --- COMPONENTES AUXILIARES --- */

function Stat({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat">
      <span className="stat-icon">{icon}</span>
      <div>
        <p>{title}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}

function TransactionsRows({
  items,
  remove,
}: {
  items: Item[];
  remove: (collection: string, id: string) => void;
}) {
  if (!items.length) {
    return <Empty>Nenhuma movimentação encontrada.</Empty>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Descrição</th>
            <th>Categoria</th>
            <th>Valor</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const isIncome = item.kind === "income";
            return (
              <tr key={item.id}>
                <td>{item.date}</td>
                <td>{item.description}</td>
                <td>{item.category}</td>
                <td className={isIncome ? "pos" : "neg"}>
                  {isIncome ? "+" : "-"}
                  {money(Number(item.amount || 0))}
                </td>
                <td>
                  <button
                    className="icon-button"
                    title="Excluir"
                    onClick={() => remove("transactions", item.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Rows({
  items,
  remove,
  collection,
  fields,
}: {
  items: Item[];
  remove: (collection: string, id: string) => void;
  collection: string;
  fields: string[];
}) {
  if (!items.length) {
    return <Empty>Nenhum registro encontrado.</Empty>;
  }

  const isCurrencyField = (field: string) =>
    field.toLowerCase().includes("amount") ||
    field === "currentValue" ||
    field === "limit";

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {fields.map((field) => (
              <th key={field}>{FIELD_LABELS[field] || field}</th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              {fields.map((field) => (
                <td key={field}>
                  {isCurrencyField(field)
                    ? money(Number(item[field] || 0))
                    : String(item[field] ?? "—")}
                </td>
              ))}
              <td>
                <button
                  className="icon-button"
                  title="Excluir"
                  onClick={() => remove(collection, item.id)}
                >
                  <Trash2 size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* --- FUNÇÕES DE CÁLCULO DE CARTÃO --- */

function getBillingShift(item: Item, cards: Item[]): number {
  if (!item.purchaseDate) return 0;
  const card =
    cards.find((c) => c.id === item.cardId) ||
    (cards.length === 1 ? cards[0] : undefined);
  const closingDay = Number(card?.closingDay || 0);
  if (!closingDay) return 0;

  const dueDay = Number(card?.dueDay || 0);
  const purchaseDay = Number(item.purchaseDate.slice(8, 10));

  // Se comprou antes do dia de fechamento, fecha no próprio mês (0); a partir do dia de fechamento, vai para o próximo ciclo (1)
  const closingOffset = purchaseDay >= closingDay ? 1 : 0;

  // Se o dia de vencimento é menor ou igual ao fechamento (ex: fecha 25, vence 05), o pagamento cai no mês seguinte ao fechamento
  const dueOffset = dueDay > 0 && dueDay <= closingDay ? 1 : 0;

  return closingOffset + dueOffset;
}

function getMonthlyCardItems(items: Item[], month: string, cards: Item[] = []) {
  return items
    .map((item) => {
      const effectiveDiff =
        getMonthDiff(item.purchaseDate, month) - getBillingShift(item, cards);
      const installments = Math.max(1, Number(item.installments || 1));

      const isRecurringType =
        item.recurrence === "mensal por tempo indeterminado" ||
        item.recurrence === "mensal por período determinado";

      const isRecurringActive =
        isRecurringType &&
        (item.recurrence !== "mensal por período determinado" ||
          !item.recurrenceEnd ||
          month <= item.recurrenceEnd);

      if (
        effectiveDiff < 0 ||
        (!isRecurringActive && effectiveDiff >= installments)
      ) {
        return null;
      }

      const monthlyCharge = isRecurringActive
        ? Number(item.amount || 0)
        : Number(item.amount || 0) / installments;

      const currentInstallment = Math.min(installments, effectiveDiff + 1);

      const installmentLabel = isRecurringActive
        ? "Assinatura mensal"
        : installments > 1
        ? `${currentInstallment} de ${installments} parcelas`
        : "À vista";

      return {
        ...item,
        monthlyCharge,
        installmentLabel,
      };
    })
    .filter(Boolean) as (Item & {
    monthlyCharge: number;
    installmentLabel: string;
  })[];
}

function getCardUsedLimit(items: Item[], month: string, cards: Item[] = []) {
  return items.reduce((sum, item) => {
    const effectiveDiff =
      getMonthDiff(item.purchaseDate, month) - getBillingShift(item, cards);
    const installments = Math.max(1, Number(item.installments || 1));

    const isRecurringType =
      item.recurrence === "mensal por tempo indeterminado" ||
      item.recurrence === "mensal por período determinado";

    if (isRecurringType) {
      const isActive =
        item.recurrence !== "mensal por período determinado" ||
        !item.recurrenceEnd ||
        month <= item.recurrenceEnd;
      return effectiveDiff >= 0 && isActive
        ? sum + Number(item.amount || 0)
        : sum;
    }

    if (effectiveDiff < 0) return sum + Number(item.amount || 0);
    if (effectiveDiff >= installments) return sum;

    const remainingInstallments = installments - effectiveDiff;
    const installmentValue = Number(item.amount || 0) / installments;
    return sum + remainingInstallments * installmentValue;
  }, 0);
}

function cardMonthTotal(items: Item[], month: string, cards: Item[] = []) {
  return getMonthlyCardItems(items, month, cards).reduce(
    (sum, item) => sum + item.monthlyCharge,
    0
  );
}