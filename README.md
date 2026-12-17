# EVOLVE

A local artificial life sandbox for modern desktop browsers. Start with random founders, watch their descendants compete for resources, or intervene and compare the resulting lineages. All neural processing, rendering, sound and storage run on your machine.

![EVOLVE running in Edge](screenshots/world.png)

## Play

**From the ZIP**, extract the folder and open **EVOLVE.html** in Microsoft Edge. It contains the artwork, fonts, application and worker. No installation, account, internet connection or server is needed to play this edition.

**From source**, use Node.js 22.21 or compatible and npm. On Windows PowerShell, use `npm.cmd` if scripts are restricted.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. To run the production build locally, use `npm run build` then `npm run preview`. To regenerate the standalone file, use `npm run portable`. This also rebuilds `dist/`.

**Static hosting** works by copying the contents of `dist/` to a static host, including a GitHub Pages project site. The relative base supports subpaths. Serve the JS modules and worker with the appropriate JavaScript MIME type. Keep `NOTICE.txt` with that distribution. A locally opened HTML file and a hosted app use different browser storage. Transfer experiments with Export simulation and Load Simulation → Import simulation.

## A first experiment

1. Choose **New Simulation** and start the default **Aurelia** world. Press **5** for 10×. Watch the population and species counts, then press Space to pause.
2. Select an animal. Toggle **Senses**, then open **Neural Network**. Point at a link to see its weight and source value. Single-step with the period key after closing the dialog.
3. Save a baseline. Use **G** to paint a forest or change local temperature. Adjust the radius and strength. A readout by the pointer shows local stock, temperature and fertility.
4. Use **Analytics** to inspect census history and export CSV. In **Tree of Life**, select a branch or choose a species, including an extinct one. Load the baseline and try a different intervention.

| Controls | Action |
| --- | --- |
| Wheel, +, −, drag, WASD | Zoom or move the camera |
| Minimap, Follow, Fit world | Jump to a location, track an animal or see the whole habitat |
| Space, period | Pause, resume or advance one fixed step |
| 1 through 7 | 0.5×, 1×, 2×, 5×, 10×, 50×, Max |
| G, L, T | God Mode, overlays, tree |
| Left click or drag, right drag | Apply a selected brush or pan while painting |
| H, F, M | Observation mode, fullscreen, mute |
| Escape | Close the current panel or open the simulation menu |

The speed beside Max is achieved simulation seconds per real second. High speed can be CPU-limited. Pause before editing if exact timing matters. Panels allow the world to keep running. Returning to the title menu pauses the world.

### What is included

- **Eight scenarios** cover random founders, abundant resources, scarcity, separated islands, gradual cooling, a scheduled catastrophe, alien climate and custom parameters. The Great Extinction explicitly uses designed founders with randomized ages, plant-biased diets and positive feeding and reproduction biases. At 90 simulated seconds each mortal faces an 88% elimination probability.
- **Ten biomes** vary in temperature, drag, moisture, visibility, hazard, stock and productivity. Vegetation spreads and recedes. Climate includes daily and seasonal variation, rain, snow, drought, heat and cold. Each map depends on the seed and scenario.
- **Inspection** includes animated anatomy, physiology, behaviour, travel, kills, food, genealogy, mutations, live neural state, vision and smell. Lime marks the strongest edible sample, coral the nearest visible neighbour, violet the strongest local signal and white the forward terrain probe. These refer to the last sensory pass before movement.
- **Interventions** include cloning, design, mutation, healing, immortality, removal, food, terrain, water, islands, barriers, local productivity, temperature and nine disaster tools. Violet fever is an abstract random damage pulse. Mass extinction applies globally. Immortals survive. After total extinction time stops until you deliberately introduce life, restore or restart.
- **Analysis** includes signed synapses, census charts, CSV, population and dietary groups, seven map overlays, navigable events, milestones and a tree with lineage-specific portraits, mean genes, founding differences and population histories. Population leadership uses the largest current census. The champion is the best reproductive record observed in census samples.
- **Local controls** include sound off by default, eight procedural audio channels, three quality levels, a performance monitor, observation mode, adjustable seed and population parameters, world import and export, autosave and manual slots. The title artwork is an illustration with a small separate simulated population. It does not seed a new experiment.

[Title](screenshots/menu.png) · [Inspection](screenshots/inspector.png) · [Neural network](screenshots/brain.png) · [Tree](screenshots/tree.png) · [Analytics](screenshots/analytics.png)

