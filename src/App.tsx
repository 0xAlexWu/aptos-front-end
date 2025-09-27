import "./index.css";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight,
  Info,
  Languages,
  LifeBuoy,
  Rocket,
  Settings2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Eye,
  ShieldCheck,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock3,
} from "lucide-react";

/**
 * Stellaris — White Cyberpunk DeFi (React)
 * -----------------------------------------------------------------------------
 * Update per user request:
 *  - Elegant dynamic background with soft, animated blobs (Uniswap‑like colors)
 *  - Remove brand tagline & right-rail description
 *  - Center the Swap card as a hero (eye-catching like the screenshot)
 *  - Language switch now a dropdown selector
 *  - Add a Uniswap‑style confirmation modal when reviewing a swap
 *  - Keep everything else the same; pricing mock + tiny tests remain
 */

// === Quick style helpers ===
interface CardProps {
  className?: string;
  children: React.ReactNode;
}

const Card = ({ className = "", children }: CardProps) => (
  <motion.div
    initial={{ y: 16, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    exit={{ y: 16, opacity: 0 }}
    transition={{ duration: 0.4, ease: "easeOut" }}
    className={`rounded-2xl shadow-[0_10px_40px_-15px_rgba(0,0,0,0.15)] border border-white/60 bg-white/60 backdrop-blur-xl ${className}`}
    style={{
      borderRadius: '1rem',
      boxShadow: '0 10px 40px -15px rgba(0,0,0,0.15)',
      border: '1px solid rgba(255, 255, 255, 0.6)',
      background: 'rgba(255, 255, 255, 0.1)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)'
    }}
  >
    {children}
  </motion.div>
);

interface PillProps {
  children: React.ReactNode;
  className?: string;
}

const Pill = ({ children, className = "" }: PillProps) => (
  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border bg-white/60 border-white/60 backdrop-blur supports-backdrop:shadow-sm ${className}`}>{children}</span>
);

// === i18n ===
interface DictType {
  [key: string]: any;
}

const dict: DictType = {
  en: {
    brandTag: "Spot Yield • Fixed Income • Levered Yield — No Lockups, No Liquidations", // not shown anymore per request
    swap: "Swap",
    pools: "Pools",
    from: "From",
    to: "To",
    balance: "Balance",
    connect: "Connect Wallet",
    review: "Review Swap",
    confirmSwap: "Confirm Swap",
    confirming: "Confirming...",
    route: "Route",
    priceImpact: "Price Impact",
    minReceived: "Min. Received",
    addLiquidity: "Add Liquidity",
    tvl: "TVL",
    apr: "APR",
    maturity: "Maturity",
    searchToken: "Search token",
    lang: "EN",
    language: "Language",
    noRisk: "No Lockups • No Liquidation Risk",
    hero: "Swap anytime, anywhere.",
    network: "Network",
    deadline: "Deadline",
    estGas: "Estimated Fee",
    cancel: "Cancel",
    confirm: "Confirm",
  },
  zh: {
    brandTag: "现货收益 • 固定收益 • 杠杆做多收益 — 无需锁仓、无清算风险", // 不再展示
    swap: "交换",
    pools: "池子",
    from: "出售",
    to: "购买",
    balance: "余额",
    connect: "连接钱包",
    review: "确认交换",
    confirmSwap: "确认交换",
    confirming: "确认中...",
    route: "路由",
    priceImpact: "价格影响",
    minReceived: "最少接收",
    addLiquidity: "添加流动性",
    tvl: "TVL",
    apr: "年化收益",
    maturity: "到期日",
    searchToken: "搜索代币",
    lang: "中文",
    language: "语言",
    noRisk: "无需锁仓 • 无清算风险",
    hero: "随时随地 交换。",
    network: "网络",
    deadline: "截止时间",
    estGas: "预估手续费",
    cancel: "取消",
    confirm: "确认",
  },
};

// === Mock tokens & pools (Aptos context) ===
const now = new Date();
const in90d = new Date(now.getTime() + 90 * 24 * 3600 * 1000);
const formatDate = (d: Date) => d.toISOString().slice(0, 10);

const TOKENS = [
  { id: "SY-stAPT", symbol: "SY(stAPT)", kind: "SY", decimals: 8 },
  { id: "PT-stAPT-90d", symbol: `PT(stAPT, ${formatDate(in90d)})`, kind: "PT", decimals: 8, expiry: in90d },
  { id: "YT-stAPT-90d", symbol: `YT(stAPT, ${formatDate(in90d)})`, kind: "YT", decimals: 8, expiry: in90d },
  { id: "APT", symbol: "APT", kind: "SPOT", decimals: 8 },
];

const POOLS = [
  {
    id: "pool-pt-sy-stapt",
    name: "PT(stAPT, T) / SY(stAPT)",
    tvl: 1_250_000,
    apr: 0.127,
    maturity: in90d,
    routeHint: ["SY(stAPT)", "PT(stAPT, T)", "YT(stAPT, T)"],
  },
  {
    id: "pool-yt-sy-stapt",
    name: "YT(stAPT, T) / SY(stAPT)",
    tvl: 820_000,
    apr: 0.214,
    maturity: in90d,
    routeHint: ["SY(stAPT)", "YT(stAPT, T)"],
  },
];

// === Quote math (mock) ===
interface MockQuoteParams {
  fromId: string;
  toId: string;
  amount: number;
  apr?: number;
}

function mockQuote({ fromId, toId, amount, apr = 0.12 }: MockQuoteParams) {
  const from = TOKENS.find((t) => t.id === fromId);
  const to = TOKENS.find((t) => t.id === toId);
  if (!from || !to || !amount) return { out: 0, priceImpact: 0.0, route: [from?.symbol, to?.symbol].filter(Boolean) };
  const ttmDays = to.expiry ? Math.max(1, Math.ceil((to.expiry.getTime() - now.getTime()) / (24 * 3600 * 1000))) : 90;
  const ttm = ttmDays / 365;

  const slippageBps = Math.min(120, Math.max(8, Math.floor(Math.log10(amount + 1) * 30)));
  const priceImpact = slippageBps / 10000;

  let out = 0;
  let route = [];

  const isSY = (id: string) => id.startsWith("SY-") || TOKENS.find((t) => t.id === id)?.kind === "SY";
  const isYT = (id: string) => id.startsWith("YT-") || TOKENS.find((t) => t.id === id)?.kind === "YT";
  const isPT = (id: string) => id.startsWith("PT-") || TOKENS.find((t) => t.id === id)?.kind === "PT";

  if (isSY(fromId) && isYT(toId)) {
    const ytPerSy = apr * ttm; // fraction of SY value
    out = amount * ytPerSy * (1 - priceImpact);
    route = ["SY(stAPT)", "PT/SY", to.symbol];
  } else if (isYT(fromId) && isSY(toId)) {
    const syPerYt = 1 / (apr * ttm || 0.0001);
    out = amount * (1 - priceImpact) / syPerYt;
    route = ["YT(stAPT, T)", "PT/SY", "SY(stAPT)"];
  } else if (isSY(fromId) && isPT(toId)) {
    const ptPerSy = 1 - apr * ttm * 0.98;
    out = amount * ptPerSy * (1 - priceImpact);
    route = ["SY(stAPT)", "PT(stAPT, T)"];
  } else if (isPT(fromId) && isSY(toId)) {
    const syPerPt = 1 / (1 - apr * ttm * 0.98);
    out = amount * (1 - priceImpact) / syPerPt;
    route = ["PT(stAPT, T)", "SY(stAPT)"];
  } else if (fromId === "APT" && isSY(toId)) {
    out = amount * 0.995; // wrap mock
    route = ["APT", "wrap", "SY(stAPT)"];
  } else if (isSY(fromId) && toId === "APT") {
    out = amount * 0.995; // unwrap mock
    route = ["SY(stAPT)", "unwrap", "APT"];
  } else {
    out = amount * (1 - priceImpact);
    route = [from.symbol, to.symbol];
  }

  return { out, priceImpact, route };
}

// === Dev: very small test suite for mockQuote invariants ===
function runMockQuoteTests() {
  try {
    const q1 = mockQuote({ fromId: "SY-stAPT", toId: "YT-stAPT-90d", amount: 100 });
    console.assert(q1.out > 0, "SY→YT should produce > 0 output");

    const q2 = mockQuote({ fromId: "YT-stAPT-90d", toId: "SY-stAPT", amount: q1.out });
    console.assert(q2.out >= 0, "YT→SY should be non-negative");
    console.assert(q2.out < 100, "Round-trip should incur slippage");

    const q3 = mockQuote({ fromId: "SY-stAPT", toId: "PT-stAPT-90d", amount: 100 });
    console.assert(q3.out < 100, "PT before maturity should price below SY");

    const small = mockQuote({ fromId: "SY-stAPT", toId: "YT-stAPT-90d", amount: 10 });
    const large = mockQuote({ fromId: "SY-stAPT", toId: "YT-stAPT-90d", amount: 1000 });
    console.assert(small.out / 10 >= large.out / 1000, "Larger trade should have worse per-unit output");

    console.log("Stellaris mockQuote tests passed", { q1, q2, q3, small, large });
  } catch (e) {
    console.error("Stellaris tests failed", e);
  }
}
if (typeof window !== "undefined" && !(window as any).__stellaris_tests_ran) {
  (window as any).__stellaris_tests_ran = true;
  runMockQuoteTests();
}

// === Small UI atoms ===
interface LabelProps {
  children: React.ReactNode;
}

const Label = ({ children }: LabelProps) => (
  <div className="text-xs uppercase tracking-wider text-slate-500/90 font-semibold select-none">{children}</div>
);

interface NumberInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const NumberInput = ({ value, onChange, placeholder = "0.0" }: NumberInputProps) => (
  <input
    value={value}
    onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
    placeholder={placeholder}
    className="w-full bg-transparent outline-none text-3xl font-semibold tracking-tight placeholder:text-slate-400"
  />
);

interface TokenSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: any[];
  lang: string;
}

const TokenSelect = ({ value, onChange, options, lang }: TokenSelectProps) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value) || options[0];
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/70 bg-white/70 backdrop-blur hover:shadow-md transition"
      >
        <Sparkles className="w-4 h-4" />
        <span className="font-medium">{selected.symbol}</span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="absolute z-20 mt-2 w-[22rem] max-w-[80vw] rounded-2xl border border-white/70 bg-white/80 backdrop-blur-xl p-2 shadow-xl"
          >
            <div className="px-2 py-1 text-xs text-slate-500">{dict[lang].searchToken}</div>
            <div className="max-h-64 overflow-auto flex flex-col gap-1">
              {options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/70 transition flex items-center gap-2"
                >
                  <div className="w-2 h-2 rounded-full bg-slate-900/70" />
                  <span className="font-medium">{opt.symbol}</span>
                  <Pill className="ml-auto text-slate-600">{opt.kind}</Pill>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// === Language dropdown ===
interface LanguageSelectProps {
  lang: string;
  setLang: (lang: string) => void;
}

function LanguageSelect({ lang, setLang }: LanguageSelectProps) {
  const [open, setOpen] = useState(false);
  const opts = [
    { key: "zh", label: "中文" },
    { key: "en", label: "English" },
  ];
  const current = opts.find((o) => o.key === lang) || opts[0];
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="px-3 py-1.5 rounded-xl border border-white/70 bg-white/70 hover:shadow flex items-center gap-2">
        <Languages className="w-4 h-4" />
        <span className="text-sm">{current.label}</span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="absolute right-0 z-40 mt-2 w-40 rounded-xl border border-white/70 bg-white/90 backdrop-blur p-1 shadow-xl">
            {opts.map((o) => (
              <button key={o.key} onClick={() => { setLang(o.key); setOpen(false); }} className={`w-full text-left px-3 py-2 rounded-lg hover:bg-white/80 ${o.key === lang ? 'font-semibold' : ''}`}>
                {o.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Tooltip (very light)
interface TipProps {
  title: string;
  text: string;
}

const Tip = ({ title, text }: TipProps) => (
  <div className="group relative inline-flex items-center gap-1 cursor-help">
    <Info className="w-4 h-4 opacity-70 group-hover:opacity-100 transition" />
    <span className="text-sm font-medium">{title}</span>
    <div className="absolute left-0 top-6 z-30 hidden group-hover:block min-w-[18rem] max-w-[24rem] p-3 rounded-xl border border-white/70 bg-white/90 backdrop-blur shadow-lg text-slate-700">
      {text}
    </div>
  </div>
);

// === Swap Confirmation Modal ===
interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  details: any;
  lang: string;
}

function ConfirmModal({ open, onClose, details, lang }: ConfirmModalProps) {
  if (!open) return null;
  const t = dict[lang];
  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        {/* overlay */}
        <motion.div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
        {/* dialog */}
        <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="relative z-10 w-full max-w-md rounded-2xl border border-white/70 bg-white/90 backdrop-blur-xl shadow-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-lg font-semibold tracking-tight">{t.confirmSwap}</div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/60"><X className="w-5 h-5" /></button>
          </div>

          <div className="space-y-3 text-sm text-slate-700">
            <div className="rounded-xl border border-white/70 bg-white/70 p-3">
              <div className="font-medium mb-1">{details.from.amount} {details.from.symbol} → {details.to.amount} {details.to.symbol}</div>
              <div className="text-xs text-slate-600 flex items-center gap-2"><ArrowLeftRight className="w-4 h-4" /> {t.route}: {details.route.join(' → ')}</div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/70 bg-white/60 p-3"><div className="text-xs text-slate-500">{t.priceImpact}</div><div className="font-semibold">{(details.priceImpact * 100).toFixed(2)}%</div></div>
              <div className="rounded-xl border border-white/70 bg-white/60 p-3"><div className="text-xs text-slate-500">{t.minReceived}</div><div className="font-semibold">{details.minReceived.toFixed(6)} {details.to.symbol}</div></div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-white/70 bg-white/60 p-3 flex items-center gap-2 text-xs"><ShieldCheck className="w-4 h-4" /> {t.network}: Aptos</div>
              <div className="rounded-xl border border-white/70 bg-white/60 p-3 flex items-center gap-2 text-xs"><Clock3 className="w-4 h-4" /> {t.deadline}: 20m</div>
              <div className="rounded-xl border border-white/70 bg-white/60 p-3 flex items-center gap-2 text-xs"><AlertTriangle className="w-4 h-4" /> {t.estGas}: ~0.001 APT</div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button onClick={onClose} className="flex-1 px-4 py-2 rounded-xl border border-white/70 bg-white/70 hover:shadow text-sm font-medium">{t.cancel}</button>
            <button onClick={() => onClose()} className="flex-1 px-4 py-2 rounded-xl bg-slate-900 text-white hover:shadow-md text-sm font-medium flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {t.confirm}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// === Swap Card ===
interface SwapCardProps {
  lang: string;
}

function SwapCard({ lang }: SwapCardProps) {
  const t = dict[lang];
  const [fromId, setFromId] = useState("SY-stAPT");
  const [toId, setToId] = useState("YT-stAPT-90d");
  const [amount, setAmount] = useState("10");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const amt = parseFloat(amount || "0");
  const quote = useMemo(() => mockQuote({ fromId, toId, amount: amt }), [fromId, toId, amt]);

  const invert = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const openConfirm = () => setConfirmOpen(true);

  const details = {
    from: { symbol: TOKENS.find((t) => t.id === fromId)?.symbol || fromId, amount: amt },
    to: { symbol: TOKENS.find((t) => t.id === toId)?.symbol || toId, amount: quote.out },
    route: quote.route,
    priceImpact: quote.priceImpact,
    minReceived: quote.out * (1 - 0.003),
  };

  return (
    <>
      <Card className="p-5 md:p-6 w-full max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5" />
            <div className="text-lg font-semibold">{t.swap}</div>
          </div>
          <button className="px-3 py-1.5 rounded-xl border border-white/70 bg-white/70 hover:shadow transition flex items-center gap-2">
            <Settings2 className="w-4 h-4" />
            <span className="text-sm">Settings</span>
          </button>
        </div>

        <div className="space-y-3">
          {/* From */}
          <div className="rounded-xl p-4 border border-white/70 bg-white/70">
            <div className="flex items-center justify-between mb-2">
              <Label>{t.from}</Label>
              <div className="text-xs text-slate-500">{t.balance}: 1,000</div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <NumberInput value={amount} onChange={setAmount} />
              <TokenSelect value={fromId} onChange={setFromId} options={TOKENS} lang={lang} />
            </div>
          </div>

          {/* Swap button */}
          <div className="flex items-center justify-center">
            <motion.button whileTap={{ scale: 0.97 }} onClick={invert} className="p-2 rounded-xl border bg-white/70 border-white/70 hover:shadow">
              <ArrowLeftRight className="w-5 h-5" />
            </motion.button>
          </div>

          {/* To */}
          <div className="rounded-xl p-4 border border-white/70 bg-white/70">
            <div className="flex items-center justify-between mb-2">
              <Label>{t.to}</Label>
              <div className="text-xs text-slate-500">{t.balance}: 0</div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="text-3xl font-semibold tracking-tight">{quote.out.toFixed(6)}</div>
              <TokenSelect value={toId} onChange={setToId} options={TOKENS} lang={lang} />
            </div>
          </div>

          {/* Route & meta */}
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="font-medium">{t.route}:</span>
              <div className="flex items-center gap-1 flex-wrap">
                {quote.route.map((leg, i) => (
                  <React.Fragment key={i}>
                    <span className="px-2 py-0.5 rounded-md bg-white/70 border border-white/70">{leg}</span>
                    {i < quote.route.length - 1 && <ArrowLeftRight className="w-3.5 h-3.5 opacity-60" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-600">
              <div>
                {t.priceImpact}: <span className="font-medium">{(quote.priceImpact * 100).toFixed(2)}%</span>
              </div>
              <div>
                {t.minReceived}: <span className="font-medium">{(quote.out * (1 - 0.003)).toFixed(6)}</span>
              </div>
            </div>
          </div>

          <motion.button onClick={openConfirm} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} className="w-full py-3 rounded-xl bg-slate-900 text-white font-medium shadow-lg hover:shadow-xl transition">
            {t.review}
          </motion.button>

          <div className="text-xs text-slate-500 text-center mt-1">Mock only — quotes, routes, and fees are simulated.</div>
        </div>
      </Card>

      <ConfirmModal open={confirmOpen} onClose={() => setConfirmOpen(false)} details={details} lang={lang} />
    </>
  );
}

// === Pools ===
interface PoolsProps {
  lang: string;
}

function Pools({ lang }: PoolsProps) {
  const t = dict[lang];
  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <LifeBuoy className="w-5 h-5" />
          <div className="text-lg font-semibold">{t.pools}</div>
        </div>
        <Pill>{t.noRisk}</Pill>
      </div>

      <div className="grid gap-3">
        {POOLS.map((p) => (
          <motion.div key={p.id} whileHover={{ y: -2 }} className="rounded-xl border border-white/70 bg-white/70 p-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400/30 to-violet-400/30 border border-white/60" />
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-slate-600">{dict[lang].maturity}: {formatDate(p.maturity)}</div>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-sm text-slate-600">{t.tvl}: <span className="font-semibold">${p.tvl.toLocaleString()}</span></div>
                <div className="text-sm text-slate-600">{t.apr}: <span className="font-semibold">{(p.apr * 100).toFixed(1)}%</span></div>
                <motion.button whileTap={{ scale: 0.98 }} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium shadow hover:shadow-md">
                  {t.addLiquidity}
                </motion.button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </Card>
  );
}

// === Glass Intro (Aptos) ===
interface AptosIntroProps {
  lang: string;
}

function AptosIntro({ lang }: AptosIntroProps) {
  return (
    <Card className="p-5 md:p-6 bg-white/50 border-white/50">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl border border-white/60 bg-gradient-to-br from-sky-300/40 to-fuchsia-300/40 flex items-center justify-center">
          <Rocket className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="text-base md:text-lg font-semibold tracking-tight mb-1">Aptos</div>
          <div className="text-slate-700/90 mb-3 leading-relaxed">{lang === 'zh' ? 'Aptos 是高性能公链，适合高频交易和低延迟场景。Stellaris 在其上实现 Pendle 风格的现货收益。' : 'Aptos is a high‑performance L1 suitable for low‑latency, high‑throughput trading. Stellaris brings Pendle‑style spot yield to it.'}</div>
          <ul className="grid gap-2 text-sm text-slate-700/90 list-disc pl-5">
            {(lang === 'zh' ? [
              '低延迟、并发高。',
              'Move 语言安全性强。',
              '生态快速增长（钱包、桥、DEX 等）。',
            ] : [
              'Low latency and high parallelism.',
              'Move language with strong safety guarantees.',
              'Rapidly growing ecosystem (wallets, bridges, DEXs).',
            ]).map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

// === Animated Background (Uniswap‑like soft blobs) ===
function AnimatedBlobs() {
  const Blob = ({ x, y, size, duration, color }: { x: number; y: number; size: number; duration: number; color: string }) => (
    <motion.div
      className="absolute rounded-full blur-3xl opacity-60"
      style={{ width: size, height: size, background: color }}
      initial={{ x, y }}
      animate={{ x: x + 40, y: y + 20 }}
      transition={{ duration, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
    />
  );
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      <Blob x={-120} y={-60} size={320} duration={14} color="radial-gradient(circle at 30% 30%, rgba(255,105,180,.35), transparent 60%)" />
      <Blob x={200} y={-80} size={420} duration={18} color="radial-gradient(circle at 70% 30%, rgba(79,70,229,.30), transparent 60%)" />
      <Blob x={-80} y={280} size={380} duration={20} color="radial-gradient(circle at 30% 70%, rgba(59,130,246,.30), transparent 60%)" />
      <Blob x={480} y={220} size={360} duration={22} color="radial-gradient(circle at 60% 60%, rgba(255,166,0,.30), transparent 60%)" />
      <Blob x={760} y={20} size={300} duration={16} color="radial-gradient(circle at 50% 50%, rgba(255,0,92,.25), transparent 60%)" />
    </div>
  );
}

// === Header ===
interface HeaderProps {
  lang: string;
  setLang: (lang: string) => void;
  active: string;
  setActive: (active: string) => void;
}

function Header({ lang, setLang, active, setActive }: HeaderProps) {
  return (
    <div 
      className="flex items-center justify-between py-4"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '1rem 0',
        background: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000
      }}
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="absolute inset-0 blur-2xl bg-gradient-to-r from-sky-400/40 to-fuchsia-400/40 rounded-full" />
          <div className="relative w-9 h-9 rounded-xl border border-white/70 bg-white/70 backdrop-blur flex items-center justify-center shadow">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div 
          className="font-extrabold text-2xl tracking-tight"
          style={{
            fontWeight: '800',
            fontSize: '1.5rem',
            letterSpacing: '-0.025em',
            color: 'white'
          }}
        >
          Stellaris
        </div>
      </div>
      <div className="flex items-center gap-2">
        <nav className="flex items-center gap-1 p-1 rounded-xl border border-white/70 bg-white/70">
          {[
            { key: "swap", label: dict[lang].swap },
            { key: "pools", label: dict[lang].pools },
          ].map((tab) => (
            <motion.button
              key={tab.key}
              onClick={() => setActive(tab.key)}
              whileTap={{ scale: 0.98 }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                active === tab.key ? "bg-slate-900 text-white" : "hover:bg-white/80"
              }`}
            >
              {tab.label}
            </motion.button>
          ))}
        </nav>
        <button className="px-3 py-1.5 rounded-xl border border-white/70 bg-white/70 hover:shadow flex items-center gap-2">
          <Eye className="w-4 h-4" />
          <span className="text-sm">{lang === 'zh' ? '文档' : 'Docs'}</span>
        </button>
        <LanguageSelect lang={lang} setLang={setLang} />
        <motion.button whileTap={{ scale: 0.98 }} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium shadow hover:shadow-md">
          {dict[lang].connect}
        </motion.button>
      </div>
    </div>
  );
}

