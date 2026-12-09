# M3 energy integration proposal

Existing IDs are `work_done`, `potential_to_kinetic`, and `spring_potential`. They are currently created through M2's generic scenario path and registered in M2-owned `src/physics/scenarios/scenarioRegistry.ts`.

M3 requires no parallel scenario implementation until M2 exposes mass-bearing snapshots and completion telemetry. Required fields are `objectId`, `simulationTime`, `position`, `velocity`, `mass`, and a completion event with final state. Spring work additionally requires spring displacement/force or an authoritative launch completion event.

M2 registration should continue to construct the existing scenario IDs and expose the snapshots through the M3 adapter. M3 will consume those snapshots for work, energy, and launch-speed extraction.

## Exact M2 registration handoff

Keep the existing registry IDs and factory path:

```ts
"work_done"
"potential_to_kinetic"
"spring_potential"
```

The registry should continue returning the existing `GenericPhysicsScenario` (or its approved M2 replacement) for these IDs. M2 must expose the snapshot/event fields listed above before M3 can claim simulation-derived energy results.
