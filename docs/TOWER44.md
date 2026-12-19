# Executive tower and personal life

Open **Headquarters → Executive tower**. This is the corporate office. To install or inspect servers, open **Infrastructure → Data center** or use **Floors → Elsewhere → Server halls**. Building more offices does not increase GPU capacity.

## Visit the office

- A new or returning company has Reception and Human resources at no charge. Tap a strip of windows or select an elevator stop. Tap the room floor to walk your CEO around desks, plants and equipment. Tapping furniture moves you to a nearby aisle.
- **Open** takes you to that department's existing controls. Normal career unlocks still apply. **Outside** returns to the building. Use the sky button for daylight or sunset.
- Scroll down **Floors** to add the next workplace or build every remaining floor. Check the price and confirm. No maintenance fee applies. The elevator also has a full list of completed floors.
- **Design** previews Glass, Stone or Terrace across the entire tower. Change furniture and layout individually per floor. Switch floors to drop the room preview, or change tabs to abandon the whole preview. Confirm **Apply design** to spend company cash.
- **Brand studio** changes the roof emblem, room sign, trim and uniforms. Staff figures are representative. The scene displays at most four team members plus the CEO and lobby security. Battery saver and low quality disable ambient movement.

| Floor | Workplace | Department link | One-time cost |
| --- | --- | --- | ---: |
| G | Reception | Company | Included |
| 1 | Human resources | Staff | Included |
| 2 | Marketing | Social channels | $18,000 |
| 3 | Customer support | Subscriptions | $46,000 |
| 4 | Software engineering | Software | $128,000 |
| 5 | AI research | Institute | $480,000 |
| 6 | Hardware engineering | GPU designer | $1,500,000 |
| 7 | Finance | World markets | $3,600,000 |
| 8 | Executive offices | Executives | $12,000,000 |
| 9 | CEO boardroom | Meetings | $26,000,000 |

## Team workshops

Host one workshop across the tower every seven days for $450 per eligible specialist. Morale increases by 3 in a basic studio. Forum adds 2 on every floor. Library adds 4 on floors 4–6 only. Walnut adds another 2, marble 4. Morale caps at 100. These workshops are independent of staff skill training.

Reception, HR, executive offices and the boardroom welcome all staff. Marketing and support invite sales specialists, software invites CUDA engineers, research invites scientists, hardware invites technicians and finance invites safety staff.

## Personal life

Open **Headquarters → Personal life** or the tower's **Personal** tab. Company and personal funds appear separately. Each payment requires confirmation and names its funding source.

- **Overview** shows net worth, salary, rental income and equipped possessions. **Salary, homes & garage** opens the existing founder controls. **CEO profile** opens personal posts.
- **Circle** stores up to five fictional contacts in your local company save. Names are included in backups you share. Each starts with 30 bond. Dinner costs $200 for 14 bond. Retreat costs $15,000 for 26 bond. At least one bond of 75 or more grants staff 1 morale every 30 days. Every bond falls by 2 on those days.
- You can host one personal event per seven days. Speaking at a summit costs $2,500 and raises personal reputation by 5. Every bond loses 4 unless you purchased protection. Protection costs $12,000 for 30 days and does not renew automatically. Every 30 days, personal reputation of at least 40 adds 1 company social reputation. Personal reputation then falls by 1.
- **Assets** lets listed businesses distribute a dividend every 30 days. The payment is 5% of positive monthly profit up to 5% of cash, rounded down, with a $100 minimum. Only the founder's ownership share reaches the personal wallet.
- The personal compute index moves with simulated inflation, compute demand and a market cycle. Buy lots of 100, 10,000 or 1,000,000 units. Selling liquidates all units less 1%. Values may fall.
- An estate adds 10 bond to dinners, a yacht adds 16 to retreats and a jet adds 3 reputation to summits. Each can be sold for 70% of its original price. Founder net worth includes their resale value and index proceeds.

## Saves and testing

The optional tower field is created only by a confirmed action. Older saves remain valid without it. Existing wallet, salary, housing, ownership, employment, reputation and account state stay in place. All art is original runtime SVG assembled by the game, using the active brand. No remote services or additional asset downloads are required.

Run `npx vitest run src/tower` to check legacy saves, validation, round trips, prices, duplicate orders, wallet separation, dividends, cooldowns, morale and routing in all 30 room plans. Local Chromium touch checks exercised construction, design, contacts and purchases at 844 × 390, with additional visual checks at 640 × 320 and 1280 × 720. These checks used an isolated component harness with simulated funds. Android hardware was not involved.
