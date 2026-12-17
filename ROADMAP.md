# EVOLVE roadmap

Checkboxes describe implementation. See PROGRESS.md for measured coverage and remaining validation.

## 1 · Simulation foundation
- [x] Local single-player browser sandbox with reproducible seeds, independent real-time worker, fixed timestep, spatial partitioning and efficient arrays. Run unattended, collapsed and zoomed out. No account, paid API, backend or external AI.
- [x] Primitive randomly initialized populations, competition, real consumption, damage, ageing, reproduction, death and player-directed recovery from total extinction (restart, introduce or restore). Never silently replace organisms.

## 2 · Neuroevolution
- [x] Unique inherited genomes for size, speed, acceleration, strength, armour, health, energy, efficiency, vision range and angle, smell, maturity, reproduction cost, lifespan, heat and water tolerance, diet, colour, anatomy and neural weights. Trade off mass, speed, sensors, armour, brain size and specialization.
- [x] Local recurrent neural controller for each organism. Hunger, reserves, health, age, temperature, food, neighbour distance, direction and size, obstacles, water, damage, readiness, velocity, signals and memory drive thrust, turning, acceleration, eating, attack, reproduction, rest, signalling and memory.
- [x] Allow hunting, herding, scavenging, ambush, avoidance, territoriality, cooperation, migration, cannibalism and resource competition through selection alone. No guaranteed strategies or scripted rewards.
- [x] Configurable mutation, crossover and differential reproduction. Genetic distance and ancestry define species with unique scientific names and identifiers. Track branching, shared ancestors, diversity, extinction and successful lineages.

## 3 · Ecosystem balance
- [x] Temperature, food, resistance, water, visibility, hazards and regeneration depend on biome. Resources deplete and recover. Forests spread and can be destroyed. Day, night, seasons, variable weather, rain, snow, drought and temperature shifts.
- [x] Tune founders and resource flux with multi-seed generation trials. Confirm change by selection, emergence and extinction.

## 4 · World and organisms
- [x] Large organic top-down seeded landscapes with grassland, dense forest, desert, mountain, lake, river, swamp, snow, beach and volcanic terrain. Smooth boundaries, animated water and vegetation, ambient particles, shadows and weather.
- [x] Smooth wheel zoom from overview to specimen, drag and WASD pan, follow and navigable minimap.
- [x] Genotype-driven family resemblance, body profiles and segments, eyes, antennae, tails, fins, legs, spikes, armour plates, horns, colour patterns and luminous markings. Animate gait, tail, undulation, breathing, eating, striking, resting, reproduction and death. Simplify at distance.

## 5 · Inspection
- [x] Floating live portrait with unique name, ID, species, generation, age, parents, offspring, health, hunger, energy, speed, diet, activity, travel, kills, food, reproductive success, genes, inherited mutations and tolerances.
- [x] Follow, rename, favourite, ancestors and descendants, clone, edit and save genome, sensory overlay, immortality. Report player-modified organisms in statistics.
- [x] Interactive real brain diagram with inputs, hidden and output units, signed weights, live activation, illuminated links, recurrent memory, hover functions and values. Show exact sensed targets.

## 6 · Interface
- [x] Fullscreen original helix identity, dark glass, cyan and turquoise accents, refined type and icons, transitions, glow and collapsible panels. Animated ecosystem menu with New Simulation, Continue Simulation, Load Simulation, Scenario Presets, Settings and How It Works.
- [x] Pause, play, single step, 0.5×, 1×, 2×, 5×, 10×, 50× and maximum. Measure achieved speed, lower render cadence at speed, keyboard shortcuts, tooltips, observation mode.
- [x] Optional procedural nature, water, wind, rain, creature, disaster, interface audio and ambient music with channel levels and master mute.

## 7 · Intervention
- [x] Brush radius and intensity. Spawn random and custom organisms, clone, kill, heal, force mutation, introduce and remove species, place food.
- [x] Paint all terrain, lakes, rivers, forests, clear vegetation, local heat and cold, barriers, islands and food regeneration.
- [x] Visible meteor, wildfire, flood, drought, ice age, heatwave, volcanic eruption, mass extinction and abstract fictional disease with real consequences.

## 8 · Analytics and history
- [x] Live interactive historical charts and CSV for total and species counts, births, deaths, extinctions, lifespan, neural characteristics, size, speed, efficiency, diversity, mutation frequency, food, temperature, predator and herbivore balance, modified counts and species and individual records.
- [x] Population, food, temperature, species, deaths, movement and diversity overlays.
- [x] Pan, zoom and select a tree of founders, branches, extinct and living species, shared ancestors, population sizes and major genetic changes. Species portraits, origins, lineage, census history, mean genes, habitat, closest living relatives and extinction time.
- [x] Navigable event feed, world history and optional milestones from actual events including divergence, extinction, new population and age records, mutations, dominance changes, drought and catastrophes.

## 9 · Worlds and persistence
- [x] Configure size, initial population, cap, mutation, food, regrowth, environmental difficulty, season length, brain complexity, reproductive and metabolic costs and seed.
- [x] Primordial Soup, Paradise, Survival of the Fittest, The Archipelago, Ice Age, The Great Extinction with explicitly described established founders, Alien World and Custom World.
- [x] IndexedDB manual and automatic saves, continue, load, restart, export and import with exact state replay.

## 10 · Optimization, verification and delivery
- [x] Bounded census, journal and family history with a retained species catalogue, efficient inference and drawing, adjustable quality, performance monitor, background handling and limitations.
- [x] Headless multi-seed selection, sensory isolation, decisions, inheritance, mutation, resource budgets and regeneration, extinction, speed parity, statistics, long-run and save tests.
- [x] Playwright exercise core workflows, inspect real network and chart values, capture and refine visuals, check console and benchmark 1,000 and several thousand creatures. Target 60 FPS on i7-12700K, RTX 3060 Ti and 32 GB.
- [x] Exercise controls across the eight scenarios, including brushes, speed, save/load, offline play and extinction recovery. Record unverified combinations in PROGRESS.md.
- [x] Source, running preview, static build, ZIP, README with setup, architecture, algorithm, features, measured performance and limitations. Maintain AGENTS, ROADMAP, PROGRESS and milestone commits.

## Extended validation
- [ ] Verify every UI control across supported configurations and confirm target hardware performance over multi-hour wall-clock sessions.
- [ ] Compare browsers, listen to the sound mix over a long session and measure memory growth in the retained species catalogue.
