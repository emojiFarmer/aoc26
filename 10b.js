// method of commit 8cea47ae73b works quickly on example problems
// and problems 0, 3, 4:
//
// problem 0: 25 ddrrddddrrruurrrrddrrdddd
// problem 3: 79 rrrrdrrrrrrrrrrddlllldlldrrrrddlllluulddlllddddddrrrrrrddrrddllddllddrrrrrrrrrr
// problem 4: 513 drrddllddddddddddddddrrrrddrrddrruuuurrddddrruurrrruurrrruuuuuullddddlllluuuuuuuuuulluullllddddrrrrddddlllllluullddlluuuurrrruuuuuurrrrrrrrddrrddddddrrrruuuulluuuurrddrruurrrrrrrrrrddddlluullllddllddllddddddddrrddllddllddddrrrruuuurrddddddddllddddrrrruulluuuurruulluuuuuuuurruulluuuuuurrddddrruuuuuuuurrddddddrrrrrrddrrrrddlllldlllldrrddddrrddddlldllddllddldlurrrulluururrruurddruuuulldrrddddllllluullddllddllddrrrrddrrrdrdddllddllddrrrrddrruulluurrrrddrrrruulluurrrrrruurrddddlldrrdrrddllllddrrrrrrrrrrrrdddddddd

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

bfs = (A, start, target, moves) => {
    var seen = {}
    var depth = 0
    var lastQueue = [{pos: start, moves: ""}]
    var queue = [] // queue of positions being reached at current depth
    var lab = start.join(',')
    var targetLab = target.join(',')
    if (lab == targetLab) return ""
    while (lastQueue.length > 0) {
	// advance from each position in lastQueue, putting new positions in queue
	while (lastQueue.length > 0) {
	    var p = lastQueue.shift()
	    for (var im in moves) {
		var m = moves[im]
		var next = p.pos.slice()
		var numMoved = 0
		for (var i in next) {
		    var nn = next[i] + m
		    if (A[nn] != '.') continue
		    next[i] = nn
		    numMoved++
		}
		if (numMoved == 0) continue
		lab = next.join(',')
		if (lab in seen) continue
		if (lab == targetLab) {
		    return p.moves+im
		}
		seen[lab] = null
		queue.push({pos: next, moves: p.moves+im})
	    }
	}
	lastQueue = queue
	queue = []
//	depth++
//	console.log("depth:", depth, "queue size:",lastQueue.length)
    }
    return null
}

// skip easy problems 0, 3, 4, which have these answers:
var prod = 25*79*513
probs = [probs[1],probs[2]]

for (var p of probs) {
    var lines = p.split('\n')
    var N = lines.length
    var M = lines[0].length
    var A = lines.join('')
    var moves = {r:1, d:M, u:-M, l:-1}
    var robots = findAll('@', A)
    var shelters = findAll('S', A)
    A = A.replaceAll('S','.')
    A = A.replaceAll('@','.')
    console.log("trying:\n"+lines.join("\n"))
    A = A.split('')
    var shortestPathLength = {} // keys are "r;pos" (robot, position in A)
    var laneWidth = (M-1) / robots.length - 1
    console.log("laneWidth", laneWidth, "arrayWidth", M)
    // for each robot and each position in that robot's maze, calculate
    // the shortest path to the shelter
    for (var r = 0; r < robots.length; r++) {
	var colStart = (laneWidth + 1) * r + 1
	for (var i = 1; i < N - 1; i++) {
	    for (var j = 0; j < laneWidth; j++) {
		var pos = i * M + colStart + j
		if (A[pos] != '.') continue
		var soln = bfs(A, [pos], shelters.slice(r, r+1), moves)
		var shortest = (soln === null) ? Infinity: soln.length
		shortestPathLength[r+","+pos] = shortest
	    }
	}
    }
    console.log("problem",p,"shortest",JSON.stringify(shortestPathLength))
}

console.log(prod)




