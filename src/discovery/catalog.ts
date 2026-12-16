// The array order of branches and rows is part of the save format. Append only.
// Numbers here represent game balance. Experimental technologies are fictional.
export const benefits = {
  training: 'Training speed',
  inference: 'Inference rate',
  growth: 'Customer demand',
  cooling: 'Cooling capacity',
  reliability: 'Reliability',
  power: 'Power savings',
  pace: 'Research speed',
  licensing: 'Royalty rate',
  retention: 'Staff retention',
  skill: 'Training yield',
  resilience: 'Emergency savings',
  productivity: 'Team effectiveness',
} as const
export type Benefit = keyof typeof benefits
type Row = [name: string, benefit: Benefit, detail: string]
function branch(label: string, code: string, color: string, rows: Row[]) {
  return { label, code, color, rows }
}
export const fields = [
  branch('Semiconductors', 'Si', '#80d9ff', [
    ['Die telemetry', 'reliability', 'Log temperature gradients across each die to detect wear earlier.'],
    ['Shared cache', 'inference', 'Keep repeated attention keys close to the accelerator cores.'],
    ['Power gating', 'power', 'Sleep unused matrix units between bursts of work.'],
    ['Chiplet bridge', 'training', 'Move gradients over short, high-bandwidth interconnects.'],
    ['Spare lanes', 'reliability', 'Remap failing traces through spare lanes on the package.'],
    ['Stacked SRAM', 'inference', 'Feed parallel decoders from stacked memory.'],
    ['Yield analysis', 'pace', 'Use wafer maps to narrow the next design experiment.'],
    ['Optical die links', 'training', 'Test light-based interconnects between accelerator chiplets.'],
    ['Modular foundry IP', 'licensing', 'Package compatible chiplet designs as a foundry design kit.'],
  ]),
  branch('Artificial intelligence', 'AI', '#baabff', [
    ['Data curriculum', 'training', 'Order examples by complexity and spend fewer steps on easy cases.'],
    ['Expert routing', 'inference', 'Balance sparse expert traffic to reduce hot spots.'],
    ['Preference sets', 'growth', 'Bring customer preferences into supervised evaluation.'],
    ['Layer replay', 'training', 'Recompute selected layers to save memory during long runs.'],
    ['Tool evaluation', 'growth', 'Benchmark tool use against customer support tasks.'],
    ['Live batcher', 'inference', 'Fill empty batch slots between decoding steps.'],
    ['Reward calibration', 'reliability', 'Test a reward signal against a holdout set before each release.'],
    ['Recurrent memory', 'inference', 'Prototype a compact memory bank for long conversations.'],
    ['World models', 'pace', 'Explore a learned environment for testing new agents.'],
  ]),
  branch('Cooling systems', 'HX', '#68dce7', [
    ['Inlet sensors', 'cooling', 'Track inlet air along rack faces to balance the fan curves.'],
    ['Cold aisles', 'cooling', 'Separate inlet and exhaust to limit recirculation.'],
    ['Plate testing', 'reliability', 'Test cold plate seals under normal changes in pressure.'],
    ['Free cooling', 'power', 'Divert cool outdoor air through a filtered heat exchanger.'],
    ['Dual loops', 'reliability', 'Keep an independent cooling circuit available during maintenance.'],
    ['Warm water', 'cooling', 'Use a higher coolant return temperature to reject more heat.'],
    ['Pump tuning', 'power', 'Match flow rate to the measured thermal load.'],
    ['Microchannels', 'cooling', 'Test fine channels directly beneath the hottest chip regions.'],
    ['Loop standards', 'licensing', 'License a common interface for modular manifold assemblies.'],
  ]),
  branch('Energy efficiency', 'EE', '#ffcf84', [
    ['Load tracing', 'power', 'Expose idle power waste by sampling each distribution branch.'],
    ['Smart clocks', 'inference', 'Shift frequency headroom toward latency-sensitive requests.'],
    ['DC distribution', 'power', 'Reduce the number of conversions from mains to rack.'],
    ['Batch windows', 'training', 'Group jobs by memory demand to avoid restart overhead.'],
    ['Busbar profiles', 'reliability', 'Catch uneven currents before connectors overheat.'],
    ['UPS economy', 'power', 'Bypass idle conversion stages under stable grid conditions.'],
    ['Surge reserve', 'resilience', 'Share short-duration reserve capacity across adjacent halls.'],
    ['Adaptive voltage', 'power', 'Use a prototype controller to find stable voltages under load.'],
    ['Metering IP', 'licensing', 'License a power metering design for mixed server fleets.'],
  ]),
  branch('Renewables', 'RE', '#9add8d', [
    ['Solar forecast', 'power', 'Match flexible work with expected midday generation.'],
    ['Wind forecasts', 'power', 'Estimate the next wind ramp to avoid unnecessary generator starts.'],
    ['Cell balancing', 'reliability', 'Equalize charge across battery cells to reduce early failures.'],
    ['Roof recovery', 'cooling', 'Use roof arrays as shade over mechanical equipment.'],
    ['Demand response', 'resilience', 'Coordinate reductions in noncritical load during grid alerts.'],
    ['Storage dispatch', 'power', 'Combine generation forecasts with battery state of charge.'],
    ['Green tariffs', 'growth', 'Offer auditable low-carbon service options to customers.'],
    ['Seasonal storage', 'reliability', 'Trial an experimental long-duration energy store.'],
    ['Grid controller', 'licensing', 'License controls for local renewables and storage.'],
  ]),
  branch('Networking', 'NET', '#80c2ff', [
    ['Fiber survey', 'reliability', 'Map brownouts to optical signal loss on aging fiber runs.'],
    ['Queue pacing', 'inference', 'Reduce request stalls with paced traffic at the edge.'],
    ['Gradient rings', 'training', 'Use ring reductions for large batches distributed across hosts.'],
    ['Local peering', 'growth', 'Move the point of exchange closer to major customers.'],
    ['Fabric telemetry', 'training', 'Trace collective operations that stall on a slow link.'],
    ['Path diversity', 'reliability', 'Reserve physically independent paths around maintenance areas.'],
    ['Topology planner', 'productivity', 'Simulate cable runs before the installation crew arrives.'],
    ['Light switching', 'inference', 'Evaluate optical circuits for time-sensitive exchanges.'],
    ['Routing licenses', 'licensing', 'Provide a portable scheduler for commercial fabrics.'],
  ]),
  branch('Robotics', 'BOT', '#ffac87', [
    ['Aisle mapping', 'productivity', 'Teach inspection carts to navigate the service corridor.'],
    ['Parts carts', 'productivity', 'Dispatch replacement parts to maintenance teams on demand.'],
    ['Inspection arms', 'reliability', 'Photograph indicator panels and flag equipment changes.'],
    ['Guided assembly', 'skill', 'Provide apprentices with guided practice in a mock server room.'],
    ['Remote service', 'resilience', 'Let technicians operate mobile tools without crossing a closed aisle.'],
    ['Robot training', 'training', 'Reuse training traces across identical robot cells.'],
    ['Motion library', 'pace', 'Reuse verified motion sequences in the engineering lab.'],
    ['Dexterous repair', 'reliability', 'Trial a service robot for delicate component exchanges.'],
    ['Mobile platforms', 'growth', 'Demonstrate a common robotics platform to commercial buyers.'],
  ]),
  branch('Automation', 'OPS', '#95ecbc', [
    ['Shift planner', 'retention', 'Prepare predictable schedules and avoid irregular overtime.'],
    ['Work templates', 'productivity', 'Organize routine work into reusable checklists.'],
    ['Onboarding', 'skill', 'Give each recruit a simulated console for practice.'],
    ['Run scheduling', 'pace', 'Keep experimental benches occupied between tests.'],
    ['Team matching', 'retention', 'Match mentors to staff who need their specialization.'],
    ['Machine vision', 'productivity', 'Automate inspection of replaced rack components.'],
    ['Load matching', 'power', 'Place low-duty background work on active machines.'],
    ['Virtual factory', 'pace', 'Test a factory simulation before running new experiments.'],
    ['Control suite', 'licensing', 'License a set of validated operations templates.'],
  ]),
  branch('Cybersecurity', 'SEC', '#ff94b0', [
    ['Asset register', 'resilience', 'Give response teams a current inventory of services and owners.'],
    ['Recovery drills', 'reliability', 'Rehearse restoration and measure recovery time.'],
    ['Privacy reviews', 'growth', 'Show buyers how the company protects their records.'],
    ['Backup audits', 'reliability', 'Verify that offline records can restore a clean service.'],
    ['Safety coaching', 'skill', 'Train teams to report unusual behavior early.'],
    ['Continuity plan', 'resilience', 'Assign recovery priorities before an incident.'],
    ['Trust program', 'growth', 'Publish independent assurance reports for major clients.'],
    ['Resilience twin', 'resilience', 'Trial simulated incidents in an isolated continuity exercise.'],
    ['Assurance kit', 'licensing', 'License the audit framework to other operators.'],
  ]),
  branch('Quantum systems', 'Q', '#cdb1ff', [
    ['Noise simulator', 'pace', 'Model noisy outcomes with a conventional simulator.'],
    ['Cryostat model', 'cooling', 'Trial cryogenic insulation for low-temperature instruments.'],
    ['Error budgets', 'reliability', 'Estimate acceptable readout noise across a small test array.'],
    ['Photon storage', 'pace', 'Test a simulated optical buffer for experimental runs.'],
    ['Qubit calibration', 'reliability', 'Reduce unstable calibration cycles in an experimental testbed.'],
    ['Hybrid solver', 'training', 'Trial a mixed classical and quantum optimization model.'],
    ['Control layers', 'productivity', 'Share prototype instrumentation across laboratory teams.'],
    ['Quantum sampler', 'inference', 'Explore research-only sampling methods in a simulator.'],
    ['Lab licensing', 'licensing', 'License the experimental control suite to research institutes.'],
  ]),
  branch('Advanced materials', 'MAT', '#b2cce4', [
    ['Joint inspection', 'reliability', 'Inspect solder joints after repeated thermal cycling.'],
    ['Gap fillers', 'cooling', 'Reduce the thermal resistance of uneven mounting surfaces.'],
    ['Low-loss cable', 'power', 'Test conductors with lower distribution losses.'],
    ['Vapor chambers', 'cooling', 'Spread heat away from dense accelerator modules.'],
    ['Surface coatings', 'reliability', 'Protect connectors in humid air.'],
    ['Recycled frames', 'growth', 'Provide buyers with verified recycled-material content.'],
    ['Bond analysis', 'pace', 'Predict weak bonds from a smaller number of destructive tests.'],
    ['Diamond plates', 'cooling', 'Trial a synthetic diamond heat spreader on experimental hardware.'],
    ['Bond patents', 'licensing', 'License the material interface to packaging partners.'],
  ]),
  branch('Scientific computing', 'SCI', '#f7c183', [
    ['Vector kernels', 'training', 'Use a vector math library for simulation and training.'],
    ['Sparse solvers', 'inference', 'Skip empty regions of sparse matrices.'],
    ['Data provenance', 'reliability', 'Track transformations across scientific datasets.'],
    ['Batch sampling', 'pace', 'Estimate promising trial designs before a full simulation.'],
    ['Open benchmarks', 'growth', 'Share reproducible simulation results with universities.'],
    ['Precision policy', 'power', 'Reserve higher precision for sensitive parts of calculations.'],
    ['Checkpoint tools', 'resilience', 'Preserve long scientific runs through scheduled maintenance.'],
    ['Climate emulator', 'pace', 'Evaluate a surrogate model for long-range climate experiments.'],
    ['Materials solver', 'licensing', 'License a research solver to industrial design labs.'],
  ]),
]

