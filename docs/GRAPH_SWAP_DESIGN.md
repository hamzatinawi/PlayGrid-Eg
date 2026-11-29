# Multi-Way Graph Game Swap Engine — Algorithmic & System Design Specification

**Author:** Member 4 (Security, Cryptography & Systems Architecture)  
**Target Sprint:** Post-Core Milestone (Sprint 2)  
**Database Models Pre-Provisioned:** `swap_listings`, `swap_cycles` (`backend/app/models/advanced.py`)

---

## 1. Problem Formulation: Overcoming 1-to-1 Barter Deadlocks

Egypt's secondary physical PlayStation/Xbox disc market relies heavily on informal peer-to-peer bartering (e.g., Facebook groups and local lounges). Traditional 1-to-1 swaps suffer from **double coincidence of wants failure**:

- **Player A** owns *God of War Ragnarök* and wants *Spider-Man 2*.
- **Player B** owns *Spider-Man 2* and wants *Elden Ring*.
- **Player C** owns *Elden Ring* and wants *God of War Ragnarök*.

No pair among $\{A, B, C\}$ can execute a direct 2-party trade, creating a **barter deadlock**. By modeling the marketplace as a directed graph and discovering bounded elementary cycles, PlayGrid EG unlocks **3-way and 4-way atomic disc exchanges** coordinated through PlayGrid's verified courier escrow.

---

## 2. Directed Graph Modeling $G = (V, E)$

Let the marketplace state at time $t$ be represented by a directed graph $G = (V, E)$:

- **Vertices ($V$):** Each active `SwapListing` record $v_i \in V$ with status `OPEN`, characterized by:
  - `owner_id`: user holding the physical disc
  - `offered_title`: normalized game title $O(v_i)$
  - `desired_title`: normalized game title $W(v_i)$
  - `city`: geographic hub (e.g., `Cairo`, `Giza`, `Alexandria`)
  - `condition_grade`: `MINT | GOOD | FAIR`
- **Directed Edges ($E$):** A directed edge $(v_i \to v_j) \in E$ exists if and only if:
  1. $v_i.\text{owner\_id} \neq v_j.\text{owner\_id}$ (no self-trading),
  2. $W(v_i) = O(v_j)$ (Player $i$ wants the disc Player $j$ is offering),
  3. Optional locality & quality constraints pass (same governorate/shipping tier, acceptable condition delta).

A valid multi-way swap among $k$ players corresponds to an **elementary directed cycle** of length $k$:
$$C = (v_{i_1} \to v_{i_2} \to \dots \to v_{i_k} \to v_{i_1}), \quad 2 \le k \le K_{\max}$$
where $K_{\max} = 4$ to bound courier logistics complexity and confirmation latency.

---

## 3. Algorithmic Specification: Bounded Elementary Cycle Detection & Top Trading Cycles

### 3.1 Bounded DFS Cycle Discovery (Johnson-Inspired Pruning)
Because full enumeration of elementary cycles in general graphs is exponential, we enforce **bounded depth $K_{\max} = 4$** and canonical start-vertex ordering ($v_{\text{start}} = \min(C)$ by `listing.id`) to eliminate duplicate rotational permutations of the same cycle.

```text
ALGORITHM FindBoundedSwapCycles(G = (V, E), K_max = 4):
  Input:  Adjacency list Adj[v] for all OPEN listings v in V ordered by id ASC
  Output: Deduplicated list of elementary cycles of length 2..K_max

  cycles <- []
  for each start in V (ordered by start.id ASC):
      visited <- {start}
      path <- [start]
      DFS(current = start, start = start, depth = 1)
  return RankCyclesByUtility(cycles)

  PROCEDURE DFS(current, start, depth):
      if depth >= K_max:
          return
      for each nxt in Adj[current]:
          if nxt.id == start and depth >= 2:
              // Found valid elementary cycle of length = depth
              cycles.append(copy(path))
          else if nxt.id > start.id and nxt not in visited:
              visited.add(nxt)
              path.append(nxt)
              DFS(nxt, start, depth + 1)
              path.pop()
              visited.remove(nxt)
```

