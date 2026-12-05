// Knowledge questions for solo practice: multiple choice, fill in the blank and
// short answer. Most come from the "Study guide (with answers)" for the Trees &
// Graphs final; the rest cover course topics the guide leaves out (BFS/DFS,
// heaps, Huffman, Warshall, graph counting). Practice only: never used in games.

import { checkSequence } from './checkers';

export type ConceptKind ='mcq' | 'blank' | 'short';

export type Concept = {
  id: string;
  kind: ConceptKind;
  topics: string[];
  prompt: string;
  /** mcq: the options; `answer` is the index of the right one. */
  choices?: string[];
  answer?: number;
  /** blank: one list of accepted answers per blank (marked ___ in the prompt). */
  blanks?: string[][];
  /** short: every group needs at least one of its words in the answer. */
  keywords?: string[][];
  /** Optional picture shown under the prompt. */
  figure?: string;
  /** The answer as shown after checking. */
  answerText: string;
  explanation?: string;
};

export const KIND_META: Record<ConceptKind, { name: string; icon: string; time: number }> = {
  mcq: { name: 'Multiple choice', icon: '🔘', time: 30 },
  blank: { name: 'Fill in the blank', icon: '✏️', time: 45 },
  short: { name: 'Short answer', icon: '📝', time: 90 },
};

/** Lowercase, superscripts to digits, θ/Θ to "theta", everything that is not a letter or digit removed. */
export function norm(s: string): string {
  return (s ?? '')
    .toLowerCase()
    .replace(/²/g, '2').replace(/³/g, '3').replace(/θ/g, 'theta').replace(/∞/g, 'inf')
    .replace(/[^a-z0-9]/g, '');
}

/** Lowercase with spaces removed, symbols kept: "||", "&&" and "-1" stay distinct. */
function compact(s: string): string {
  return (s ?? '').toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');
}

/** Word answers compare loosely (norm); answers that are only digits or symbols, like "-1" or "||", must match exactly. */
export function checkBlank(raw: string, accepted: string[]): boolean {
  if (!compact(raw)) return false;
  // "O(V + E)" and "Θ(n)" also match a blank whose key is "V+E" or "n".
  const bare = (raw ?? '').replace(/^\s*(o|θ|theta)\s*\((.*)\)\s*$/i, '$2');
  return [raw, bare].some((input) => accepted.some((a) => {
    // A list of numbers ("8 3 1 6") is checked like a traversal: commas, arrows or spaces all work.
    if (/^\s*\d+(\s+\d+)+\s*$/.test(a)) return checkSequence(input, a);
    const n = norm(a);
    if (!n || /^\d+$/.test(n)) return compact(a) === compact(input);
    return n === norm(input);
  }));
}

/** Every keyword group must be hit. Words are matched on the normalized text, so "free()" and "Free" both hit "free". */
export function checkShort(input: string, groups: string[][]): boolean {
  const got = norm(input);
  return !!got && groups.every((g) => g.some((w) => got.includes(norm(w))));
}

const mcq = (id: string, topics: string[], prompt: string, choices: string[], answer: number, explanation?: string): Concept =>
  ({ id, kind: 'mcq', topics, prompt, choices, answer, answerText: choices[answer], explanation });
const blank = (id: string, topics: string[], prompt: string, blanks: string[][], answerText: string, explanation?: string): Concept =>
  ({ id, kind: 'blank', topics, prompt, blanks, answerText, explanation });
const short = (id: string, topics: string[], prompt: string, keywords: string[][], answerText: string, explanation?: string): Concept =>
  ({ id, kind: 'short', topics, prompt, keywords, answerText, explanation });

