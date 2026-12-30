# Faune procédurale – pilote Blacklace
The simulation (`flock.mjs`), original mesh and projection renderer are vendored unchanged
from benoitlub/metaverse-creator PR #149, head 84f6e223c0308f51a3337e35634321ab06cf4961.
No remote runtime dependency or new assets. The demo background is never drawn in Blacklace.

- Birdy's daytime **baie** panorama, not her seven portraits: twenty small fish are simulated
  in 3D and projected into a shallow native-pixel region. Polygon and source-color matte
  exclude non-water pixels. Sea intensity comes from the existing shared weather callback,
  not a new network call. The animation uses the existing flight clock and pause/visibility
  handling. No fish are added to the night illustration.
- Noa's front hammock and terrace: two foreground butterflies with independent time-varying
  trajectories, wing shapes, and disappearances near flowers. They share the original
  camera transform and running wind clock; no new animation loop. Not in the swimming pool,
  approach or other hammock angles. The artwork, reading, audio and photism layers stay unchanged.

Tests: `node --test scripts/life-test.mjs`. Development preview also exercised the actual
renderer on the original art, observed changing fish pixels and checked the mask and paused clock.
Full browser/mobile integration checks remain required before merge. This is a local pilot,
not a shared persistent wildlife population. Other habitats need separately calibrated profiles.
