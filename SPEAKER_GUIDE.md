# Digital Stock Trading and Order Execution System
## A case study of Zerodha Kite and the National Stock Exchange of India

**Four-minute speaking script · 15 PPT slides · 11 TradeSim chapters**

Read the regular text aloud. Italic lines are cues for you. Keep this script on your phone. The simulator’s on-screen notes are visible to the audience.

### 0:00–0:35 · Introduce the case and the problem
*PPT slides 1–3 · Chapter 01, The case*

Good morning, everyone. Today I’m presenting my case study on digital stock trading and order execution through Zerodha Kite and the National Stock Exchange of India, or NSE.

I chose this case because the price on screen may be available for only a few shares. How can a buyer control the price and verify delivery?

I’ll follow one purchase using what I learned in three Coursera programs — Financial Markets, Financial Technology Innovations, and FinTech Law and Policy.

### 0:35–1:00 · Set up the investor’s decision
*PPT slides 4–6 · Stay on The case. Point to the order and budget.*

I have ₹15,000 and want 100 ABC Technologies shares. The cheapest seller has only 40. Can I buy all 100 at ₹100.50 or less per share?

I built TradeSim to show how this works. I enter my order in Kite. Zerodha, the broker, checks it and routes it to NSE, the exchange that matches buyers and sellers. ABC is fictional. We exclude fees and taxes.

### 1:00–1:25 · Show how the investor becomes ready to trade
*PPT slide 7 · Chapter 02, Verification → Chapter 03, Funding*

First we simulate Know Your Customer checks and link a bank account. My trading account places orders. My demat account holds shares.

I deposit ₹15,000 through simulated UPI. A unique payment ID prevents duplicate credits. That’s payment technology in action.

### 1:25–1:45 · Explain the choice of order
*PPT slides 8–9 · Chapter 04, Reservation*

I choose a limit order to cap my purchase price. Zerodha reserves 100 times ₹100.50, or ₹10,050. That leaves ₹4,950 available. No shares have traded yet.

### 1:45–2:20 · Resolve the problem of the missing 60 shares
*PPT slides 10–11 · Chapter 05, First fill → Chapter 06, Second fill. Point to each segment.*

NSE matches the best price first. At the same price, the earlier order wins. That’s price-time priority.

The cheapest seller has 40 shares at ₹100.20. That costs ₹4,008. I still need 60. The next seller offers 80 at ₹100.50, exactly my limit. I buy 60 for ₹6,030, leaving 20 on the book.

Together, the trades cost ₹10,038. Dividing by 100 gives an average of ₹100.38 per share.

### 2:20–2:45 · Explain the two different price comparisons
*PPT slide 12 · Chapter 07, Liquidity. Point to the green and amber figures.*

How can I save ₹12 and still have ₹18 of slippage? I paid ₹12 below my limit across 100 shares. But I paid ₹18 more than if all 100 had been available at the first quote. Slippage isn’t an extra fee.

### 2:45–3:12 · Prove delivery
*PPT slide 13 · Chapter 08, Clearing → Chapter 09, Settlement*

The price question is answered. Now, how do I know I own the shares?

NSE Clearing coordinates delivery. The buyer owes ₹10,038 and the sellers owe 100 shares. On T+1, the next settlement business day, my demat account shows 100 settled shares. Cash stays at ₹4,962 because the money was already committed.

### 3:12–3:32 · Test the investor’s risk
*PPT slide 14 · Chapter 10, Risk. Select Bullish, then Bearish.*

My limit protected the purchase price. Can I still lose money? Yes. At ₹110, I gain ₹962. At ₹95, I lose ₹538. Both are unrealized because I still hold the shares.

### 3:32–4:00 · Answer the case question and connect the courses
*PPT slide 15 · Chapter 11, Conclusion. Point to the cash reconciliation.*

Did I get all 100 shares within my limit? Yes, at an average of ₹100.38. Delivery is confirmed. ₹10,038 invested plus ₹4,962 cash accounts for my ₹15,000.

Financial Markets explains the execution price. Fintech Innovations connects payments and portfolio returns. FinTech Law and Policy explains the investor safeguards. Together, they explain what happens after I click Buy. Thank you.

---

## If the examiner changes the case

**What if the second seller asked ₹100.60?** Only the first 40 shares would trade immediately. The remaining 60 would wait for an eligible seller at ₹100.50 or less, unless cancelled.

**Why choose a limit order?** The investor has a strict price ceiling. A limit order protects that ceiling, but it cannot guarantee that all 100 shares will trade.

**Which parts did you implement?** I implemented payment ID checks, balance reservation, price-time matching, settlement records and portfolio calculations. TradeSim uses simulated account checks and market data. It does not connect to Zerodha, NSE or a bank.

**Where did the ₹12 go?** The first 40 shares cost 30 paise less each than the limit. The simulator releases ₹12, raising available cash from ₹4,950 to ₹4,962.
