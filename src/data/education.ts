import { NavSection } from '../types/simulation';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export const GLOSSARY: Record<string, GlossaryTerm> = {
  bidPrice: {
    term: 'Bid Price',
    definition: 'The highest price a buyer is currently willing to pay for a share in the order book.',
  },
  askPrice: {
    term: 'Ask Price',
    definition: 'The lowest price a seller is currently willing to accept for a share in the order book.',
  },
  spread: {
    term: 'Bid-Ask Spread',
    definition: 'The difference between the Best Ask and Best Bid. Narrower spreads indicate higher liquidity.',
  },
  ltp: {
    term: 'Last Traded Price (LTP)',
    definition: 'The price at which the most recent trade was executed on the exchange.',
  },
  liquidity: {
    term: 'Market Liquidity',
    definition: 'How quickly shares can be bought or sold without causing a significant price impact.',
  },
  depth: {
    term: 'Market Depth',
    definition: 'The total volume of resting buy and sell orders at different price levels in the order book.',
  },
  priceDiscovery: {
    term: 'Price Discovery',
    definition: 'The continuous process by which buyers and sellers determine an asset’s market price through order matching.',
  },
  slippage: {
    term: 'Execution Slippage',
    definition: 'The difference between the expected price (initial Best Ask) and the actual weighted average execution price.',
  },
  priceTimePriority: {
    term: 'Price-Time Priority',
    definition: 'Matching rule where better-priced orders execute first, and same-priced orders execute in FIFO (earliest timestamp) order.',
  },
  tPlusOne: {
    term: 'T+1 Settlement',
    definition: 'Settlement cycle where funds and securities are exchanged one business day after the trade date (T).',
  },
};

export interface EcosystemNodeInfo {
  id: string;
  name: string;
  shortRole: string;
  description: string;
  flowRole: string;
  color: string;
}

export const ECOSYSTEM_NODES: EcosystemNodeInfo[] = [
  {
    id: 'investor',
    name: 'Investor',
    shortRole: 'Initiates Transaction',
    description:
      'Completes KYC onboarding, funds the trading account via UPI, and submits buy/sell equity orders.',
    flowRole: 'Initiates order & provides funds',
    color: 'emerald',
  },
  {
    id: 'bank',
    name: 'Bank & UPI Network',
    shortRole: 'Facilitates Transfers',
    description:
      'Maintains the investor’s linked bank account and processes real-time electronic fund transfers via UPI into the broker’s client pool.',
    flowRole: 'Transfers ₹15,000 via UPI',
    color: 'cyan',
  },
  {
    id: 'broker',
    name: 'Stockbroker',
    shortRole: 'Validates & Routes',
    description:
      'Acts as the regulated intermediary (e.g., Zerodha Kite-style platform). Runs pre-trade risk checks, reserves funds, and routes valid orders to the exchange.',
    flowRole: 'RMS checks, fund reservation & routing',
    color: 'blue',
  },
  {
    id: 'exchange',
    name: 'Stock Exchange',
    shortRole: 'Matches Orders',
    description:
      'Operates the central limit order book (inspired by NSE). Matches buy and sell orders using deterministic Price-Time Priority and broadcasts trade feeds.',
    flowRole: 'Price-time priority matching & price discovery',
    color: 'indigo',
  },
  {
    id: 'clearing',
    name: 'Clearing Corporation',
    shortRole: 'Clears Obligations',
    description:
      'NSE Clearing coordinates settlement. This model adds up the buyer’s two fills and shows the payment and delivery obligations. It omits multilateral netting.',
    flowRole: 'Trade obligations & T+1 settlement',
    color: 'amber',
  },
  {
    id: 'depository',
    name: 'Depository',
    shortRole: 'Holds Securities',
    description:
      'Maintains electronic securities ownership records in the investor’s Demat account and credits settled shares upon T+1 completion.',
    flowRole: 'Credits 100 ABC shares to Demat',
    color: 'purple',
  },
  {
    id: 'sebi',
    name: 'SEBI (Regulator)',
    shortRole: 'Regulatory Oversight',
    description:
      'Securities and Exchange Board of India: oversees market integrity, KYC/AML compliance, broker risk rules, investor protection, and T+1 settlement standards.',
    flowRole: 'Supervises all market participants',
    color: 'slate',
  },
];

export interface GuidedStage {
  index: number;
  id: string;
  section: NavSection;
  title: string;
  subtitle: string;
  explanation: string;
  courseraCourse: string;
  courseraConcept: string;
  durationMs: number;
}

