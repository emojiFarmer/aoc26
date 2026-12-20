fs = require("fs")

raw = fs.readFileSync("d10.txt").toString().trim()
// example
// raw = `
// ###################
// #@#...#@....#@....#
// #.#.#.#.###.#.#####
// #...#.#.#.#.#.#...#
// #.#####.#.#.#.#.#.#
// #....S#...#S#...#S#
// ###################

// #########################
// #@..#.#@....#@..#.#@....#
// #.###.#.#####.#.#.#####.#
// #.....#.#...#.#.#.#.#...#
// #####.#.#.###.###.#.#.###
// #....S#....S#....S#....S#
// #########################

// #########################
// #@..#...#@....#.#@......#
// #.#.#.#.#.#####.#.#.#####
// #.#...#.#.#.....#.#.....#
// #.#######.#.###.#.#####.#
// #...#...#.#...#.#.#...#.#
// #.#.#.###.###.#.#.###.#.#
// #.#....S#.....#S#...#..S#
// #########################
// `.trim()


var probs = raw.split('\n\n')

findAll = (needle, haystack) => {
    return Array.from(haystack.matchAll(needle).map(m => m.index))
}

// are a and b permutations of the same set of integers?
equalSets = (a, b) => {
    if (a.length != b.length) {
	return false
    }
    for(var i in a) {
	if (a[i] != b[i]) return false
    }
    return true
 }

bfs = (A, start, target, moves) => {
    var seen = {}
    var depth = 0
    var lastQueue = [{pos: start, moves: ""}]
    var queue = [] // queue of positions being reached at current depth
    while (lastQueue.length > 0) {
	// advance from each position in lastQueue, putting new positions in queue
	while (lastQueue.length > 0) {
	    var p = lastQueue.shift()
	    blam:
	    for (var im in moves) {
		var m = moves[im]
		var next = p.pos.slice()
		var numMoved = 0
		for (var i in next) {
		    var nn = next[i] + m
		    if (nn < 0 || nn >= A.length) continue blam
		    if (A[nn] != '.') continue
		    next[i] = nn
		    numMoved++
		}
		if (numMoved == 0) continue
		if (equalSets(next, target)) {
		    return p.moves+im
		}
		var lab = next.join(',')
		if (lab in seen) continue
		seen[lab] = null
		queue.push({pos: next, moves: p.moves+im})
	    }
	}
	lastQueue = queue
	queue = []
	depth++
	console.log("depth:", depth)
    }
    throw new Error("no solution!")
}

var prod = 1
for (var p of probs) {
    var lines = p.split('\n')
    var N = lines.length
    var M = lines[0].length
    var A = lines.join('')
    var moves = {r:1, d:M, l:-1, u:-M}
    var robots = findAll('@', A)
    var shelters = findAll('S', A)
    A = A.replaceAll('S','.')
    A = A.replaceAll('@','.')
    console.log("trying:\n"+lines.join("\n"))
    A = A.split('')
    var soln = bfs(A, robots, shelters, moves)
    console.log("got",soln.length, soln)
    prod *= soln.length
}

console.log(prod)