const BASE: Concept[] = [
  // ---------------- Binary search trees ----------------
  mcq('m-bst-rule', ['bst'], 'Which statement is the BST ordering rule?', [
    "Every key in a node's left subtree is smaller and every key in its right subtree is larger",
    "Each node's left child is smaller and its right child is larger (children only)",
    'Every parent is smaller than both of its children',
    'Keys are stored level by level in sorted order',
  ], 0, 'The rule covers the WHOLE subtree, not just the direct children. Checking children only misses a deep key on the wrong side.'),
  mcq('m-bst-cost', ['bst'], 'Search, insert and delete in a BST all cost…', ['O(1)', 'O(h), where h is the height', 'O(n log n)', 'O(V + E)'], 1,
    'Each walks one root-to-leaf path, so the cost is the height h.'),
  mcq('m-bst-worst', ['bst', 'complexity'], 'Worst-case time to search a BST with n nodes?', ['O(log n)', 'O(1)', 'O(n)', 'O(n²)'], 2,
    'A tree built from sorted input is a chain (height n − 1). O(log n) needs a balanced tree.'),
  mcq('m-bst-sorted', ['bst', 'complexity'], 'You insert 10, 20, 30, 40, 50 into an empty BST in that order. What does the tree look like?', [
    'A balanced tree rooted at 30', 'A chain going right, height 4', 'A chain going left, height 4', 'A complete binary tree',
  ], 1, 'Each new key is larger than everything before, so it always goes right: a linked list of height n − 1 = 4.'),
  blank('b-bst-height', ['bst'], 'A balanced BST with n keys has height about ___, but inserting keys in sorted order gives height ___.',
    [['log n', 'log2 n', 'logn', 'log2n', 'lg n'], ['n-1', 'n − 1', 'n minus 1']], 'log₂ n; n − 1',
    'Sorted inserts make the tree degenerate into a linked list.'),
  mcq('m-bst-inorder', ['bst', 'traversal'], 'Which traversal of a BST prints the keys in sorted order?', ['Preorder', 'Inorder', 'Postorder', 'Level-order'], 1,
    'Inorder visits Left, Node, Right, which for a BST is smallest to largest. Common wrong answer: preorder.'),
  blank('b-bst-min', ['bst'], 'To find the smallest key in a BST, start at the root and keep going ___ until the link is NULL.',
    [['left']], 'left', 'Everything smaller is always on the left. The largest key is found by going right.'),
  short('s-bst-sorted-check', ['bst'], 'How can you quickly sanity-check that a tree is still a valid BST after an insert or delete?',
    [['inorder'], ['sorted', 'increasing', 'ascending', 'order']],
    'Do an inorder traversal: it must come out sorted (strictly increasing).',
    'If the inorder output is ever out of order, a node is on the wrong side.'),

  // ---------------- BST delete ----------------
  mcq('m-del-cases', ['bst-delete'], 'How many cases does BST deletion have?', ['2', '3', '4', '5'], 1,
    'Leaf, one child, two children.'),
  mcq('m-del-leaf', ['bst-delete'], 'Deleting a LEAF from a BST means…', [
    "Set the parent's link to NULL, then free the node",
    "Point the parent's link at the node's child",
    'Replace it with its inorder successor',
    'Rebuild the subtree from its inorder traversal',
  ], 0),
  mcq('m-del-one', ['bst-delete'], 'Deleting a node with ONE child means…', [
    "Set the parent's link to NULL",
    "Point the parent's link at that child, then free the node",
    'Swap it with the root',
    'Copy the child into the node and delete the whole subtree',
  ], 1),
  blank('b-del-succ', ['bst-delete'], 'To find the inorder successor of a node with two children: go ___ once, then ___ as far as possible.',
    [['right'], ['left']], 'right; left', 'That reaches the smallest key in the right subtree.'),
  mcq('m-del-succ-left', ['bst-delete'], 'Why is deleting the inorder successor always case 1 or case 2?', [
    'The successor is always a leaf',
    'The successor never has a left child',
    'The successor never has a right child',
    'The successor is always the root of the right subtree',
  ], 1, 'If it had a left child, that child would be smaller and would be the successor instead.'),
  blank('b-del-pred', ['bst-delete'], 'Instead of the inorder successor, you may also use the inorder ___: the largest key in the ___ subtree.',
    [['predecessor'], ['left']], 'predecessor; left'),
  mcq('m-del-30', ['bst-delete'], 'In the BST 50(30(20, 40(35, 45)), 70(60, 80)), you delete 30 using the successor. Which key replaces 30?', ['40', '35', '45', '20'], 1,
    'Go right to 40, then left as far as possible: 35. Choosing 40 is the classic mistake: it is the right child, not the successor.'),
  short('s-del-two', ['bst-delete'], 'Describe the steps to delete a node that has two children.',
    [['successor', 'predecessor'], ['copy', 'replace', 'key'], ['delete', 'remove']],
    "Find the inorder successor (right once, then left all the way). Copy its key into the node, then delete the successor from the right subtree (it's a leaf or has one child).",
    'Using the inorder predecessor (largest key in the left subtree) is also correct.'),

  // ---------------- Traversals ----------------
  mcq('m-tr-pre', ['traversal'], 'Preorder visits nodes in which order?', ['Left, Node, Right', 'Node, Left, Right', 'Left, Right, Node', 'Level by level'], 1,
    'Memory trick: the name says where the Node goes. Pre = node first.'),
  mcq('m-tr-post', ['traversal'], 'Postorder visits nodes in which order?', ['Node, Left, Right', 'Left, Node, Right', 'Left, Right, Node', 'Right, Left, Node'], 2,
    'Post = node last, so the root is always printed last.'),
  mcq('m-tr-level', ['traversal'], 'Which data structure drives a level-order traversal?', ['LIFO stack', 'FIFO queue', 'Min-heap', 'Hash table'], 1,
    'Level-order is BFS on a tree. Common wrong answer: a stack for both level-order and iterative inorder.'),
  mcq('m-tr-free', ['traversal'], 'Which traversal should you use to FREE every node of a tree?', ['Preorder', 'Inorder', 'Postorder', 'Level-order'], 2,
    'Children must be freed before their parent, or you lose the pointers to them.'),
  mcq('m-tr-copy', ['traversal'], 'Which traversal is used to COPY a tree (and to write prefix expressions)?', ['Preorder', 'Inorder', 'Postorder', 'Level-order'], 0,
    'Create the node first, then copy its left and right subtrees.'),
  blank('b-tr-loop', ['traversal'], 'The iterative inorder loop runs while cur != NULL ___ top != -1.', [['||', 'or']], '|| (OR)',
    'After 50 is printed the stack is empty, but cur points at 70, so the loop must keep going. AND would stop too early.'),
  blank('b-tr-preiter', ['traversal'], 'Iterative preorder with one stack: after popping a node, push its ___ child first, then its ___ child.',
    [['right'], ['left']], 'right; left', 'The left child is pushed last so it pops first.'),
  mcq('m-tr-space', ['traversal', 'complexity'], 'Extra space used by recursive inorder on a tree of height h?', ['O(1)', 'O(h) for the call stack', 'O(n²)', 'O(log n) always'], 1,
    'O(h), which is O(n) on a degenerate (chain) tree. Common wrong answer: O(1).'),
  blank('b-tr-time', ['traversal', 'complexity'], 'Any full traversal of a tree with n nodes takes ___ time.', [['theta(n)', 'o(n)', 'n', 'Θ(n)', 'linear']], 'Θ(n)',
    'Every node is visited exactly once.'),
  short('s-tr-rebuild', ['traversal', 'rebuild'], 'Given a preorder and an inorder traversal, how do you find the root and split the tree?',
    [['first', 'preorder'], ['root'], ['inorder'], ['left', 'split']],
    'The first key of the preorder is the root. Find it in the inorder: keys to its left form the left subtree, keys to its right form the right subtree. Repeat on each side.',
    'With postorder instead of preorder, the root is the LAST key.'),

  // ---------------- Heaps & Huffman (beyond the guide) ----------------
  mcq('m-heap-prop', ['heap'], 'In a min-heap, which is always true?', [
    'Every parent is ≤ its children', 'Left child < parent < right child', 'Inorder is sorted', 'The leaves hold the smallest keys',
  ], 0, 'Heap order is only parent vs children. It is not a BST: inorder is NOT sorted.'),
  blank('b-heap-idx', ['heap'], 'In a 0-indexed array heap, the children of index i are at 2i + 1 and ___, and its parent is at ___.',
    [['2i+2', '2i + 2'], ['(i-1)/2', '(i − 1)/2', 'floor((i-1)/2)', '(i-1) / 2']], '2i + 2; (i − 1) / 2'),
  mcq('m-heap-ops', ['heap', 'complexity'], 'Insert and delete-min on a binary heap with n keys cost…', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 1,
    'The heap is a complete tree, so its height is about log₂ n. Sift up / sift down walk at most that far.'),
  mcq('m-heap-delmin', ['heap'], 'During delete-min, which key moves to the root before sifting down?', [
    'The smaller child of the root', 'The last key in the array', 'The largest key', 'The right child of the root',
  ], 1, 'Move the last leaf to the root to keep the tree complete, then sift it down by swapping with the smaller child.'),
  mcq('m-huff', ['huffman'], 'Each step of Huffman coding…', [
    'Merges the two LOWEST-frequency nodes', 'Merges the two HIGHEST-frequency nodes', 'Splits the largest node in half', 'Sorts the characters alphabetically',
  ], 0, 'A min-heap of frequencies makes each merge cheap. Frequent characters end up near the root with short codes.'),
  short('s-huff-prefix', ['huffman'], 'Why can a Huffman code be decoded without separators between codewords?',
    [['prefix'], ['leaf', 'leaves', 'no code', 'not a prefix', 'ambiguous']],
    'It is a prefix code: every character sits at a leaf, so no codeword is the prefix of another, and reading bits from the root always ends at exactly one character.'),

  // ---------------- Graph representation & BFS/DFS (beyond the guide) ----------------
  mcq('m-rep-space', ['representation', 'complexity'], 'Space used by an adjacency LIST vs an adjacency MATRIX?', [
    'O(V + E) vs O(V²)', 'O(V²) vs O(V + E)', 'O(E) vs O(E)', 'O(V log V) vs O(V²)',
  ], 0, 'Use a list for sparse graphs and a matrix for dense ones (E ≈ V²).'),
  blank('b-rep-deg', ['representation'], 'In an undirected graph, the sum of all vertex degrees equals ___ times the number of edges.',
    [['2', 'two', '2E', 'twice']], '2 (sum of degrees = 2E)', 'Each edge adds 1 to the degree of both of its endpoints.'),
  blank('b-rep-max', ['representation'], 'A simple undirected graph with V vertices has at most ___ edges.',
    [['V(V-1)/2', 'v(v−1)/2', 'v*(v-1)/2', 'n(n-1)/2']], 'V(V − 1) / 2', 'Every pair of vertices at most once. A directed graph can have V(V − 1).'),
  mcq('m-bfs-ds', ['bfs-dfs'], 'BFS uses a ___ and DFS uses a ___.', ['queue; stack (or recursion)', 'stack; queue', 'heap; queue', 'queue; heap'], 0),
  mcq('m-bfs-short', ['bfs-dfs'], 'In an UNWEIGHTED graph, which search finds the path with the fewest edges?', ['DFS', 'BFS', 'Both always', 'Neither'], 1,
    'BFS explores in rings of distance 1, 2, 3…, so the first time it reaches a vertex is by the fewest edges.'),
  blank('b-bfs-time', ['bfs-dfs', 'complexity'], 'BFS and DFS on an adjacency list run in O(___) time.', [['V+E', 'V + E', 'E+V']], 'O(V + E)',
    'With an adjacency matrix it becomes O(V²), because each row must be scanned.'),

  // ---------------- Dijkstra ----------------
  mcq('m-dij-what', ['dijkstra'], 'What does Dijkstra compute?', [
    'Shortest distance from ONE source to every vertex', 'Shortest distance between EVERY pair', 'A minimum spanning tree', 'Which vertices can reach which',
  ], 0),
  mcq('m-dij-breaks', ['dijkstra'], 'Dijkstra breaks on…', ['Any negative edge weight', 'Disconnected graphs', 'Directed graphs', 'Graphs with cycles'], 0,
    'Once a vertex is extracted it is final; a negative edge found later could still lower it.'),
  blank('b-dij-relax', ['dijkstra'], 'Relaxing edge (u, v) in Dijkstra: if ___ + w < dist[v], update dist[v] and pred[v].', [['dist[u]', 'distu', 'dist u']], 'dist[u]'),
  mcq('m-dij-matrix', ['dijkstra', 'complexity'], 'Dijkstra with an adjacency matrix and a linear scan for the minimum runs in…', ['O(E log V)', 'Θ(V²)', 'Θ(V³)', 'O(V + E)'], 1,
    'V extractions, each scanning V entries. Common wrong answer: O(E log V).'),
  mcq('m-dij-heap', ['dijkstra', 'complexity'], 'Dijkstra with an adjacency list and a binary min-heap runs in…', ['O(V log V)', 'O((V + E) log V)', 'Θ(V²)', 'O(E + V log V)'], 1,
    'O(E + V log V) is the Fibonacci-heap bound, which is rarely coded by hand.'),
  mcq('m-dij-dense', ['dijkstra', 'complexity'], 'On a DENSE graph (E ≈ V²), which Dijkstra is faster?', [
    'The binary-heap version, always', 'The matrix + linear-scan version', 'They are always identical', 'Neither: use Floyd-Warshall',
  ], 1, 'Matrix: Θ(V²). Heap: O(V² log V) when E ≈ V².'),
  mcq('m-dij-neg-fix', ['dijkstra'], 'A graph has negative edges but no negative cycle. Which single-source algorithm should you use?', [
    'Dijkstra without the visited check', 'Bellman-Ford, O(VE)', 'Prim', 'BFS',
  ], 1, 'Deleting the visited check does not fix Dijkstra in general.'),
  blank('b-dij-path', ['dijkstra'], 'To read a shortest path, follow ___ backwards from the target, then reverse it.', [['pred', 'pred[]', 'predecessor', 'predecessors', 'parent']], 'pred[]'),
  mcq('m-dij-tie', ['dijkstra'], 'On the handout graph, D and E tie at 9. If you break the tie the other way, the final distances…', [
    'Change for D and E', 'Stay identical; only the order of steps changes', 'Become wrong', 'Change only for F',
  ], 1),
  short('s-dij-neg', ['dijkstra'], 'Why does Dijkstra give a wrong answer when the graph has a negative edge?',
    [['visited', 'extracted', 'final', 'finalized', 'marked'], ['negative', 'lower', 'smaller', 'decrease']],
    'Dijkstra treats a vertex as final once it is extracted. A negative edge discovered later could lower that distance, but the visited check blocks the update (e.g. dist[B] stays 2 when the true answer is 1).'),

  // ---------------- Floyd-Warshall ----------------
  mcq('m-fw-what', ['floyd'], 'Floyd-Warshall computes…', ['Shortest distance between EVERY pair of vertices', 'An MST', 'Single-source shortest paths only', 'A topological order'], 0),
  mcq('m-fw-time', ['floyd', 'complexity'], 'Floyd-Warshall runs in ___ time and ___ space.', ['Θ(V³); Θ(V²)', 'Θ(V²); Θ(V)', 'O(E log V); O(V)', 'Θ(V³); Θ(V³)'], 0),
  blank('b-fw-rule', ['floyd'], 'Floyd-Warshall update: D[i][j] = min(D[i][j], D[i][___] + D[___][j]).', [['k'], ['k']], 'k; k'),
  mcq('m-fw-loop', ['floyd'], 'In Floyd-Warshall, which loop variable MUST be outermost?', ['i', 'j', 'k', 'It does not matter'], 2,
    'Round k needs the finished D(k−1) for every pair before trying vertex k as a stopover.'),
  mcq('m-fw-neg', ['floyd'], 'How does Floyd-Warshall show a negative cycle?', ['It loops forever', 'Some D[i][i] < 0 at the end', 'It crashes', 'All entries become ∞'], 1,
    'It always stops after V³ steps. Negative EDGES are fine; negative CYCLES make the numbers meaningless.'),
  blank('b-fw-dk', ['floyd'], 'D(k) means "shortest paths using only vertices 1..___ as stopovers".', [['k']], 'k'),
  blank('b-fw-final', ['floyd'], 'A Floyd-Warshall value is only guaranteed final after round ___.', [['V', 'n', 'v (the last round)']], 'V (the last round)',
    'On the handout, D[2][1] goes 8 → 7 → 5, changing twice.'),
  mcq('m-fw-copy', ['floyd'], 'In round k, which entries can never change?', ['The diagonal only', 'Row k and column k', 'Row 1 and column 1', 'Nothing is fixed'], 1,
    'D[k][j] = min(D[k][j], D[k][k] + D[k][j]) and D[k][k] = 0, so row k (and column k) stay the same.'),
  short('s-fw-inf', ['floyd'], 'Why is INF = INT_MAX dangerous in Floyd-Warshall code, and how do you fix it?',
    [['overflow', 'wrap', 'wraps'], ['9999', 'check', 'sentinel', 'smaller']],
    'D[i][k] + D[k][j] overflows when a term is INT_MAX (undefined behavior; it wraps to a large negative that "wins" the comparison). Use a safe sentinel such as 9999, or check both terms against INF before adding.'),
  short('s-fw-kouter', ['floyd'], 'Explain why k must be the outermost loop in Floyd-Warshall.',
    [['k-1', 'previous', 'finished', 'all pairs', 'every pair', 'before'], ['stopover', 'intermediate', 'through', 'vertex k']],
    'D(k) uses only vertices 1..k as stopovers, so round k needs the finished D(k−1) for every pair before trying vertex k. With k inside, D[i][j] is settled before the paths it depends on exist.'),

  // ---------------- Warshall (beyond the guide) ----------------
  mcq('m-war-what', ['warshall'], "Warshall's algorithm computes…", ['The transitive closure (which vertex can reach which)', 'Shortest paths', 'An MST', 'Strongly connected components count'], 0),
  blank('b-war-rule', ['warshall'], "Warshall's update: R[i][j] = R[i][j] ___ (R[i][k] ___ R[k][j]).", [['or', '||', '|'], ['and', '&&', '&']], 'OR; AND',
    'Same triple loop as Floyd-Warshall (k outermost), but with booleans: min becomes OR and + becomes AND.'),

  // ---------------- Prim & Kruskal ----------------
  mcq('m-mst-edges', ['mst'], 'A spanning tree on V vertices always has exactly how many edges?', ['V', 'V − 1', 'V + 1', 'E − V'], 1,
    'That is why Kruskal can stop early after V − 1 accepted edges.'),
  mcq('m-prim-vs-dij', ['mst', 'dijkstra'], 'Dijkstra and Prim look almost identical in code. What is the only difference?', [
    'Prim compares the single edge w(u,v) < key[v]; Dijkstra compares the path dist[u] + w(u,v) < dist[v]',
    'Prim uses a queue; Dijkstra uses a stack',
    'Prim sorts the edges first',
    'Prim allows negative cycles',
  ], 0),
  mcq('m-prim-disc', ['mst'], 'Prim from A on a DISCONNECTED graph gives…', ['An MST of the whole graph', "An MST of A's component only", 'An error', 'A spanning forest'], 1,
    'Kruskal, on the other hand, gives a spanning forest.'),
  mcq('m-mst-directed', ['mst'], 'Can Prim or Kruskal run on a directed graph?', ['Yes, both', 'Only Kruskal', 'Only Prim', 'No, both are for undirected graphs'], 3),
  blank('b-kru-sort', ['mst'], 'Kruskal sorts the edges in ___ order and accepts an edge only if its endpoints are in ___ sets.',
    [['ascending', 'increasing', 'nondecreasing'], ['different', 'separate', 'distinct']], 'ascending; different',
    'Union-Find tells you if two endpoints are already connected.'),
  mcq('m-kru-time', ['mst', 'complexity'], "Kruskal's running time with Union-Find is…", ['Θ(V²)', 'O(E log E), and sorting dominates', 'O(V³)', 'O(V + E)'], 1,
    'O(E log E) = O(E log V) because E ≤ V².'),
  mcq('m-prim-heap', ['mst', 'complexity'], 'Prim with an adjacency list and binary min-heap runs in…', ['O(E log V)', 'Θ(V²)', 'Θ(V³)', 'O(V)'], 0,
    'Prim with a matrix and linear scan is Θ(V²), better for dense graphs.'),
  blank('b-uf', ['mst'], 'Correct Union-Find compares find(u) == find(v) and links ___ to ___.', [['root'], ['root']], 'root; root',
    'Comparing immediate parents misses cycles: the buggy code accepted all 9 edges for 45 instead of 15.'),
  blank('b-uf-opt', ['mst'], 'The two Union-Find speed-ups are path ___ and union by ___.', [['compression'], ['rank', 'size']], 'compression; rank',
    'Together they make find nearly O(1).'),
  mcq('m-mst-unique', ['mst'], 'When is the MST guaranteed to be unique?', ['When all edge weights are different', 'When the graph is dense', 'When V is even', 'Always'], 0),
  mcq('m-spt-mst', ['mst', 'dijkstra'], "Is Dijkstra's shortest-path tree the same as the MST?", [
    'Yes, always', 'No: on the handout graph the shortest-path tree weighs 20 and the MST 15', 'Only for directed graphs', 'Only if there are no ties',
  ], 1, 'The shortest-path tree minimizes each path from the source; the MST minimizes the total weight.'),
  short('s-spt-mst', ['mst', 'dijkstra'], 'What does a shortest-path tree minimize, and what does an MST minimize?',
    [['path', 'source', 'each'], ['total', 'sum', 'all edges']],
    "The shortest-path tree minimizes each path's length from the source. The MST minimizes the total weight of all edges that connect every vertex."),
  short('s-kru-early', ['mst'], 'Why can Kruskal stop as soon as it has accepted V − 1 edges?',
    [['v-1', 'v − 1', 'spanning tree', 'tree'], ['cycle']],
    'A spanning tree on V vertices has exactly V − 1 edges, so every later edge would connect two vertices already in the same set and form a cycle.'),

  // ---------------- Choosing an algorithm / complexity ----------------
  mcq('m-pick-dense', ['complexity'], 'Rule of thumb for a DENSE graph (E ≈ V²)?', [
    'Matrix versions of Dijkstra and Prim', 'List + heap versions', 'Always Floyd-Warshall', 'Always BFS',
  ], 0, 'Sparse graph (E ≈ V) → list + heap versions. Negative edges → never Dijkstra.'),
  mcq('m-pick-allpairs', ['complexity', 'floyd'], 'You need the shortest distance between every pair of cities, and some roads have negative costs (no negative cycles). Best choice?',
    ['Dijkstra from every city', 'Floyd-Warshall', 'Prim', 'Kruskal'], 1, 'Floyd-Warshall handles negative edges; Dijkstra does not.'),
  mcq('m-pick-cable', ['complexity', 'mst'], 'You must connect every building with fiber using the least total cable. Which problem is this?',
    ['Single-source shortest path', 'All-pairs shortest path', 'Minimum spanning tree', 'Transitive closure'], 2),
  blank('b-cx-name', ['complexity'], 'When you give a graph complexity, always name the ___: "O(V²) with an adjacency matrix", not just "O(V²)".',
    [['representation', 'data structure', 'structure']], 'representation'),
  short('s-cx-sanity', ['complexity'], 'Name two quick sanity checks you can do on a tracing answer before handing it in.',
    [['sorted', 'v-1', 'v − 1', 'never decrease', 'inorder']],
    'Any two of: inorder of a BST is sorted; an MST on V vertices has V − 1 edges; Dijkstra distances never decrease after a vertex is extracted.'),

  // ---------------- C code pitfalls (exam checklist) ----------------
  blank('b-c-newnode', ['c-code'], 'newNode must set left = right = ___.', [['NULL', 'null', '0']], 'NULL'),
  blank('b-c-stack', ['c-code'], 'An array stack starts at top = ___; an array queue starts at front = rear = ___.', [['-1', '−1'], ['0']], '-1; 0'),
  mcq('m-c-root', ['c-code', 'bst'], 'A function that may change the root (insert/delete) must…', [
    'Return the new root (and the caller assigns it) or take Node **root',
    'Take Node *root and assign root = newNode inside',
    'Use a global variable only',
    'Never change the root',
  ], 0, 'Node *root is a copy: assigning it inside the function never updates the caller.'),
  mcq('m-c-recassign', ['c-code', 'bst-delete'], 'In a recursive delete, which line is correct?', [
    'deleteRec(root->left, key);', 'root->left = deleteRec(root->left, key);', 'root = deleteRec(root, key->left);', 'free(root->left); deleteRec(root, key);',
  ], 1, 'Recursive calls must be assigned back, or the parent keeps pointing at a freed node.'),
  mcq('m-c-shortcircuit', ['c-code', 'bst'], 'Which search condition is safe when root may be NULL?', [
    'root->key == key || root == NULL', 'root == NULL || root->key == key', 'root->key == key && root != NULL', 'Both orders are safe',
  ], 1, 'Short-circuit: once root == NULL is true, root->key is never read.'),
  short('s-c-uaf', ['c-code', 'bst-delete'], 'In iterative BST delete, why does writing cur = child; leave the tree broken?',
    [['local', 'copy'], ['parent', 'link']],
    "cur is only a local copy of a pointer, so the parent's left/right field still points at the freed node (dangling pointer → use-after-free). Walk with a pointer-to-pointer (Node **) so you change the parent's link itself."),
  blank('b-c-save', ['c-code'], 'Every pointer you still need must be saved ___ calling free().', [['before']], 'before'),
  short('s-c-uf-bug', ['c-code', 'mst'], 'A Kruskal implementation accepts every edge and never detects a cycle. What is the most likely Union-Find bug?',
    [['parent', 'parents'], ['root', 'roots', 'find']],
    'It compares immediate parents instead of set roots (and/or links u instead of find(u)). Two vertices in the same set can have different parents. Fix: compare find(u) == find(v) and link root to root.'),
];

