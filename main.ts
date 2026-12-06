import * as fs from 'node:fs';
import * as path from 'node:path';

// Rubik's Cube Two-Phase Algorithm Solver in TypeScript (Node 22)
// Standard library only. Erasable syntax (no enums, namespaces, parameter properties).
// Deterministic, node-count budgeted, compact.

const FACE_ORDER = 'URFDLB';

interface MoveDef {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

const MOVE_DEFS: Record<string, MoveDef> = {
  U: {
    cp: [3, 0, 1, 2, 4, 5, 6, 7], // wait, let's verify U cp: [3,0,1,2,...] or [7,0,1,2,...]?
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  },
  R: {
    cp: [4, 1, 2, 0, 7, 5, 6, 3],
    co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  },
  F: {
    cp: [1, 5, 2, 3, 0, 4, 6, 7],
    co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11],
    eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]
  },
  D: {
    cp: [0, 1, 2, 3, 5, 6, 7, 4],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  },
  L: {
    cp: [0, 2, 6, 3, 4, 1, 5, 7],
    co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  },
  B: {
    cp: [0, 1, 3, 7, 4, 5, 2, 6],
    co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7],
    eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1]
  }
};

// Fix U move cp spec: U: cp[3,0,1,2,4,5,6,7]
MOVE_DEFS.U.cp = [3, 0, 1, 2, 4, 5, 6, 7];

interface CubeState {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

function cloneCube(c: CubeState): CubeState {
  return {
    cp: [...c.cp],
    co: [...c.co],
    ep: [...c.ep],
    eo: [...c.eo]
  };
}

function solvedCube(): CubeState {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  };
}

