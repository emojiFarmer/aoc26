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

cDot = '·'

lines = lines.map(l => l.replaceAll('-','─').replaceAll('|', '│').replaceAll('F', '┌').replaceAll('7','┐').replaceAll('L','└').replaceAll('J','┘').replaceAll('.',cDot).split(''))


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
canFeed = mustFeed.map(v => {let u = structuredClone(v); u.s += cDot; return u})

// deduction when two feeders' bits sum to the index
deduced = [
    cDot, //  0
    cDot, //  1
    cDot, //  2
    '─', //  3 = → ←
    cDot, //  4
    '┐', //  5 = → ↑
    '┌', //  6 = ← ↑
    cDot, //  7
    cDot, //  8
    '┘', //  9 = → ↓
    '└', // 10 = ← ↓
    cDot, // 11
    '│', // 12 = ↑ ↓
    cDot, // 13
    cDot, // 14
    cDot, // 15
]

ok = (i, j) => (i >= 0 && j >= 0 && i < N && j < M)

deduce = (i, j) => {
    if (lines[i][j] != cDot) {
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
        if (got != cDot) {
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

// temporary: top 20 lines
//console.log(lines.map(l=>l.join('')).slice(0, 20).join('\n'))

// start following a path from the first trace.  Whenever there is
// a choice, record it to allow for backtracking. Only make a choice
// that doesn't revisit a node already in the path, unless the path
// is at size N*M-1, in which case we are done.

// a map for each possible path symbol in the current location and each
// possible next location what symbol that next location can hold in order
// to take that step (i.e. to follow the path in that direction).
// It is the same set of symbols that can be placed in a '·' slot
// in that direction to extend the path.

allowedMoves = {
    '─': [
	{ dj: -1, di:  0, s: "─┌└"}, // ←
	{ dj:  1, di:  0, s: "─┐┘"}  // →
    ],
    '│': [
	{ dj:  0, di:  1, s: "│└┘"}, // ↓
	{ dj:  0, di: -1, s: "│┌┐"}  // ↑
    ],
    '┌': [
	{ dj:  1, di:  0, s: "─┐┘"}, // →
	{ dj:  0, di:  1, s: "│└┘"} // ↓
    ],
    '┐': [
	{ dj: -1, di:  0, s: "─┌└"}, // ←
	{ dj:  0, di:  1, s: "│└┘"}  // ↓
    ],
    '└': [
	{ dj:  1, di:  0, s: "─┐┘"}, // →
	{ dj:  0, di: -1, s: "─┌┐"}  // ↑
    ],
    '┘': [
	{ dj: -1, di:  0, s: "─┌└"}, // ←
	{ dj:  0, di: -1, s: "│┌┐"}  // ↑
    ]
}

// the cursor location looks like this:
// {
//  i: int, // row
//  j: int, // col
// }
//
// a saved move
// {
//   dim: {di, dj, d}, // the move (d includes the possible chars to put into the destination)
//   s: char from the loc the move went into
//   i: int // index into m.d of the char placed into the destination, when c =='·'
// }

// get a tag for the cell at x
tag = (x) => (x.i + "," + x.j)

// track the moves we have made and the cells we have visited
savedMoves = []
tagsSeen = new Set()

// make a move with a different s value
modMove = (m, s, seg) => ({ di: m.di, dj: m.dj, s:s, seg:seg })

// move
moveBy = (c, m) => ({i: c.i + m.di, j: c.j + m.dj})
unMoveBy = (c, m) => ({i: c.i - m.di, j: c.j - m.dj})

// get move possible from cur which has i, j
getMoves = ({i, j}) => {
    var mm = allowedMoves[lines[i][j]]
    var rv = []
    for (var im in mm) {
	var m = mm[im]
	var ni = i + m.di
	var nj = j + m.dj
	// skip if move takes us off-grid
	if (! ok(ni, nj)) {
	    continue
	}
	var cDest = lines[ni][nj]
	if (cDest == cDot) {
	    rv.push(m)
	    continue
	}
	if (m.s.indexOf(cDest) < 0) {
	    continue
	}
	rv.push(modMove(m, '', true))
    }
    return(rv)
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

// cur = first()
cur = {i: 0, j: 3}
NN = N * M
pathNodes = 1
movesDone = []

isBack = (m1, m2) => (m1.di == -m2.di && m1.dj == -m2.dj)

backtrack = false
var m
while(pathNodes < NN && pathNodes > 0) {
    if (backtrack) {
	if (movesDone.length == 0) {
	    backtrack = false
	    console.log("Got down to ", pathNodes)
	    m = getMoves(cur)[1]
	    continue
	}
//	console.log("removing ", cur)
	pathNodes--
	m = movesDone.pop()
	if (! m.seg) {
	    lines[cur.i][cur.j] = cDot
	    console.log(lines.map(l=>l.join('').slice(0, 40)).slice(0, 20).join('\n') + "\n\n")
	}
	cur = unMoveBy(cur, m)
	if (m.s.length == 0) {
	    continue
	}
	backtrack = false
	console.log("Got down to ", pathNodes)
	m = modMove(m, m.s.slice(1))
    } else if (!m) {
	mm = getMoves(cur)
	if (mm.length > 0) {
	    // skip the first move if we've done a move and it is back the same way
	    if (movesDone.length > 0 && isBack(mm[0], movesDone.slice(-1)[0])) {
		mm.shift()
	    }
	}
	if (mm.length == 0) {
	    backtrack = true
	    console.log("Got up to ", pathNodes)
//	    console.log(lines.map(l=>l.join('')).slice(0, 20).join('\n'))
	    continue
	}
	m = mm[0]
    }
    cur = moveBy(cur, m)
    if (m.s.length > 0 && lines[cur.i][cur.j] == cDot) {
	lines[cur.i][cur.j] = m.s[0]
	m = modMove(m, m.s.slice(1))
	console.log(lines.map(l=>l.join('').slice(0, 40)).slice(0, 20).join('\n') + "\n\n")
    }
//    console.log("adding ", cur, "; got to ", lines[cur.i][cur.j])
    movesDone.push(m)
    m = null
//    console.log(lines.map(l=>l.join('')).slice(0, 20).join('\n'))
    pathNodes++
}

console.log("Got: ",pathNodes)
console.log(lines.map(l=>l.join('')).join('\n'))
cost = {
    [cDot]: 0,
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
