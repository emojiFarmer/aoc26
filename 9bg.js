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

// example 2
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
mustFeed = {
    u: { dj:  0, di: -1, s: "│┐┌", b: 8}, // ↓
    d: { dj:  0, di:  1, s: "│┘└", b: 4}, // ↑
    l: { dj: -1, di:  0, s: "─└┌", b: 1}, // →
    r: { dj:  1, di:  0, s: "─┘┐", b: 2} // ←
}

// Neighbours which can feed into a square, and their bit values
canFeed = {}
Object.keys(mustFeed).map(k => {
    let v = mustFeed[k]
    let u = structuredClone(v)
    u.s += cDot
    canFeed[k] = u
})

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
        for (var k of Object.keys(feed)) {
	    var f = feed[k]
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
	if (ij[0] < 0 || ij[0] >= this.N || ij[1] < 0 || ij[1] >= this.M)
	    return null
	
	var t = Cell.tagFor(ij)
	var c = this.Cells.get(t)
	if (c) return c
	if ((! Array.isArray(ij)) || typeof(ij[0]) !== 'number' || typeof(ij[1]) !== 'number' || isNaN(ij[0]) || isNaN(ij[1])) {
	    throw new Error("bad cell")
	}
	
	c = new Cell(ij, ch)
	if (this.anchor === undefined) {
	    this.anchor = c
	}
	this.Cells.set(t, c)
	return c
    }
    
    constructor() {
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
	if (c1 == c2) {
	    return
	}
	this.addAdjOneWay(c1, c2)
	this.addAdjOneWay(c2, c1)
    }
    
    populate(lines) {
	this.N = lines.length
	this.M = lines[0].length
	for (var i = 0; i < lines.length; ++i) {
	    for (var j=0; j < lines[i].length; ++j) {
		var ch = lines[i][j]
		if (ch == '#')
		    continue
		var c = this.cellFor([i,j], ch)
		for (var m of Graph.charMoves[ch] || []) {
		    var md = Graph.moveDeltas[m]
		    var ni = i + md[0]
		    var nj = j + md[1]
		    var c2 = this.cellFor([ni, nj], lines[ni][nj])
		    this.addAdj(c, c2)
		}
	    }
	}
    }

    cellNeighbour(c, delta) {
	return this.cellFor([c.ij[0] + delta[0], c.ij[1] + delta[1]])
    }
    
    dump() {
	console.log("# Cells: ", this.Cells.size)
	this.Cells.forEach(v => console.log("  " + JSON.stringify(v)))
	var n = 0
	this.Adj.forEach((v) => n += v.size)
	console.log("# Adj: ", n / 2)
	var s = ""
	this.Adj.forEach( (v, k) => {
	    s += "  " + k + " =>"
	    v.forEach( (a) => s += " " +  a )
	    s += "\n"
	})
	console.log(s)
	var seenPath = new Set()
	if (this.cellPath) {
	    this.cellPath.forEach((v) => {
		if (! seenPath.has(v)) {
		    console.log("Path of length", v.length, "from", v[0], "to", v.slice(-1)[0])
		    seenPath.add(v)
		}
	    })
	}
    }

    // find all existing paths in the graph, so that we can shrink
    // them to a single cell
    
    // build a map from cell tag to path ID.
    findPaths() {
	this.cellPath = new Map()
	this.allPaths = []
	var numPath = 0
	this.Cells.forEach( (c, t) => {
	    if (c.c == cDot || this.cellPath.has(t))
		return
	    var startC = c
	    var lastC
	    var curC = startC
	    var path = [startC]
	    var dirs = 0
	    while (dirs < 2) {
		while (true) {
		    var moves = Graph.charMoves[curC.c]
		    if (!moves) {
			break
		    }
		    var deltas = moves.split('').map(m => Graph.moveDeltas[m])
		    var nC
		    for (var d of deltas) {
			nC = this.cellNeighbour(curC, d)
			if (nC != lastC) {
			    break
			}
		    }
		    if (nC) {
			path.push(nC)
			lastC = curC
			curC = nC
		    } else {
			break
		    }
		}
		if (dirs > 0) {
		    break
		}
		// trace other direction
		path = path.reverse()
		curC = path.slice(-1)[0]
		if (path.length > 0) {
		    lastC = path.slice(-2)[0]
		} else {
		    lastC = null
		}
		++dirs
	    }
//	    console.log("Got path: ", JSON.stringify(path))
	    this.allPaths.push(path)
	    for (c of path) {
		this.cellPath.set(c.tag(), path)
	    }
	    numPath++
	})
    }

    // create a new Graph by shrinking paths
    // - each path shrinks down to its end cells, which if different, are given an adjacency
    // - each non-path cell is preserved, and adjacencies are created to all non-path neighbours
    shrinkPaths() {
	var DG = new Graph()
	for (var v of this.allPaths) {
	    var c = DG.cellFor(v[0].ij, cDot)
	    var c2 = DG.cellFor(v.slice(-1)[0].ij, cDot)
	    DG.addAdj(c, c2)
	}
	this.Cells.forEach((v) => {
	    if (v.c != cDot) {
		return
	    }
	    var c = DG.cellFor(v.ij, cDot)
	    if (!c)
		return
	    var cp = this.cellPath.get(c.tag())
	    for (var m of 'udlr') {
		var nc = this.cellNeighbour(c, Graph.moveDeltas[m])
		if (nc) {
		    var ncp = this.cellPath.get(nc.tag())
		    if ((!cp) || (!ncp) || (cp != ncp)) {
			if (canFeed[m].s.indexOf(nc.c) >= 0) {
			    DG.addAdj(c, nc)
			}
		    }
		}
	    }
	})
	return DG
    }
    // find the longest path by depth-first search
    longestPath() {
	var seen = new Set()
	var path = []
	var rv
	var max = 0
	var dfs = (c) => {
	    path.push(c)
	    if (path.length > max) {
		max = path.length
		console.log("max path length: ", max, " / ", this.Cells.size)
	    }
	    seen.add(c)
	    if (path.length == this.Cells.size) {
		rv = structuredClone(path)
		return true
	    }
	    var adj = this.Adj.get(c.tag())
	    for (var a of adj) {
		var nc = this.Cells.get(a)
		if (nc && !seen.has(nc)) {
		    if (dfs(nc)) {
			return true
		    }
		}
	    }
	    path.pop()
	    seen.delete(c)
	}
	dfs(this.anchor)
	seen = new Set()
	path = []
	console.log("max path length: ", max)
	var dfs2 = (c) => {
	    path.push(c)
	    seen.add(c)
	    console.log("path len: ", path.length)
	    if (path.length == max) {
		console.log("cloning")
		rv = structuredClone(path)
		return true
	    }
	    console.log("looking at ", JSON.stringify(c))
	    var adj = this.Adj.get(c.tag())
	    for (var a of adj) {
		var nc = this.Cells.get(a)
		if (nc && !seen.has(nc)) {
		    if (dfs2(nc)) {
			return true
		    }
		}
	    }
	    path.pop()
	    seen.delete(c)
	}
	dfs2(this.anchor)
	return rv
    }
}

G = new Graph()
G.populate(lines)
G.findPaths()
console.log("After deduction")
G.dump()
DG = G.shrinkPaths()
console.log("After shrinking paths")
DG.dump()
p = DG.longestPath()
console.log(p)
prev = null
prevPath = null
for (c of p) {
    t = Cell.tagFor(c.ij)
    pp = G.cellPath.get(t)
    if (!pp) {
	console.log(t)
	prevPath = null
	continue
    }
    if (pp == prevPath) {
	continue
	prevPath = null
    }
    for (cc of pp) {
	console.log(cc.tag())
    }
    prevPath = pp
}