function applyMove(c: CubeState, mName: string): CubeState {
  const m = MOVE_DEFS[mName];
  const res = cloneCube(c);
  for (let i = 0; i < 8; i++) {
    res.cp[i] = c.cp[m.cp[i]];
    res.co[i] = (c.co[m.cp[i]] + m.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    res.ep[i] = c.ep[m.ep[i]];
    res.eo[i] = (c.eo[m.ep[i]] + m.eo[i]) % 2;
  }
  return res;
}

function expandMove(moveStr: string): string[] {
  const face = moveStr[0];
  const type = moveStr[1];
  if (type === '2') return [face, face];
  if (type === "'") return [face, face, face];
  return [face];
}

function applyMoveSequence(c: CubeState, moves: string[]): CubeState {
  let curr = cloneCube(c);
  for (const m of moves) {
    const expanded = expandMove(m);
    for (const f of expanded) {
      curr = applyMove(curr, f);
    }
  }
  return curr;
}

function getTwist(c: CubeState): number {
  let twist = 0;
  for (let i = 0; i < 7; i++) {
    twist = twist * 3 + c.co[i];
  }
  return twist;
}

function setTwist(c: CubeState, twist: number): void {
  let sum = 0;
  for (let i = 6; i >= 0; i--) {
    c.co[i] = twist % 3;
    sum += c.co[i];
    twist = Math.floor(twist / 3);
  }
  c.co[7] = (3 - (sum % 3)) % 3;
}

function getFlip(c: CubeState): number {
  let flip = 0;
  for (let i = 0; i < 11; i++) {
    flip = flip * 2 + c.eo[i];
  }
  return flip;
}

function setFlip(c: CubeState, flip: number): void {
  let sum = 0;
  for (let i = 10; i >= 0; i--) {
    c.eo[i] = flip % 2;
    sum += c.eo[i];
    flip = Math.floor(flip / 2);
  }
  c.eo[11] = (2 - (sum % 2)) % 2;
}

function combination(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let c = 1;
  if (k > n / 2) k = n - k;
  for (let i = 1; i <= k; i++) {
    c = (c * (n - i + 1)) / i;
  }
  return c;
}

function getSlice(c: CubeState): number {
  let x = 4;
  let slice = 0;
  for (let i = 11; i >= 0; i--) {
    if (c.ep[i] >= 8 && c.ep[i] <= 11) {
      slice += combination(i, x);
      x--;
    }
  }
  return slice;
}

function setSliceByIndex(c: CubeState, s: number) {
  c.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  c.eo = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let x = 4;
  let rem = s;
  const sliceEdges = [8, 9, 10, 11];
  let seIdx = 0;
  let otherEdge = 0;
  for (let i = 11; i >= 0; i--) {
    const comp = combination(i, x);
    if (rem >= comp) {
      rem -= comp;
      c.ep[i] = sliceEdges[seIdx++];
      x--;
    } else {
      while (otherEdge === 8 || otherEdge === 9 || otherEdge === 10 || otherEdge === 11) {
        otherEdge++;
      }
      c.ep[i] = otherEdge++;
    }
  }
}

// The slice coordinate of the solved cube (slice edges in the UD slice):
// G1 requires twist 0, flip 0 and slice == G1_SLICE (494), NOT 0.
const G1_SLICE = getSlice(solvedCube());

const PHASE1_MOVES = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2', 'D', "D'", 'D2', 'L', "L'", 'L2', 'B', "B'", 'B2'];
const PHASE2_MOVES = ['U', "U'", 'U2', 'D', "D'", 'D2', 'R2', 'L2', 'F2', 'B2'];

let twistMove: Uint16Array;
let flipMove: Uint16Array;
let sliceMove: Uint16Array;

let twistPrun: Uint8Array;
let flipPrun: Uint8Array;
let slicePrun: Uint8Array;
let flipSlicePrun: Uint8Array;

function initPhase1Tables() {
  console.error("Initializing Phase 1 tables...");
  const nMoves = 18;
  twistMove = new Uint16Array(2187 * nMoves);
  flipMove = new Uint16Array(2048 * nMoves);
  sliceMove = new Uint16Array(495 * nMoves);

  const c = solvedCube();

  for (let t = 0; t < 2187; t++) {
    setTwist(c, t);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE1_MOVES[mIdx]));
      twistMove[t * nMoves + mIdx] = getTwist(moved);
    }
  }

  for (let f = 0; f < 2048; f++) {
    setFlip(c, f);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE1_MOVES[mIdx]));
      flipMove[f * nMoves + mIdx] = getFlip(moved);
    }
  }

  for (let s = 0; s < 495; s++) {
    setSliceByIndex(c, s);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE1_MOVES[mIdx]));
      sliceMove[s * nMoves + mIdx] = getSlice(moved);
    }
  }

  twistPrun = createPruningTable(2187, nMoves, 0, (t, m) => twistMove[t * nMoves + m]);
  flipPrun = createPruningTable(2048, nMoves, 0, (f, m) => flipMove[f * nMoves + m]);
  slicePrun = createPruningTable(495, nMoves, 0, (s, m) => sliceMove[s * nMoves + m]);

  console.error("Building flipSlicePrun table (1MB)...");
  flipSlicePrun = new Uint8Array(2048 * 495);
  flipSlicePrun.fill(0xff);
  
  let head = 0;
  let tail = 0;
  const queue = new Int32Array(2048 * 495);

  const solvedSlice = getSlice(solvedCube());
  
  flipSlicePrun[0 * 495 + solvedSlice] = 0;
  queue[tail++] = (0 << 9) | solvedSlice;

  while (head < tail) {
    const item = queue[head++];
    const f = item >> 9;
    const s = item & 0x1ff;
    const depth = flipSlicePrun[f * 495 + s];

    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const nf = flipMove[f * nMoves + mIdx];
      const ns = sliceMove[s * nMoves + mIdx];
      const idx = nf * 495 + ns;
      if (flipSlicePrun[idx] === 0xff) {
        flipSlicePrun[idx] = depth + 1;
        queue[tail++] = (nf << 9) | ns;
      }
    }
  }
  console.error("Phase 1 tables ready.");
}

function createPruningTable(size: number, nMoves: number, goalVal: number, getNext: (st: number, m: number) => number): Uint8Array {
  const prun = new Uint8Array(size);
  prun.fill(0xff);
  prun[goalVal] = 0;

  let head = 0;
  let tail = 0;
  const queue = new Int32Array(size);
  queue[tail++] = goalVal;

  while (head < tail) {
    const st = queue[head++];
    const d = prun[st];

    for (let m = 0; m < nMoves; m++) {
      const nst = getNext(st, m);
      if (prun[nst] === 0xff) {
        prun[nst] = d + 1;
        queue[tail++] = nst;
      }
    }
  }
  return prun;
}

let cornerPermMove: Uint16Array;
let udEdgePermMove: Uint16Array;
let slicePermMove: Uint8Array;

let cornerPrun: Uint8Array;
let edgePrun: Uint8Array;
let slicePrun2: Uint8Array;

function getCornerPerm(c: CubeState): number {
  let perm = 0;
  const arr = [...c.cp];
  for (let i = 0; i < 7; i++) {
    let count = 0;
    for (let j = i + 1; j < 8; j++) {
      if (arr[j] < arr[i]) count++;
    }
    perm = perm * (8 - i) + count;
  }
  return perm;
}

