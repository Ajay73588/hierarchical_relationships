const VALID_EDGE_PATTERN = /^[A-Z]->[A-Z]$/;

function normalizeEntry(entry) {
  if (typeof entry === "string") {
    return entry.trim();
  }

  if (entry === null || entry === undefined) {
    return "";
  }

  return String(entry).trim();
}

function validateEntries(input) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();
  const recordedDuplicates = new Set();
  const validEdges = [];

  for (const entry of input) {
    const normalized = normalizeEntry(entry);

    if (!VALID_EDGE_PATTERN.test(normalized)) {
      invalidEntries.push(normalized);
      continue;
    }

    const [parent, child] = normalized.split("->");

    if (parent === child) {
      invalidEntries.push(normalized);
      continue;
    }

    if (seenEdges.has(normalized)) {
      if (!recordedDuplicates.has(normalized)) {
        duplicateEdges.push(normalized);
        recordedDuplicates.add(normalized);
      }
      continue;
    }

    seenEdges.add(normalized);
    validEdges.push({
      raw: normalized,
      parent,
      child,
    });
  }

  return {
    invalidEntries,
    duplicateEdges,
    validEdges,
  };
}

function applyMultiParentRule(validEdges) {
  const childToParent = new Map();
  const acceptedEdges = [];

  for (const edge of validEdges) {
    const existingParent = childToParent.get(edge.child);

    if (existingParent && existingParent !== edge.parent) {
      continue;
    }

    if (!existingParent) {
      childToParent.set(edge.child, edge.parent);
    }

    acceptedEdges.push(edge);
  }

  return acceptedEdges;
}

function buildComponents(edges) {
  const undirectedGraph = new Map();

  for (const edge of edges) {
    if (!undirectedGraph.has(edge.parent)) {
      undirectedGraph.set(edge.parent, new Set());
    }
    if (!undirectedGraph.has(edge.child)) {
      undirectedGraph.set(edge.child, new Set());
    }

    undirectedGraph.get(edge.parent).add(edge.child);
    undirectedGraph.get(edge.child).add(edge.parent);
  }

  const visited = new Set();
  const components = [];

  for (const edge of edges) {
    if (visited.has(edge.parent) && visited.has(edge.child)) {
      continue;
    }

    const startNode = visited.has(edge.parent) ? edge.child : edge.parent;
    if (visited.has(startNode)) {
      continue;
    }

    const queue = [startNode];
    const nodes = new Set();

    while (queue.length > 0) {
      const current = queue.shift();

      if (visited.has(current)) {
        continue;
      }

      visited.add(current);
      nodes.add(current);

      const neighbors = undirectedGraph.get(current) || new Set();
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          queue.push(neighbor);
        }
      }
    }

    const componentNodes = Array.from(nodes).sort();
    const componentEdges = edges.filter(
      ({ parent, child }) => nodes.has(parent) && nodes.has(child),
    );

    components.push({
      nodes: componentNodes,
      edges: componentEdges,
    });
  }

  return components;
}

function buildDirectedGraph(edges, nodes) {
  const graph = new Map();

  for (const node of nodes) {
    graph.set(node, []);
  }

  for (const edge of edges) {
    graph.get(edge.parent).push(edge.child);
  }

  for (const children of graph.values()) {
    children.sort();
  }

  return graph;
}

function detectCycle(graph, nodes) {
  const state = new Map();
  for (const node of nodes) {
    state.set(node, 0);
  }

  function dfs(node) {
    state.set(node, 1);

    for (const child of graph.get(node) || []) {
      const childState = state.get(child);

      if (childState === 1) {
        return true;
      }

      if (childState === 0 && dfs(child)) {
        return true;
      }
    }

    state.set(node, 2);
    return false;
  }

  for (const node of nodes) {
    if (state.get(node) === 0 && dfs(node)) {
      return true;
    }
  }

  return false;
}

function findRoot(nodes, edges) {
  const children = new Set(edges.map((edge) => edge.child));
  const roots = nodes.filter((node) => !children.has(node)).sort();

  if (roots.length > 0) {
    return roots[0];
  }

  return [...nodes].sort()[0] || "";
}

function buildTreeAndDepth(graph, node) {
  const children = graph.get(node) || [];
  const subtree = {};
  let maxChildDepth = 0;

  for (const child of children) {
    const { tree, depth } = buildTreeAndDepth(graph, child);
    subtree[child] = tree;
    if (depth > maxChildDepth) {
      maxChildDepth = depth;
    }
  }

  return {
    tree: subtree,
    depth: 1 + maxChildDepth,
  };
}

function buildHierarchy(component) {
  const root = findRoot(component.nodes, component.edges);
  const graph = buildDirectedGraph(component.edges, component.nodes);
  const hasCycle = detectCycle(graph, component.nodes);

  if (hasCycle) {
    return {
      root,
      tree: {},
      has_cycle: true,
    };
  }

  const { tree, depth } = buildTreeAndDepth(graph, root);

  return {
    root,
    tree: {
      [root]: tree,
    },
    depth,
  };
}

function buildSummary(hierarchies) {
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let largestDepth = -1;

  for (const hierarchy of hierarchies) {
    if (hierarchy.has_cycle) {
      totalCycles += 1;
      continue;
    }

    totalTrees += 1;

    if (
      hierarchy.depth > largestDepth ||
      (hierarchy.depth === largestDepth &&
        hierarchy.root.localeCompare(largestTreeRoot) < 0)
    ) {
      largestDepth = hierarchy.depth;
      largestTreeRoot = hierarchy.root;
    }
  }

  return {
    total_trees: totalTrees,
    total_cycles: totalCycles,
    largest_tree_root: largestTreeRoot,
  };
}

function processHierarchyData(data, identity) {
  const input = Array.isArray(data) ? data : [];
  const { invalidEntries, duplicateEdges, validEdges } = validateEntries(input);
  const acceptedEdges = applyMultiParentRule(validEdges);
  const components = buildComponents(acceptedEdges);
  const hierarchies = components.map(buildHierarchy);
  const summary = buildSummary(hierarchies);

  return {
    user_id: identity.userId,
    email_id: identity.emailId,
    college_roll_number: identity.collegeRollNumber,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary,
  };
}

module.exports = {
  processHierarchyData,
  normalizeEntry,
};
