# EVOLVE session log

## 2026-12-17 · Foundation
Initialized an empty repository and installed the local TypeScript, Vite, React and Playwright toolchain. Edge is available. Added the original menu illustration and project conventions. See ROADMAP.md for work in order. No simulation or browser tests yet.

## Engine milestone
Implemented deterministic 12 Hz ecology, grid habitats and spatial bins, local sensors, recurrent neural decisions, inheritance and mating, births, deaths, speciation, interventions and telemetry. TypeScript and six model tests passed. The 600 s default seed trial ended with 1,182 living, 3,917 births and 240 recorded species. Three 1,800 s headless trials with 120 founders and cap 280 reached generation 23. Aurelia, Pelagic and Cobalt ended at 280, 78 and 280. Pelagic fell to two individuals. Herbivory was strongly favoured. Survival and complex behaviours are not guaranteed. Next connect worker, terrain, organism renderer and interface.

## Browser milestone
Connected the Web Worker and local renderer to the menu, scenario editor, playback, inspection, neural graph, interventions, history, tree, charts, procedural sound and IndexedDB. Production build and initial Playwright pass in Edge passed without errors at 1440 × 900. Inspected menu, configuration, world and overview screenshots. The initial river banks and mountain ridges show repetitive shapes. Next improve the terrain, run workflow and performance tests, verify persistence and document limitations.

## Validation and optimization
Replaced repeated shoreline circles with diffuse shallows, varied ridges, keyed visual randomness by cell and added local brush readouts. Cached overview sprites and short lineage gait cycles under heavy load. Preserved previous hidden state in the brain diagram. Added multi-generation traversal, chart scales, save validation and an optional standalone HTML build. Resolved Edge's module worker restriction for local files using a bundled classic Blob worker. Made room for the performance monitor after it blocked the final event tool in Playwright. Assigned ownership of the new .git directory to the project owner so Git opens without a trust override.

Eleven model tests passed. The extended Edge workflow passed all scenario starts, real brain input, output and weight comparisons, census CSV, God Mode tools, favourite, rename, clone, genome editing, import, identical state after load, total extinction, manual repopulation and invalid input handling without recorded console or page errors. Offline launch, autosave and continuation passed. Two-hour simulated trials reached generations 75, 70 and 67. All three converged to herbivores at the cap of 280. See README for the benchmark and scope. Next package a reproducible release and finish documentation.

## Delivery · 2026-12-17
The final build runs from EVOLVE.html or from a static site using dist/. README.md includes setup, feature scope, model equations, experimental constraints, limitations and benchmarks. Selected Edge captures are in screenshots/. The release archive includes source, tests, lockfile, artwork, static build, standalone build and documentation. No external publication was requested or performed.

The expanded Playwright production suite passed after the monitor overlap fix. The final standalone build passed the separate direct-file test, including the 60-second automatic save and continuation after reload. Benchmark at 1440 × 900 in headless Edge on the target hardware averaged 74.5 and 234.4 callbacks/s with 1,000 founders in starting and overview views. At 3,000 founders the adaptive renderer averaged 218.3 and 96.4. Measurement details and population changes appear in README.

### Remaining validation and future work
- The tested browser is Edge on Windows. The model ran for two simulated hours per seed. A multi-hour wall-clock UI soak, other browsers, every combination of controls and audio listening checks remain unverified.
- Investigate the strong diet bias and cap saturation with controlled food and carrion experiments. Preserve natural selection. Experiments demonstrated selection and branching, with no evidence claim for coordinated behaviour.
- The journal, sample series, relative lists and render caches are bounded. The catalogue still retains one summary per historical species. Consider paging rare fossil records to IndexedDB if extended runs require it. Very high density and map rebuilding can cost frames.
- Browser suspension can slow the simulation. Manual exports are the portable backup. Re-run npm test, npm run portable and the Edge workflows after changes.