function setCornerPerm(c: CubeState, p: number) {
  const arr = [0, 1, 2, 3, 4, 5, 6, 7];
  const res = [];
  let rem = p;
  for (let i = 0; i < 8; i++) {
    let fact = 1;
    for (let j = 1; j < 8 - i; j++) fact *= j;
    const idx = Math.floor(rem / fact);
    rem %= fact;
    res.push(arr.splice(idx, 1)[0]);
  }
  c.cp = res;
}

function getUDEdgePerm(c: CubeState): number {
  const ud = [];
  for (let i = 0; i < 12; i++) {
    if (c.ep[i] < 8) ud.push(c.ep[i]);
  }
  let perm = 0;
  for (let i = 0; i < 7; i++) {
    let count = 0;
    for (let j = i + 1; j < 8; j++) {
      if (ud[j] < ud[i]) count++;
    }
    perm = perm * (8 - i) + count;
  }
  return perm;
}

function setUDEdgePerm(c: CubeState, p: number) {
  const arr = [0, 1, 2, 3, 4, 5, 6, 7];
  const ud = [];
  let rem = p;
  for (let i = 0; i < 8; i++) {
    let fact = 1;
    for (let j = 1; j < 8 - i; j++) fact *= j;
    const idx = Math.floor(rem / fact);
    rem %= fact;
    ud.push(arr.splice(idx, 1)[0]);
  }
  let udIdx = 0;
  for (let i = 0; i < 12; i++) {
    if (c.ep[i] < 8) {
      c.ep[i] = ud[udIdx++];
    }
  }
}

function getSlicePerm(c: CubeState): number {
  const sl = [];
  for (let i = 0; i < 12; i++) {
    if (c.ep[i] >= 8) sl.push(c.ep[i] - 8);
  }
  let perm = 0;
  for (let i = 0; i < 3; i++) {
    let count = 0;
    for (let j = i + 1; j < 4; j++) {
      if (sl[j] < sl[i]) count++;
    }
    perm = perm * (4 - i) + count;
  }
  return perm;
}

function setSlicePerm(c: CubeState, p: number) {
  const arr = [0, 1, 2, 3];
  const sl = [];
  let rem = p;
  for (let i = 0; i < 4; i++) {
    let fact = 1;
    for (let j = 1; j < 4 - i; j++) fact *= j;
    const idx = Math.floor(rem / fact);
    rem %= fact;
    sl.push(arr.splice(idx, 1)[0]);
  }
  let slIdx = 0;
  for (let i = 0; i < 12; i++) {
    if (c.ep[i] >= 8) {
      c.ep[i] = 8 + sl[slIdx++];
    }
  }
}

function initPhase2Tables() {
  console.error("Initializing Phase 2 tables...");
  const nMoves = 10;
  cornerPermMove = new Uint16Array(40320 * nMoves);
  udEdgePermMove = new Uint16Array(40320 * nMoves);
  slicePermMove = new Uint8Array(24 * nMoves);

  const c = solvedCube();

  for (let p = 0; p < 40320; p++) {
    setCornerPerm(c, p);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE2_MOVES[mIdx]));
      cornerPermMove[p * nMoves + mIdx] = getCornerPerm(moved);
    }
    c.cp = [0, 1, 2, 3, 4, 5, 6, 7];
  }

  for (let p = 0; p < 40320; p++) {
    setUDEdgePerm(c, p);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE2_MOVES[mIdx]));
      udEdgePermMove[p * nMoves + mIdx] = getUDEdgePerm(moved);
    }
    c.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }

  for (let p = 0; p < 24; p++) {
    setSlicePerm(c, p);
    for (let mIdx = 0; mIdx < nMoves; mIdx++) {
      const moved = applyMoveSequence(c, expandMove(PHASE2_MOVES[mIdx]));
      slicePermMove[p * nMoves + mIdx] = getSlicePerm(moved);
    }
    c.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }

  cornerPrun = createPruningTable(40320, nMoves, 0, (st, m) => cornerPermMove[st * nMoves + m]);
  edgePrun = createPruningTable(40320, nMoves, 0, (st, m) => udEdgePermMove[st * nMoves + m]);
  slicePrun2 = createPruningTable(24, nMoves, 0, (st, m) => slicePermMove[st * nMoves + m]);

  console.error("Phase 2 tables ready.");
}