// From the class quiz (GranGraph / ChrisGraph), plus new questions in the same style.
const QUIZ: Concept[] = [
  mcq('q-gg02', ['floyd', 'complexity'], 'What is the time complexity of the Floyd-Warshall algorithm for a graph G(V, E)?',
    ['O(2^V)', 'O(V²)', 'O(V³)', 'O(E log V)', 'O(E²)'], 2, 'Three nested loops over the vertices: k, i, j.'),
  mcq('q-gg01', ['mst'], "Which data structure is most commonly used to efficiently select the next minimum-weight edge in Prim's?",
    ['Stack', 'Hash Map', 'Priority Queue', 'Queue', 'List'], 2, 'A min-priority queue (binary min-heap) keyed on key[v].'),
  mcq('q-cg10', ['mst'], 'How many edges are in the minimum-cost spanning tree of a connected graph G(V, E)?',
    ['V − 1', 'V', 'V + 1', 'E', 'E + V'], 0),
  { ...mcq('q-cg09', ['bfs-dfs'], 'Which of the following is a valid order in which the vertices of the graph can be marked "visited" during a DFS from A?',
    ['A B D F E C', 'A B E D F C', 'A C D E F B', 'All of the above'], 3,
    'DFS may follow out-edges in any order. A B D F E C goes A→B→D→F, back to D→E, then C. A B E D F C goes A→B→E first. A C D E F B starts with C. All three are valid.'),
    figure: '/figures/dfs-q.svg' },
  mcq('q-cg08', ['bfs-dfs'], 'Which data structure is useful in traversing a graph by breadth-first search?',
    ['Stack', 'List', 'Queue', 'MinHeap', 'None of the choices'], 2),
  mcq('q-cg07', ['representation'], 'A dense graph has close to the maximum number of edges; a sparse graph has few. What is the primary advantage of an adjacency LIST over an adjacency matrix?',
    ['Lower space complexity for dense graphs', 'Lower space complexity for sparse graphs', 'Simpler implementation', 'Faster access to edge information'], 1,
    'List: O(V + E). Matrix: O(V²) no matter how few edges. The matrix wins on "is (u, v) an edge?" in O(1).'),
  mcq('q-cg06', ['representation'], 'Given an UNDIRECTED graph G(V, E), how many dynamically allocated nodes are in its adjacency list?',
    ['V', 'E', '2*V', '2*E', 'V + E', '2*(V + E)'], 3, 'Each undirected edge (u, v) appears twice: v in u\'s list and u in v\'s list.'),
  mcq('q-cg05', ['representation', 'complexity'], 'What is the space complexity of the adjacency MATRIX representation of G(V, E)?',
    ['O(V)', 'O(E)', 'O(V*V)', 'O(E*E)', 'O(V*E)', 'O(V+E)'], 2),
  mcq('q-cg04', ['representation'], 'What is a (connected) graph with no cycles called?',
    ['Tree', 'Directed Graph', 'Weighted Graph', 'Sparse Graph', 'Cyclic Graph'], 0,
    'A connected acyclic graph is a tree. An acyclic graph that may be disconnected is a forest.'),
  mcq('q-cg03', ['representation'], 'For a graph G(V, E) that is connected and has no cycle, which is true?',
    ['# of vertices = # of edges', '# of vertices = # of edges − 1', '# of vertices = # of edges + 1', '# of vertices > # of edges by a varying amount', 'It differs in each graph'], 2,
    'Connected + acyclic = tree, and a tree has E = V − 1.'),
  mcq('q-cg02', ['representation'], 'How many edges does G(V, E) have if G is a complete (undirected) graph?',
    ['(V*(V+1))/2', '(V*(V-1))/2', 'V', 'V + E', 'V * E'], 1, 'Every pair of vertices is joined once: V choose 2.'),
  mcq('q-cg01', ['representation'], 'If G(V, E) is a connected acyclic graph, which is true?',
    ['V = E', 'V = E + 1', 'V + 1 = E', 'V = E − 1'], 1),

  // Same style, new
  mcq('g-dir-complete', ['representation'], 'How many edges does a complete DIRECTED graph on V vertices have (no self-loops)?',
    ['V(V − 1)/2', 'V(V − 1)', 'V²', 'V − 1', '2V'], 1, 'Every ordered pair (u, v) with u ≠ v: twice the undirected count.'),
  mcq('g-dir-list', ['representation'], 'Given a DIRECTED graph G(V, E), how many nodes are in its adjacency list?',
    ['V', 'E', '2*E', 'V + E', 'V*V'], 1, 'Each directed edge u→v appears once, in u\'s list.'),
  mcq('g-sym', ['representation'], 'The adjacency matrix of an UNDIRECTED graph is always…',
    ['Symmetric', 'Upper triangular', 'All ones on the diagonal', 'Sparse'], 0, 'A[u][v] = A[v][u] because each edge goes both ways.'),
  mcq('g-edge-lookup', ['representation', 'complexity'], 'Time to check whether edge (u, v) exists, using an adjacency MATRIX?',
    ['O(1)', 'O(deg(u))', 'O(V)', 'O(E)'], 0, 'With an adjacency list it is O(deg(u)): scan u\'s list.'),
  mcq('g-min-connected', ['representation'], 'What is the MINIMUM number of edges a connected graph on V vertices can have?',
    ['V − 1', 'V', 'V(V − 1)/2', '1'], 0, 'Any fewer and some vertex is cut off. Exactly V − 1 means it is a tree.'),
  mcq('g-forest', ['representation'], 'A forest has V vertices and k trees. How many edges does it have?',
    ['V − 1', 'V − k', 'V + k', 'k − 1'], 1, 'Each tree with n_i vertices has n_i − 1 edges; add them up.'),
  mcq('g-dfs-ds', ['bfs-dfs'], 'Which data structure does an iterative DFS use?',
    ['Queue', 'Stack', 'MinHeap', 'Hash Map', 'None of the choices'], 1, 'Recursive DFS uses the call stack for the same job.'),
  mcq('g-dij-ds', ['dijkstra'], "Which data structure lets Dijkstra's algorithm quickly pick the next closest vertex?",
    ['Stack', 'Queue', 'Priority Queue', 'Union-Find', 'Hash Map'], 2),
  mcq('g-kru-ds', ['mst'], "Which data structure does Kruskal's algorithm use to detect cycles?",
    ['Priority Queue', 'Stack', 'Union-Find (disjoint sets)', 'Adjacency matrix', 'Queue'], 2),
  mcq('g-indeg', ['representation'], 'In a DIRECTED graph, the sum of all in-degrees equals…',
    ['V', 'E', '2E', 'V + E'], 1, 'Each edge adds exactly 1 to one vertex\'s in-degree (and 1 to another\'s out-degree).'),
  mcq('g-bfs-matrix', ['bfs-dfs', 'complexity'], 'What is the time complexity of BFS using an adjacency MATRIX?',
    ['O(V + E)', 'O(V²)', 'O(E log V)', 'O(V³)'], 1, 'For each vertex you scan its whole row of V entries. With a list it is O(V + E).'),
  mcq('g-prim-matrix', ['mst', 'complexity'], "What is the time complexity of Prim's algorithm with an adjacency matrix and a linear scan?",
    ['O(V²)', 'O(V³)', 'O(E log E)', 'O(V + E)'], 0),
  mcq('g-dense-sparse', ['representation'], 'A graph with 1,000 vertices and 1,500 edges is best stored as…',
    ['An adjacency matrix: it is dense', 'An adjacency list: it is sparse', 'An edge list sorted by weight', 'Either; they use the same space'], 1,
    'E ≈ V, far below V² = 1,000,000, so the matrix would be mostly zeros.'),
  mcq('g-mst-cycle', ['mst'], 'Adding any one extra edge to a spanning tree always…',
    ['Disconnects the graph', 'Creates exactly one cycle', 'Creates two cycles', 'Keeps it a tree'], 1),
  blank('g-k5', ['representation'], 'A complete undirected graph on 5 vertices has ___ edges.', [['10', 'ten']], '10', '5 × 4 / 2 = 10.'),
  blank('g-tree8', ['representation', 'mst'], 'A tree with 8 vertices has ___ edges.', [['7', 'seven']], '7', 'E = V − 1.'),
  blank('g-list-undir', ['representation'], 'An undirected graph has 7 edges. Its adjacency list holds ___ edge nodes.', [['14', 'fourteen']], '14', 'Each edge is stored twice: 2E.'),
  short('g-list-vs-matrix', ['representation'], 'When would you pick an adjacency matrix over an adjacency list?',
    [['dense', 'many edges', 'v2', 'v²'], ['o(1)', 'constant', 'check', 'lookup', 'fast']],
    'When the graph is dense (E close to V²), so the V² space is not wasted, and when you need O(1) checks for "is (u, v) an edge?". Floyd-Warshall and the matrix versions of Dijkstra and Prim also use one.'),
];

