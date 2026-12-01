import type { Language } from './types';

/**
 * Working solutions for the seeded curriculum.
 *
 * This module is intentionally only imported by server code. Keeping the
 * solutions out of any client component prevents them from being bundled for
 * members; they are stored in the admin-only `problemSolutions` collection.
 */
export const SEED_SOLUTIONS: Record<string, Record<Language, string>> = {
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

    # Create an isolated snapshot copy before mutating
    working = nums[:]
    snapshot = nums[:]
    working.append(x)
    snapshot.append(y)

    print(f"{sum(working)} {sum(snapshot)}")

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

  const working = [...nums];
  const snapshot = [...nums];
  working.push(x);
  snapshot.push(y);

  const sum = (arr) => arr.reduce((acc, v) => acc + v, 0);
  console.log(\`\${sum(working)} \${sum(snapshot)}\`);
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

    vector<long long> working = nums;
    vector<long long> snapshot = nums;
    working.push_back(x);
    snapshot.push_back(y);

    long long sumW = 0, sumS = 0;
    for (long long v : working) sumW += v;
    for (long long v : snapshot) sumS += v;
    cout << sumW << " " << sumS << "\\n";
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

    seen = {}
    for i, val in enumerate(nums):
        comp = target - val
        if comp in seen:
            print(f"{seen[comp]} {i}")
            return
        seen[val] = i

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

  const seen = new Map();
  for (let i = 0; i < n; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) {
      console.log(\`\${seen.get(comp)} \${i}\`);
      return;
    }
    seen.set(nums[i], i);
  }
}

solve();
`,
      cpp: `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

int main() {
    int n;
    long long target;
    if (!(cin >> n >> target)) return 0;
    unordered_map<long long, int> seen;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        long long comp = target - x;
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << "\\n";
            return 0;
        }
        seen[x] = i;
    }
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

    window = sum(nums[:k])
    best = window
    for r in range(k, n):
        window += nums[r] - nums[r - k]
        if window > best:
            best = window
    print(best)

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

  let windowSum = 0;
  for (let i = 0; i < k; i++) windowSum += nums[i];
  let best = windowSum;
  for (let r = k; r < n; r++) {
    windowSum += nums[r] - nums[r - k];
    if (windowSum > best) best = windowSum;
  }
  console.log(best);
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

    long long windowSum = 0;
    for (int i = 0; i < k; ++i) windowSum += nums[i];
    long long best = windowSum;
    for (int r = k; r < n; ++r) {
        windowSum += nums[r] - nums[r - k];
        if (windowSum > best) best = windowSum;
    }
    cout << best << "\\n";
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
    sync_q, micro_q, macro_q = [], [], []
    for i in range(1, n + 1):
        kind, label = lines[i].split()
        if kind == "SYNC":
            sync_q.append(label)
        elif kind == "MICRO":
            micro_q.append(label)
        else:
            macro_q.append(label)
    print(" ".join(sync_q + micro_q + macro_q))

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/).filter(Boolean);
  if (!lines.length) return;
  const n = Number(lines[0]);
  const syncQ = [];
  const microQ = [];
  const macroQ = [];
  for (let i = 1; i <= n; i++) {
    const [kind, label] = lines[i].trim().split(/\\s+/);
    if (kind === 'SYNC') syncQ.push(label);
    else if (kind === 'MICRO') microQ.push(label);
    else macroQ.push(label);
  }
  console.log([...syncQ, ...microQ, ...macroQ].join(' '));
}

solve();
`,
      cpp: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<string> syncQ, microQ, macroQ;
    for (int i = 0; i < n; ++i) {
        string kind, label;
        cin >> kind >> label;
        if (kind == "SYNC") syncQ.push_back(label);
        else if (kind == "MICRO") microQ.push_back(label);
        else macroQ.push_back(label);
    }
    vector<string> out;
    out.insert(out.end(), syncQ.begin(), syncQ.end());
    out.insert(out.end(), microQ.begin(), microQ.end());
    out.insert(out.end(), macroQ.begin(), macroQ.end());
    for (size_t i = 0; i < out.size(); ++i) {
        if (i) cout << " ";
        cout << out[i];
    }
    cout << "\\n";
    return 0;
}
`,
    },
  'binary-search-lower-bound': {
      python: `import sys

def lower_bound(nums, x):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    q = int(tokens[1])
    nums = [int(tokens[i + 2]) for i in range(n)]
    queries = [int(tokens[2 + n + j]) for j in range(q)]
    print(" ".join(str(lower_bound(nums, x)) for x in queries))

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function lowerBound(nums, x) {
  let lo = 0;
  let hi = nums.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] >= x) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const q = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);
  const queries = tokens.slice(2 + n, 2 + n + q).map(Number);
  console.log(queries.map((x) => lowerBound(nums, x)).join(' '));
}

