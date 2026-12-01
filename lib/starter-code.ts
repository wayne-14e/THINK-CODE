import type { Language } from './types';

/**
 * Member-facing starter templates. These intentionally contain only I/O
 * boilerplate and pseudocode guidance so the working solution is never handed
 * to the learner by default. The matching working code lives in the admin-only
 * `problemSolutions` collection.
 */
export const STARTER_CODE: Record<string, Record<Language, string>> = {
  'list-aliasing-trap': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    nums = [int(tokens[i + 1]) for i in range(n)]
    x = int(tokens[n + 1])
    y = int(tokens[n + 2])

    # Pseudocode:
    # 1. Create two independent copies of nums.
    # 2. Append x to the working copy and y to the snapshot copy.
    # 3. Print the two sums separated by a space.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const nums = tokens.slice(1, 1 + n).map(Number);
  const x = Number(tokens[1 + n]);
  const y = Number(tokens[2 + n]);

  // Pseudocode:
  // 1. Create two independent copies of nums.
  // 2. Push x to the working copy and y to the snapshot copy.
  // 3. Log the two sums separated by a space.
}

solve();
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; ++i) cin >> nums[i];
    long long x, y;
    cin >> x >> y;

    // Pseudocode:
    // 1. Copy nums into working and snapshot.
    // 2. Append x to working and y to snapshot.
    // 3. Print both sums separated by a space.
    return 0;
}
`,
  },
  'two-sum-indices': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    target = int(tokens[1])
    nums = [int(tokens[i + 2]) for i in range(n)]

    # Pseudocode:
    # 1. Keep a map from each value to the index where it appeared.
    # 2. For each value, check whether target - value is already in the map.
    # 3. Print the earlier index and the current index, then return.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const target = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);

  // Pseudocode:
  // 1. Keep a Map from each value to the index where it appeared.
  // 2. For each value, check whether target - value is already in the Map.
  // 3. Log the earlier index and the current index, then return.
}

solve();
`,
    cpp: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
    int n;
    long long target;
    if (!(cin >> n >> target)) return 0;

    // Pseudocode:
    // 1. Declare unordered_map<long long, int> seen.
    // 2. Read each value; check target - value in seen.
    // 3. Print seen[complement] and the current index, then return.
    // 4. Otherwise store value -> index.
    return 0;
}
`,
  },
  'sliding-window-max-avg': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    k = int(tokens[1])
    nums = [int(tokens[i + 2]) for i in range(n)]

    # Pseudocode:
    # 1. Sum the first k elements and remember it as the best sum.
    # 2. Slide the window one step at a time: add nums[right], remove nums[left].
    # 3. Track the largest window sum and print it.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const k = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);

  // Pseudocode:
  // 1. Sum the first k elements and remember it as the best sum.
  // 2. Slide the window one step at a time: add nums[right], remove nums[left].
  // 3. Track the largest window sum and log it.
}

solve();
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; ++i) cin >> nums[i];

    // Pseudocode:
    // 1. Sum the first k elements and remember it as the best sum.
    // 2. Slide the window: add nums[right], subtract nums[right - k].
    // 3. Track the largest window sum and print it.
    return 0;
}
`,
  },
  'microtask-execution-order': {
    python: `import sys

def solve():
    lines = [line.strip() for line in sys.stdin.read().strip().splitlines() if line.strip()]
    if not lines:
        return
    n = int(lines[0])

    # Pseudocode:
    # 1. Create three FIFO lists: sync, micro, macro.
    # 2. For each task line, read KIND and LABEL and append LABEL to its list.
    # 3. Print sync + micro + macro labels joined by single spaces.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/).filter(Boolean);
  if (!lines.length) return;
  const n = Number(lines[0]);

  // Pseudocode:
  // 1. Create three FIFO arrays: sync, micro, macro.
  // 2. For each task line, read KIND and LABEL and push LABEL to its array.
  // 3. Log sync + micro + macro labels joined by single spaces.
}

solve();
`,
    cpp: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    // Pseudocode:
    // 1. Create three vectors<string>: sync, micro, macro.
    // 2. For each task, read KIND and LABEL and append to the matching vector.
    // 3. Print sync, then micro, then macro labels separated by spaces.
    return 0;
}
`,
  },
  'binary-search-lower-bound': {
    python: `import sys

