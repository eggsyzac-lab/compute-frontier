# Runtime and simulation

Advanced extends the Classic game. The TypeScript state model and Phaser lab remain the foundation. A move to a new engine would have replaced the room interactions, mobile overlay and native bridge, and required two implementations of the older save reader. The district renderer instead shares the simulation with the older lab. Both run in a single offline Capacitor package.

## Execution

- React owns the current immutable company snapshot, routing, menus and tablet or phone layouts. The initial campus is a Canvas district. Phaser loads on demand inside Lab and releases its renderer when the player leaves. Six camera values per visited campus survive a trip indoors or to a department, and expire on company exit. Global lazily imports the construction editor and management pages. The covered Phaser scene stops drawing while a full-screen app owns the view.
- A day is a fixed simulation step. The clock posts one snapshot to a module worker every four, two or 0.8 seconds at 1×, 2× or 5×. It does not enqueue more work while busy. UI edits invalidate late results. Worker creation failure falls back to a main-thread step. Hidden devices stop advancing and do not bill missed time on resume.
- The clock pauses on new incidents and challenge resolution. The Construction, Discovery, Career, Markets and Dispatch pages have their own speed control. Settings, the phone, other full-screen Classic apps and the Global overview freeze time.
- The simulation clones mutable structures, preserves pseudorandom generator state and commits one complete day. Validating saves and serialization use the main JS thread. Android storage writes run on a single native I/O executor. Most large maps are bounded. Models and player-authored content still require space as play continues.
- A district is a rotated orthographic grid. The camera unprojects touches to integer cells. Sprite sheets contain four original views of the equipment, baked shadows and materials. Weather, crew, vehicles, animated lights and diagnostic fields are composited procedurally. No frame requires a network request or per-pixel 3D ray tracing. The original starter room keeps its fixed isometric camera.
- The district draws the active site only. Unedited sites have an implicit layout. Bulk rack orders are aggregated into lots. Modified sites are evaluated for capacity and wear on the daily step. The dispatch room uses 24 hourly intervals. It does not simulate every server as a separate entity.

## Capacity and money

The original lab contributes health-adjusted compute after local power and thermal limits. Bulk sites can share, reserve for training or inference, or sell capacity. Connected district additions contribute shared compute. Linked assets adjust the effective output of the bulk fleet and do not create a duplicate equipment balance. External inference rentals are excluded from both spatial efficiency and the shared job grant.

A dispatch reservation consumes up to the available shared compute while jobs are queued. The slider allocates the remainder. Dedicated training and inference are added separately. After the regional milestone, unused training capacity can help serve subscribers. Model size, specialist skills, architecture, post-training, precision, workload type and memory affect throughput or duration. Uptime equals supplied tokens divided by requested tokens, capped at 100%. Review details in the [dispatch manual](../src/infra/README.md).

Monthly operating income includes subscription fees, served advertising, enterprise and other recurring revenue. Deduct lab and marketing payroll, utilities, upkeep, expansion overhead, SLA penalties and taxes. Above one million users, distribution costs scale from zero toward $0.045 per subscriber plus 12% of paid subscription revenue. One thirtieth of this monthly result settles per day. Dispatch cash settlements, capital orders, one-time decisions, corporate financing and principal repayments settle separately. Weekly cash is an actual balance. Monthly statements are current operating rates.

Under-service causes churn. Viral events and model launches affect acquisition. Addressable growth tapers toward a shared 8 billion consumer accounts across plans. Imported larger accounts can decline normally without a forced initial haircut. This is an invented simulation limit. The campaign does not claim to forecast real company growth.

An independent market random stream evolves commodity rates, inflation, demand, FX, credit, regional development and rival actions. The research system has its own stream. See [regional economics](../src/economy/README.md), [workforce and research](../src/discovery/README.md) and [placement formulas](../src/works/README.md). No real AI service runs rival businesses.

## 4.4 extensions

Game.tsx routes lazy management views through the same paused overlay, mutation and save boundaries as the existing directory. The daily clock advances the university before frontier research, then the new brand, network, venture and tower states after sales. The council observes final day outcomes and applies authorized spending. Static scheme effects are pure reads in the shared capacity and financial calculations. Outage coverage participates in the works cache key.

Long-lived state is compact. The council keeps 96 notable headlines and 40 quarterly observations. Each plant has a fixed index, opening date, lease allocation and downtime. Commissioning settles capital immediately. A site contributes available CU and memory times the retained fraction. Tenant rent is full rent times leased fraction times market occupancy. Running costs persist through maintenance. Service windows suppress both delivery and rental receipts. The council evaluates emergency work against the actual post-placement road connection, both cash reserves and a 30-day limit.

The standalone Academy files are also bundled into each Android build. Chapter links are stable numeric anchors. The embedded guide uses a same-origin close signal and never receives the player company. In-game site and social activity are simulations.
