# Chemistry reaction rendering in the 3D lab

Render reaction effects as views of simulation and reaction state, not as
independent chemistry logic. Keep the experiment's Three.js objects under the
existing React Three Fiber scene and update them from the active reaction.

## Liquid color blending

Use the liquid volume as a container mesh and blend its base color from the
reactant and product colors using concentration or reaction progress. Keep the
surface opaque where possible; use a subtle transparent top surface only when
the container view requires it.

**Performance:** Reuse the container geometry and material, update color
uniforms instead of rebuilding meshes, and avoid stacking many transparent
surfaces because they increase overdraw and can sort incorrectly.

**Reaction data:** Needs the liquid species and their colors, concentrations
or proportions, product colors, and reaction progress or yield.

## Bubbles and gas

Represent gas formation with small bubbles that spawn near the reaction area,
rise through the liquid, and fade or pop at its surface. A separate, faint
volume or a small number of rising particles can suggest gas above the liquid.

**Performance:** Use an instanced mesh or a pooled particle set with a fixed
particle limit. Reuse particles rather than creating and disposing meshes
continuously.

**Reaction data:** Needs gaseous product identity and amount or production
rate, plus enough liquid/container state to choose a spawn region.

## Precipitate particles

Spawn visible solid particles in the liquid and let them settle toward the
container bottom. Use the precipitate's product color and scale particle count
or size with the amount formed.

**Performance:** Use instancing and a capped particle count; aggregate excess
material into a settled layer instead of simulating every crystal.

**Reaction data:** Needs solid product identity, appearance, solubility or
phase, and amount or yield.

## Heat glow and flame

For heating, increase an emissive tint or a restrained point-light intensity
with temperature or heat released. Show flame particles only for reactions
whose conditions support ignition; keep flame visual effects distinct from the
liquid and vessel materials.

**Performance:** Prefer emissive material changes over multiple real-time
lights. If flame is appropriate, use a small instanced or pooled particle
effect, and avoid enabling expensive bloom for the whole scene.

**Reaction data:** Needs heat release or enthalpy change and reaction progress.
Flame additionally needs ignition/combustion state and any temperature
thresholds; heat release alone should not imply a flame.

## Temperature reading

Show temperature in a readable 2D overlay anchored to the apparatus or in the
experiment's existing telemetry panel. Read it from the simulation's
temperature state and display the unit explicitly (for example, degrees
Celsius). Do not infer a temperature reading from glow color.

**Performance:** Update the display only when the simulation value changes or
at a modest UI refresh rate; avoid React state updates on every render frame.

**Reaction data:** Needs initial/current temperature and the thermal change
model, including heat capacity and environmental heat exchange when those
effects are modeled.
