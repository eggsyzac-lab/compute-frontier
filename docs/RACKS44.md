# Data center field guide · 4.4

## Identify a rack

Open **Data center**, enter a hall and change **Natural** to **Rack ID**. Pinch to zoom in. Tap a rack to see its manufacturer, model, list price, chassis class and owner symbol. The same card appears before a purchase. Use **Build → Rack** to compare the preview and actual quote. A move keeps the same chassis.

| ID | Chassis | List value per unit | Recognition cue |
| --- | --- | --- | --- |
| 1 | Open frame | Below $10,000 | Low case with exposed cards |
| 2 | Air tower | $10,000 to under $60,000 | One large roof fan and smoked door |
| 3 | Blade stack | $60,000 to under $500,000 | Diagonal door stripe |
| 4 | Liquid loop | $500,000 to under $5 million | Copper manifolds and paired feed lines |
| 5 | Twin pod | $5 million and above | Tall case, side tanks and a central copper spine |
| Q | Cryostat | All quantum models | Circular cold head and stacked gold rings |

The chassis uses the original list value or your custom processor’s base production value. The purchase quote changes with the market. Retrofit tiers I–III improve a unit independently of its chassis class.

**Factory codes** include CN for Cairn, KT for Kite, NC for Nord Circuit, AR for Arcadia, ML for Mero Labs, UM for Umbra, NB for Nimble and QY for Qyre. PC denotes a consumer rig. NV identifies the simulated NVIDIA family in your linked inventory. An in-house design uses your company symbol and its chip color. The owner nameplate stays separate from the factory paint. The campus HQ and hall signs carry your symbol, colors and uploaded logo.

**Linked bays** represent the original inventory from HQ or Fleet. A mixed bank displays its most common model with a count and indicates any further models. Use the original inventory screen to retire linked equipment. There is no second bill.

## Recover power without selling anything

The small activity lights and warning badges show operating status independently of the paint. Green means idle, cyan means active, amber means hot and red signals a fault or dangerous heat. **Inspect** shows the cause. A red warning alone does not mean the rack is destroyed.

1. **Grid outage** shows remaining game days. Keep the equipment and resume time. The grid returns automatically. For backup, plan a UPS on the affected cable for up to 0.8 MW during outages or a generator connected to a campus road for up to 2 MW. Normal substations do not provide outage backup.
2. **OFF** on the Power overlay means no supply. If the grid is up, check the cable reaches a working panel. Use **Plan connection** where offered. A dash in the inspector means no line. If Network also shows OFF, restore power first and then check that fiber reaches a powered switch.
3. **>100%** means demand exceeds local supply. Compare **Load / supply** in Inspect. Add a panel to the same cable, up to 1.8 MW before retrofits and grid limits. If the whole campus is constrained, connect a substation to a service road for up to 6 MW of normal supply.
4. A hot rack with good power needs cooling. Check **Heat**, **Coverage** and **Airflow**. Quantum arrays require adjacent powered immersion cooling.

## Reverse a construction mistake

**Remove → Review removal → Dismantle now** returns partial salvage only. **Strip services** disconnects the selected lines and leaves machines in place. Choose **Keep everything** to back out. The game attempts a local backup before the destructive order. A failed backup stops removal.

The curved **Undo last order** arrow reverses up to eight consecutive manual construction orders in the current editor, site and game day. Reversing a sale requires enough cash to repay the salvage. The chain ends when you change sites, leave the editor, advance the day or another order changes that site's layout. It cannot undo sales made in earlier versions.

## Compatibility

All appearance, circuit readings and bank identities are derived from the current catalog, saved equipment, chip designs and company profile at display time. This feature creates no extra inventory or billing and does not change the saved estate format. The cabinet cache holds up to 48 painted surfaces per active renderer, uses half the linear resolution on low graphics and releases them with the scene.
