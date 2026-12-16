fs = require("fs")
lines = fs.readFileSync("d9.txt").toString().trim().split('\n')

// This approach uses `uldr` to represent cells where 1/2 of the full
// trace is known (i.e. from the top, left, bottom, or right to
// the cell centre).  A new deduction type fills in 1/2 cells,
// and another tests for whether only a single conversion from a 1/2
// cell to a compatible full cell would lead to a valid path.  If so,
// that conversion must be correct.  (Invalid paths are those that
// hit a dead end or close a loop.)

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

lines = lines.map(l => l.split(''))
dotCount = 0
partialCount = 0
lines.map(l => l.map(v => {if (v == '.') ++dotCount}))
          
// characters to represent a single connection to a neighbouring cell
var incChars = '.udlr'


N = lines.length
M = lines[0].length

// convention here: i is row (from 0 at top) and j is column (from 0 at left)


// neighbours which must feed into a square, and their bit flags
mustFeed = {
    u: { dj:  0, di: -1, s: "|7Fd", b: 8}, // ↓
    d: { dj:  0, di:  1, s: "|JLu", b: 4}, // ↑
    l: { dj: -1, di:  0, s: "-LFr", b: 1}, // →
    r: { dj:  1, di:  0, s: "-J7l", b: 2}  // ←
}

var fullTrace = '|-LFJ7'
var partialTrace = '.udlr'

// map of moves allowed into a fully traced cell
var inMoves = {
    '|': 'ud',
    '-': 'lr',
    'L': 'ld',
    '7': 'ru',
    'F': 'ul',
    'J': 'rd',
    '.': 'udlr',
    'u': 'udlr',
    'd': 'udlr',
    'l': 'udlr',
    'r': 'udlr',
    '#': ''
}

// map of moves allowed out of a fully traced cell
var outMoves = {
    '|': 'ud',
    'J': 'ul',
    'L': 'ur',
    '7': 'dl',
    'F': 'dr',
    '-': 'lr'
}

// map of moves to coordinate changes
moveDeltas = {
    u: {di: -1, dj:  0},
    d: {di:  1, dj:  0},
    l: {di:  0, dj: -1},
    r: {di:  0, dj:  1}
}

// negations of each move
negMove = {
    'u': 'd',
    'd': 'u',
    'l': 'r',
    'r': 'l'
}

// for each of the partial path chars, which full path chars are
// compatible?
compatChar = {
    'u': '|JL',
    'd': '|7F',
    'l': '-J7',
    'r': '-LF',
    '.': '-LF|J7'
}

// Neighbours which can feed into a square, and their bit values
canFeed = {}
for (k in mustFeed) {
    var v = mustFeed[k]
    let u = structuredClone(v)
    u.s += incChars
    canFeed[k] = u
}

// deduction when two feeders' bits sum to the index
deduced = [
    '.',        //  0
    '.',        //  1
    '.',        //  2
    '-',        //  3 = → ←
    '.',        //  4
    '7',        //  5 = → ↑
    'F',        //  6 = ← ↑
    '.',        //  7
    '.',        //  8
    'J',        //  9 = → ↓
    'L',        // 10 = ← ↓
    '.',        // 11
    '|',        // 12 = ↑ ↓
    '.',        // 13
    '.',        // 14
    '.',        // 15
]

deducedMulti = [
    '.',        //  0
    'l',        //  1
    'r',        //  2
    '─',        //  3 = → ←
    'd',        //  4
    '7',        //  5 = → ↑
    'F',        //  6 = ← ↑
    '.',        //  7
    'u',        //  8
    'J',        //  9 = → ↓
    'L',        // 10 = ← ↓
    '.',        // 11
    '|',        // 12 = ↑ ↓
    '.',        // 13
    '.',        // 14
    '.',        // 15
]

ok = ({i, j}) => (i >= 0 && j >= 0 && i < N && j < M)
// move
moveBy    = ({i, j}, m) => ({i: i + m.di, j: j + m.dj})
unMoveBy  = ({i, j}, m) => ({i: i - m.di, j: j - m.dj})
cellAt    = ({i, j})    => lines[i][j]

// set a cell to a value, and if it is a fully-traced value,
// reduce the dot count.
setCellAt = ({i, j}, v) => {
    if (partialTrace.indexOf(lines[i][j]) >= 1) { // not 0, don't want to include '.'
        --partialCount
    }
    if (partialTrace.indexOf(v) >= 0) {
        ++partialCount
    }
    lines[i][j] = v
    if (fullTrace.indexOf(v) >= 0) {
        --dotCount
    }
    if (!v) {
        throw new Error ("setting empty value for cell " + tag({i,j}) + ": " + v)
    }
}

tag = ({i, j}) => i + ',' + j