function parseCube(faceletStr: string): CubeState {
  const c = solvedCube();

  const cornerSpecs = [
    [['U', 9], ['R', 1], ['F', 3]],
    [['U', 7], ['F', 1], ['L', 3]],
    [['U', 1], ['L', 1], ['B', 3]],
    [['U', 3], ['B', 1], ['R', 3]],
    [['D', 3], ['F', 9], ['R', 7]],
    [['D', 1], ['L', 9], ['F', 7]],
    [['D', 7], ['B', 9], ['L', 7]],
    [['D', 9], ['R', 9], ['B', 7]]
  ];

  const getFColor = (face: string, n: number) => {
    const idx = 9 * FACE_ORDER.indexOf(face) + (n - 1);
    return faceletStr[idx];
  };

  const cornerColors = [
    ['U', 'R', 'F'],
    ['U', 'F', 'L'],
    ['U', 'L', 'B'],
    ['U', 'B', 'R'],
    ['D', 'F', 'R'],
    ['D', 'L', 'F'],
    ['D', 'B', 'L'],
    ['D', 'R', 'B']
  ];

  for (let i = 0; i < 8; i++) {
    const spec = cornerSpecs[i];
    const colors = [
      getFColor(spec[0][0] as string, spec[0][1] as number),
      getFColor(spec[1][0] as string, spec[1][1] as number),
      getFColor(spec[2][0] as string, spec[2][1] as number)
    ];

    let piece = -1;
    let orientation = 0;

    for (let p = 0; p < 8; p++) {
      const pCols = cornerColors[p];
      let matchIdx = -1;
      for (let rot = 0; rot < 3; rot++) {
        if (colors[0] === pCols[rot] && colors[1] === pCols[(rot + 1) % 3] && colors[2] === pCols[(rot + 2) % 3]) {
          matchIdx = rot;
          break;
        }
      }
      if (matchIdx !== -1) {
        piece = p;
        // The move tables' corner-orientation convention is the mirror of
        // the rotation index: orientation is (3 - rot) % 3, not rot.
        orientation = (3 - matchIdx) % 3;
        break;
      }
    }

    c.cp[i] = piece;
    c.co[i] = orientation;
  }

  const edgeSpecs = [
    [['U', 6], ['R', 2]],
    [['U', 8], ['F', 2]],
    [['U', 4], ['L', 2]],
    [['U', 2], ['B', 2]],
    [['D', 6], ['R', 8]],
    [['D', 2], ['F', 8]],
    [['D', 4], ['L', 8]],
    [['D', 8], ['B', 8]],
    [['F', 6], ['R', 4]],
    [['F', 4], ['L', 6]],
    [['B', 6], ['L', 4]],
    [['B', 4], ['R', 6]]
  ];

  const edgeColors = [
    ['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'],
    ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'],
    ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R']
  ];

  for (let i = 0; i < 12; i++) {
    const spec = edgeSpecs[i];
    const colors = [
      getFColor(spec[0][0] as string, spec[0][1] as number),
      getFColor(spec[1][0] as string, spec[1][1] as number)
    ];

    let piece = -1;
    let orientation = 0;

    for (let p = 0; p < 12; p++) {
      const pCols = edgeColors[p];
      if (colors[0] === pCols[0] && colors[1] === pCols[1]) {
        piece = p;
        orientation = 0;
        break;
      } else if (colors[0] === pCols[1] && colors[1] === pCols[0]) {
        piece = p;
        orientation = 1;
        break;
      }
    }

    c.ep[i] = piece;
    c.eo[i] = orientation;
  }

  return c;
}

// Sanity check move tables
function sanityCheck() {
  // 1. applying quarter turn 4 times returns identity
  for (const mName of Object.keys(MOVE_DEFS)) {
    let c = solvedCube();
    for (let i = 0; i < 4; i++) {
      c = applyMove(c, mName);
    }
    const solved = solvedCube();
    for (let i = 0; i < 8; i++) {
      if (c.cp[i] !== solved.cp[i] || c.co[i] !== solved.co[i]) {
        throw new Error(`Sanity check failed: ${mName} quarter turn x4 did not return identity (corners)`);
      }
    }
    for (let i = 0; i < 12; i++) {
      if (c.ep[i] !== solved.ep[i] || c.eo[i] !== solved.eo[i]) {
        throw new Error(`Sanity check failed: ${mName} quarter turn x4 did not return identity (edges)`);
      }
    }
  }
  console.error("Sanity checks passed.");
}

interface SearchResult {
  moves: string[];
  nodes: number;
}