def lower_bound(nums, x):
    # Pseudocode:
    # 1. Use a half-open interval [lo, hi) with lo = 0 and hi = len(nums).
    # 2. While lo < hi: compare nums[mid] with x.
    #    - If nums[mid] >= x, the answer is at mid or to the left: hi = mid.
    #    - Otherwise move right: lo = mid + 1.
    # 3. Return lo as the first index whose value is >= x.
    pass

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    q = int(tokens[1])
    nums = [int(tokens[i + 2]) for i in range(n)]
    queries = [int(tokens[2 + n + j]) for j in range(q)]

    # Use lower_bound(nums, x) for each query and print the indices.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function lowerBound(nums, x) {
  // Pseudocode:
  // 1. Use a half-open interval [lo, hi) with lo = 0 and hi = nums.length.
  // 2. While lo < hi: compare nums[mid] with x.
  //    - If nums[mid] >= x, move hi to mid.
  //    - Otherwise move lo to mid + 1.
  // 3. Return lo as the first index whose value is >= x.
}

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const q = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);
  const queries = tokens.slice(2 + n, 2 + n + q).map(Number);

  // Use lowerBound(nums, x) for each query and log the indices.
}

solve();
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; ++i) cin >> nums[i];

    // Pseudocode:
    // 1. For each query x, binary search the half-open interval [0, n).
    // 2. If nums[mid] >= x, move hi = mid; otherwise lo = mid + 1.
    // 3. Print lo, the first index whose value is >= x.
    return 0;
}
`,
  },
  'balanced-bracket-depth': {
    python: `import sys

def solve():
    s = sys.stdin.read().strip()

    # Pseudocode:
    # 1. Maintain a stack of opening brackets and a max_depth counter.
    # 2. On an opening bracket, push it and update max_depth.
    # 3. On a closing bracket, the stack top must match; otherwise print -1.
    # 4. At the end, print max_depth only if the stack is empty; otherwise -1.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();

  // Pseudocode:
  // 1. Maintain a stack of opening brackets and a maxDepth counter.
  // 2. On an opening bracket, push it and update maxDepth.
  // 3. On a closing bracket, the stack top must match; otherwise log -1.
  // 4. At the end, log maxDepth only if the stack is empty; otherwise -1.
}

solve();
`,
    cpp: `#include <iostream>
#include <string>
#include <stack>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;

    // Pseudocode:
    // 1. Maintain stack<char> of opening brackets and an int maxDepth.
    // 2. On an opening bracket, push it and update maxDepth.
    // 3. On a closing bracket, the stack top must match; otherwise print -1.
    // 4. At the end, print maxDepth if the stack is empty; otherwise -1.
    return 0;
}
`,
  },
  'longest-unique-window': {
    python: `import sys

def solve():
    s = sys.stdin.read().strip()

    # Pseudocode:
    # 1. Track the last seen index of each character and a left pointer.
    # 2. For each right index, if the character was seen at/after left,
    #    move left to last_index + 1.
    # 3. Update the last index, measure the window, and track the maximum.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();

  // Pseudocode:
  // 1. Track the last seen index of each character in a Map and a left pointer.
  // 2. For each right index, if the character was seen at/after left,
  //    move left to lastIndex + 1.
  // 3. Update the last index, measure the window, and track the maximum.
}

solve();
`,
    cpp: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;

    // Pseudocode:
    // 1. Track last positions in a vector<int> and a left pointer.
    // 2. For each right index, move left past any duplicate inside the window.
    // 3. Update the last position and track the maximum window length.
    return 0;
}
`,
  },
  'shallow-copy-grid': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    it = iter(tokens)
    r, c, q = int(next(it)), int(next(it)), int(next(it))
    grid = [[int(next(it)) for _ in range(c)] for _ in range(r)]
    updates = [(int(next(it)), int(next(it)), int(next(it))) for _ in range(q)]

    # Pseudocode:
    # 1. Deep-copy every inner row into a separate baseline matrix.
    # 2. Apply each update only to the working grid.
    # 3. Print sum(working) and sum(baseline) separated by a space.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  let idx = 0;
  const r = Number(tokens[idx++]);
  const c = Number(tokens[idx++]);
  const q = Number(tokens[idx++]);
  const grid = Array.from({ length: r }, () =>
    Array.from({ length: c }, () => Number(tokens[idx++]))
  );
  const updates = Array.from({ length: q }, () => ({
    row: Number(tokens[idx++]),
    col: Number(tokens[idx++]),
    delta: Number(tokens[idx++]),
  }));

  // Pseudocode:
  // 1. Deep-copy every inner row into a separate baseline matrix.
  // 2. Apply each update only to the working grid.
  // 3. Log sum(working) and sum(baseline) separated by a space.
}

solve();
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int r, c, q;
    if (!(cin >> r >> c >> q)) return 0;
    vector<vector<long long>> grid(r, vector<long long>(c));
    for (int i = 0; i < r; ++i)
        for (int j = 0; j < c; ++j)
            cin >> grid[i][j];

    // Pseudocode:
    // 1. Copy grid into a separate baseline matrix.
    // 2. Apply each of the q updates only to grid.
    // 3. Print sum(grid) and sum(baseline) separated by a space.
    return 0;
}
`,
  },
  'run-length-stream': {
    python: `import sys

