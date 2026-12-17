# EVOLVE engineering guide

Build a local, desktop-first artificial life sandbox. Read ROADMAP.md and PROGRESS.md before resuming. Keep the world playable, the controls useful and every measurement traceable to simulated state.

## Architecture
- TypeScript modules and Vite with a relative production base. React owns the control surfaces. A dedicated worker owns the authoritative World. Keep the simulation importable headlessly without DOM, timers or browser APIs.
- Use seeded randomness and integer fixed steps. Wall time determines how many steps to request. It must never enter ecology or physics. Keep cosmetic randomness separate. All state needed for exact continuation belongs in the versioned snapshot.
- Local bins restrict perception. Neural decisions use local sensors, physiology and recurrent state only. Rules translate actions into costs and physical outcomes. Never script strategies, award time-based fitness, fabricate history or reseed a failed population.
- Use cached Canvas 2D terrain, culling, zoom-dependent detail and interpolated positions. Keep the draw loop outside React. Bound history and signal when samples are thinned. Use IndexedDB for worlds, Web Audio for sound and local assets. No remote runtime dependencies.
- Keep primary views spacious, legible at desktop sizes and operable by keyboard. Use the same cyan controls and dark surfaces across tools. Distinguish interventions from natural outcomes.

## Workflow
- Use npm ci, npm run dev, npm test, npm run soak, npm run build and npm run browser. On Windows with restricted scripts use npm.cmd. Use Prettier on source. Use descriptive typed interfaces, short domain functions, explicit units and comments for scientific assumptions. Keep version migration and import validation in step with schema changes.
- Exercise the actual production UI with Playwright, inspect captures, and record seed, sample length and machine context for benchmarks. Test replay when changing the model. Never report unrun checks as tested.
- Commit working increments. Update the roadmap and progress log with evidence, limitations and the next step. Keep dependency trees, builds, archives, logs and intermediate screenshots out of Git.