function solveCube(faceletStr: string, nodeBudget: number): SearchResult {
  const cube = parseCube(faceletStr);
  let nodes = 0;

  const twist = getTwist(cube);
  const flip = getFlip(cube);
  const slice = getSlice(cube);

  const g1States: { moves: string[]; cube: CubeState }[] = [];

  // Define h2 helper function early inside solveCube so it can be used for sorting
  const h2 = (cpSt: number, epSt: number, spSt: number) => {
    const c1 = cornerPrun[cpSt];
    const c2 = edgePrun[epSt];
    const c3 = slicePrun2[spSt];
    let max = c1 > c2 ? c1 : c2;
    return max > c3 ? max : c3;
  };

  // Phase-1 heuristic: max of the twist pruning table and the combined
  // flip-slice pruning table (distance to G1).
  const h1 = (t: number, f: number, s: number) => {
    const c1 = twistPrun[t];
    const c2 = flipSlicePrun[f * 495 + s];
    return c1 > c2 ? c1 : c2;
  };

  // Refactor collection into a helper that collects states at a given exact depth (up to maxCount)
  const collectAtDepth = (targetDepth: number, maxCount: number) => {
    if (targetDepth > maxP1Depth || nodes > nodeBudget) return;
    const depthStates: { moves: string[]; cube: CubeState; h2Val: number }[] = [];
    const movePath: string[] = [];
    let collectedCount = 0;

    const dfsCollect = (t: number, f: number, s: number, d: number, lastAxis: number): boolean => {
      nodes++;
      if (nodes > nodeBudget) return true;

      if (d === 0) {
        if (t === 0 && f === 0 && s === G1_SLICE) {
          const currMoves = [...movePath];
          const gCube = applyMoveSequence(cube, currMoves);
          const cp = getCornerPerm(gCube);
          const ep = getUDEdgePerm(gCube);
          const sp = getSlicePerm(gCube);
          const h2Val = h2(cp, ep, sp);
          depthStates.push({ moves: currMoves, cube: gCube, h2Val });
          collectedCount++;
          if (collectedCount >= maxCount) {
            return true;
          }
        }
        return false;
      }

      if (h1(t, f, s) > d) return false;

      for (let m = 0; m < 18; m++) {
        const axis = Math.floor(m / 3);
        if (axis === lastAxis) continue;
        if (lastAxis !== -1 && axis === (lastAxis + 3) % 6 && axis < lastAxis) continue;

        const nt = twistMove[t * 18 + m];
        const nf = flipMove[f * 18 + m];
        const ns = sliceMove[s * 18 + m];

        if (h1(nt, nf, ns) > d - 1) continue;

        movePath.push(PHASE1_MOVES[m]);
        if (dfsCollect(nt, nf, ns, d - 1, axis)) {
          movePath.pop();
          return true;
        }
        movePath.pop();
        if (nodes > nodeBudget) return true;
      }
      return false;
    };

    dfsCollect(twist, flip, slice, targetDepth, -1);

    // Stable sort depthStates by h2 ascending
    depthStates.sort((a, b) => a.h2Val - b.h2Val);

    for (const st of depthStates) {
      g1States.push(st);
    }

    if (depthStates.length > 0) {
      runPhase2OnStates(depthStates);
    }
  };

  let bestSolution: string[] = [];
  let bestTotalLength = 999;

  const runPhase2OnStates = (statesList: { moves: string[]; cube: CubeState; h2Val: number }[]) => {
    for (const gState of statesList) {
      if (nodes > nodeBudget) break;
      const d1 = gState.moves.length;
      if (d1 >= bestTotalLength) continue;

      const c2 = gState.cube;
      const cp = getCornerPerm(c2);
      const ep = getUDEdgePerm(c2);
      const sp = getSlicePerm(c2);

      const maxP2Depth = Math.min(18, bestTotalLength - 1 - d1);
      let foundP2 = false;
      let p2MovesFound: string[] = [];

      for (let depth2 = h2(cp, ep, sp); depth2 <= maxP2Depth && !foundP2; depth2++) {
        const p2Path: string[] = [];

        const searchP2 = (cpSt: number, epSt: number, spSt: number, d2: number, lastAxis: number): boolean => {
          nodes++;
          if (nodes > nodeBudget) return true;

          if (d2 === 0) {
            if (cpSt === 0 && epSt === 0 && spSt === 0) {
              foundP2 = true;
              p2MovesFound = [...p2Path];
              return true;
            }
            return false;
          }

          if (h2(cpSt, epSt, spSt) > d2) return false;

          for (let m = 0; m < 10; m++) {
            const mName = PHASE2_MOVES[m];
            const face = mName[0];
            const faceMap: Record<string, number> = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 };
            const axis = faceMap[face];
            if (axis === lastAxis) continue;
            if (lastAxis !== -1 && axis === (lastAxis + 3) % 6 && axis < lastAxis) continue;

            const ncp = cornerPermMove[cpSt * 10 + m];
            const nep = udEdgePermMove[epSt * 10 + m];
            const nsp = slicePermMove[spSt * 10 + m];

            if (h2(ncp, nep, nsp) > d2 - 1) continue;

            p2Path.push(mName);
            if (searchP2(ncp, nep, nsp, d2 - 1, axis)) {
              p2Path.pop();
              return true;
            }
            p2Path.pop();
            if (nodes > nodeBudget) return true;
          }
          return false;
        };

        searchP2(cp, ep, sp, depth2, -1);
        if (foundP2) {
          const totalMoves = [...gState.moves, ...p2MovesFound];
          if (totalMoves.length < bestTotalLength) {
            bestTotalLength = totalMoves.length;
            bestSolution = totalMoves;
          }
          break;
        }
      }
    }
  };

  // Find the minimal phase-1 depth d1min by probing depths from the
  // heuristic lower bound upward. collectAtDepth also runs phase 2 on any
  // states it finds, so the first successful depth is searched immediately.
  let d1min = -1;
  const maxP1Depth = 14;
  for (let depth = h1(twist, flip, slice); depth <= maxP1Depth && d1min === -1; depth++) {
    const before = g1States.length;
    collectAtDepth(depth, 100);
    if (g1States.length > before) d1min = depth;
  }

  if (d1min !== -1) {
    if (nodes <= nodeBudget && d1min + 1 <= maxP1Depth) {
      collectAtDepth(d1min + 1, 50);
    }
    if (nodes <= nodeBudget && d1min + 2 <= maxP1Depth) {
      collectAtDepth(d1min + 2, 50);
    }
  }

  if (g1States.length === 0) {
    return { moves: [], nodes, d1min, statesCount: 0 } as any;
  }

  return { moves: bestSolution, nodes, d1min, statesCount: g1States.length } as any;
}

