fs = require("fs")

//raw = fs.readFileSync("d10.txt").toString().trim()
// example
raw = `
###################
#@#...#@....#@....#
#.#.#.#.###.#.#####
#...#.#.#.#.#.#...#
#.#####.#.#.#.#.#.#
#....S#...#S#...#S#
###################

#########################
#@..#.#@....#@..#.#@....#
#.###.#.#####.#.#.#####.#
#.....#.#...#.#.#.#.#...#
#####.#.#.###.###.#.#.###
#....S#....S#....S#....S#
#########################

#########################
#@..#...#@....#.#@......#
#.#.#.#.#.#####.#.#.#####
#.#...#.#.#.....#.#.....#
#.#######.#.###.#.#####.#
#...#...#.#...#.#.#...#.#
#.#.#.###.###.#.#.###.#.#
#.#....S#.....#S#...#..S#
#########################
`.trim()


probs = raw.split('\n\n')

findAll = (needle, haystack) => {
    return Array.from(haystack.matchAll(needle).map(m => m.index))
}

// globals for breadth first search

var A // map array ravelled into in one string
var moves // moves as changes to an index in A
var shelters // locations of shelters

var queue = [] // queue of positions being reached at current depth
var lastQueue = [] // queue of positions reached at previous depth

// are a and b permutations of the same set of integers?
equalSets = (a, b) => {
    if (a.length != b.length) {
	return false
    }
    b = b.sort()
    a = a.sort()
    return a.map((v, k) => v==b[k]).reduce((x,y)=>x&&y, true)
 }

bfs = (start, target) => {
    var seen = new Set() // set of seen indexes pasted with ","
    var depth = 0
    lastQueue = [{pos: start, depth: 0, moves: "", A:structuredClone(A)}]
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
		    if (nn < 0 || nn >= p.A.length) continue blam
		    if (p.A[nn] == '#' || p.A[nn] == '@') continue
		    next[i] = nn
		    numMoved++
		}
		if (numMoved == 0) continue
		if (equalSets(next, target)) {
		    return {n:p.depth + 1, moves:p.moves+im}
		}
		var lab = next.join(',')
		if (seen.has(lab)) continue
		seen.add(lab)
		var nextA = structuredClone(p.A)
		for (var i in next) {
		    nextA[p.pos[i]]='.'
		    nextA[next[i]]='@'
		}
		queue.push({pos: next, depth: p.depth+1, moves: p.moves+im, A:nextA})
	    }
	}
	lastQueue = queue
	queue = []
    }
    return {n:-1, moves:""}
}

prod = 1
for (p of probs) {
    var lines = p.split('\n')
    var N = lines.length
    var M = lines[0].length
    A = lines.join('')
    moves = {u:-M, d:M, l:-1, r:1} // 
    var robots = findAll('@', A)
    shelters = findAll('S', A)
    A = A.replaceAll('S','.')
    A = A.split('')
    console.log("trying:\n"+lines.join("\n"))
    var {n:n, moves:mv} = bfs(robots, shelters)
    console.log("got",n, mv)
    prod *= n
}

console.log(prod)




