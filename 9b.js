fs = require("fs")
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

lines = lines.map(l => l.replaceAll('-','─').replaceAll('|', '│').replaceAll('F', '┌').replaceAll('7','┐').replaceAll('L','└').replaceAll('J','┘').replaceAll('.','·').split(''))

// ─│┌┐└┘

N = lines.length
M = lines[0].length

// convention here: i is row (from 0 at top) and j is column (from 0 at left)

// neighbours which must feed into a square, and their bit flags
mustFeed = [
    { dj: -1, di:  0, s: "─└┌", b: 1}, // →
    { dj:  1, di:  0, s: "─┘┐", b: 2}, // ←
    { dj:  0, di:  1, s: "│┘└", b: 4}, // ↑
    { dj:  0, di: -1, s: "│┐┌", b: 8}, // ↓
]

// Neighbours which can feed into a square, and their bit values
canFeed = mustFeed.map(v => {let u = structuredClone(v); u.s += "·"; return u})

// deduction when two feeders' bits sum to the index
deduced = [
    '·', //  0
    '·', //  1
    '·', //  2
    '─', //  3 = → ←
    '·', //  4
    '┐', //  5 = → ↑
    '┌', //  6 = ← ↑
    '·', //  7
    '·', //  8
    '┘', //  9 = → ↓
    '└', // 10 = ← ↓
    '·', // 11
    '│', // 12 = ↑ ↓
    '·', // 13
    '·', // 14
    '·', // 15
]

ok = (i, j) => (i >= 0 && j >= 0 && i < N && j < N)

deduce = (i, j) => {
    if (lines[i][j] != '·') {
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
        if (got != '·') {
            lines[i][j] = got
            return true
        }
    }
    return false
}

pass = () => {
    var nn = 0
    lines.map((v, i) => v.map( (v, j) => (nn += deduce(i, j))))
    return(nn)
}

while (pass()) {}

// start following a path from the first trace.  Whenever there is
// a choice, record it to allow for backtracking. Only make a choice
// that doesn't revisit a node, unless the path is at size N*M-1, in which
// case we are done.

// a map for each possible path symbol in the current location and each
// possible next location what symbol that next location can hold in order
// to take that step (i.e. to follow the path in that direction).
// It is the same set of symbols that can be placed in a '·' slot
// in that direction to extend the path.

allowedMoves = {
    '─': [
	{ dj: -1, di:  0, d: "─┌└"}, // ←
	{ dj:  1, di:  0, d: "─┐┘"}, // →
	{ dj:  0, di:  1, d: ""}, // ↓
	{ dj:  0, di: -1, d: ""}  // ↑
    ],
    '│': [
	{ dj: -1, di:  0, d: ""}, // ←
	{ dj:  1, di:  0, d: ""}, // →
	{ dj:  0, di:  1, d: "│└┘"}, // ↓
	{ dj:  0, di: -1, d: "│┌┐"}  // ↑
    ],
    '┌': [
	{ dj: -1, di:  0, d: ""}, // ←
	{ dj:  1, di:  0, d: "─┐┘"}, // →
	{ dj:  0, di:  1, d: "│└┘"}, // ↓
	{ dj:  0, di: -1, d: ""}  // ↑
    ],
    '┐': [
	{ dj: -1, di:  0, d: "─┌└"}, // ←
	{ dj:  1, di:  0, d: ""}, // →
	{ dj:  0, di:  1, d: "│└┘"}, // ↓
	{ dj:  0, di: -1, d: ""}  // ↑
    ],
    '└': [
	{ dj: -1, di:  0, d: ""}, // ←
	{ dj:  1, di:  0, d: "─┐┘"}, // →
	{ dj:  0, di:  1, d: ""}, // ↓
	{ dj:  0, di: -1, d: "─┌┐"}  // ↑
    ],
    '┘': [
	{ dj: -1, di:  0, d: "─┌└"}, // ←
	{ dj:  1, di:  0, d: ""}, // →
	{ dj:  0, di:  1, d: ""}, // ↓
	{ dj:  0, di: -1, d: "│┌┐"}  // ↑
    ]
}

getMoves = (x) => {
    var mv = allowedMoves[x.c]
    var res = []
    for (var m of mv) {
	var cAt = lines[x.i + m.di][x.j + m.dj]
	if (m.d.indexOf(cAt) >= 0) {
	    // only one possibility: trace path
	    res.push({i:x.i + m.di, j:x.j + m.dj, c: cAt})
	} else if (cAt == '·') {
	    // multiple possible path extensions
	    for (var j = 0; j < m.d.length; j++) {
		res.push({i:x.i + m.di, j:x.j + m.dj, c:m.d[j]})
	    }
	}
    }
    return res
}

pathSyms = '─│┌┐└┘'

// find first path symbol
first = () => {
    for (var i = 0; i < N; ++i) {
	for (var j = 0; j < M; ++j) {
	    if (pathSyms.indexOf(lines[i][j]) >= 0) return {i, j, c:lines[i][j]}
	}
    }
}

tag = (x) => (x.i + "," + x.j)
// cur = first()
cur = {i: 0, j: 3, c: lines[0][3]}
NN = N * M
path = [cur]
pathNodes = new Map()
pathNodes.set(tag(cur), true)

while(pathNodes.size < NN) {
    moves = getMoves(cur)
    if (moves.length == 0) {
	throw new Error("Can't proceed!")
    }
    if (moves.length == 1) {
	path.push(moves[0])
	cur = moves[0]
	pathNodes.set(tag(cur), true)
    }
}











cost = {
    '·': 0,
    '#': 0,
    '│': 2,
    '─': 3,
    '┌': 5,
    '┐': 7,
    '└': 11,
    '┘': 13
}

costAt = (i, j) => ((1000 * j + i + 1) * cost[lines[i][j]])

ans = 0
lines.map((v, i) => lines[i].map((v, j) => ans += costAt(i, j)))
console.log(ans)