def solve():
    s = sys.stdin.read().strip()
    if not s:
        return

    # Pseudocode:
    # 1. Track the current run character and its count.
    # 2. Scan left to right; when the character changes, append char + count
    #    to a list buffer and start a new run.
    # 3. Append the final run and print "".join(buffer) once.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();
  if (!s) return;

  // Pseudocode:
  // 1. Track the current run character and its count.
  // 2. Scan left to right; when the character changes, push char + count
  //    to an array buffer and start a new run.
  // 3. Push the final run and log buffer.join('') once.
}

solve();
`,
    cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    if (!(cin >> s) || s.empty()) return 0;

    // Pseudocode:
    // 1. Track the current run character and its count.
    // 2. Scan left to right; when the character changes, append char + count
    //    to an output buffer and start a new run.
    // 3. Append the final run and print the buffer once.
    return 0;
}
`,
  },
  'closure-counter-ledger': {
    python: `import sys

def solve():
    lines = [line.strip() for line in sys.stdin.read().strip().splitlines() if line.strip()]
    if not lines:
        return
    n = int(lines[0])

    # Pseudocode:
    # 1. Keep a dictionary of counter name -> value, defaulting to 0.
    # 2. INC name delta adds delta to that counter only.
    # 3. GET name prints that counter's current value on its own line.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/).filter(Boolean);
  if (!lines.length) return;
  const n = Number(lines[0]);

  // Pseudocode:
  // 1. Keep a Map of counter name -> value, defaulting to 0.
  // 2. INC name delta adds delta to that counter only.
  // 3. GET name logs that counter's current value on its own line.
}

solve();
`,
    cpp: `#include <iostream>
#include <string>
#include <unordered_map>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    // Pseudocode:
    // 1. Keep unordered_map<string, long long> counters, defaulting to 0.
    // 2. INC name delta adds delta to that counter only.
    // 3. GET name prints that counter's current value on its own line.
    return 0;
}
`,
  },
  'async-batch-limiter': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    k = int(tokens[1])
    durations = [int(tokens[i + 2]) for i in range(n)]

    # Pseudocode:
    # 1. Track the finish time of min(n, k) worker slots, all starting at 0.
    # 2. For each task duration, start it on the earliest available slot.
    # 3. The answer is the latest finish time after all tasks are scheduled.
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const k = Number(tokens[1]);
  const durations = tokens.slice(2, 2 + n).map(Number);

  // Pseudocode:
  // 1. Track the finish time of min(n, k) worker slots, all starting at 0.
  // 2. For each task duration, start it on the earliest available slot.
  // 3. The answer is the latest finish time after all tasks are scheduled.
}

solve();
`,
    cpp: `#include <iostream>
#include <queue>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;

    // Pseudocode:
    // 1. Use a min-heap of finish times for min(n, k) worker slots.
    // 2. For each task duration, pop the earliest finish time, add the
    //    duration, and push the new finish time back.
    // 3. Print the largest finish time after scheduling all tasks.
    return 0;
}
`,
  },
  'prefix-range-sum': {
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    q = int(tokens[1])
    nums = [int(tokens[i + 2]) for i in range(n)]
    queries = [
        (int(tokens[2 + n + 2 * j]), int(tokens[2 + n + 2 * j + 1]))
        for j in range(q)
    ]

    # Pseudocode:
    # 1. Build pref of length n + 1 with pref[0] = 0.
    # 2. For i in 0..n-1: pref[i + 1] = pref[i] + nums[i].
    # 3. Each inclusive query [l, r] is pref[r + 1] - pref[l].
    pass

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const q = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);
  const queries = Array.from({ length: q }, (_, j) => ({
    left: Number(tokens[2 + n + 2 * j]),
    right: Number(tokens[2 + n + 2 * j + 1]),
  }));

  // Pseudocode:
  // 1. Build pref of length n + 1 with pref[0] = 0.
  // 2. For i in 0..n-1: pref[i + 1] = pref[i] + nums[i].
  // 3. Each inclusive query [l, r] is pref[r + 1] - pref[l].
}

solve();
`,
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; ++i) cin >> nums[i];

    // Pseudocode:
    // 1. Build pref of length n + 1 with pref[0] = 0.
    // 2. For i in 0..n-1: pref[i + 1] = pref[i] + nums[i].
    // 3. Read each query [l, r] and print pref[r + 1] - pref[l].
    return 0;
}
`,
  },
};