// Each field has a common foundation and two paths. A joint project at
// position 5 joins both paths, while the right branch can go deeper alone.
const parents = [[], [0], [0], [1], [2], [3, 4], [4], [5], [5, 6]]
const investments = [2400, 12000, 15000, 75000, 95000, 420000, 540000, 2100000, 6200000]
const durations = [6, 11, 14, 24, 29, 45, 53, 74, 96]
const strength = [1, 1.5, 1.5, 2, 2.5, 3.5, 3, 4, 5]
export const projects = fields.flatMap((field, fieldIndex) =>
  field.rows.map(([name, benefit, detail], position) => {
    const experimental = fieldIndex === 9 || position > 6
    const multiplier = fieldIndex === 9 ? 4 : 1
    const boost =
      strength[position] *
      (benefit === 'power'
        ? 0.45
        : benefit === 'growth'
          ? 0.65
          : benefit === 'resilience' ||
              benefit === 'skill' ||
              benefit === 'licensing' ||
              benefit === 'retention'
            ? 2
            : 1)
    const needs = parents[position].map((i) => 9 * fieldIndex + i)
    // An advanced quantum program requires a working scientific simulator first.
    if (fieldIndex === 9 && position === 0) needs.push(11 * 9 + 3)
    return {
      id: 9 * fieldIndex + position,
      field: fieldIndex,
      position,
      name,
      detail,
      benefit,
      boost: Math.round(boost * 100) / 100,
      cost: Math.round(investments[position] * multiplier * (1 + fieldIndex * 0.04)),
      days: Math.ceil(durations[position] * Math.sqrt(multiplier)),
      needs,
      experimental,
      labs: Math.max(0, Math.floor((position - 1) / 2)) + (fieldIndex === 9 ? 1 : 0),
      risk: Math.round((experimental ? 22 : 6) + position * 2),
    }
  }),
)
export type Project = (typeof projects)[number]
