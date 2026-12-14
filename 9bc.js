fs = require("fs")
lines = fs.readFileSync("d9.txt").toString().trim().split('\n')

// third approach: just use line drawing chars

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

// characters to represent a single connection to a neighbouring cell
var halfu = '╵'
var halfd = '╷'
var halfl = '╴'
var halfr = '╶'
var halfChars = [halfu, halfd, halfl, halfr].join('')


// neighbours which must feed into a square, and their bit flags
mustFeed = {
    u: { dj:  0, di: -1, s: "│┐┌╷", b: 8}, // ↓
    d: { dj:  0, di:  1, s: "│┘└╵", b: 4}, // ↑
    l: { dj: -1, di:  0, s: "─└┌╶", b: 1}, // →
    r: { dj:  1, di:  0, s: "─┘┐╴", b: 2} // ←
}

// Neighbours which can feed into a square, and their bit values
canFeed = {}
Object.keys(mustFeed).map(k => {
    let v = mustFeed[k]
    let u = structuredClone(v)
    u.s += cDot + halfChars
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


cost = {
    '·': 0,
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
