# AI universities and experimental models in Advanced 4.4

## Earning research skill

Go to **Models → Research → AI university**. The Faculty tab shows your total skill in each discipline, including your original specialists. It also shows your university payroll and campus upkeep. An AI university costs $25 million to open and $350,000 per month. Each of eight possible campuses has 100 seats. These hires do not use your 24 individual specialist positions.

| Group of 10 | Added skill | Monthly payroll |
| --- | ---: | ---: |
| AI scientists | 80 research | $180,000 |
| Safety reviewers | 60 safety | $140,000 |
| Kernel engineers | 20 CUDA | $160,000 |

Hiring or releasing a group costs one month of its salary up front. The payroll changes immediately. For example, a company at 345 research skill needs another 80 for 5T. One group of scientists would do it. Members of the original staff still contribute according to their skills, morale and traits. A university team contributes a fixed amount.

## Unlocking the next model

Start with **Models → Training → Family & architecture**. The parameter picker shows the team, equipment and working memory still needed. Select **Dataset mix & learning rate** to enable RLHF. For 5T and beyond, choose MoE and use an InfiniBand switch or global rack. In a new Career, higher AGI studies also require player progression. Open **Models → Research → AGI research** to see your current study.

| Model | Total research | Minimum training memory | Study required |
| --- | ---: | ---: | --- |
| 5T | 425 | 5,000 GB | None |
| 10T | 490 | 10,000 GB | None |
| 50T | 565 | 50,000 GB | None |
| 100T | 650 | 100,000 GB | Independent safety trials |
| 250T | 900 | 250,000 GB | Distributed reasoning |
| 500T | 1,450 | 500,000 GB | Long memory audit |
| 1Q | 2,100 | 1,000,000 GB | Agent coordination |

One quadrillion parameters equals 1,000 trillion. These are fictional game technologies. To advance beyond 100T, finish all four existing AGI studies, including the AGI demonstration. Then open **AI university → Trials**. For each trial, keep an RLHF model with the specified design in your library. You can continue serving another model during the experiment.

| Trial | Previous model with RLHF | University scientists | Total safety | Cost | Days |
| --- | --- | ---: | ---: | ---: | ---: |
| Distributed reasoning | 100T | 40 | 240 | $3B | 30 |
| Long memory audit | 250T with at least 128K context | 100 | 360 | $8B | 50 |
| Agent coordination | 500T with at least four agents | 200 | 540 | $18B | 75 |

Each experiment also needs 10,000 active compute units, the minimum memory for the previous model and the research skill for the next model. Tap an unmet condition to go to the relevant department. A trial reduces available training throughput by 10%. If conditions fail, elapsed days are preserved until you restore them. The trial fee is separate from training costs.

## Design choices and distillation

Under **Models → Training → Personality & distillation**, check the cost, time and VRAM multipliers as you change the model. These are applied to the standard version of the same run.

- Concise answers reduce inference demand. Creative answers suit media. Socratic answers improve reasoning. Matching a voice to its specialty improves launch reach and Arena Elo.
- Memory increases reach, science scores and VRAM use. Context windows up to 2,048K improve reasoning at a cost in GPU time and memory. Agents help coding tasks, especially in Agents and Robotics. The settings simulate model behavior entirely offline.
- A larger model of the same specialty can teach a smaller version. Distillation reduces training work by 40%, adds 0.18 to the base data cost multiplier and gives a bounded quality bonus related to teacher Elo. Changing size or specialty clears incompatible teachers.
- Review serving VRAM separately from the minimum for training. Large models can use more memory than the facility has even after training succeeds. Test a smaller student model or improve inference capacity before deploying to a billion users.

## Save compatibility and tests

Existing companies and training runs need no conversion for these features. Missing university data means zero new spending. Models without a profile use Neutral, Session, 8K and zero agents. The original AGI stage numbers remain unchanged. University records and model settings are checked on import. Historical profiles store design choices and optional teacher IDs, never test messages.

Run `npx vitest run src/sim src/research`. The research suite checks legacy saves, seat limits, payroll, invalid data, trial pauses, teacher eligibility, training and reloads of a synthetic billion-user company created from the archived v2 fixture. It does not require your save.
