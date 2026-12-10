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

ok = ({i, j}) => (i >= 0 && j >= 0 && i < N && j < M)
// move
moveBy    = ({i, j}, m) => ({i: i + m.di, j: j + m.dj})
unMoveBy  = ({i, j}, m) => ({i: i - m.di, j: j - m.dj})
cellAt    = ({i, j})    => lines[i][j]
setCellAt = ({i, j}, v) => {lines[i][j] = v}

deduce = ({i, j}) => {
    if (cellAt({i, j}) != cDot) {
        return false
    }
    // check first for a connection between two neighbours
    // that *must* feed this slot; if none found, check for
    // one between two neighbours that *can* feed this slot,
    // but only if there are *only* two such neighbours.
    for (feed of [mustFeed, canFeed]) {
        var n = 0
        for (var f of feed) {
	    var to = moveBy({i, j}, f)
            if (ok(to)) {
                if (f.s.indexOf(cellAt(to)) >= 0) {
                    n += f.b
                }
            }
        }
        var got = deduced[n]
        if (got != cDot) {
            setCellAt({i, j}, got)
            return true
        }
    }
    return false
}

pass = () => {
    var nn = 0
    lines.map((v, i) => v.map( (v, j) => (nn += deduce({i, j}))))
    console.log(nn)
    return(nn)
}

while (pass()) {}

console.log("After deduction")
console.log(lines.map(l=>l.join('')).slice(0).join('\n'))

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
	{ dj:  0, di: -1, s: "│┌┐"}  // ↑
    ],
    '┘': [
	{ dj: -1, di:  0, s: "─┌└"}, // ←
	{ dj:  0, di: -1, s: "│┌┐"}  // ↑
    ]
}

// a saved move
// {
//   di, dj: amount moved by
//   c: if present, it's the segment char that was placed into the empty target cell
// }

// get a tag for the cell at x
tag = ({i, j}) => (i + "," + j)

// track the moves we have made
savedMoves = []

// create a saved move from m and a character
makeSavedMove = (m, c) => ({ di: m.di, dj: m.dj, c:c})

// move
moveBy   = ({i, j}, m) => ({i: i + m.di, j: j + m.dj})
unMoveBy = ({i, j}, m) => ({i: i - m.di, j: j - m.dj})

// get move possible from location
getMoves = ({i, j}) => {
    var rv = []
    var mm = allowedMoves[lines[i][j]]
    if (! mm) {
	return rv
    }
    for (var m of mm) {
	var ncur = moveBy({i, j}, m)
	// skip if move takes us off-grid
	if (! ok(ncur)) {
	    continue
	}
	var cDest = cellAt(ncur)
	if (cDest == cDot) {
	    for (c of m.s) {
		rv.push(makeSavedMove(m, c))
	    }
	    continue
	}
	if (m.s.indexOf(cDest) < 0) {
	    continue
	}
	rv.push(makeSavedMove(m))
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

isBack = (m1, m2) => (m1.di == -m2.di && m1.dj == -m2.dj)

showLocal = () => {
    var ilo = Math.max(0, cur.i-17)
    var ihi = Math.min(N-1, ilo+35)
    var jlo = Math.max(0, cur.j-40)
    var jhi = Math.min(M-1, jlo+80)
    console.log(lines.slice(ilo, ihi).map(l=>l.slice(jlo,jhi).join('')).join('\n'))
}
	       
    
backtrack = false

segSet = 0
dotsSet = 0
maxPathNodes = 0
maxMovesDone = 0
pathNodes = 0
movesDone = []
var mm = [] // set of moves to try from current location
while(pathNodes < NN) {
    //    console.log("at " + JSON.stringify(cur))
    u = 0
    if (pathNodes > maxPathNodes) {
	maxPathNodes = pathNodes
	if (maxPathNodes % 500 == 0 || maxPathNodes >= 8500) {
	    console.log("path nodes up to ", maxPathNodes, "\n\n\n\n")
	    console.log(lines.map(l=>l.join('')).join('\n'))
	}
    }
    if (movesDone.length > maxMovesDone) {
	maxMovesDone = movesDone.length
    }
    
//    console.log("pathNodes: ", pathNodes.size)
    if (backtrack) {
	if (movesDone.length == 0) {
	    throw new Error("reset entire path!!")
	}
//	console.log("removing ", cur)
	pathNodes--
//	showLocal()
	mm = movesDone.pop()
//	console.log("backtracking; saved moves are: " + JSON.stringify(mm))
	m = mm.shift()
	if (m.c) {
	    setCellAt(cur, cDot)
	    ++dotsSet
//	    showLocal()
	}
	cur = unMoveBy(cur, m)
	if (mm.length == 0) {
	    continue // nothing else to try from here, keep backtracking
	}
	backtrack = false
    }
    if (mm.length == 0) {
	mm = getMoves(cur)
    }
    // console.log("last move was " + JSON.stringify(movesDone.slice(-1)[0][0]))
    // skip any moves that are back in the same direction from which we came
    while (mm.length > 0 && movesDone.length > 0 && isBack(mm[0], movesDone.slice(-1)[0][0])) {
//	showLocal()
//	console.log("Skipping first move of ", mm, " because of ", movesDone.slice(-1)[0][0])
	mm.shift()
    }
//    showLocal()
    if (mm.length == 0) {
//	console.log("backtrack from ", JSON.stringify(cur), " val = ", cellAt(cur), " last move was ", JSON.stringify(movesDone.slice(-1)[0][0]))
	backtrack = true
	continue
    }
    m = mm[0]
    cur = moveBy(cur, m)
    if (m.c) {
	setCellAt(cur, m.c)
	++segSet
    } else {
//	console.log('(',cur.i,',',cur.j,') == ',cellAt(cur))
    }
    movesDone.push(mm)
    mm = []
//    console.log(lines.map(l=>l.join('')).slice(0, 20).join('\n'))
    pathNodes++
//    showLocal()
//    console.log(pathNodes.size)
}

console.log("Got: ", pathNodes, segSet, dotsSet)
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
