# ROBOCRO

ROBOCRO is a browser-based robotics simulator for exploring kinematics and feedback with a virtual 25 cm crow.

[Open the live demo](https://andrewyu.co/robocro/) · [Anime preview](docs/anime.png) · [Wing motion preview](docs/wings.png)

[![The Natural crow turns its head toward a target, with current and target angles alongside the model](docs/robocro.png)](https://andrewyu.co/robocro/)

**Natural** opens with a long, low tail, layered feathers and hinged legs. **Anime** uses a compact shell, bright eyes and a shorter stance. Both run every capability. Switching models restarts the selected capability with its own dimensions, mass estimates, reach targets and camera.

## Try it

- In **Look**, drag the orange target. In **Track**, raise sensor delay to 300 ms and move the target again. Watch the solid response cross the dashed target.
- In **Pick & place**, enable **Joints** and slow playback to 0.25×. The Natural model shows the right knee and hock angles as the beak descends. Move the peanut out of reach to see the grasp fail.
- Drag the scene to orbit. Scroll or pinch to zoom around the cursor or touch midpoint. Shift-drag or move two fingers together to pan. With the viewport focused, use the arrow keys, +, − and Home.
- **Reset view** restores the camera. The circular arrow resets simulated time and parameters. Choose **Wireframe** to inspect the meshes.
- Drag the orange **0–1 slider** under the crow to pause and scrub the current run. Press **Play** to continue from that sample. With the slider focused, **←** and **→** move one simulation tick (1/120 s). **Home** jumps to the start and **End** to the last sample. The map, pose, sensors and graph rewind together.
- Playback loops by default. Finished trials hold their result for 1.5 simulated seconds, then repeat with your controls and camera intact. **Pause** freezes the motion and the countdown. **Play** resumes where you left off. Balance repeats its nudge, Wing servo reverses the target and Contact lifts the beak for another press. Continuous modes keep running. Manual target and leader switches still override automatic motion.

**Try a rewind.** Open [Mapping](https://andrewyu.co/robocro/#mapping). Drag to 1 to see the final grid, then back to 0.5 to see exactly what was known after six seconds. In [Pick & place](https://andrewyu.co/robocro/#pick), scrub around 0.286 and use the arrow keys to find the tick where the beak grips the peanut.

For finite trials, 1 means the actual end of the run, including an early stop. When no route exists there is no motion to scrub. Continuous controls use the current cycle or observation window. The next window starts with the crow's previous state intact. Changing an experiment setting, issuing a command or dragging a target starts a fresh interval with the new input. Camera, speed and inspection controls keep the current interval.

## Learning order

Make a prediction before each run. Sketch the expected trace, change one parameter and explain the first point where the result surprises you. Reproduce a failure on both models, then check the model and its test in the guide.

Work down the middle column for a first pass through the original twelve. On a second pass, use the last column to test a harder version of the same question.

| Question | First pass | Follow-up experiment |
|---|---|---|
| Can the joint make the move? | [Look](https://andrewyu.co/robocro/#look) then [Wings](https://andrewyu.co/robocro/#wings). Separate angular rate from the shape of a scripted path. | [Trajectory](https://andrewyu.co/robocro/#trajectory) then [Jacobian](https://andrewyu.co/robocro/#jacobian). Predict the peak joint speed for a smooth move and a constant tip speed. |
| Why does feedback fail? | [Track](https://andrewyu.co/robocro/#track) then [Wing servo](https://andrewyu.co/robocro/#servo). Distinguish late measurements, weak damping and insufficient torque. | [Gearing](https://andrewyu.co/robocro/#gearing) then [Resonance](https://andrewyu.co/robocro/#resonance). Find the fastest ratio and the frequency that amplifies vibration. |
| Can I trust the measurement? | [Calibrate](https://andrewyu.co/robocro/#calibrate) then [Kalman](https://andrewyu.co/robocro/#kalman). Test an unseen angle, then predict through a dropout. | [Stereo](https://andrewyu.co/robocro/#stereo) then [IMU](https://andrewyu.co/robocro/#imu). Compare quantization with accumulating bias. |
| Will the object stay in the beak? | [Pick & place](https://andrewyu.co/robocro/#pick) then [Contact](https://andrewyu.co/robocro/#contact). Solve for a pose and compare force on two surfaces. | [Grip](https://andrewyu.co/robocro/#grip). Calculate the tilt at first slip before starting the trial. |
| Can the body stay upright? | [Balance](https://andrewyu.co/robocro/#balance) then [Gait](https://andrewyu.co/robocro/#gait). Mark the instant that lifting a foot removes support. | [Recovery](https://andrewyu.co/robocro/#recovery). Show how a push can require a corrective step even with the body above the feet. |
| Can the robot get there? | [Follow](https://andrewyu.co/robocro/#follow) then [A* path](https://andrewyu.co/robocro/#planner). Distinguish a local spacing rule from search over an entire map. | [Odometry](https://andrewyu.co/robocro/#odometry) → [Localize](https://andrewyu.co/robocro/#localize) → [Mapping](https://andrewyu.co/robocro/#mapping) → [Pursuit](https://andrewyu.co/robocro/#pursuit). Diagnose motion drift, ambiguity, unknown space and missed turns separately. |

### Six more Foundations to test your intuition

- [Frames](https://andrewyu.co/robocro/#frames) → [Reach](https://andrewyu.co/robocro/#reach) — Hold the target fixed as the crow turns. Then move the target rail from 65% to 115% of reach. Separate a coordinate error from a physical limit.
- [Backlash](https://andrewyu.co/robocro/#backlash) → [Sampling](https://andrewyu.co/robocro/#sampling) — Try ±5° motor travel with 12° of play. Then observe a 3 Hz target at 3 frames per second. Explain why the output looks stationary in each case.
- [Range](https://andrewyu.co/robocro/#rangefinder) → [Braking](https://andrewyu.co/robocro/#braking) — Remove the post and predict the range to a wall 30 cm away at 45°. Then calculate how much of a 35 cm stopping zone is lost to 250 ms of delay.

### Go deeper on Mapping

Start with [Mapping](https://andrewyu.co/robocro/#mapping) under **Autonomy**. Turn on the true walls and find a gray cell behind one. What would the crow have to do to measure it?

1. [Frontier](https://andrewyu.co/robocro/#frontier) — Give the crow 24 moves. Compare how much it discovers with scan radii of 2 and 8 cells.
2. [Costmap](https://andrewyu.co/robocro/#costmap) — Compare a wall penalty of 0 with 15. Then require two empty layers around the crow. Can it still find any route?
3. [Replan](https://andrewyu.co/robocro/#replan) — Set detection range to 3 cells. Change processing lag from 2 moves to 3 and watch when the route changes.
4. [Particles](https://andrewyu.co/robocro/#particles) — Start with a range of one cell. Increase it until the walls distinguish competing positions. Watch the estimated position and the effective sample size together.
5. [Scan fit](https://andrewyu.co/robocro/#scanfit) — At zero rotation, compare offsets of 0.5 and 6 cells. Test whether a low scan residual guarantees a good pose by turning on known matches.
6. [Closure](https://andrewyu.co/robocro/#closure) — Compare a perfect return match with a −6 cell error. Check the error along the whole route after the endpoint snaps into place.

These are independent experiments. A map, route or state estimate from one lab does not automatically feed another.

## Capabilities

The simulator has **36 capabilities**. **Foundations** shows all 12 together. **Robotics labs** has 24 experiments in four groups of six, **Core**, **Motion**, **Autonomy** and **Maps**. The counter shows the selection within the active tab. Each lab has a guide with two settings to compare and a model you can inspect. Copy its URL to reopen the lab at its defaults.

| Behavior | Algorithm or mechanism | Measured state | Limitations |
|---|---|---|---|
| Look | Rate-limited yaw and pitch, up to 26°/s per axis | Current and target joint angles | Manual target or scripted path. Idle blinks, tilts and hops are scripted. |
| Track | Proportional angular velocity from delayed per-axis error, gain 2.8/s, capped at 110°/s | Angle between the actual and desired direction vectors, yaw response, delay | Delay is rounded to a 120 Hz tick. The simulated sensor reads the target directly. |
| Pick & place | Analytic inverse kinematics (IK) at pickup and release, scripted interpolation between poses | Jaw midpoint error to the active waypoint, grip state, phase | Two-tip contact approximation. No friction, force closure or collision solver. |
| Follow | Local range feedback with approach, hold and back-up states | Base-to-base spacing, requested spacing, active state | Scripted leader and steps. Instant heading updates, no obstacle avoidance. |
| Balance | Project a three-mass estimate onto a six-point support polygon | Lean, lateral offset and signed distance to the boundary | Static geometry. Nudge prescribes a lean, without momentum, falls or recovery. |
| Wings | Scripted five-second extension, hold, retraction and rest | Mirrored shoulder angles, elbow flexion and phase | Joint kinematics only. No aerodynamic forces or lift. |
| [Frames](https://andrewyu.co/robocro/#frames) | World-to-body transform | Pointing error | Ideal yaw with hard stops. [Model](src/labs/frames.js) |
| [Reach](https://andrewyu.co/robocro/#reach) | Workspace sweep | Cartesian residual and reachable rail | Analytic downward IK branch. [Model](src/labs/reach.js) |
| [Backlash](https://andrewyu.co/robocro/#backlash) | Gear play under reversal | Lost angle and output range | Ideal backlash, no friction. [Model](src/labs/backlash.js) |
| [Sampling](https://andrewyu.co/robocro/#sampling) | Sampled rotating target | Signed alias frequency and lag | Instantaneous snapshots. [Model](src/labs/sampling.js) |
| [Range](https://andrewyu.co/robocro/#rangefinder) | Ray intersection and first return | Slant range versus perpendicular distance | Ideal line sensor. [Model](src/labs/rangefinder.js) |
| [Braking](https://andrewyu.co/robocro/#braking) | Latency and finite braking | Stopping margin | Constant deceleration on level ground. [Model](src/labs/braking.js) |
| [Wing servo](https://andrewyu.co/robocro/#servo) | Torque-limited PID, derivative on velocity and conditional integration | Angle, error, peak overshoot, torque | Identical rotary loads on both wings. [Model](src/labs/servo.js) |
| [Kalman](https://andrewyu.co/robocro/#kalman) | Two-state constant-rate filter with 10 Hz Gaussian measurements and dropout | Angular estimate, ±2σ and matched RMS errors | Scripted sinusoidal truth, ideal neck within its limits. [Model](src/labs/kalman.js) |
| [Calibrate](https://andrewyu.co/robocro/#calibrate) | Least-squares pinhole fit from 41 yaw observations | Focal length, center, residual and held-out error | Known bearings, one axis, no distortion. [Model](src/labs/calibrate.js) |
| [Contact](https://andrewyu.co/robocro/#contact) | Admittance control or fixed indentation on a unilateral spring | Compression, normal force, stroke saturation | Quasistatic pad, ideal velocity control. [Model](src/labs/contact.js) |
| [A* path](https://andrewyu.co/robocro/#planner) | Eight-neighbor A* with swept-disc edge tests | Search expansions, path length, clearance | Bounded grid for a circular base, no turn costs. [Model](src/labs/planner.js) |
| [Gait](https://andrewyu.co/robocro/#gait) | World-locked stance, smooth swing, convex hull of active contacts | Support phase, current and worst static margin | Six prescribed steps, no dynamic fall model. [Model](src/labs/gait.js) |
| [Trajectory](https://andrewyu.co/robocro/#trajectory) | Quintic shoulder sweep | Peak speed, peak lag | Ideal rate cap, no torque model. [Model](src/labs/trajectory.js) |
| [Jacobian](https://andrewyu.co/robocro/#jacobian) | Damped inverse velocity | Tip speed and joint demand | One projected beak coordinate. [Model](src/labs/jacobian.js) |
| [Resonance](https://andrewyu.co/robocro/#resonance) | Forced spring oscillator | Dynamic gain and peak angle | Linear torsional mode. [Model](src/labs/resonance.js) |
| [Gearing](https://andrewyu.co/robocro/#gearing) | DC motor with gearbox | Stall, speed and copper loss | Turntable with fixed resisting torque. [Model](src/labs/gearing.js) |
| [Grip](https://andrewyu.co/robocro/#grip) | Two-contact Coulomb friction | Slip threshold and force margin | Static pinch with vertical release. [Model](src/labs/grip.js) |
| [Recovery](https://andrewyu.co/robocro/#recovery) | Inverted-pendulum capture point | Remaining pressure margin | Constant height, fixed feet. [Model](src/labs/recovery.js) |
| [Stereo](https://andrewyu.co/robocro/#stereo) | Rectified pinhole stereo | Integer disparity and range interval | Known correspondence. [Model](src/labs/stereo.js) |
| [IMU](https://andrewyu.co/robocro/#imu) | Complementary tilt filter | Drift and head leveling | One axis with scripted disturbances. [Model](src/labs/imu.js) |
| [Odometry](https://andrewyu.co/robocro/#odometry) | Differential-drive dead reckoning | Position and heading drift | Nominal wheel calibration, no slip. [Model](src/labs/odometry.js) |
| [Localize](https://andrewyu.co/robocro/#localize) | Discrete Bayesian filter | Entropy and probability of true pose | Circular map with repeated landmarks. [Model](src/labs/localize.js) |
| [Mapping](https://andrewyu.co/robocro/#mapping) | Ray-based occupancy grid | Coverage and false occupancy | Static map, known sensor pose. [Model](src/labs/mapping.js) |
| [Pursuit](https://andrewyu.co/robocro/#pursuit) | Pure pursuit on a sampled S-curve | Cross-track error and turn limits | Kinematic unicycle base. [Model](src/labs/pursuit.js) |
| [Frontier](https://andrewyu.co/robocro/#frontier) | Frontier exploration | Coverage per move | Known pose and perfect range hits. [Model](src/labs/frontier.js) |
| [Costmap](https://andrewyu.co/robocro/#costmap) | Weighted grid search | Route length and bottleneck | Conservative square clearance. [Model](src/labs/costmap.js) |
| [Replan](https://andrewyu.co/robocro/#replan) | Online route repair | Detection lead and remaining moves | Deterministic gate closure. [Model](src/labs/replan.js) |
| [Particles](https://andrewyu.co/robocro/#particles) | Monte Carlo localization | Posterior position error and effective sample size | Known heading and map. [Model](src/labs/particles.js) |
| [Scan fit](https://andrewyu.co/robocro/#scanfit) | Iterative closest point | Residual versus pose error | Rigid 2D scan without outlier rejection. [Model](src/labs/scanfit.js) |
| [Closure](https://andrewyu.co/robocro/#closure) | Loop-closure least squares | Endpoint and trajectory error | Fixed headings and translation-only drift. [Model](src/labs/closure.js) |

The plots show up to six seconds of simulated time at 30 samples per second. Pause at the end of a trial to inspect the last trace before it clears. The background floor grid has 5 cm spacing. The overlaid cells measure 4 cm in Mapping and 6 cm in Maps. The scale bar follows the orthographic camera.

## Run a controlled comparison

Open a lab and expand **Experiment guide** for its equation, assumptions, source and tests. Reset with the circular arrow to restore defaults. Change one variable at a time.

| Lab | Change one condition | What to check |
|---|---|---|
| Wing servo | Enable integral feedback after the 76° command settles | The 8° load error vanishes. A 15 mN·m torque limit makes the task infeasible. |
| Kalman | Cut observations near a reversal | The filter keeps predicting. Covariance grows until measurements resume. Compare raw and filtered root mean square errors at matching observation times. |
| Calibrate | Compare ±1° and ±24° with 5 px noise | Both residuals round to 4.4 px. The 30° miss falls from 10.4 to 0.9 px. A zero sweep cannot identify focal length. |
| Contact | Request 1 N on a 3 N/cm spring, then enable feedback | The force falls from 3 N to 1 N as compression drops from 10 to 3.3 mm. |
| A* path | Keep the 32 cm opening. Try buffers of 3, 9 and 14 cm. | Straight 128 cm path, roughly 179 cm detour, then no feasible path on the grid. |
| Gait | Move lift-off from 50% to 15% of the step | A negative worst margin reveals a period of unsupported weight transfer, even if the final stance looks stable. |

## How the model works

```mermaid
flowchart LR
  U[User input] --> C[Controller] --> J[Joint commands] --> S[Robot state]
  S --> R[3D rendering]
  S --> T[Telemetry]
  S -->|Measured state| C
```

**Kinematics.** A fixed 1/120 s step advances the model independently of rendering. The frame accumulator caps elapsed wall time at 100 ms per frame to avoid replaying a suspended tab. Coordinates are in centimeters, with +Y up and +Z forward. On the Natural model the leg solver intersects a 4.5 cm shank and 6.2 cm lower link, choosing the rearward hinge position. This lets the body crouch over planted feet.

**Reach and contact.** At a given jaw angle, the reach to the midpoint is the hinge offset plus the jaw length times the cosine of that angle. The solver finds yaw from horizontal bearing, downward pitch from horizontal reach and crouch from the vertical residual. It clamps the joints and checks the result by forward kinematics. A grasp requires a reachable solution, center error of at most 1.8 mm and half-aperture error below 0.2 mm. The peanut follows the moving midpoint until the jaws open. The displayed error switches from the pickup point to the tray at transfer.

**Feedback.** Track stores the last 61 error samples, covering up to 500 ms of delay. Follow enters hold within 0.45 cm of the requested gap and leaves it beyond 1.4 cm. These thresholds suppress repeated switching near the desired gap.

**Stability.** The assumed head, trunk and leg mass fractions are 22/68/10% for Natural and 48/42/10% for Anime. A positive margin places the projection inside the nominal footprint, zero on an edge and a negative value outside. These assumptions are illustrative.

## Run and test

Use Python 3 for static serving and Node.js 22 or newer for tests. The demo has no build step, backend or runtime package install.

```sh
git clone https://github.com/andrewyu0/robocro.git
cd robocro
npm test
npm run serve
```

Open [localhost on port 8000](http://127.0.0.1:8000/). The repository includes [Three.js r169](vendor/three-LICENSE.txt). The software renderer projects the same geometry if WebGL 2 is unavailable. It uses simpler shading and may run more slowly. A scoped service worker caches runtime assets after a successful HTTPS or localhost load where browser storage is allowed.

For the optional browser suite, install Google Chrome and run these commands in a second terminal in the project directory. Playwright is a test tool only.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npm run check:browser
npm run check:labs
npm run check:topics
npm run check:loops
npm run check:scrub
npm run check:browser -- https://andrewyu.co/robocro/
npm run check:labs -- https://andrewyu.co/robocro/
npm run check:topics -- https://andrewyu.co/robocro/
npm run check:loops -- https://andrewyu.co/robocro/
npm run check:scrub -- https://andrewyu.co/robocro/
```

The browser suite drives both models, desktop and emulated touch controls, mobile layout, subpath loading, software fallback and offline reload. The lab checks exercise failure, recovery, guides and direct links. The loop check pauses Mapping at its last sample, resumes at 4×, checks retained settings and exercises the expanded Foundations grid and Maps controls. The Node suite checks the numerical models, limits, IK, jaw transforms, contact eligibility, release, leg lengths, tracking, spacing, stability, wing bounds and reset reproducibility.

## Source map

| File | Responsibility |
|---|---|
| [app](src/app.js) · [UI](src/ui.js) | Inputs, playback, model selection, telemetry and plots |
| [Timeline](src/timeline.js) · [seek tests](tests/timeline.test.js) | Run duration, snapshots and deterministic seeking in either direction |
| [Simulation](src/simulation.js) · [controllers](src/controllers.js) | Deterministic state, stepping, feedback and scripted waypoints |
| [Robotics labs](src/labs/index.js) · [tests](tests/) | Controllers, sensor models, experiment guides and reference comparisons |
| [Kinematics](src/kinematics.js) | Rig dimensions, joint limits, forward and inverse maps, contact and support geometry |
| [Natural](src/model.js) · [Anime](src/anime.js) · [geometry](src/geometry.js) | Original procedural meshes, linked joints and pose application |
| [Renderer](src/renderer.js) · [camera](src/camera.js) · [software](src/software.js) | Scene, inspection overlays, orbit controls and CPU rasterization |

GitHub Pages serves the root of `main` with `.nojekyll`. All runtime paths are relative to the project.

## Scope and roadmap

V1 demonstrates repeatable motion, geometric reach checks and feedback against simulated measurements. It supplies no evidence of a trained policy, reliable physical grasping, dynamic balance or simulation-to-real transfer.

1. Add a physics-backed model with calibrated masses, joint torques and contacts.
2. Record demonstrations with synchronized observations and commands.
3. Train and evaluate a policy against the scripted baselines.
4. Validate a controlled physical prototype against the simulator.

[Pollen Robotics’ Microduck](https://pollen-robotics.com/microduck/) inspired the tabletop scale and playful product concept. ROBOCRO is independent and unaffiliated. The crow models, motion and illustrations were created for this project.