## How the simulation works

The model is an artificial ecology in abstract units. Its outcomes describe this rule set. It has no calibrated biological predictions or explicit fitness score.

### Clock, perception and actions

`src/worker.ts` owns the world. `src/engine.ts` advances exactly 12 steps per simulated second, irrespective of display speed. The scheduler budgets integer steps, yields regularly and limits catch-up after stalls. It never advances the model by an enlarged physics step. Camera movement, panel layout and rendering do not consume the seeded random stream.

At each tick, the environment updates a fraction of the resource field. The engine rebuilds a spatial index using typed linked lists in six-unit bins. All agents sense the pre-movement world before any forward passes. They perceive a finite visual cone, a local olfactory disc, a short terrain probe and internal state. The nearest visible animal and strongest smelled food and signal are the samples exposed to the network. Visibility varies by daylight, weather, biome and genes. Barriers impede movement. There is no ray-traced occlusion.

`src/brain.ts` implements a tanh network per creature. With H allocated hidden units the genome contains 28H weights. Eighteen inputs include the previous memory output and a constant bias. Each hidden unit has 18 incoming weights and one recurrent self-weight. Nine outputs have H weights each. Neural density determines the active subset. The padded units allow crossover across differently expressed brains.

```text
hidden[j,t] = tanh(dot(input[t], W[j]) + R[j] * hidden[j,t-1])
output[k,t] = tanh(dot(hidden[t], V[k]))
input[memory,t+1] = output[memory,t]
```

Outputs determine thrust, signed turning, acceleration, eating, striking, reproduction, resting, signalling and memory. Physics constrains their consequences. Movement, large bodies, expensive senses and active neurons draw energy. Armour slows travel. Efficiency reduces demand and bite throughput. Consumption removes local vegetation or carrion. Damage, depleted energy and age affect survival. Action order rotates each tick to distribute resource priority.

### Reproduction and classification

`src/genetics.ts` generates 25 normalized physical and neural-expression traits and a separate weight vector. Founders share related body plans within a small set of groups and receive independent random controllers. A mature individual must activate reproduction and afford the payment plus a reserve. Compatible nearby co-parents can contribute energy and recombine genes. Otherwise a single parent transmits its genome. The child receives a fraction of the investment. Independent stochastic mutations perturb traits and neural weights. There is no lifetime weight training, goal-seeking script or improvement bonus for elapsed time.

A child's root-mean-square trait distance from the parent species' founding phenotype above 0.105 triggers a search among living daughter branches within 0.074. Otherwise a new daughter branch is recorded. Species classification uses physical and neural-expression traits, excluding the weight vector. The thresholds are a modelling choice. Asexual descendants can share exact genes when mutation is disabled. A player clone intentionally copies its original. Intervention flags propagate down modified lineages. A designed organism's number of hidden units must match its world.

### Rendering, history and saves

React owns the interface. `src/view.ts`, `terrain.ts` and `organism.ts` draw the world directly with Canvas 2D and interpolation. Texture generation uses a separate seed. Camera culling, cached terrain, quantized overview sprites and cached lineage gait cycles in crowded views control drawing cost. Selecting or zooming in restores individual detail. The model still runs for offscreen animals.

`src/stats.ts` samples every three simulated seconds initially. At 769 records the series retains alternating samples, including the origin, and doubles the interval. Rates reflect their original collection windows. Diversity is the square root of the mean population variance over the 25 traits. Predator and herbivore counts classify inherited diet above 0.66 and below 0.36. Speed is observed movement speed, size and efficiency are normalized loci, and lifespan averages completed lives. CSV includes sample times, individual and lineage record IDs, metrics and a count column for every species.

The event journal retains up to 1,200 recent entries, death archives up to 12,000 individuals, direct child lists up to 128 IDs and the family browser up to 600 relatives per direction. The full species catalogue retains one record per identified branch so extinct branches remain inspectable. Its size, CSV width and save size grow with speciation. Short-lived branches may fall between census samples. Changes to live state appear before the next historical census.

`src/storage.ts` uses IndexedDB with separate save metadata. Saves include random state, fixed tick, genes, recurrent state, climate, terrain, sensors, genealogy, effects and history. Loading restores a paused world. The optional rolling autosave runs every 60 real seconds while a non-extinct world is open. Manual slots and JSON export preserve separate experiments. Preferences and saved designs use local storage. Browser data clearing or quota limits can remove or block saves. Keep an export for important worlds. Import accepts the current schema up to 150 MB.

