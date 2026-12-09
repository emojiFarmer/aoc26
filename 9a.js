lines = fs.readFileSync("d9.txt").toString().trim().split('\n')

// example 1
// lines = `
// ...#..
// ......
// F...F.
// L..7..
// ......
// ...#..
// `.trim().split('\n')

// // example 2
// lines = `
// ..........
// .|.F..|...
// ..|....-..
// ...L.F-..J
// L...#...-.
// .....-...|
// ..7#L..|..
// |.........
// ..||..-.-.
// ..........
// `.trim().split('\n')

// example 3
// lines = `
// F-7
// |#|
// L-J
// ` .trim().split('\n')

lines = lines.map(l => l.split(''))

N = lines.length
M = lines[0].length

// convention here: i is row (from 0 at top) and j is column (from 0 at left)

// neighbours which must feed into a square, and their bit flags
mustFeed = [                       
    { dj: -1, di:  0, s: "-LF", b: 1}, // →
    { dj:  1, di:  0, s: "-J7", b: 2}, // ←
    { dj:  0, di:  1, s: "|JL", b: 4}, // ↑
    { dj:  0, di: -1, s: "|7F", b: 8}, // ↓
]

// neighbours which can feed into a square, and their bit values
canFeed = [                       
    { dj: -1, di:  0, s: ".-LF", b: 1}, // →
    { dj:  1, di:  0, s: ".-J7", b: 2}, // ←
    { dj:  0, di:  1, s: ".|JL", b: 4}, // ↑
    { dj:  0, di: -1, s: ".|7F", b: 8}, // ↓
]

// deduction when two feeders' bits sum to the index
deduced = [
    '.', //  0
    '.', //  1
    '.', //  2
    '-', //  3 = → ← 
    '.', //  4
    '7', //  5 = → ↑
    'F', //  6 = ← ↑
    '.', //  7
    '.', //  8
    'J', //  9 = → ↓
    'L', // 10 = ← ↓
    '.', // 11
    '|', // 12 = ↑ ↓
    '.', // 13
    '.', // 14
    '.', // 15
]

ok = (i, j) => (i >= 0 && j >= 0 && i < N && j < N)

deduce = (i, j) => {
    if (lines[i][j] != '.') {
        return false
    }
    // check first for a connection between two neighbours
    // that *must* feed this slot; if none found, check for
    // one between two neighbours that *can* feed this slot,
    // but only if there are *only* two such neighbours.
    for (feed of [mustFeed, canFeed]) {
        var n = 0
        for (var f of feed) {
            var ii = i + f.di
            var jj = j + f.dj
            if (ok(ii, jj)) {
                if (f.s.indexOf(lines[ii][jj]) >= 0) {
                    n += f.b
                }
            }
        }
        var got = deduced[n]
        if (got != '.') {
            lines[i][j] = got
            return true
        }
    }
    return false
}

pass = () => {
    var nn = 0
    lines.map((v, i) => lines[i].map( (v, j) => (nn += deduce(i, j))))
    return(nn)
}

while (pass()) {}

cost = {
    '.': 0,
    '#': 0,
    '|': 2,
    '-': 3,
    'F': 5,
    '7': 7,
    'L': 11,
    'J': 13
}

costAt = (i, j) => ((1000 * j + i + 1) * cost[lines[i][j]])

ans = 0
lines.map((v, i) => lines[i].map((v, j) => ans += costAt(i, j)))
console.log(ans)