show = () => {
    console.log(lines.map(l=>l.join('')).join('\n') + '\n\n')
}

deduce = (loc) => {
    var ch = cellAt(loc)
    if (ch == '#')
        return false
    // check first for a connection between two neighbours
    // that *must* feed this slot; if none found, check for
    // one between two neighbours that *can* feed this slot,
    // but only if there are *only* two such neighbours.
    // this also 
    for (feed of [mustFeed, canFeed]) {
        var n = 0
        for (var f of Object.values(feed)) {
            var to = moveBy(loc, f)
            if (ok(to)) {
                if (f.s.indexOf(cellAt(to)) >= 0) {
                    n += f.b
                }
            }
        }
        var got = deduced[n]
        if (got && got != '.' && got != ch) {
            setCellAt(loc, got)
            return true
        }
    }
    return false
}

deduce2 = (loc) => {
    var ch = cellAt(loc)
    if (partialTrace.indexOf(ch) < 0)
        return false
    // check first for a connection between two neighbours
    // that *must* feed this slot; if none found, check for
    // one between two neighbours that *can* feed this slot,
    // but only if there are *only* two such neighbours.
    // this also 
    for (feed of [mustFeed, canFeed]) {
        var n = 0
        for (var f of Object.values(feed)) {
            var to = moveBy(loc, f)
            if (ok(to)) {
                if (f.s.indexOf(cellAt(to)) >= 0) {
                    n += f.b
                }
            }
        }
        var got = deducedMulti[n]
        if (got && got != '.' && got != ch) {
            setCellAt(loc, got)
            return true
        }
    }
    return false
}

deduce3 = (loc) => {
    // for every character compatible with the current partial one,
    // see whether using it creates an allowed path.  If there is only one
    // that does, that character must be the one for this cell
    var ch = cellAt(loc)
    if (!compatChar[ch]) return false
    var n = 0
    var lc
    for (var c of compatChar[ch]) {
        if (pathAllowed(loc, c)) {
            lc = c
            n++
        }
    }
    if (n == 1) {
        setCellAt(loc, lc)
        return true
    }
}
    
// follow the path we get by starting at cell {i, j} and pretending it has
// char c.  Trace only along full-cell chars.
// If we reach an incomplete cell, the path is allowed, so return true.
// Otherwise (either it hits a dead end or returns to the starting cell),
// return false.
// Trace in both directions from the starting cell.

pathAllowed = (start, c) => {
    var tStart = tag(start)
    var cur = start
    var cStart = c
    var seen = new Set()
    var lastMove = null
    var n = 0
    while (n < 2) {
        seen.add(tag(cur))
        if (partialTrace.indexOf(c) >= 0) {
            if (n == 1) {
                return true // reached a partial cell
            } else {
                n++
                cur = start
                lastMove = null
                c = cStart
                continue // try the other direction (don't reset `seen`)
            }
        }
        if (c == '#') {
            throw new error ("Path reached forbidden cell")
        }
        // find the move out of this fully-traced cell
        var m
        if (lastMove === null) {
            m = outMoves[c][n]
        } else {
            m = outMoves[c][0]
            if (m === negMove[lastMove]) {
                m = outMoves[c][1]
            }
        }
        var next = moveBy(cur, moveDeltas[m])
        if (!ok(next)) {
            return false // hit boundary
        }
        var cNext = cellAt(next)
        if (inMoves[cNext].indexOf(m) < 0) {
            return false // hit dead end
        }
        if (seen.has(tag(next))) {
            return false // closed a loop
        }
        lastMove = m
        cur = next
        c = cNext
    }
}

pass = () => {
    var nn = 0
    lines.map((v, i) => v.map( (v, j) => (nn += deduce({i, j}))))
    return(nn)
}

pass2 = () => {
    var nn = 0
    lines.map((v, i) => v.map( (v, j) => (nn += deduce2({i, j}))))
    return(nn)
}

pass3 = () => {
    var nn = 0
    lines.map((v, i) => v.map( (v, j) => (nn += deduce3({i, j}))))
    return(nn)
}

summary = (phase) => {
    console.log("After deduction", phase, "dots =", dotCount, "partials =",partialCount)
}

while (dotCount > 0) {
    while (pass()) {
    }
    summary(1)
    while (pass2()) {
    }
    summary(2)

    while (pass3()) {
    }
    summary(3)
}
console.log("Final trace map:")
show()

cost = {
    '·': 0,
    '#': 0,
    '|': 2,
    '-': 3,
    'F': 5,
    '7': 7,
    'L': 11,
    'J': 13
}

costAt = (i, j) => ((1000 * j + i + 1) * cost[lines[i][j]])

ans = 0
lines.map((v, i) => lines[i].map((v, j) => ans += costAt(i, j)))
console.log("Cost: ", ans)

        
