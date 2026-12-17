# Construction and the district simulation

Open **Data center**, select a facility, then switch between Campus and the numbered halls. Drag one finger to pan while inspecting. Pinch to zoom or use the camera controls. During placement, drag a part onto the floor using the Drag handle. For roads and utility lines, trace the route directly on the map. No order settles until you confirm its price.

## A first working layout

1. Open Hall 01 and select **Build → Rack**. Start with a Cairn Finch I on an empty striped service row. The projected capacity should rise by one compute unit.
2. For an ordinary bay, install the rack and tap **Plan connection**. Check the quoted price and approve the suggested trench. Alternatively, draw the cable from a panel, fiber from a switch and pipe from a chiller under the machine.
3. Keep open walkways from the door. Service aisles lower wear and repair costs. Inspect power, networking and cooling individually from the overlay selector.
4. Save the layout in **Plans**. On Campus, construct a hall next to a road. Enter it, open Plans, select the blueprint and review the cost before applying it.
5. Tap an installed unit to reposition, retrofit or dismantle it. Undo applies to the most recent owner order in the open construction screen, on the same simulated day and revision. Pause simulation for longer planning sessions.

## Systems and units

- Campus uses an 8 × 7 lot grid. A new site has 30 owned lots. Every hall has a 12 × 10 floor. Coordinates start at A1 and stay fixed when the camera turns. Only the owner can purchase adjoining parcels. Opening and closing sites remains in Fleet.
- Hall 01 reserves nine bays for live HQ or Fleet inventory. Each can represent multiple linked racks, including thousands of installed nodes. Changing the original inventory refreshes these bays. Their capital cost, power and compute remain on their original ledgers. Remote linked throughput can fall when its supporting circuits are interrupted.
- Products installed through the Data center editor use the common hardware catalogue and current market prices. They add compute units and GB of memory to the main training and inference pool. The job scheduler in Infrastructure has a dedicated annex. Its inventory remains separate.
- Three independent four-neighbor connectivity graphs carry electricity (MW), coolant (MW of heat rejection) and network traffic (Gbps). Every cable component shares the output of attached panels. Batteries provide backup during outages. Chillers and switches need power. Road-connected substations, renewable generation and emergency generators raise campus capacity.
- Power, network, health, staffing access, road connectivity and temperature constrain delivery. Isolated halls run at 65% throughput. Thermal throttling starts above 48°C. High heat accelerates daily wear. A failed rack needs servicing. Service access and the science bench depend on a walkable path from the door.
- The outdoor temperature uses a seasonal curve and a latitude adjustment. Humidity reduces cooling-tower effectiveness. Rack density, nearby fan alignment, immersion and coolant routes modify tile temperatures. These are game-balance models. The six overlays show the resulting conditions at each bay.
- Displayed operating costs are monthly estimates including equipment upkeep, local grid purchases and water. Cash is settled by the shared daily ledger. The equipment-only power readout uses a plus sign to distinguish added equipment from linked inventory.
- Blueprint copies use present-day prices, new hardware and first-tier upgrades. Placement fails atomically on collisions, unavailable models or a shortfall. Existing underfloor services stay in place. Dismantling recovers at most 25% of actual capital spend, scaled by condition.

## Delegation and saves

Auto mode services damaged equipment first and checks for training or inference shortfalls every three days. It considers additional racks, halls and substations in existing facilities. Its spend must fit the remaining monthly allowance and leave the full cash reserve. These controls apply to construction purchases. Other expenses can still lower cash. The adaptive policy initially sets a monthly allowance of 8% and reserves 40% of cash. Fixed limits are available. Review mode requests approval and Manual leaves decisions to the owner. Land proposals always wait for owner approval. The manager cannot open a campus or borrow.

Unedited facilities are reconstructed from a common template. Edited estates, the last twelve construction messages, up to eight named plans and one pending recommendation are saved under the application's versioned game state. Transferred companies start in Review. Temporary camera state and the one-step undo receipt stay local to the screen. The save validator checks tile bounds, source inventory links, occupancy, purchased price bounds, hall membership and route masks.

## Source and verification

- `site.ts` and `geometry.ts` describe compact grids, linked inventory and deterministic weather.
- `grid.ts` evaluates infrastructure, reports metrics and caches totals for repeated forecasts within a day.
- `orders.ts` quotes and validates orders, applies them atomically, and implements blueprints and undo.
- `manager.ts` handles the daily maintenance pass, capacity proposals, spending gates and thermal alerts.
- `Works.tsx` and `Authority.tsx` provide touch controls. The shared district renderer handles the canvas, projections, hit testing and animation.

Run `npm test -- src/works` from the repository root for the isolated module tests. Use the campaign tests to verify the integrated economy and save round trips.