// More BST. Example tree: insert 8, 3, 10, 1, 6, 14, 4, 7, 13 into an empty BST
//        8
//      /   \
//     3     10
//    / \      \
//   1   6      14
//      / \     /
//     4   7  13
const EX = 'Insert 8, 3, 10, 1, 6, 14, 4, 7, 13 (in that order) into an empty BST.';
const BST_MORE: Concept[] = [
  mcq('bst-ex-root-left', ['bst'], `${EX} Where does 6 land?`,
    ['Left child of 3', 'Right child of 3', 'Left child of 10', 'Right child of 1'], 1, '6 < 8 → go left to 3; 6 > 3 → right of 3.'),
  blank('bst-ex-pre', ['bst', 'traversal'], `${EX} Give the PREORDER traversal.`, [['8 3 1 6 4 7 10 14 13']], '8 3 1 6 4 7 10 14 13'),
  blank('bst-ex-post', ['bst', 'traversal'], `${EX} Give the POSTORDER traversal.`, [['1 4 7 6 3 13 14 10 8']], '1 4 7 6 3 13 14 10 8'),
  blank('bst-ex-level', ['bst', 'traversal'], `${EX} Give the LEVEL-ORDER traversal.`, [['8 3 10 1 6 14 4 7 13']], '8 3 10 1 6 14 4 7 13'),
  blank('bst-ex-in', ['bst', 'traversal'], `${EX} Give the INORDER traversal.`, [['1 3 4 6 7 8 10 13 14']], '1 3 4 6 7 8 10 13 14',
    'No tracing needed: inorder of a BST is the keys sorted.'),
  mcq('bst-ex-height', ['bst'], `${EX} What is the height of the tree (counting edges)?`, ['2', '3', '4', '9'], 1,
    'Longest paths: 8 → 3 → 6 → 4 and 8 → 10 → 14 → 13, both 3 edges.'),
  mcq('bst-ex-leaves', ['bst'], `${EX} How many leaves does the tree have?`, ['3', '4', '5', '6'], 1, 'Leaves: 1, 4, 7, 13.'),
  mcq('bst-ex-search', ['bst'], `${EX} How many key comparisons does a search for 7 make (counting the match)?`, ['2', '3', '4', '5'], 2,
    '8 → 3 → 6 → 7.'),
  mcq('bst-ex-del8', ['bst-delete'], `${EX} You delete the root 8 using the inorder successor. Which key becomes the new root?`,
    ['7', '10', '13', '14'], 1, 'Right to 10, then left as far as possible: 10 has no left child, so the successor is 10 itself.'),
  mcq('bst-ex-del3', ['bst-delete'], `${EX} You delete 3 using the inorder successor. Which key replaces 3?`,
    ['1', '4', '6', '7'], 1, 'Right to 6, then left to 4. Then delete the old 4 (a leaf).'),
  mcq('bst-ex-pred8', ['bst-delete'], `${EX} What is the inorder PREDECESSOR of 8?`, ['3', '6', '7', '10'], 2,
    'Left to 3, then right as far as possible: 6, then 7.'),
  mcq('bst-ex-del10', ['bst-delete'], `${EX} You delete 10. Which case is it, and what happens?`, [
    "One child: 8's right link now points to 14",
    'Two children: replace with 13',
    "Leaf: 8's right link becomes NULL",
    'Two children: replace with 14',
  ], 0, '10 has only a right child (14).'),
  mcq('bst-maxnodes', ['bst'], 'The maximum number of nodes in a binary tree of height h (counting edges) is…',
    ['2^h', '2^(h+1) − 1', 'h + 1', '2h'], 1, 'A perfect tree: 1 + 2 + 4 + … + 2^h.'),
  mcq('bst-minnodes', ['bst'], 'The MINIMUM number of nodes in a binary tree of height h is…', ['h', 'h + 1', '2^h', 'log h'], 1,
    'A chain: one node per level.'),
  mcq('bst-nulls', ['bst'], 'A binary tree with n nodes has how many NULL child links?', ['n', 'n − 1', 'n + 1', '2n'], 2,
    '2n links in total, and n − 1 of them point at real nodes (every node except the root has a parent).'),
  mcq('bst-catalan', ['bst'], 'How many differently shaped BSTs can hold the keys 1, 2, 3?', ['3', '5', '6', '9'], 1,
    'Root 1: 2 shapes; root 2: 1; root 3: 2. Total 5 (a Catalan number).'),
  mcq('bst-balanced-order', ['bst'], 'Which insertion order of 1..7 gives a perfectly balanced BST?',
    ['1 2 3 4 5 6 7', '4 2 6 1 3 5 7', '7 6 5 4 3 2 1', '1 7 2 6 3 5 4'], 1, 'Insert the middle first, then the middle of each half.'),
  mcq('bst-preorder-unique', ['bst', 'rebuild'], 'Is a BST uniquely determined by its PREORDER alone (distinct keys)?',
    ['Yes: the inorder is just the sorted keys', 'No, you always need inorder too', 'Only if the tree is complete', 'Only postorder works'], 0,
    'For a general binary tree you need two traversals. For a BST, sorting gives the inorder for free.'),
  blank('bst-pre-root', ['bst', 'rebuild'], 'A BST has preorder 40 20 10 30 60 50 70. Its root is ___ and the root of its right subtree is ___.',
    [['40'], ['60']], '40; 60', 'Keys after 40 that are smaller (20 10 30) form the left subtree; the rest (60 50 70) the right.'),
  blank('bst-post-of-pre', ['bst', 'rebuild'], 'A BST has preorder 40 20 10 30 60 50 70. Give its POSTORDER.',
    [['10 30 20 50 70 60 40']], '10 30 20 50 70 60 40'),
  short('bst-sorted-insert', ['bst', 'complexity'], 'Why does inserting already-sorted keys make a BST slow, and what is the cost of a search afterwards?',
    [['chain', 'linked list', 'one side', 'degenerate', 'skewed', 'right'], ['o(n)', 'n']],
    'Each key is larger than all before it, so it always goes right: the tree becomes a chain of height n − 1, and search costs O(n) instead of O(log n).'),
];

