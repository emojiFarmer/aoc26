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
lines = `
..........
.|.F..|...
..|....-..
...L.F-..J
L...#...-.
.....-...|
..7#L..|..
|.........
..||..-.-.
..........
`.trim().split('\n')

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
cellAt    = ({i, j})    => lines[i][j]
setCellAt = ({i, j}, v) => {lines[i][j] = v}
moveBy    = ({i, j}, m) => ({i: i + m.di, j: j + m.dj})
unMoveBy  = ({i, j}, m) => ({i: i - m.di, j: j - m.dj})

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
// that doesn't revisit a cell already in the path, unless the path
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
	{ dj:  0, di: -1, s: "│┌┐"}, // ↑
	{ dj:  0, di:  1, s: "│└┘"}  // ↓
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
    ] ,
    '·' : [
	{ dj:  0, di: -1, s: "│┌┐"}, // ↑
	{ dj: -1, di:  0, s: "─┌└"}, // ←
	{ dj:  1, di:  0, s: "─┐┘"}, // →
	{ dj:  0, di:  1, s: "│└┘"}  // ↓
    ]
}

// new algorithm:
// - start at a cell with a cDot
// - when entering an already populated cell:
//   - if it's an end of a known segment, jump to the other end and record the move as a saved segment,
//     adding its size to the pathCells count
//   - otherwise, proceed as usual along the segment, saving the starting point, and when a cDot is
//     reached, save the segment in a map indexed by each end cell's tag
//   - if backtracking through a saved segment, jump immediately to its other end, popping the saved segment
//   - remember the last segment traversed for 1 turn, and don't

// allSegs is a Map
allSegs = new Map()

// each map key is a cell tag
// each map value is a saved cell of the segment type; ie:
// {
//   seg: [{i,j}, {i, j}] // first and last cell of the segment
//   n: number of cells in the segment
// }

// segCells is a set of tags of all cells belonging to a segment
segCells = new Set()

// movesDone is an array of arrays.  The outer array is one element per move.
// the inner array is the set of possible moves from the source cell.  The first
// element is the move actually taken.
// {
//   di, dj: amount moved by
//   c: if present, it's the segment char that was placed into the empty target cell
// }

// get a tag for a cell
tag = ({i, j}) => (i + "," + j)

// are we backtracking?
backtrack = false

// number of cells in current path
var pathCells

// did the last move include jumping a segment?
justJumpedSeg = false

// we are at one end of a segment; move to the other
jumpSeg = ({i, j}, s, u) => {
    if (i == s.seg[0].i && j == s.seg[0].j) {
//	console.log("Jumping", backtrack ? "back ":"", "from", i, ",", j, "to", s.seg[1].i, ",", s.seg[1].j)
	return s.seg[1]
    } else {
//	console.log("Jumping", backtrack ? "back ":"", "from", i, ",", j, "to", s.seg[0].i, ",", s.seg[0].j)
	return s.seg[0]
    }
}

// move from a cell by a move
// if we land at one end of a segment, jump to its other end
moveByFast = ({i, j}, m) => {
    if (m.seg) {
	pathCells += m.n - 1
	justJumpedSeg = true
	return jumpSeg({i, j}, m, 1)
    }
    pathCells ++
    justJumpedSeg = false
    rv = {i: i + m.di, j: j + m.dj}
    return rv
}

// undo the move that led to a cell,
// including jumping a segment
unMoveByFast = ({i, j}, m) => {
    if (m.seg) {
	pathCells -= m.n - 1
	justJumpedSeg = true
	return jumpSeg({i, j}, m, -1)
    }
    justJumpedSeg = false
    pathCells --
    return {i: i - m.di, j: j - m.dj}
}

// track the moves we have made
savedMoves = []

// create a saved move from m and a character
makeSavedMove = (m, c) => ({ di: m.di, dj: m.dj, c:c})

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
    var tg = allSegs.get(tag({i, j}))
    if (tg) {
	mm.unshift(tg)
    }
    return(rv)
}

cur = {i: 2, j: 0} // example
// cur = {i: 0, j: 2}
NN = N * M

showLocal = () => {
    var ilo = Math.max(0, cur.i-17)
    var ihi = Math.min(N-1, ilo+35)
    var jlo = Math.max(0, cur.j-40)
    var jhi = Math.min(M-1, jlo+80)
    console.log(lines.slice(ilo, ihi).map(l=>l.slice(jlo,jhi).join('')).join('\n'))
}

show = () => {
    var tmp = structuredClone(lines)
    tmp[cur.i].splice(cur.j, 1, '\x1b[30;47m' + tmp[cur.i][cur.j] + '\x1b[39;49m')
    console.log(tmp.map(l=>l.join('')).join('\n') + '\n\n')
}

segSet = 0
dotsSet = 0
maxPathCells = 0
maxMovesDone = 0
pathCells = 0
movesDone = []
// is move m2 going back the way m1 just brought us?
// m1 might be a segment

isBack = (cur, m1, m2) => {
    if (m1.seg && m2.seg) {
	return true
    }
    return m1.di == -m2.di && m1.dj == -m2.dj
}

var mm = [] // set of moves to try from current location
var segBuilding = false
var segFirstCell = null
var segLen = 0

