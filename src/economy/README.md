# World markets

All tariffs, climate readings, financing terms, currency indices and regional scores are fictional game values. No live prices or external AI services are used. The map reuses the public-domain Natural Earth geometry documented in `src/business/atlas.ts`.

## Play

1. Open **World markets → Regions**. Pick a city on the map or use the selector for nearby markers. Cycle the layer button through sites, demand, power prices and competing facilities. The magnifier focuses on the selected market.
2. Tap **Build**. Offices expand reach, data centers supply compute and campuses give you room for additional racks. A new campus starts with 50 bays and one B200 rack. Open **Data centers** to expand it.
3. Release a model and establish local operations to form a subsidiary. Budget for overhead during construction. Model quality, local demand, grid and network quality, competition, operating rights, exchange rates and distance affect returns. A private link to a second owned market can improve reach. Check its monthly estimate before buying. Closing a subsidiary recovers 40% of its initial cost and leaves the facilities in place.
4. Inspect individual operators under **Rivals**. A 90-day distribution partnership improves growth and reduces electricity costs. A scientific partner also discounts fleet hardware. Compare the cost against three months of expected gains. You can hold one agreement at a time.
5. Use **Exchange** to buy or sell lots from company cash. Each lot represents 0.1% of a competitor, with a 25-lot limit per company. Each side pays a 1.5% spread. On takeover, the old position settles at the final bid and a new entrant begins with no shares in your portfolio.
6. Use **Treasury** to inspect monthly cash flow and financing. Borrowing requires explicit confirmation. The loan preview shows the fee, fixed annual rate, term and first payment. The loan cannot renew automatically. After listing, a follow-on offering exchanges 5% of the expanded equity for capital. A 180-day cooldown and board confidence requirement apply.

## Simulation and accounting

- `state.ts` initializes twelve opponents while retaining existing teams, names and scores. An independent saved random stream drives macroeconomic changes and rival decisions. Saving and reopening a quote cannot reroll the outcome. Classic saves continue on the previous rules until campaign migration calls `initializeEconomy`.
- `index.ts` advances one game day at a time. Recovery, expansion, inflation and recession follow one another with variable durations. Demand, funding rates, power, chip pricing and the cost index converge toward changing targets. Weekly reviews can change exchange rates, environmental compliance costs, grid and fiber investment, or foundry supply.
- `rivals.ts` allocates a finite pool of potential subscribers by relative appeal and available seats. Operators pay for sites, serving, power, training, taxes and capital projects. Each reviews prices and investment on a staggered ten-day cycle. Cash reserves, risk tolerance, regional competition and anticipated return determine whether each operator expands, buys a supplier, exits a distressed location or waits. Research consumes operating surplus and can fail. Holdings, demand, strategy and reputation affect enterprise competition. Aggressive pricing and repeated service failures can cost the player renewals.
- `finance.ts` reports monthly receipts, overhead, interest and growth modifiers. The main simulation applies operating profit once. Debt principal is paid separately on the balance sheet using the difference between successive rounded outstanding balances. This pays off every dollar over 180 or 360 days. Origination costs 1% and early repayment carries no fee. Asset valuation adds portfolio liquidation value and subsidiary salvage and subtracts outstanding debt.
- Markets use aggregate site capacity and customer books. Rival supplier acquisitions represent production improvements. They do not merge two of the twelve visible operators. Stock prices follow simulated fundamentals and risk-weighted changes. Cross-border logistics use approximate great-circle distances, launch delays and operating expenses. The model omits individual freight shipments, live foreign exchange trading and real securities.

## Verification

Run `npm test -- src/economy/economy.test.ts`. Ten tests passed during development. The test suite includes two separate 10,800-day simulations using a 360-day accounting year.

- The isolated market run finished with twelve solvent operators, five to eleven locations per operator, model generations seventeen through sixty-two and a cost index between 1.00007 and 1.08866 for the fixed test seed. The market wire retained sixteen updates and each quote history retained thirty closes.
- The full simulation loaded an intentionally undersized company with 18 million subscribers, five linked subsidiaries, the maximum stock positions and a loan. All thirty annual save exports reloaded successfully. Its limited starter hardware caused substantial churn once migration protection expired. Check inference capacity and uptime before advancing an imported company at high speed.
- A local Chromium harness mounted the Global panel in touch emulation at 568×320, 812×375 and 1280×720. It exercised map selection, layers, zoom, office and distribution setup, private routing, a partnership, stock orders, loan cancellation, borrowing and early repayment. These checks do not establish Android device performance.