export const GUIDED_STAGES: GuidedStage[] = [
  {
    index: 0,
    id: 'overview',
    section: 'overview',
    title: '01. Ecosystem & Trade Lifecycle',
    subtitle: 'Understanding the end-to-end equity purchase architecture',
    explanation:
      'An equity purchase coordinates 6 institutions under SEBI oversight: Investor, Bank/UPI, Stockbroker, Stock Exchange, Clearing Corporation, and Depository.',
    courseraCourse: 'Financial Markets — Univ. of Naples Federico II',
    courseraConcept: 'Financial Intermediation & Market Architecture',
    durationMs: 20000,
  },
  {
    index: 1,
    id: 'verification',
    section: 'verification',
    title: '02. Investor KYC & Account Activation',
    subtitle: 'Regulatory onboarding before market access',
    explanation:
      'Before trading, INV001 must pass Identity, KYC, and Bank verification, activating both Trading and Demat accounts.',
    courseraCourse: 'FinTech Law and Policy — Duke University',
    courseraConcept: 'Customer Verification, Investor Protection & Regulation',
    durationMs: 22000,
  },
  {
    index: 2,
    id: 'payments',
    section: 'payments',
    title: '03. Digital UPI Deposit (₹15,000)',
    subtitle: 'Electronic funds transfer into trading ledger',
    explanation:
      'Investor deposits ₹15,000 via simulated UPI. Idempotency checks prevent duplicate credits while updating Available Cash to ₹15,000.',
    courseraCourse: 'The Future of Payment Technologies — Univ. of Michigan',
    courseraConcept: 'Digital Payment Infrastructure & Transaction Verification',
    durationMs: 22000,
  },
  {
    index: 3,
    id: 'market',
    section: 'market',
    title: '04. Order Book & Pre-Trade RMS Check',
    subtitle: 'Inspecting ABC Technologies (LTP ₹100.10) & reserving ₹10,050',
    explanation:
      'Broker RMS validates KYC, balance, and price for LIMIT BUY 100 @ ₹100.50, reserving ₹10,050 (Available Cash drops to ₹4,950).',
    courseraCourse: 'Market Microstructure — Univ. of Naples Federico II',
    courseraConcept: 'Order Books, Bid-Ask Spread (₹0.20) & Market Depth',
    durationMs: 24000,
  },
  {
    index: 4,
    id: 'execution_step1',
    section: 'execution',
    title: '05. Matching Step 1 — Best Ask S001',
    subtitle: 'Price-Time Priority matches 40 shares @ ₹100.20',
    explanation:
      'The matching engine selects lowest-priced ask S001 (₹100.20). 40 shares execute for ₹4,008; S001 is removed; 60 shares remain.',
    courseraCourse: 'Market Microstructure — Univ. of Naples Federico II',
    courseraConcept: 'Price-Time Priority & Electronic Order Matching',
    durationMs: 24000,
  },
  {
    index: 5,
    id: 'execution_step2',
    section: 'execution',
    title: '06. Matching Step 2 — Next Ask S002',
    subtitle: 'Remaining 60 shares match @ ₹100.50; ₹12 released',
    explanation:
      'Next best ask S002 (₹100.50) fills 60 shares for ₹6,030 (S002 drops 80→20). Total cost ₹10,038; ₹12 unused reserve returns to cash (₹4,962).',
    courseraCourse: 'Market Microstructure — Univ. of Naples Federico II',
    courseraConcept: 'Price Discovery, Liquidity Impact & Slippage (₹18)',
    durationMs: 24000,
  },
  {
    index: 6,
    id: 'settlement',
    section: 'settlement',
    title: '07. T+1 Clearing & Settlement',
    subtitle: 'Clearing Corporation settles ₹10,038 and credits 100 shares',
    explanation:
      'Execution is distinct from settlement. Advancing to T+1 settles the ₹10,038 obligation and transfers 100 ABC shares into settled Demat holdings.',
    courseraCourse: 'Financial Intermediation — Univ. of Naples Federico II',
    courseraConcept: 'Clearing, Central Counterparty & T+1 Settlement',
    durationMs: 24000,
  },
  {
    index: 7,
    id: 'portfolio',
    section: 'portfolio',
    title: '08. Portfolio Valuation & Scenario Risk',
    subtitle: '100 ABC @ ₹100.38 avg | Bullish +₹962 vs Bearish −₹538',
    explanation:
      'Portfolio tracks 100 settled shares (cost ₹10,038, cash ₹4,962) and compares independent Bullish (₹110) and Bearish (₹95) scenarios.',
    courseraCourse: 'Innovations in Investment Tech: AI — Univ. of Michigan',
    courseraConcept: 'Portfolio Analytics & Market/Liquidity Risk',
    durationMs: 22000,
  },
  {
    index: 8,
    id: 'audit',
    section: 'audit',
    title: '09. Audit Trail & Course Synthesis',
    subtitle: 'Review the payment, two fills and T+1 credit',
    explanation:
      'The log connects ₹15,000 deposited to ₹10,038 spent and ₹4,962 remaining. Export the simulated events to CSV to check the result.',
    courseraCourse: 'All Three Coursera Specializations',
    courseraConcept: 'End-to-End FinTech Governance & Auditability',
    durationMs: 18000,
  },
];

export interface CourseMappingItem {
  concept: string;
  status: 'DIRECTLY DEMONSTRATED' | 'RELATED' | 'FUTURE SCOPE';
  moduleLink: string;
  note: string;
}