try{
    while(true) { // pathCells < NN || movesDone.length < NN) {
	show();
	u = 0
	if (cur.i < 0 || cur.j < 0) {
	    throw new Error("negative cur")
	}
	if (pathCells > maxPathCells) {
	    maxPathCells = pathCells
	    if (maxPathCells % 50 == 0) {
//		console.log(lines.map(l=>l.join('')).join('\n'))
		// console.log("path cells up to: ", maxPathCells, "\n\n\n\n")
		// console.log("segCells.size: ", segCells.size)
		// console.log("numSegs: ", allSegs.size/2)
	    }
	}
	if (movesDone.length > maxMovesDone) {
	    maxMovesDone = movesDone.length
	}
	
	if (backtrack) {
	    // console.log("backtracking with mm = ", JSON.stringify(mm))
	    if (movesDone.length == 0) {
		throw new Error("reset entire path!!")
	    }
	    mm = movesDone.pop()
	    m = mm.shift()
	    if (m.c) {
		setCellAt(cur, cDot)
		++dotsSet
	    }
	    ncur = unMoveBy(cur, m)
	    if (ncur.i < 0 || ncur.j < 0) {
		// console.log("cur: ", cur)
		// console.log("move: ", m)
		// console.log("movesDone.len: ", movesDone.length)
		throw new Error("negative new positition in backtrack")
	    }
	    cur = unMoveByFast(cur, m)
	    if (mm.length == 0) {
		continue // nothing else to try from here, keep backtracking
	    }
	    // console.log("done backtracking at", cur, "because cell has these moves: ", JSON.stringify(mm))
	    backtrack = false
	}
	if (mm.length == 0) {
	    mm = getMoves(cur)
	}
	// console.log("moves here are: ", JSON.stringify(mm))
	// console.log("last move was: ", JSON.stringify(movesDone.slice(-1)[0]))
	while (mm.length > 0 && movesDone.length > 0 && isBack(cur, mm[0], movesDone.slice(-1)[0][0])) {
	    // console.log("dropping backward move: ", JSON.stringify(mm[0]))
	    if (mm.length == 1) {
		// console.log("about to start backtracking at ", cur, " because move ", mm[0], " is back; lastMove is ", movesDone.slice(-1)[0][0])
//		showLocal()
	    }
	    mm.shift()
	}
	if (mm.length == 0) {
	    // console.log("no moves left - beginning backtracking")
	    backtrack = true
	    if (segBuilding) {
		// console.log("stopped building seg at ", cur, " with ", cellAt(cur), " len ", segLen, " started at ", segFirstCell)
		segBuilding = false
		if (segLen > 1) {
		    newSeg = {
			seg: [segFirstCell, cur],
			n: segLen
		    }
		    allSegs.set(tag(segFirstCell), newSeg)
		    allSegs.set(tag(cur), newSeg)
		} else {
		    segCells.delete(tag(segFirstCell))
		}
		segLen = 0
		segFirstCell = null
	    }
	    continue
	}
	m = mm[0]
	prev = cur
	ncur = moveBy(cur, m)
	if (ncur.i < 0 || ncur.j < 0) {
	    throw new Error("negative cur tried")
	}
	cur = moveByFast(cur, m)
	if (m.c) {
	    setCellAt(cur, m.c)
	    ++segSet
	    if (segBuilding) {
		// console.log("stopped(2) building seg at ", prev, " with ", cellAt(prev), " len ", segLen, " started at ", segFirstCell)
		segBuilding = false
		if (segLen > 1) {
		    newSeg = {
			seg: [segFirstCell, prev],
			n: segLen
		    }
		    allSegs.set(tag(segFirstCell), newSeg)
		    allSegs.set(tag(prev), newSeg)
		} else {
		    segCells.delete(tag(segFirstCell))
		}
		segLen = 0
		segFirstCell = null
	    }
	} else {
	    if (segBuilding) {
		segCells.add(tag(cur))
		segLen++
	    } else {
		if (!segCells.has(tag(cur))) {
		    segFirstCell = cur
		    segBuilding = true
		    segLen = 1
		    // console.log("started building seg at ", cur, " with ", cellAt(cur))
		}
	    }
	}
	movesDone.push(mm)
	mm = []
    }
} catch(e) {
    console.log("Failing with error: ", e, "\n",
		"backtrack: ", backtrack, "\n",
		"cur: ", cur, "\n",
		"segBuilding: ", segBuilding, "\n",
		"segFirstCell: ", segFirstCell, "\n",
		"segLen: ", segLen, "\n",
		"movesDone: ", JSON.stringify(movesDone), "\n",
		"allSegs: ", JSON.stringify(Array.from(allSegs.entries())), "\n",
		"justJumpedSeg: ", justJumpedSeg, "\n",
		"pathCells: ", pathCells, "\n",
		"maxPathCells:", maxPathCells,
		"segCells: ", JSON.stringify(Array.from(segCells)), "\n"
	       )
    throw(e)
}

console.log ("Got: ", pathCells, maxPathCells, segSet, dotsSet, segCells.size, movesDone.length, seenCells.size)
console.log(JSON.stringify(movesDone))
console.log(lines.map(l=>l.join('')).join('\n'))
var ll = []
allSegs.forEach((v, k) => ll.push(k + ":" + JSON.stringify(v.seg) + " n= " + v.n))
console.log(ll.join('\n'))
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
