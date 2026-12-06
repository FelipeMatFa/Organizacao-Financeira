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

// Calcula a diferença exata em meses (ex: 2026-09 até 2026-12 = 3 meses)
function getMonthDiff(purchaseDate: string, targetMonth: string): number {
  if (!purchaseDate || !targetMonth) return 0;
  const [pYear, pMonth] = purchaseDate.slice(0, 7).split("-").map(Number);
  const [tYear, tMonth] = targetMonth.slice(0, 7).split("-").map(Number);
  if (!pYear || !pMonth || !tYear || !tMonth) return 0;
  return (tYear - pYear) * 12 + (tMonth - pMonth);
}

// Redimensiona a imagem anexada do ícone do serviço para ficar leve no banco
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

  // Estados da Home e Modal Rápido
  const [hideBalance, setHideBalance] = useState(false);
  const [editingBalance, setEditingBalance] = useState(false);
  const [balanceInput, setBalanceInput] = useState("");
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [quickType, setQuickType] = useState<"expense" | "income">("expense");

  // Estados específicos da Tela de Cartões
  const [selectedCardId, setSelectedCardId] = useState<string>("");
  const [cardModal, setCardModal] = useState<
    null | "purchase" | "newCard" | "manageCards"
  >(null);
  const [purchaseMode, setPurchaseMode] = useState<"installment" | "subscription">(
    "installment"
  );
  const [editingPurchaseId, setEditingPurchaseId] = useState<string | null>(null);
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
    if (data.cards.length > 0 && !data.cards.some((c) => c.id === selectedCardId)) {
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

  const activeCardPurchases = activeCard
    ? data.cardPurchases.filter((p) => p.cardId === activeCard.id)
    : data.cardPurchases;

  const monthlyCardCharges = getMonthlyCardItems(
    data.cards.length > 0 ? activeCardPurchases : data.cardPurchases,
    month
  );

  const cardInstallmentsMonth = cardMonthTotal(data.cardPurchases, month);

  const activeCardLimit = Number(activeCard?.limit || 0);
  const activeCardUsed = activeCard
    ? getCardUsedLimit(activeCardPurchases, month)
    : 0;
  const activeCardAvailable = Math.max(0, activeCardLimit - activeCardUsed);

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

  const handleSubmit = async (
    e: React.FormEvent,
    collection: string,
    fields: Record<string, any>
  ) => {
    e.preventDefault();
    try {
      await save(collection, fields);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar.");
    }
  };

  const handleSaveInitialBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const desiredBalance = Number(balanceInput.replace(",", "."));
      const calculatedInitial =
        desiredBalance - totalAllIncome + totalAllExpenses;

      await save("accountSettings", { initialBalance: calculatedInitial });
      setEditingBalance(false);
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

  // Abre modal para criar ou editar compra/assinatura no cartão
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
            {/* ================= HOME (VISÃO GERAL) ================= */}
            {section === "overview" && (
              <>
                <section className="bank-card">
                  <div className="bank-card-header">
                    <div>
                      <span className="bank-label">Saldo em conta</span>
                      <div className="bank-balance-row">
                        <strong className="bank-balance">
                          {hideBalance ? "R$ ••••••" : money(currentBankBalance)}
                        </strong>
                        <button
                          type="button"
                          className="bank-icon-btn"
                          onClick={() => setHideBalance(!hideBalance)}
                          title={hideBalance ? "Mostrar saldo" : "Ocultar saldo"}
                        >
                          {hideBalance ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                        <button
                          type="button"
                          className="bank-icon-btn"
                          onClick={() => {
                            setBalanceInput(String(currentBankBalance.toFixed(2)));
                            setEditingBalance(!editingBalance);
                          }}
                          title="Ajustar saldo atual"
                        >
                          <Pencil size={17} />
                        </button>
                      </div>
                    </div>

                    <div className="bank-quick-actions">
                      <button
                        type="button"
                        className="bank-pill-btn income"
                        onClick={() => {
                          setForm({});
                          setQuickType("income");
                          setQuickModalOpen(true);
                        }}
                      >
                        <ArrowDownLeft size={16} /> Receber
                      </button>
                      <button
                        type="button"
                        className="bank-pill-btn expense"
                        onClick={() => {
                          setForm({});
                          setQuickType("expense");
                          setQuickModalOpen(true);
                        }}
                      >
                        <ArrowUpRight size={16} /> Gastar
                      </button>
                    </div>
                  </div>

                  {editingBalance && (
                    <form
                      className="balance-edit-form"
                      onSubmit={handleSaveInitialBalance}
                    >
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Informe o saldo atual da conta"
                        value={balanceInput}
                        onChange={(e) => setBalanceInput(e.target.value)}
                      />
                      <button type="submit" className="primary">
                        Salvar saldo
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => setEditingBalance(false)}
                      >
                        Cancelar
                      </button>
                    </form>
                  )}

                  <div className="bank-card-footer">
                    <div>
                      <small>Entradas ({month})</small>
                      <span className="pos">+{money(incomes)}</span>
                    </div>
                    <div>
                      <small>Saídas ({month})</small>
                      <span className="neg">-{money(expenses)}</span>
                    </div>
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
                <section className="highlight-stat-banner">
                  <div className="highlight-stat-info">
                    <span className="highlight-eyebrow">
                      TOTAL NO MÊS ({month})
                    </span>
                    <h2>Gastos registrados</h2>
                    <strong className="highlight-value">{money(expenses)}</strong>
                  </div>
                  <div className="highlight-stat-icon">
                    <Receipt size={32} />
                  </div>
                </section>

                <section className="panel">
                  <h2>Registrar gasto</h2>
                  <form
                    className="form-grid"
                    onSubmit={(e) =>
                      handleSubmit(e, "transactions", {
                        kind: "expense",
                        date: form.date || today(),
                        description: form.description,
                        amount: Number(form.amount),
                        category: form.category || "Outros",
                        paymentMethod: form.paymentMethod || "Débito",
                        notes: form.notes || "",
                      })
                    }
                  >
                    {renderInput("description", "Descrição")}
                    {renderInput("amount", "Valor (R$)", "number", "0,00")}
                    {renderInput("date", "Data", "date")}
                    {renderSelect(
                      "category",
                      "Categoria",
                      data.categories
                        .map((item) => item.name)
                        .concat(data.categories.length ? [] : ["Outros"])
                    )}
                    {renderSelect("paymentMethod", "Forma de pagamento", [
                      "Débito",
                      "Pix",
                      "Dinheiro",
                      "Transferência",
                      "Outro",
                    ])}
                    <button className="primary">
                      <Plus size={16} /> Salvar gasto
                    </button>
                  </form>
                </section>

                <section className="panel">
                  <h2>Extrato de gastos e recebimentos ({month})</h2>
                  <TransactionsRows
                    items={monthTransactions}
                    remove={remove}
                  />
                </section>
              </>
            )}

            {/* ================= CONTAS A PAGAR ================= */}
            {section === "bills" && (
              <>
                <section className="panel">
                  <h2>Cadastrar conta a pagar / boleto</h2>
                  <p className="muted small">
                    Use para valores programados ou boletos que sairão da sua conta.
                  </p>
                  <form
                    className="form-grid"
                    onSubmit={(e) =>
                      handleSubmit(e, "bills", {
                        description: form.description,
                        amount: Number(form.amount),
                        dueDate: form.dueDate || today(),
                        status: form.status || "pendente",
                        payer: form.payer || "",
                        notes: form.notes || "",
                      })
                    }
                  >
                    {renderInput("description", "Descrição")}
                    {renderInput("amount", "Valor (R$)", "number")}
                    {renderInput("dueDate", "Vencimento", "date")}
                    {renderInput(
                      "payer",
                      "Beneficiário (opcional)",
                      "text",
                      "",
                      false
                    )}
                    {renderSelect("status", "Situação", ["pendente", "pago"])}
                    <button className="primary">
                      <Plus size={16} /> Adicionar conta
                    </button>
                  </form>
                </section>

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

                <section className="panel">
                  <h2>Atualizar investimento</h2>
                  <form
                    className="form-grid"
                    onSubmit={(e) =>
                      handleSubmit(e, "investments", {
                        name: form.name,
                        type: form.type || "Renda fixa",
                        currentValue: Number(form.currentValue),
                        institution: form.institution || "",
                      })
                    }
                  >
                    {renderInput("name", "Nome do investimento")}
                    {renderInput("currentValue", "Saldo atual (R$)", "number")}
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
                    {renderInput("institution", "Instituição/corretora")}
                    <button className="primary">
                      <Plus size={16} /> Salvar investimento
                    </button>
                  </form>
                </section>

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

                  <Rows
                    items={data.investments}
                    remove={remove}
                    collection="investments"
                    fields={["name", "type", "institution", "currentValue"]}
                  />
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

                {/* 1. CARTÃO VISUAL ROXO COM CRÉDITO DISPONÍVEL */}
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
                          Limite: {money(activeCardLimit)} · Fatura {month}:{" "}
                          {money(cardMonthTotal(activeCardPurchases, month))}
                        </small>
                      )}
                    </div>
                    {activeCard && (
                      <span className="vcc-card-name">{activeCard.name}</span>
                    )}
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

                {/* 2. 4 BOTÕES CIRCULARES DE AÇÃO */}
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

                {/* 3. LISTA DE COBRANÇAS NO MÊS COM PROGRESSO DE PARCELAS */}
                <section className="vcc-transactions-section">
                  <div className="vcc-section-head">
                    <h2>Cobranças em {month}</h2>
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
                        Nenhuma parcela ou assinatura cobrada neste mês.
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
                <section className="panel">
                  <h2>Nova categoria</h2>
                  <form
                    className="form-grid"
                    onSubmit={(e) =>
                      handleSubmit(e, "categories", {
                        name: form.name.trim(),
                        kind: form.kind || "gasto",
                      })
                    }
                  >
                    {renderInput("name", "Nome da categoria")}
                    {renderSelect("kind", "Aplicação", ["gasto", "investimento"])}
                    <button className="primary">
                      <Plus size={16} /> Criar categoria
                    </button>
                  </form>
                </section>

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

      {/* ================= MODAL RÁPIDO (+ GASTOS OU RECEBIMENTOS) ================= */}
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

      {/* ================= MODAL DE COMPRA OU ASSINATURA NO CARTÃO ================= */}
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

            {/* Seletor claro: Compra Parcelada vs Assinatura Mensal (sem parcelas) */}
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
                  {renderInput("amount", "Valor total da compra (R$)", "number", "0,00")}
                  <div className="two-inputs-row">
                    {renderInput("purchaseDate", "Data da compra", "date")}
                    {renderInput("installments", "Número de parcelas", "number", "1")}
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

      {/* ================= MODAL NOVO CARTÃO ================= */}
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
                await handleSubmit(e, "cards", {
                  name: form.name,
                  lastDigits: form.lastDigits || "4829",
                  closingDay: Number(form.closingDay),
                  dueDay: Number(form.dueDay),
                  limit: form.limit ? Number(form.limit) : null,
                });
                setCardModal(null);
              }}
            >
              {renderInput("name", "Nome do cartão", "text", "Ex: Santander FREE...")}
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

      {/* ================= MODAL MEUS CARTÕES ================= */}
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