## Verification

Run the following on the checked-out project. The Playwright scripts use installed Microsoft Edge on Windows and Playwright Chromium elsewhere. For other platforms install Chromium once with `npx playwright install chromium`.

```sh
npm test
npm run soak -- 7200
npm run portable
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

In another terminal, with the preview still running, use the commands below. The URL can be overridden with the URL environment variable.

```sh
npm run browser
npm run test:portable
npm run benchmark
```

The browser tests capture PNGs in `artifacts/`. The standalone test waits through a real autosave cycle. Run the benchmark alone. Measured values below are from this development machine on 17 December 2026.

### Performance

Windows, Intel Core i7-12700K, RTX 3060 Ti detected through ANGLE D3D11, 32 GB RAM, headless Edge 159.0.4402.55, 1440 × 900 viewport, high quality, Aurelia seed. Each normal-speed sample measured five seconds of animation callbacks after a 1.4-second settling period. The last column reports the frame rate sampled by the application's renderer at the end of the interval. Browser callback rates can exceed physical display refresh. These are short trials.

| Starting population and cap | View | Mean callbacks/s | 95th percentile frame interval | Renderer FPS |
| ---: | --- | ---: | ---: | ---: |
| 1,000 | Starting camera | 74.5 | 16.8 ms | 78 |
| 1,000 | Whole map | 234.4 | 4.3 ms | 235 |
| 3,000 | Starting camera | 218.3 | 8.3 ms | 200 |
| 3,000 | Whole map | 96.4 | 12.9 ms | 100 |

The crowded starting view at 3,000 activates the cached lineage animation path. This explains the higher frame rate and trades some visual variation for throughput. Before caching, mean overview rates were 33.0 and 6.6 callbacks/s. At Max the renderer drops toward 30 FPS. The final observed speed was 34.76× with 1,000 living and 11.18× with 1,728 survivors of the 3,000-founder trial. Population changed during those trials. The 50× setting is a request, and achieved speed depends on load.

### Two-hour simulated trials

`tests/soak.ts` ran each seed for 86,400 steps in Node with 120 founders, width 64, cap 280 and other defaults. Generation is the highest living at the end.

| Seed | Minimum living | Final living | Births | Generation | Recorded species | Extinct species |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Aurelia | 76 | 280 | 9,605 | 75 | 624 | 569 |
| Pelagic | 1 | 280 | 7,668 | 70 | 527 | 517 |
| Cobalt | 27 | 280 | 9,278 | 67 | 612 | 551 |

All three ended entirely herbivorous. These seeds demonstrate strong dietary selection and a tendency to saturate the cap. Complex hunting, cooperation, migration and long-term coexistence remain open experimental questions. The controlled zero-mutation test independently checks differential reproduction and survival. Some worlds can fail.

The 11 model tests cover decisions, recurrent memory, sensor isolation, resource budgets, inheritance, mutation, crossover, selection, branching, extinction, brush effects, scenario progression, history compaction, rejected snapshots and deterministic continuation. The Edge tests exercise the UI, match actual neural and census values to exported data, compare complete paused worlds after save/load and import, and check errors. See [PROGRESS.md](PROGRESS.md) for the session log.

### Limits

- Browser background timers may slow or suspend the worker. Closed tabs do not advance. On resumption the scheduler limits catch-up to avoid a burst of work. For unattended observation leave the tab visible and the computer awake.
- The two-hour tests used accelerated model time. A multi-hour wall-clock UI soak, cross-browser testing, and listening tests for the procedural mix remain outstanding. File-origin storage policies vary between browsers. Use the hosted build if local storage is unavailable.
- The app targets desktop input. Extreme clustering increases neighbour-query cost. Very long runs accumulate species records, and large exports, brush edits and terrain rebuilds can temporarily reduce frame rates.
- Terrain rules use a discrete field underneath smoothed artwork. Colours, animated poses and visual effects are interpretive. Food specks show a subset of resources. Use overlays and the brush readout for analysis.

## Project files

[AGENTS.md](AGENTS.md) preserves architectural decisions and conventions. [ROADMAP.md](ROADMAP.md) tracks feature scope. [ART.md](ART.md) documents the generated menu background and original prompt. The application uses local Inter and Space Grotesk fonts and Lucide icons. [Third-party notices](public/NOTICE.txt) cover distributed code and fonts.