solve();
`,
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; ++i) cin >> nums[i];
    for (int j = 0; j < q; ++j) {
        long long x;
        cin >> x;
        auto it = lower_bound(nums.begin(), nums.end(), x);
        if (j) cout << " ";
        cout << (it - nums.begin());
    }
    cout << "\\n";
    return 0;
}
`,
    },
  'balanced-bracket-depth': {
      python: `import sys

def solve():
    s = sys.stdin.read().strip()
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    max_depth = 0
    for ch in s:
        if ch in '([{':
            stack.append(ch)
            if len(stack) > max_depth:
                max_depth = len(stack)
        elif ch in pairs:
            if not stack or stack[-1] != pairs[ch]:
                print(-1)
                return
            stack.pop()
    print(max_depth if not stack else -1)

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  let maxDepth = 0;
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      if (stack.length > maxDepth) maxDepth = stack.length;
    } else if (pairs[ch]) {
      if (!stack.length || stack[stack.length - 1] !== pairs[ch]) {
        console.log(-1);
        return;
      }
      stack.pop();
    }
  }
  console.log(stack.length === 0 ? maxDepth : -1);
}

solve();
`,
      cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;
    stack<char> st;
    int maxDepth = 0;
    for (char ch : s) {
        if (ch == '(' || ch == '[' || ch == '{') {
            st.push(ch);
            if ((int)st.size() > maxDepth) maxDepth = st.size();
        } else {
            if (st.empty()) { cout << -1 << "\\n"; return 0; }
            char top = st.top();
            if ((ch == ')' && top != '(') ||
                (ch == ']' && top != '[') ||
                (ch == '}' && top != '{')) {
                cout << -1 << "\\n";
                return 0;
            }
            st.pop();
        }
    }
    cout << (st.empty() ? maxDepth : -1) << "\\n";
    return 0;
}
`,
    },
  'longest-unique-window': {
      python: `import sys

def solve():
    s = sys.stdin.read().strip()
    last = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        if right - left + 1 > best:
            best = right - left + 1
    print(best)

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();
  const last = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1;
    }
    last.set(ch, right);
    if (right - left + 1 > best) best = right - left + 1;
  }
  console.log(best);
}

solve();
`,
      cpp: `#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;
    vector<int> last(256, -1);
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); ++right) {
        unsigned char ch = s[right];
        if (last[ch] >= left) left = last[ch] + 1;
        last[ch] = right;
        best = max(best, right - left + 1);
    }
    cout << best << "\\n";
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

    # Deep copy inner rows so baseline remains isolated
    baseline = [row[:] for row in grid]
    for _ in range(q):
        row, col, delta = int(next(it)), int(next(it)), int(next(it))
        grid[row][col] += delta

    sum_w = sum(sum(row) for row in grid)
    sum_b = sum(sum(row) for row in baseline)
    print(f"{sum_w} {sum_b}")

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

  const baseline = grid.map((row) => [...row]);
  for (let i = 0; i < q; i++) {
    const row = Number(tokens[idx++]);
    const col = Number(tokens[idx++]);
    const delta = Number(tokens[idx++]);
    grid[row][col] += delta;
  }

  const total = (m) => m.reduce((a, row) => a + row.reduce((b, v) => b + v, 0), 0);
  console.log(\`\${total(grid)} \${total(baseline)}\`);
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

    vector<vector<long long>> baseline = grid;
    for (int i = 0; i < q; ++i) {
        int row, col;
        long long delta;
        cin >> row >> col >> delta;
        grid[row][col] += delta;
    }

    long long sumW = 0, sumB = 0;
    for (int i = 0; i < r; ++i)
        for (int j = 0; j < c; ++j) {
            sumW += grid[i][j];
            sumB += baseline[i][j];
        }
    cout << sumW << " " << sumB << "\\n";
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
    parts = []
    cur = s[0]
    cnt = 1
    for ch in s[1:]:
        if ch == cur:
            cnt += 1
        else:
            parts.append(f"{cur}{cnt}")
            cur = ch
            cnt = 1
    parts.append(f"{cur}{cnt}")
    print("".join(parts))

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();
  if (!s) return;
  const parts = [];
  let cur = s[0];
  let cnt = 1;
  for (let i = 1; i < s.length; i++) {
    if (s[i] === cur) {
      cnt++;
    } else {
      parts.push(\`\${cur}\${cnt}\`);
      cur = s[i];
      cnt = 1;
    }
  }
  parts.push(\`\${cur}\${cnt}\`);
  console.log(parts.join(''));
}

solve();
`,
      cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    if (!(cin >> s) || s.empty()) return 0;
    string out;
    out.reserve(s.size() * 2);
    char cur = s[0];
    int cnt = 1;
    for (size_t i = 1; i < s.size(); ++i) {
        if (s[i] == cur) {
            cnt++;
        } else {
            out.push_back(cur);
            out += to_string(cnt);
            cur = s[i];
            cnt = 1;
        }
    }
    out.push_back(cur);
    out += to_string(cnt);
    cout << out << "\\n";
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
    counts = {}
    out = []
    for i in range(1, n + 1):
        parts = lines[i].split()
        if parts[0] == "INC":
            name, delta = parts[1], int(parts[2])
            counts[name] = counts.get(name, 0) + delta
        else:
            out.append(str(counts.get(parts[1], 0)))
    print("\\n".join(out))

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/).filter(Boolean);
  if (!lines.length) return;
  const n = Number(lines[0]);
  const counts = new Map();
  const out = [];
  for (let i = 1; i <= n; i++) {
    const parts = lines[i].trim().split(/\\s+/);
    if (parts[0] === 'INC') {
      const name = parts[1];
      const delta = Number(parts[2]);
      counts.set(name, (counts.get(name) ?? 0) + delta);
    } else {
      out.push(String(counts.get(parts[1]) ?? 0));
    }
  }
  console.log(out.join('\\n'));
}