function optimizeMoves(moves: string[]): string[] {
  // Combine consecutive moves on the same face
  const res: string[] = [];
  for (const m of moves) {
    if (res.length === 0) {
      res.push(m);
      continue;
    }
    const last = res[res.length - 1];
    if (last[0] === m[0]) {
      const combined = combineTwoMoves(last, m);
      res.pop();
      if (combined !== '') {
        res.push(combined);
      }
    } else {
      res.push(m);
    }
  }
  return res;
}

function combineTwoMoves(m1: string, m2: string): string {
  const face = m1[0];
  const count1 = getMoveQuarterCount(m1);
  const count2 = getMoveQuarterCount(m2);
  const total = (count1 + count2) % 4;
  if (total === 0) return '';
  if (total === 1) return face;
  if (total === 2) return face + '2';
  return face + "'";
}

function getMoveQuarterCount(m: string): number {
  if (m.length === 1) return 1;
  if (m[1] === '2') return 2;
  if (m[1] === "'") return 3;
  return 1;
}

function main() {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  sanityCheck();
  initPhase1Tables();
  initPhase2Tables();

  if (!fs.existsSync(inputDir)) {
    console.error(`Input dir does not exist: ${inputDir}`);
    return;
  }

  const entries = fs.readdirSync(inputDir).sort();
  for (const entry of entries) {
    const cubeFile = path.join(inputDir, entry, 'cube.txt');
    if (!fs.existsSync(cubeFile)) continue;

    const faceletStr = fs.readFileSync(cubeFile, 'utf8').trim();
    let res = solveCube(faceletStr, 3000000);
    if (res.moves.length === 0) {
      // Fallback with double budget
      res = solveCube(faceletStr, 6000000);
    }

    const optimized = optimizeMoves(res.moves);

    const outSubDir = path.join(outputDir, entry);
    fs.mkdirSync(outSubDir, { recursive: true });
    fs.writeFileSync(path.join(outSubDir, 'solution.txt'), optimized.join(' ') + '\n', 'utf8');
    console.error(`Cube ${entry}: solved in ${optimized.length} moves (${res.nodes} nodes, d1=${(res as any).d1min}, states=${(res as any).statesCount})`);
  }
}

main();
