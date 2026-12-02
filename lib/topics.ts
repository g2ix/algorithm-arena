// Practice topics. Each question is tagged by matching words in its prompt, so
// questions the admin adds or edits in the bank are tagged automatically too.

export type Topic = { id: string; name: string; icon: string; match: RegExp };

export const TOPICS: Topic[] = [
  { id: 'traversal', name: 'Tree traversals', icon: '🌲', match: /traversal\b|tree T\d: how many|general tree|has (pre|post)order|whose preorder|"inorder"/i },
  { id: 'rebuild', name: 'Rebuilding trees', icon: '🧩', match: /has preorder|has postorder|whose preorder|and inorder/i },
  { id: 'bst', name: 'Binary search trees', icon: '🔍', match: /\bBST\b|search(ing)? for|vanishing nodes/i },
  { id: 'bst-delete', name: 'BST delete', icon: '✂️', match: /delete(?!-?min)/i },
  { id: 'heap', name: 'Heaps', icon: '⛰️', match: /heap|delete-?min/i },
  { id: 'huffman', name: 'Huffman coding', icon: '🗜️', match: /huffman/i },
  { id: 'representation', name: 'Graph representation', icon: '🧮', match: /adjacency|degree|how many edges|directed\b(?!.*(bfs|dfs))/i },
  { id: 'bfs-dfs', name: 'BFS and DFS', icon: '🧭', match: /\bBFS\b|\bDFS\b|fewest roads|never reached/i },
  { id: 'dijkstra', name: "Shortest path (Dijkstra)", icon: '🚦', match: /dijkstra|shortest time|fastest/i },
  { id: 'mst', name: "Spanning trees (Prim, Kruskal)", icon: '🕸️', match: /prim'?s|kruskal|least total|fiber/i },
  { id: 'floyd', name: 'Floyd-Warshall', icon: '📐', match: /floyd/i },
  { id: 'warshall', name: "Warshall (reachability)", icon: '🔗', match: /(?<!floyd-)warshall|transitive|reachability/i },
];

/** Topic ids for a question; falls back to "other" when nothing matches. */
export function topicsFor(prompt: string): string[] {
  const ids = TOPICS.filter((t) => t.match.test(prompt)).map((t) => t.id);
  return ids.length ? ids : ['other'];
}

export const OTHER_TOPIC: Omit<Topic, 'match'> = { id: 'other', name: 'Other', icon: '✚' };