solve();
`,
      cpp: `#include <iostream>
#include <unordered_map>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    unordered_map<string, long long> counts;
    for (int i = 0; i < n; ++i) {
        string op, name;
        cin >> op >> name;
        if (op == "INC") {
            long long delta;
            cin >> delta;
            counts[name] += delta;
        } else {
            cout << counts[name] << "\\n";
        }
    }
    return 0;
}
`,
    },
  'async-batch-limiter': {
      python: `import sys
import heapq

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    k = int(tokens[1])
    durations = [int(tokens[i + 2]) for i in range(n)]

    slots = [0] * min(n, k)
    heapq.heapify(slots)
    for d in durations:
        earliest = heapq.heappop(slots)
        heapq.heappush(slots, earliest + d)
    print(max(slots) if slots else 0)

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

  const slots = new Array(Math.min(n, k)).fill(0);
  for (const d of durations) {
    let minIdx = 0;
    for (let i = 1; i < slots.length; i++) {
      if (slots[i] < slots[minIdx]) minIdx = i;
    }
    slots[minIdx] += d;
  }
  console.log(Math.max(...slots, 0));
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
    int m = min(n, k);
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < m; ++i) pq.push(0);

    long long best = 0;
    for (int i = 0; i < n; ++i) {
        long long d;
        cin >> d;
        long long earliest = pq.top();
        pq.pop();
        long long nextFinish = earliest + d;
        best = max(best, nextFinish);
        pq.push(nextFinish);
    }
    cout << best << "\\n";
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
    pref = [0] * (n + 1)
    for i in range(n):
        pref[i + 1] = pref[i] + int(tokens[2 + i])

    out = []
    pos = 2 + n
    for _ in range(q):
        l = int(tokens[pos])
        r = int(tokens[pos + 1])
        pos += 2
        out.append(str(pref[r + 1] - pref[l]))
    print(" ".join(out))

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const q = Number(tokens[1]);
  const pref = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    pref[i + 1] = pref[i] + Number(tokens[2 + i]);
  }
  const out = [];
  let pos = 2 + n;
  for (let j = 0; j < q; j++) {
    const l = Number(tokens[pos++]);
    const r = Number(tokens[pos++]);
    out.push(pref[r + 1] - pref[l]);
  }
  console.log(out.join(' '));
}

solve();
`,
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> pref(n + 1, 0);
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        pref[i + 1] = pref[i] + x;
    }
    for (int j = 0; j < q; ++j) {
        int l, r;
        cin >> l >> r;
        if (j) cout << " ";
        cout << (pref[r + 1] - pref[l]);
    }
    cout << "\\n";
    return 0;
}
`,
    },
};