### 3.2 Disjoint Cycle Selection (Top Trading Cycles / Weighted Matching Adaptation)
Once candidate cycles $\mathcal{C}$ are discovered, two cycles sharing a vertex cannot both execute simultaneously. We score each cycle $C \in \mathcal{C}$ using a utility score:
$$U(C) = w_1 \cdot \mathbf{1}[\text{same\_city}(C)] + w_2 \cdot \text{avg\_age\_hours}(C) - w_3 \cdot |C|$$
(preferring local, long-waiting, and shorter cycles such as 2-way or 3-way before 4-way), then select vertex-disjoint cycles greedily (or via exact branch-and-bound on connected components).

### 3.3 Complexity Analysis
- Let $n = |V|$ be the number of `OPEN` listings and $\Delta_{\text{out}}$ be the average out-degree (listings matching a desired title).
- With $K_{\max} = 4$, each DFS explores at most $O(\Delta_{\text{out}}^{K_{\max}-1}) = O(\Delta_{\text{out}}^3)$ paths from each start node.
- **Time Complexity:** $O\left(n \cdot \Delta_{\text{out}}^{K_{\max}-1}\right)$. For $n = 1{,}000$ active Egyptian listings and $\Delta_{\text{out}} \approx 8$, worst-case bounded traversal visits $\le 5 \times 10^5$ states (< 40 ms in Python/C-extension or background worker).
- **Space Complexity:** $O(n + |E|)$ for adjacency lists + $O(K_{\max})$ recursion stack depth.

---

## 4. Distributed Confirmation State Machine

Multi-party trades fail if one participant drops out mid-exchange. `SwapCycle` enforces a strict atomic state machine:

```mermaid
stateDiagram-v2
    [*] --> OPEN: Player creates SwapListing
    OPEN --> CYCLE_PROPOSED: Graph Engine proposes cycle C (2..4 nodes)
    CYCLE_PROPOSED --> PARTIALLY_ACCEPTED: First participant confirms within 24h
    PARTIALLY_ACCEPTED --> PARTIALLY_ACCEPTED: Subsequent participants confirm
    PARTIALLY_ACCEPTED --> LOCKED_FOR_COURIER: All k participants confirmed
    CYCLE_PROPOSED --> ROLLED_BACK: Timeout (24h) or any participant declines
    PARTIALLY_ACCEPTED --> ROLLED_BACK: Timeout (24h) or any participant declines
    LOCKED_FOR_COURIER --> COMPLETED: Courier verifies all k discs & delivers
    LOCKED_FOR_COURIER --> ROLLED_BACK: Disc fails physical inspection
    ROLLED_BACK --> OPEN: Uncancelled listings return to pool
```

### Atomicity & Anti-Fraud Safeguards
1. **Row-Level Locking:** Transitioning `OPEN -> CYCLE_PROPOSED` wraps all $k$ listings in a single database transaction checking `status == 'OPEN'` to prevent double-booking a disc in two overlapping cycles.
2. **Escrow Courier Check:** Discs with serial-numbered cases or paired hardware can optionally attach PlayGrid verification codes prior to `COMPLETED`.
3. **Graceful Rollback:** If any single player rejects or expires, only the cycle transitions to `ROLLED_BACK`; remaining willing players immediately revert to `OPEN` for re-matching on the next engine tick.

---

## 5. Mapping to Database Schema (`backend/app/models/advanced.py`)

- **`swap_listings`**: Tracks `owner_id`, `offered_title`, `offered_platform`, `condition_grade`, `desired_title`, `city`, `status`, and foreign key `cycle_id`.
- **`swap_cycles`**: Tracks `cycle_code` (e.g., `PG-SWAP-9042`), `cycle_length` ($k \in \{2,3,4\}$), `participant_map_json` (ordered mapping `[{"listing_id": 1, "give_to_user_id": 2, "accepted": true}, ...]`), and `status`.
