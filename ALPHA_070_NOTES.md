# Alpha 0.70 — The Machinery of State

Development build for **Republic: Rise of Nations**, based on the Alpha 0.50 `alpha-050` branch. Run `index.html` in a browser. The live `main` branch is deliberately unchanged.

## Delivered systems

- **Military command without micromanagement:** select a field marshal, defensive/balanced/mobile doctrine, mobilization level, and per-front strategic objective (hold, limited offensive, full offensive, capture capital, strategic withdrawal). Armies autonomously redeploy toward hostile frontiers, gain experience, incur resource costs, and update commanders' political prestige. Individual division design remains optional.
- **Government and ministerial delegation:** set economic, defense, interior, and foreign policy priorities; appointments use the existing cabinet. Minister competence and loyalty influence recurring outcomes. A potentially ambitious military leader can cause a civil–military crisis.
- **National budget and banking:** allocate funding to healthcare, education, infrastructure, welfare, defense, and security; manage corporate taxes, VAT, central bank rate, bond issuance, debt repayment, private-sector confidence, inflation, banking risk, and credit confidence. Weekly fiscal statements and a chart provide trends.
- **Society and parliamentary reforms:** dynamic population, employment, migration, healthcare, education, and private industries; vote on constitutions, press freedoms, labor law, welfare, conscription, and electoral systems. Bills require government control, fiscal resources and legislative intervals.
- **Critical decision events:** banking liquidity emergencies, civil–military confrontation and mass demonstrations interrupt gameplay and require a cabinet decision. Decisions persist across saves.
- **Preserved world and politics:** 20 fictional states, 303 provinces, map-first layout, diplomacy, international wars, coups, civil wars, opposition gameplay and intelligence from the preceding alpha. Supports importing Alpha 0.20, 0.30 and 0.50 saves into the new `republic070` slot.

## Architecture

`index.html` is the entrypoint. `alpha050.css` / `alpha050.js` retain the continent and prior systems. `alpha070.css` / `alpha070.js` contain the new simulation and inspector UI. A narrow, explicit `REPUBLIC050_SDK` exposes state and extension hooks; most of the Alpha 0.50 engine remains intact.

## Validation

- JavaScript syntax checked using Node.
- Chromium desktop and 390px mobile smoke tests with no uncaught page errors.
- Tested economy budget/tax/rate controls, cabinet directives, legislative voting, commander appointment, mobilization, defensive orders, war declarations, opponent restrictions, save/load, and time progression.
- Simulated 72 weekly state ticks and an emergency banking crisis with full resolution; confirmed the fiscal and demographic effects and persistence.

## Current limitations

This is **a development alpha, not the finished game**. The player still controls Aurelia only; most foreign states are AI-controlled. Warfare uses abstracted weekly province combat rather than tactical pathfinding. Economic and demographic numbers are game abstractions, not an externally validated macroeconomic model. Leader portraits remain stylized instead of the planned full illustrated asset collection. Balance, campaign onboarding, responsive performance and automated test infrastructure need further work.

## Publishing

This branch builds **on `alpha-050`**, not on the live `main`. Do not merge it into `main` without also integrating the Alpha 0.50 dependency and testing the combined GitHub Pages deployment.
