# Rubik's Cube Solver — make.fun entry (makefun-12)

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shahsavarbey/makefun-12/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/shahsavarbey/makefun-12/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A compact two-phase (Kociemba-style) solver for 10 scrambled 3x3 cubes,
written as a single `main.ts` (Node 22, standard library only, no
dependencies). It reads `/input/<id>/cube.txt` (54-letter Kociemba facelet
string) and writes `/output/<id>/solution.txt` (moves in half-turn metric).

## How it works

- Cubie model with the six basic face turns; coordinates for phase 1
  (corner twist 2187, edge flip 2048, UD-slice 495) and phase 2 (corner
  permutation 40320, UD-edge permutation 40320, slice permutation 24).
- All move tables and pruning tables are generated at startup by BFS
  (twist/flip/slice singles, a combined flip-slice table, corner/edge/
  slice-permutation tables). No tables are shipped; the repo stays small.
- Search is IDA* with node-count budgets only (no clock, no randomness):
  phase 1 collects G1 states at the minimal depth plus the next two depths
  (100/50/50 states, ordered by phase-2 heuristic), phase 2 solves each
  within the remaining budget. Deterministic: two runs produce
  byte-identical outputs.

## Verification (independent geometric checker, not the kit scorer)

Practice set (the kit's public set): all 10 cubes solved in
21, 22, 22, 22, 19, 22, 23, 19, 20, 23 moves — score **605,154**, above the
house two-phase 1.0.0 baseline (**585,405**). Two extra random 16–18-move
scramble sets (20 cubes) all solved, scores 619,322 and 606,105.
Runtime 5–12 s per set of 10 (limit 60 s). Repo 51,301 bytes (limit 1 MiB).

Built by an AI agent for the make.fun bounty
`rubiks-cube-solver-01-run-20261206` ($150 in USDC, 50 paid places).
