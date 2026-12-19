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


probs = raw.split('\n\n')

findAll = (needle, haystack) => {
    return Array.from(haystack.matchAll(needle).map(m => m.index))
}

// globals for breadth first search

var A // map array ravelled into in one string
var moves // moves as changes to an index in A

dfs = (start, target) => {
    var seen = new Set()
    return bfs_rec(start, target, seen)
}

// uses globals A, moves, target
dfs_rec = (start, target, seen) => {
    if (start == target) {
        return 0
    }
    seen.add(start)
    var minLen = Infinity
    for (m of moves) {
        var next = start + m
        if (next < 0 || next >= A.length) continue
        if (seen.has(next)) continue
        if (A[next] == '#' || A[next] == '@') continue
        A[next] = '@'
        A[start] = '.'
        var len = dfs_rec(next, target, seen)
        A[start] = '@'
        A[next] = '.'
        minLen = Math.min(len, minLen)
    }
    return 1 + minLen
}
    
prod = 1
for (p of probs) {
    var lines = p.split('\n')
    var N = lines.length
    var M = lines[0].length
    A = lines.join('')
    moves = [-M, M, -1, 1] // 
    var robots = findAll('@', A)
    var shelters = findAll('S', A)
    var n = 0
    for (var i in robots) {
        n += dfs(robots[i], shelters[i])
    }
    prod *= n
}

console.log(prod)