// More Huffman.
const FREQ = 'Characters and frequencies: a 5, b 9, c 12, d 13, e 16, f 45.';
const HUFF_MORE: Concept[] = [
  mcq('hf-first', ['huffman'], `${FREQ} Which two are merged FIRST in Huffman coding?`, ['a and b', 'e and f', 'a and f', 'c and d'], 0,
    'Always merge the two smallest: 5 + 9 = 14.'),
  mcq('hf-second', ['huffman'], `${FREQ} After merging a and b into 14, which two are merged next?`,
    ['14 and c', 'c and d', '14 and e', 'd and e'], 1, 'The two smallest now are c 12 and d 13 → 25.'),
  blank('hf-third', ['huffman'], `${FREQ} The first two merges make 14 (a+b) and 25 (c+d). The third merge makes a node of weight ___.`,
    [['30']], '30', 'Smallest two are now 14 and e 16 → 30. Then 25 + 30 = 55, then f 45 + 55 = 100.'),
  mcq('hf-short', ['huffman'], `${FREQ} Which character gets the SHORTEST code?`, ['a', 'c', 'e', 'f'], 3,
    'f is the most frequent, so it is merged last and sits right under the root: a 1-bit code.'),
  mcq('hf-long', ['huffman'], `${FREQ} Which characters get the LONGEST codes?`, ['a and b', 'c and d', 'e and f', 'All the same length'], 0,
    'They are merged first, so they end up deepest (4 bits each).'),
  blank('hf-total', ['huffman'], `${FREQ} The code lengths are f 1, c 3, d 3, e 3, a 4, b 4. How many bits encode the whole text?`,
    [['224']], '224', '45·1 + 12·3 + 13·3 + 16·3 + 5·4 + 9·4 = 224. A fixed 3-bit code would need 100 × 3 = 300.'),
  blank('hf-fixed', ['huffman'], `${FREQ} A FIXED-length code for 6 characters needs ___ bits per character.`, [['3', 'three']], '3',
    '2 bits only cover 4 characters; 3 bits cover up to 8.'),
  blank('hf-decode', ['huffman'], 'Codes: f = 0, c = 100, d = 101, a = 1100, b = 1101, e = 111. Decode 11000101.',
    [['afd']], 'afd', '1100 = a, 0 = f, 101 = d. Read from the root until you reach a leaf, then start again.'),
  blank('hf-small', ['huffman'], 'Frequencies A 1, B 1, C 2, D 4. The Huffman code uses ___ bits in total for this text.', [['14']], '14',
    'Merge A+B = 2, then 2+C = 4, then 4+D = 8. Lengths D 1, C 2, A 3, B 3: 4 + 4 + 3 + 3 = 14 (vs 16 with a fixed 2-bit code).'),
  mcq('hf-nodes', ['huffman'], 'A Huffman tree for n characters has how many internal nodes?', ['n', 'n − 1', 'n + 1', '2n'], 1,
    'Each merge makes one internal node and reduces the count by one, from n down to 1: n − 1 merges. Total nodes 2n − 1.'),
  mcq('hf-time', ['huffman', 'complexity'], 'Building a Huffman tree with a min-heap for n characters takes…', ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1,
    'n − 1 merges, each doing two delete-mins and one insert at O(log n).'),
  mcq('hf-ds', ['huffman', 'heap'], 'Which data structure does Huffman coding use to pick the two smallest weights?',
    ['Stack', 'Queue', 'Min-priority queue (min-heap)', 'BST'], 2),
  mcq('hf-greedy', ['huffman'], 'Huffman coding is an example of which kind of algorithm?', ['Greedy', 'Divide and conquer', 'Backtracking', 'Brute force'], 0,
    'It always makes the locally best choice (merge the two smallest), which is proven to give an optimal prefix code.'),
  mcq('hf-left', ['huffman'], 'In a Huffman tree, the codeword for a character is…', [
    'The path from the root to its leaf (left = 0, right = 1)', 'Its frequency in binary', 'Its position in the alphabet', 'The path from its leaf to the root',
  ], 0),
  mcq('hf-equal', ['huffman'], 'If all 8 characters have the SAME frequency, the Huffman code is…', [
    'A fixed-length 3-bit code', 'One 1-bit code and the rest longer', 'Impossible to build', 'A 7-bit code for each',
  ], 0, 'Merging equal weights builds a perfect tree of height 3.'),
  short('hf-why-short', ['huffman'], 'Why do frequent characters get short codes in Huffman coding?',
    [['merge', 'merged', 'last', 'later'], ['root', 'shallow', 'near the top', 'depth', 'higher']],
    'The two smallest weights are merged first and sink deep into the tree. Frequent characters are merged last, so they sit near the root and their root-to-leaf paths (codes) are short.'),
];

export const CONCEPTS: Concept[] = [...BASE, ...QUIZ, ...BST_MORE, ...HUFF_MORE];

export const EXTRA_TOPICS = [
  { id: 'complexity', name: 'Complexity & choosing', icon: '⏱️' },
  { id: 'c-code', name: 'C code pitfalls', icon: '🧷' },
];