export interface CourseProgramSection {
  specialization: string;
  university: string;
  disclaimer?: string;
  subcourses: {
    name: string;
    items: CourseMappingItem[];
  }[];
}

export const COURSE_LEARNINGS_MAP: CourseProgramSection[] = [
  {
    specialization: 'Financial Markets Specialization',
    university: 'University of Naples Federico II',
    subcourses: [
      {
        name: 'Market Microstructure',
        items: [
          { concept: 'Order books (Limit & Market)', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Market Dashboard & Order Execution', note: 'Live central limit order book with B001–B005 and S001–S005.' },
          { concept: 'Bid-ask spread & price discovery', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Market Dashboard & Analytics', note: 'Dynamic spread (₹0.20 → ₹0.50) and LTP updates (₹100.10 → ₹100.50).' },
          { concept: 'Liquidity, market depth & slippage', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Execution Analytics & Scenarios', note: 'Sell-side depth 670 → 570 and ₹0.18/share (₹18 total) slippage.' },
          { concept: 'Electronic trading mechanisms (Price-Time Priority)', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Order Execution Visualizer', note: 'Deterministic matching engine with FIFO tie-breaking.' },
        ],
      },
      {
        name: 'Financial Intermediation',
        items: [
          { concept: 'Financial institutions & broker-exchange relationships', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Overview & Order Placement', note: 'Interactive 6-institution flow + SEBI oversight.' },
          { concept: 'Clearing and settlement (T+1)', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Clearing and Settlement', note: 'Separation of T execution from T+1 funds/securities settlement.' },
          { concept: 'Movement of funds and securities', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Digital Payments & Settlement', note: 'Dual-track funds & depository flows.' },
        ],
      },
      {
        name: 'Derivatives',
        items: [
          { concept: 'Derivative pricing, hedging & financial risk', status: 'FUTURE SCOPE', moduleLink: 'Not Implemented (Equity Cash Only)', note: 'Excluded per single-use-case scope; future scope for options/futures.' },
        ],
      },
    ],
  },
  {
    specialization: 'Financial Technology (Fintech) Innovations Specialization',
    university: 'University of Michigan',
    subcourses: [
      {
        name: 'The Future of Payment Technologies',
        items: [
          { concept: 'Digital payments & electronic payment processing', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Digital Payments', note: 'Simulated UPI ₹15,000 deposit pipeline.' },
          { concept: 'Transaction verification & idempotency', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Digital Payments & Risk Lab', note: 'Duplicate payment ID detection & balance protection.' },
        ],
      },
      {
        name: 'Innovations in Investment Technology: Artificial Intelligence',
        items: [
          { concept: 'Investment analytics & portfolio management', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Portfolio and Risk', note: 'Real-time P&L, cost basis, return %, and scenario comparison.' },
          { concept: 'Automated investment technologies', status: 'RELATED', moduleLink: 'Guided Demo & RMS', note: 'Rule-based algorithmic order matching and automated risk checks.' },
          { concept: 'AI-based investment predictions', status: 'FUTURE SCOPE', moduleLink: 'Not Implemented', note: 'Scenario simulator uses deterministic analytics, not ML/AI forecasting.' },
        ],
      },
      {
        name: 'Blockchain and Cryptocurrency Explained',
        items: [
          { concept: 'Distributed ledgers & cryptographic verification', status: 'FUTURE SCOPE', moduleLink: 'Audit History (Conceptual)', note: 'Current audit log is centralized sequential JSON/CSV; DLT is future scope.' },
        ],
      },
      {
        name: 'Raising Capital: Credit Tech, Coin Offerings, and Crowdfunding',
        items: [
          { concept: 'Credit assessment, digital lending & margin', status: 'FUTURE SCOPE', moduleLink: 'Not Implemented', note: 'Delivery-only cash equity; margin lending is future scope.' },
        ],
      },
    ],
  },
  {
    specialization: 'FinTech Law and Policy',
    university: 'Duke University',
    disclaimer:
      'Note: The Duke University course primarily examines the United States regulatory framework (SEC, FINRA, banking charters). This TradeSim case study adapts those core principles to Indian capital market institutions (SEBI, NSE-style exchange, Depositories).',
    subcourses: [
      {
        name: 'Regulatory & Investor Protection Principles',
        items: [
          { concept: 'Simulated customer verification (KYC)', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Investor Verification', note: 'Identity and bank checks illustrate onboarding. AML monitoring is outside this simulation.' },
          { concept: 'Investor protection & pre-trade risk controls', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Risk Management Simulator', note: 'Prevents short-selling, over-spending, and self-trading.' },
          { concept: 'Financial governance & auditability', status: 'DIRECTLY DEMONSTRATED', moduleLink: 'Audit History', note: 'Chronological event ledger with CSV export.' },
          { concept: 'Responsible financial innovation', status: 'RELATED', moduleLink: 'Entire Platform', note: 'Balances instant digital UX with strict regulatory safeguards.' },
        ],
      },
    ],
  },
];
