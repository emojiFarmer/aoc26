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

// convert to an adjacency graph
// - use [i, j] instead of {i, j} for cells
// - named moves 'udlr'
// - adjacency graph is a Map from node tag to Set of its neighbours (by tag)
// - Nodes is a Map from tag to node

class Cell {
    static tagFor(ij) {
	return ij.join(',')
    }
    
    constructor(ij, c) {
	this.ij = ij
	this.c = c
    }

    tag() {
	return Cell.tagFor(this.ij)
    }
}

class Graph {
    // named moves -> coord offsets
    static moveDeltas = {
	'u': [-1,  0],
	'd': [ 1,  0],
	'l': [ 0, -1],
	'r': [ 0,  1]
    }

    // for each character in a cell, moves to implied adjacencies
    static charMoves = {
	'│': 'ud',
	'┘': 'ul',
	'└': 'ur',
	'┐': 'dl',
	'┌': 'dr',
	'─': 'lr'
    }

    // return existing or new Cell for tag coordinates and char
    cellFor(ij, ch) {
	var t = Cell.tagFor(ij)
	console.log("t is ", t)
	var c = this.Cells.get(t)
	console.log("c is ", c)
	if (c) return c
	c = new Cell(ij, ch)
	this.Cells.set(t, c)
	console.log("set cell ", t, c, this.Cells.get(t))
	return c
    }
	
    constructor() {
	console.log("in Graph constructor")
	this.Cells = new Map()
	this.Adj = new Map()
    }

    addAdjOneWay(c1, c2) {
	var s = this.Adj.get(c1.tag())
	if (!s) {
	    s = new Set()
	    this.Adj.set(c1.tag(), s)
	}
	s.add(c2.tag())
    }

    addAdj(c1, c2) {
	this.addAdjOneWay(c1, c2)
	this.addAdjOneWay(c2, c1)
    }
	
    populate(lines) {
	for (var i = 0; i < lines.length; ++i) {
	    for (var j=0; j < lines[i].length; ++j) {
		var ch = lines[i][j]
		var c = this.cellFor([i,j], ch)
		var adjs = []
		for (var m of Graph.charMoves[ch] || []) {
		    var md = Graph.moveDeltas[m]
		    var ni = i + md[0]
		    var nj = j + md[1]
		    var c2 = this.cellFor([ni, nj], lines[ni][nj])
		    adjs.push(c2.tag())
		}
		this.addAdj(c, c2)
	    }
	}
    }

    dump() {
	console.log("# Cells: ", this.Cells.size)
	this.Cells.forEach(v => console.log("  " + JSON.stringify(v)))
	console.log("# Adj: ", this.Adj.size / 2)
	var s = ""
	this.Adj.forEach( (v, k) => {
	    s += "  " + k + " =>"
	    v.forEach( (a) => s += " " +  a )
	    s += "\n"
	})
	console.log(s)
    }
}

G = new Graph()
G.populate(lines)
G.dump()

asdf.asdf.asdf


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
cur = {i: 3, j: 0}
NN = N * M

isBack = (m1, m2) => (m1.di == -m2.di && m1.dj == -m2.dj)

showLocal = () => {
    var ilo = Math.max(0, cur.i-17)
    var ihi = Math.min(N-1, ilo+35)
    var jlo = Math.max(0, cur.j-40)
    var jhi = Math.min(M-1, jlo+80)
    var tmp = structuredClone(lines.slice(ilo, ihi).map(l=>l.slice(jlo,jhi)))
    tmp[cur.i - ilo].splice(cur.j - jlo, 1, '\x1b[30;47m' + tmp[cur.i][cur.j] + '\x1b[39;49m')
    console.log(tmp.map(l=>l.join('')).join('\n') + '\n\n')
}
	       
show = () => {
    var tmp = structuredClone(lines)
    tmp[cur.i].splice(cur.j, 1, '\x1b[30;47m' + tmp[cur.i][cur.j] + '\x1b[39;49m')
    console.log(tmp.map(l=>l.join('')).join('\n') + '\n\n')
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
//	if (maxPathNodes % 500 == 0 || maxPathNodes >= 8500) {
//	console.log("path nodes up to ", maxPathNodes, "\n\n\n\n")
	show()
//	}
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