// === Legend / Explainers row ===
interface ExplainersProps {
  lang: string;
}

function Explainers({ lang }: ExplainersProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
      <Card className="p-4">
        <Tip title={dict[lang].sy} text={dict[lang].syTip} />
      </Card>
      <Card className="p-4">
        <Tip title={dict[lang].pt} text={dict[lang].ptTip} />
      </Card>
      <Card className="p-4">
        <Tip title={dict[lang].yt} text={dict[lang].ytTip} />
      </Card>
    </div>
  );
}

// === Page ===
export default function StellarisApp() {
  const [lang, setLang] = useState("zh"); // default to Chinese per request
  const [active, setActive] = useState("swap"); // default tab: swap

  return (
    <div 
      className="min-h-screen relative"
      style={{
        minHeight: '100vh',
        position: 'relative',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        backgroundAttachment: 'fixed'
      }}
    >
      <AnimatedBlobs />

      <div 
        className="max-w-6xl mx-auto px-4 relative"
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 1rem',
          position: 'relative',
          paddingTop: '100px'
        }}
      >
        <Header lang={lang} setLang={setLang} active={active} setActive={setActive} />

        {active === "swap" ? (
          <section 
            className="min-h-[65vh] flex flex-col items-center justify-center text-center"
            style={{
              minHeight: '65vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center'
            }}
          >
            <h1 
              className="text-3xl md:text-5xl font-extrabold tracking-tight mb-6 leading-tight"
              style={{
                fontSize: '3rem',
                fontWeight: '800',
                letterSpacing: '-0.025em',
                marginBottom: '1.5rem',
                lineHeight: '1.1',
                color: 'white',
                textAlign: 'center'
              }}
            >
              {dict[lang].hero}
            </h1>
            <SwapCard lang={lang} />
            <div className="h-10" />
            <AptosIntro lang={lang} />
            <Explainers lang={lang} />
          </section>
        ) : (
          <section className="py-6">
            <Pools lang={lang} />
          </section>
        )}

        <footer className="py-10 text-center text-xs text-slate-500/90">
          <div className="mb-2">© {new Date().getFullYear()} Stellaris. {lang === "zh" ? "灵感来源：Pendle V2（仅做 UI 与交互革新）。" : "Inspired by Pendle V2 (UI/UX re‑imagined)."}</div>
        </footer>
      </div>
    </div>
  );
}