function getMonthlyCardItems(items: Item[], month: string) {
  return items
    .map((item) => {
      const monthDiff = getMonthDiff(item.purchaseDate, month);
      const installments = Math.max(1, Number(item.installments || 1));

      const isRecurringType =
        item.recurrence === "mensal por tempo indeterminado" ||
        item.recurrence === "mensal por período determinado";

      const isRecurringActive =
        isRecurringType &&
        (item.recurrence !== "mensal por período determinado" ||
          !item.recurrenceEnd ||
          month <= item.recurrenceEnd);

      if (monthDiff < 0 || (!isRecurringActive && monthDiff >= installments)) {
        return null;
      }

      const monthlyCharge = isRecurringActive
        ? Number(item.amount || 0)
        : Number(item.amount || 0) / installments;

      // Quantas parcelas já passaram até o mês atual (ex: Setembro -> Dezembro = 3 de 10 parcelas)
      const paidInstallments = Math.min(installments, Math.max(0, monthDiff));

      const installmentLabel = isRecurringActive
        ? "Assinatura mensal"
        : installments > 1
        ? `${paidInstallments} de ${installments} parcelas`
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

function getCardUsedLimit(items: Item[], month: string) {
  return items.reduce((sum, item) => {
    const monthDiff = getMonthDiff(item.purchaseDate, month);
    const installments = Math.max(1, Number(item.installments || 1));

    const isRecurringType =
      item.recurrence === "mensal por tempo indeterminado" ||
      item.recurrence === "mensal por período determinado";

    if (isRecurringType) {
      const isActive =
        item.recurrence !== "mensal por período determinado" ||
        !item.recurrenceEnd ||
        month <= item.recurrenceEnd;
      return monthDiff >= 0 && isActive ? sum + Number(item.amount || 0) : sum;
    }

    // Compra futura ainda não começou a ser paga: compromete o valor total
    if (monthDiff < 0) return sum + Number(item.amount || 0);

    // Todas as parcelas já foram pagas: libera 100% do limite
    if (monthDiff >= installments) return sum;

    // Desconta as parcelas que já passaram (monthDiff) e compromete apenas as restantes
    const remainingInstallments = installments - monthDiff;
    const installmentValue = Number(item.amount || 0) / installments;
    return sum + remainingInstallments * installmentValue;
  }, 0);
}

function cardMonthTotal(items: Item[], month: string) {
  return getMonthlyCardItems(items, month).reduce(
    (sum, item) => sum + item.monthlyCharge,
    0
  );
}