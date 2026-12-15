# TradeSim — Digital Stock Trading and Market Simulation System

An interactive educational financial technology simulation demonstrating the end-to-end execution and T+1 settlement of an equity purchase, inspired by Zerodha Kite and the National Stock Exchange (NSE).

> **Educational Disclaimer:** TradeSim uses fictional securities (`ABC Technologies`) and synthetic market data. It is not affiliated with Zerodha, NSE, or SEBI, does not connect to real brokerage accounts or payment gateways, and excludes brokerage fees, taxes, and margin lending.

## 1. Project Objective

Demonstrate what happens behind the scenes when a retail investor purchases shares on a digital trading platform—covering regulatory KYC onboarding, digital UPI funding, broker pre-trade risk checks (RMS), continuous limit order book matching (Price-Time Priority), T+1 clearing & settlement, portfolio analytics, and auditability.

## 2. Architecture

```text
src/
  components/   # Shared layout, Guided Demo overlay, tooltips, learning cards
  pages/        # 9 interactive simulation modules (Overview through Course Learnings)
  simulation/   # Pure TypeScript engines (decoupled from React UI)
    orderBook.ts
    matchingEngine.ts
    paymentEngine.ts
    riskEngine.ts
    settlementEngine.ts
    portfolioEngine.ts
    marketSimulator.ts
    auditEngine.ts
  store/        # Centralized Zustand state + localStorage persistence
  types/        # Strict TypeScript models using integer paise
  hooks/        # Guided Demo Mode playback controller
  utils/        # INR formatting & paise conversion helpers
  data/         # Initial ABC Technologies order book & Coursera mappings
  tests/        # Vitest acceptance & edge-case test suite
```

## 3. Installation & Running

```bash
npm install
npm run dev
```

To run the automated test suite and production build:

```bash
npm run test
npm run build
npm run test:browser
```

The browser tests use Playwright and an installed Chrome browser. Run the build first.
Playwright serves `dist` on a temporary local preview and checks navigation, reloads,
manual trading and guided playback. To use Edge in PowerShell, set
`$env:PLAYWRIGHT_CHANNEL = 'msedge'` before running the browser tests.

## 4. Present the case study

For an offline presentation, open **TradeSim-Classroom.html** in Chrome or Edge.
Copy that single file to your classroom laptop. It starts in presentation mode.
Choose **Exit** to open the full simulator. After code changes regenerate it with
`npm run build:offline`.

Choose **Present case study** in the top bar. The 11 chapters follow the 15-slide
presentation. The case runs separately from the saved account. Opening it during
an automatic demo pauses playback. Exit and choose **Resume** to continue.

- Use **←** and **→** or **Back** and **Next**. Use the chapter menu to jump to a slide topic.
- Press **N** to show or hide speaker notes and a viva question. Anyone viewing
  the screen can see these notes. For private cues use [the speaker guide](SPEAKER_GUIDE.md).
- In **Risk**, drag the slider or choose a preset. Arrow keys adjust the price when
  the slider is focused.
- Use **Esc** or **Exit** to return to the simulator.

### Automatic guided demonstration (3–4 minutes)

Click **Guided Demo** for timed playback. This resets the active simulation.
Choose **Classroom View** to hide the sidebar. The simulator steps through:

1. **Overview**: Interactive 7-node institutional network under SEBI oversight.
2. **Investor Verification**: Identity, KYC, Bank, Trading, and Demat activation for `INV001`.
3. **Digital Payments**: `₹15,000` simulated UPI deposit with idempotency protection.
4. **Market Dashboard & RMS**: `ABC Technologies` (`LTP ₹100.10`, `Spread ₹0.20`) and `LIMIT BUY 100 @ ₹100.50` reserving `₹10,050` (`₹4,950` available).
5. **Matching Step 1**: `40 shares × ₹100.20 = ₹4,008` against `S001` (`S001` removed; `60` remaining).
6. **Matching Step 2**: `60 shares × ₹100.50 = ₹6,030` against `S002` (`S002: 80 → 20`; `₹12` released; `₹4,962` cash; `₹18` slippage; `₹0.50` spread).
7. **T+1 Settlement**: Settles `₹10,038` obligation and credits `100` settled `ABC` shares.
8. **Portfolio & Risk**: Compares Bullish (`₹110` → `+₹962`) vs Bearish (`₹95` → `−₹538`) and tests 10 risk rejections.
9. **Audit History**: Chronological event log with CSV export.

## 5. Coursera Learning Integration

Maps concepts from three Coursera specializations:
1. **Financial Markets Specialization** — University of Naples Federico II (Market Microstructure, Financial Intermediation; Derivatives noted as future scope).
2. **Financial Technology (Fintech) Innovations Specialization** — University of Michigan (Payment Technologies, Investment Analytics; Blockchain & Credit Tech noted as future scope).
3. **FinTech Law and Policy** — Duke University (KYC/AML, Investor Protection, Governance; adapted from US regulatory context to Indian market institutions).

## 6. Assumptions & Limitations

- All monetary math uses integer paise internally to avoid floating-point rounding drift.
- Delivery-based cash equity only (short selling and derivatives are excluded).
- Simplified educational T+1 settlement model.
- The settlement screen processes the oldest outstanding obligation first. Repeat
  **Advance to T+1** until no obligations remain.
- Equity includes pending purchases at the current market price and pending sale
  proceeds at execution prices. Available cash and sellable holdings update separately
  at settlement. Placing a sell order requires settled, unreserved shares.
