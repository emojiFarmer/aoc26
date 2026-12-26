// Note: as written, this algorithm aborts on problems 1, 2 due
// to running out of memory storing partial paths.  There might be
// nodejs options to fix this for a typical laptop.

// However, we were able to relax or tighten the SLACKNESS_CONSTANT
// around how much worse a next move could leave the products of all the robot's
// new shortest paths versus the current product of the shortest paths (discarding
// partial paths that got temporarily worse),
// to get some upper bounds, and they were tight enough on problems 1 and 2
// (compared to the lower bounds obtained naively)
// that we could guess the correct answer with 2 or 3 tries of the AOC oracle.
// (i.e. try the answer, and see whether it is right)

// Not very satisfying!

// method of commit 8cea47ae73b works quickly on example problems
// and problems 0, 3, 4:
//
// problem 0: 25 ddrrddddrrruurrrrddrrdddd
// problem 3: 79 rrrrdrrrrrrrrrrddlllldlldrrrrddlllluulddlllddddddrrrrrrddrrddllddllddrrrrrrrrrr
// problem 4: 513 drrddllddddddddddddddrrrrddrrddrruuuurrddddrruurrrruurrrruuuuuullddddlllluuuuuuuuuulluullllddddrrrrddddlllllluullddlluuuurrrruuuuuurrrrrrrrddrrddddddrrrruuuulluuuurrddrruurrrrrrrrrrddddlluullllddllddllddddddddrrddllddllddddrrrruuuurrddddddddllddddrrrruulluuuurruulluuuuuuuurruulluuuuuurrddddrruuuuuuuurrddddddrrrrrrddrrrrddlllldlllldrrddddrrddddlldllddllddldlurrrulluururrruurddruuuulldrrddddllllluullddllddllddrrrrddrrrdrdddllddllddrrrrddrruulluurrrrddrrrruulluurrrrrruurrddddlldrrdrrddllllddrrrrrrrrrrrrdddddddd

const SLACKNESS_CONSTANT = 1.5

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

var showDepth = false
bfs = (A, start, target, moves, shortestPaths) => {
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
            var posProdShortest = 1
            if (shortestPaths) {
                for (r in target) {
                    posProdShortest *= shortestPaths[r+','+p.pos[r]]
                }
            }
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
                if (shortestPaths) {
                    var nextProdShortest = 1
                    for (r in target) {
                        nextProdShortest *= shortestPaths[r+','+next[r]]
                    }
                    if (nextProdShortest / posProdShortest > SLACKNESS_CONSTANT) {
                        continue
                    }
                }
                seen[lab] = null
                queue.push({pos: next, moves: p.moves+im})
            }
        }
        lastQueue = queue
        queue = []
        if (showDepth) {
            depth++
            console.log("depth:", depth, "queue size:",lastQueue.length, new Date())
        }
    }
    return null
}

doMoves = (A, start, target, moves, ans) => {
    var targetLab = target.join(',')
    var lab = start.join(',')
    for (var m in ans) {
        if (lab == targetLab) {
            break
        }
        if (!m in moves) {
            throw new Error("invalid move:", m)
        }
        for (var r in start) {
            var next = start[r] + moves[ans[m]]
            if (A[next] == '.') {
                start[r] = next
            }
        }
        lab = start.join(',')
    }
    return lab
}

            
    
// skip easy problems 0, 3, 4, which have these answers:
// 0: 25  3: 79  4: 513
// current best:  1: 25, 2: 38
// actual answers are these, except 2:37.
// focus on finding that solution

var prod = 1
probs = [probs[2]]

var pn=0
for (var p of probs) {
    var lines = p.split('\n')
    var N = lines.length
    var M = lines[0].length
    var A = lines.join('')
    var moves = {d:M, r:1, u:-M, l:-1}
    var robots = findAll('@', A)
    var shelters = findAll('S', A)
    A = A.replaceAll('S','.')
    A = A.replaceAll('@','.')
    console.log("trying: #",pn++,"\n"+lines.join("\n"))
    A = A.split('')
    var shortestPathLength = {} // keys are "r;pos" (robot, position in A)
    var laneWidth = (M-1) / robots.length - 1
//    console.log("laneWidth", laneWidth, "arrayWidth", M)
    // for each robot and each position in that robot's maze, calculate
    // the shortest path to the shelter
    showDepth = false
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
    showDepth = true
    soln = bfs(A, robots, shelters, moves, shortestPathLength)
    if (soln === null) {
        throw new Error("no solution")
    }
    var targetLab = shelters.join(',')
    var lab = doMoves(A, robots, shelters, moves, soln)
    if (lab != targetLab) {
        
        console.log("soln invalid:",soln, targetLab, lab)
        throw new Error("invalid")
    } else {
        console.log("Verified!")
    }
    console.log("got", soln.length, soln)
    prod *= (soln == null) ? Infinity: soln.length
}

console.log(prod)



// 962516250 : too high
// 924015600 : too low (changed one 25 to 24)

