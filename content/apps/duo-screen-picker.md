---
{
  "name": "duo-screen-picker",
  "tagline": "Dual-IMU ML screen-picking and flip decision engine for 360-degree dual-screen devices.",
  "platform": "android",
  "order": 70,
  "repo": "draumaz/duo-screen-picker",
  "color": "#2E6F7E",
  "icon": "devices_fold",
  "shape": "flower",
  "requires": ["Dual-IMU 360-degree foldable (built and verified on Surface Duo 1)", "Kotlin / JVM runtime (zero Android SDK dependencies)", "Python 3 + NumPy to retrain or replay captures"],
  "screenshots": []
}
---
duo-screen-picker replaces static-gravity posture heuristics on 360-degree dual-screen devices with
a 50 Hz dual-IMU machine learning classifier and state machine. Built and hardware-verified on
Surface Duo 1 under Kuu, it fixes accidental screen flips while holding folded, eliminates flip
bounce-back and awkward wrist flicks, keeps the stationary panel active when curling back from dual
screen, and handles Tent 180-degree table spins and Ramp flat-panel rejection.

## How it works

The Surface Duo has an independent 6-axis IMU (`lsm6dso`) in each half. Folded back-to-back at
360 degrees, transforming `IMU_1` into `IMU_0`'s frame cleanly separates side-to-side flips,
top-over-bottom flips, in-plane portrait/landscape spin (never a screen flip), hinge fold velocity,
and world-vertical Tent yaw.

- **Compact MLP (`18 -> 24 -> 5`):** 581 float weights running in under 10 microseconds per sample
  with zero hot-path allocations.
- **Deliberate-rotation-only switching:** requires a coherent ~180-degree flip with an 850 ms
  refractory lock so tilts, reclining, walking, and deceleration overshoot never flip the screen.
- **Fold-back stationary memory:** tracks per-panel angular dominance while curling from 180 to
  330+ degrees so the screen facing you stays active.

## Building

Clone the repository to run the offline replay benchmark against stock DSP telemetry or export
updated weights directly to Kotlin:

```sh
git clone https://github.com/draumaz/duo-screen-picker.git
cd duo-screen-picker
python3 training/train_screen_picker.py
python3 training/train_screen_picker.py --export
```
