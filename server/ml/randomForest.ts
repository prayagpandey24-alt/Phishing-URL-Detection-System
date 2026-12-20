/**
 * Pure TypeScript Random Forest Binary Classifier with Gini impurity splitting,
 * bootstrap aggregation, random feature subsampling, probability voting, and
 * normalized mean decrease impurity (MDI) feature importances.
 */

export interface TreeNode {
  leaf: boolean;
  prob?: number; // P(class = 1 / phishing)
  featureIdx?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface SerializedForest {
  numTrees: number;
  maxDepth: number;
  minSamplesSplit: number;
  maxFeatures: number;
  trees: TreeNode[];
  featureImportances: number[];
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function giniImpurity(pos: number, total: number): number {
  if (total === 0) return 0;
  const p = pos / total;
  const q = 1 - p;
  return 1 - p * p - q * q;
}

function sampleIndices(n: number, count: number, rng: () => number, withReplacement: boolean): number[] {
  if (withReplacement) {
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      out.push(Math.floor(rng() * n));
    }
    return out;
  }
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
}

export function trainRandomForest(
  X: number[][],
  y: number[],
  options: {
    numTrees?: number;
    maxDepth?: number;
    minSamplesSplit?: number;
    seed?: number;
  } = {},
): SerializedForest {
  const numSamples = X.length;
  const numFeatures = X[0]?.length ?? 0;
  const numTrees = options.numTrees ?? 75;
  const maxDepth = options.maxDepth ?? 8;
  const minSamplesSplit = options.minSamplesSplit ?? 3;
  const maxFeatures = Math.max(2, Math.floor(Math.sqrt(numFeatures)));
  const rng = createSeededRng(options.seed ?? 42);

  const importances = new Array<number>(numFeatures).fill(0);

  function buildTree(indices: number[], depth: number): TreeNode {
    let pos = 0;
    for (const idx of indices) pos += y[idx];
    const total = indices.length;
    const prob = total > 0 ? pos / total : 0.5;

    if (depth >= maxDepth || total < minSamplesSplit || pos === 0 || pos === total) {
      return { leaf: true, prob };
    }

    const parentGini = giniImpurity(pos, total);
    const featureCandidates = sampleIndices(numFeatures, maxFeatures, rng, false);

    let bestGain = 1e-6;
    let bestFeature = -1;
    let bestThreshold = 0;
    let bestLeft: number[] = [];
    let bestRight: number[] = [];

    for (const fIdx of featureCandidates) {
      const uniqueVals = Array.from(new Set(indices.map((i) => X[i][fIdx]))).sort((a, b) => a - b);
      if (uniqueVals.length <= 1) continue;

      const step = uniqueVals.length > 24 ? Math.ceil(uniqueVals.length / 20) : 1;
      for (let t = 0; t < uniqueVals.length - 1; t += step) {
        const threshold = (uniqueVals[t] + uniqueVals[t + 1]) / 2;
        let leftPos = 0;
        let leftTotal = 0;
        let rightPos = 0;
        let rightTotal = 0;

        for (const i of indices) {
          if (X[i][fIdx] <= threshold) {
            leftTotal++;
            leftPos += y[i];
          } else {
            rightTotal++;
            rightPos += y[i];
          }
        }

        if (leftTotal === 0 || rightTotal === 0) continue;

        const weightedGini =
          (leftTotal / total) * giniImpurity(leftPos, leftTotal) +
          (rightTotal / total) * giniImpurity(rightPos, rightTotal);
        const gain = parentGini - weightedGini;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = fIdx;
          bestThreshold = threshold;
        }
      }
    }

    if (bestFeature === -1) {
      return { leaf: true, prob };
    }

    for (const i of indices) {
      if (X[i][bestFeature] <= bestThreshold) bestLeft.push(i);
      else bestRight.push(i);
    }

    // Mean decrease in impurity weighted by node sample proportion
    importances[bestFeature] += (total / numSamples) * bestGain;

    return {
      leaf: false,
      featureIdx: bestFeature,
      threshold: bestThreshold,
      left: buildTree(bestLeft, depth + 1),
      right: buildTree(bestRight, depth + 1),
    };
  }

  const trees: TreeNode[] = [];
  for (let t = 0; t < numTrees; t++) {
    const bootIndices = sampleIndices(numSamples, numSamples, rng, true);
    trees.push(buildTree(bootIndices, 0));
  }

  const impSum = importances.reduce((acc, v) => acc + v, 0) || 1;
  const normalizedImportances = importances.map((v) => Math.round((v / impSum) * 10000) / 10000);

  return {
    numTrees,
    maxDepth,
    minSamplesSplit,
    maxFeatures,
    trees,
    featureImportances: normalizedImportances,
  };
}

function predictTree(node: TreeNode, vector: number[]): number {
  let curr: TreeNode = node;
  while (!curr.leaf) {
    const idx = curr.featureIdx!;
    const thr = curr.threshold!;
    curr = vector[idx] <= thr ? curr.left! : curr.right!;
  }
  return curr.prob ?? 0.5;
}

export function predictPhishingProbability(forest: SerializedForest, vector: number[]): number {
  let sum = 0;
  for (const tree of forest.trees) {
    sum += predictTree(tree, vector);
  }
  return sum / Math.max(forest.trees.length, 1);
}

export function stratifiedSplit(
  X: number[][],
  y: number[],
  testRatio = 0.25,
  seed = 1337,
): {
  XTrain: number[][];
  yTrain: number[];
  XTest: number[][];
  yTest: number[];
} {
  const rng = createSeededRng(seed);
  const posIdx: number[] = [];
  const negIdx: number[] = [];
  for (let i = 0; i < y.length; i++) {
    if (y[i] === 1) posIdx.push(i);
    else negIdx.push(i);
  }

  const shuffle = (arr: number[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };
  shuffle(posIdx);
  shuffle(negIdx);

  const posTestCount = Math.max(1, Math.round(posIdx.length * testRatio));
  const negTestCount = Math.max(1, Math.round(negIdx.length * testRatio));

  const testSet = new Set([...posIdx.slice(0, posTestCount), ...negIdx.slice(0, negTestCount)]);
  const XTrain: number[][] = [];
  const yTrain: number[] = [];
  const XTest: number[][] = [];
  const yTest: number[] = [];

  for (let i = 0; i < X.length; i++) {
    if (testSet.has(i)) {
      XTest.push(X[i]);
      yTest.push(y[i]);
    } else {
      XTrain.push(X[i]);
      yTrain.push(y[i]);
    }
  }

  return { XTrain, yTrain, XTest, yTest };
}
