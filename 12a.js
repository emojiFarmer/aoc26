fs = require("fs")

// example:
raw = `
Room "T":

92tt9
2929t
TTt2T
ttt29
99t9t

##.##
##..#
..#..
#...#
##.##


Room "t":

t9tt9
9t2tt
t9t9t
tt22t
9tt29

##.##
##..#
..#..
#..##
##.##


Room "9":

92229
ttt9t
t2ttt
t9t29
9tt9t

##.##
###.#
..#..
#.###
##.##


Room "2":

92299
222t2
222t2
9t222
29229

##.##
#..##
..#..
##..#
##.##
`.trim()

raw = fs.readFileSync("d12.txt").toString().trim()

lines2CharArray = l => l.split('\n').join('').split('')
rect = (l, N) => Array.from(l.matchAll(new RegExp('.{'+N+'}','g'))).map(x=>x[0]).join('\n')

var roomlines = raw.split('\n\n\n')
var r = new RegExp('Room "(?<tag>[^"]+)":\n\n(?<rec>([a-zA-Z0-9]+\n)+)\n(?<mun>([#.]+\n?)+)')
var rooms = {}
var N, M, HN, HM

// By inspection, rooms are all the same size, and the mundane expansion has
// doors only at the centre of each edge.  Parse and confirm!
roomlines.map( v => {
    var g = v.match(r).groups
    var m = g.mun.indexOf('\n')
    var n = (g.mun.length + 1) / (m + 1)
    if (!M) {
        M = m
        HM = Math.floor(M / 2) // index of mid column
    } else {
        if (M != m) {
            throw new Error("inconsistent width", M, m)
        }
    }
    if (!N) {
        N = n
        HN = Math.floor(N / 2) // index of mid row
    } else {
        if (N != n) {
            throw new Error("inconsistent height", N, n)
        }
    }
    var mun = g.mun.replaceAll('\n','')
    var rec = g.rec.replaceAll('\n','')
    for (var i in mun) {
        var row = Math.floor(i / M)
        var col = i % M
        if (((row == 0 || row == N - 1) && mun[i] != (col == HM ? '.' : '#'))
            || ((col == 0 || col == M - 1) && mun[i] != (row == HN ? '.' : '#')))
            throw new Error("unexpected door pattern:\n"+rect(mun, M))
    }
    rooms[g.tag] = {mun, rec}
})

getMoves = (M) => ({  // moves, as changes in linear coordinate
    u: -M,
    d: M,
    l: -1,
    r: 1
})

revMove = (m) => ({u: 'd', d: 'u', l: 'r', r: 'l'}[m])

// can we do move m at position i (in linear coordinates 0...(M*N-1), given
// the shape of the room?
canDoMove = (i, m, M, MN) => {
    if ((i%M == 0 && m == 'l')
        || (i%M == M-1 && m == 'r')
        || (i < M && m == 'u')
        || (i >= MN - M && m == 'd')) return false
    return true
}

// doors in linear coordinates
var doors = {
    u: HM,
    l: HN * M,
    r: HN * M + M - 1,
    d: HM + (N - 1) * M
}

// breadth first search for shortest path
spath = (room, from, to, N, M) => {
    var MN = M * N             // basic grid size
    var moves = getMoves(M)  // moves, as changes in linear coordinate
    var seen = {[from]:""}
    var path = {[from]:room[from]}
    var nqueue = [from]
    var queue = []

    while (nqueue.length > 0) {
        queue = nqueue
        nqueue = []
        while (queue.length > 0) {
            var pos = queue.shift()
            if (pos == to) {
                return {moves: seen[pos], path: path[pos]}
            }
            for (var m in moves) {
                if (canDoMove(pos, m, M, MN)) {
                    var next = pos + moves[m]
                    if (room[next] != '.') {
                        continue
                    }
                    if (seen[next]) {
                        continue
                    }
                    seen[next] = seen[pos] + m
                    path[next] = path[pos] + room[next]
                    nqueue.push(next)
                }
            }
        }
    }
    return null
}

// breadth first search for shortest path in recursive (not mundane)
// rooms, with cell adjacencies given like so:
// {l2u:24, d2r:24, lTr:40, rtu:24, utr:24, dtl:24, ltd:24}
// which says the only two paths allowed through a cell with 't'
// are between the cell on the left(l) and the cell below(d)
// and between the cell below(d) and the cell to the right (r)
// returns a vector of the path, whose elements are like `uTr`
// which means the path enters room T from its upper edge, then
// leaves from its right edge.
spathadj = (room, from, to, edgeIn, edgeOut, adj, N, M) => {
    var MN = M * N             // basic grid size
    var moves = getMoves(M)
    
    var seen = {[from]:true}
    var path = {[from]:[]}
    var nqueue = [{pos:from, prevEdge: revMove(edgeIn)}]
    var queue = []
    while (nqueue.length > 0) {
        queue = nqueue
        nqueue = []
        while (queue.length > 0) {
            var {pos, prevEdge} = queue.shift()
            if (pos == to) {
                var last = revMove(prevEdge) + room[pos] + edgeOut
                if (adj[last]) {
                    path[pos].push(last)
                    return path[pos]
                }
            }
            for (var m in moves) {
                var tag = revMove(prevEdge) + room[pos] + m
                if (adj[tag]) {
                    var next = pos + moves[m]
                    if (seen[next]) {
                        continue
                    }
                    seen[next] = true
                    path[next] = path[pos].slice()
                    path[next].push(tag)
                    nqueue.push({pos:next, prevEdge: m})
                }
            }
        }
    }
    return null
}

// expand: for each slot in the input string, replace it with its
// mundane (sel=='mun') or its recursive (sel=='rec') expansion
// The input is a string-representation of square array with n rows
// and m columns (stored row-by-row), defaulting to N, M.
// The output is a string representing an array with N^2 rows and M^2 columns
expand = (src, sel, n=N, m=M) => {
    var rv = ""
    var w = m * M, h = n * N // width and height of output
    for (var i = 0; i < src.length; i += m) { // index of start of row in source
        for (var k = 0; k < N; k++) { // index of row in replacement array
            for (var j = 0; j < m; j++) { // index of slot in row in source
                var r = rooms[src[i+j]][sel] // replacement value (mun or rec of room at slot in source)
                if (!r) throw new Error("invalid room at", i+j, src[i+j])
                rv = rv + r.slice(k * M, (k + 1) * M)
            }
        }
    }
    return rv
}

trace = (room, from, path, N, M, cells, startSym='S', pathSym='O') => {
    var rv = room.split('')
    var i = 0
    if (cells && rv[from] != cells[i]) {
        throw new Error("path has wrong cell " + rv[from] + " instead of " + cells[i] + " @ i = " + i)
    }
    rv[from] = startSym
    var moves = {  // moves, as changes in linear coordinate
        u: -M,
        d: M,
        l: -1,
        r: 1
    }
    for (var m of path) {
        from += moves[m]
        i++
        if (cells && rv[from] != cells[i]) {
            throw new Error("path has wrong cell " + rv[from] + " instead of " + cells[i] + " @ i = " + i)
        }
        rv[from] = pathSym
    }
    return rv.join('')
}

var SPmun = {}
console.log("SPmun...")
// find shortest paths between all pairs of doors
// in each mundane expansion
var moves = getMoves(M)
for (var ir in rooms) {
    var r = rooms[ir]
    for (var m in moves) {
        for (var n in moves) {
            if (n <= m) {
                continue
            }
            var sp = spath(r.mun, doors[m], doors[n], N, M)
            if (sp === null) continue
            SPmun[m+ir+n] = sp.moves
            SPmun[n+ir+m] = sp.moves.split('').reverse().map(revMove).join('') // symmetrize
        }
    }
}

console.log("calculated")
// console.log(JSON.stringify(SPmun))

// show each room's mundane path
// for (var k in SPmun) {
//     console.log(k + ":")
//     console.log(rect(trace(rooms[k[1]].mun, doors[k[0]], SPmun[k], N, M, SPmun[k].replaceAll(/./g,'.')+'.'), M))
//     console.log("\n")
// }


// example:
// do one recursive expansion of T and trace path from left centre to right centre
// T=expand(rooms['T'].rec, 'mun')
// N = N * N
// M = M * M
// HN = Math.floor(N / 2) // index of mid row
// HM = Math.floor(M / 2) // index of mid column
// MN = M * N
// console.log(rect(T, M))
// p = spath(T,HN*M, HM*M+M-1, N, M)
// console.log("path length:", p.length)
// console.log(rect(trace(T, HN*M, p, N, M ), M))

// expand each room once recursively and once mundanely, and calculate shortest paths from
// any open locations on each side to the other

// short path for single recursive expansion of room R, side a to side b (a < b)
// is stored at key 'Rab' in `SP`
var SPrec={}
console.log("SPrec...")
// map for getting linear transforms from coordinates along edge to linear coordinate in cell,
// for each edge

var edgeToLin = {
    'l': { m: M*M, b: 0},
    'u': { m: 1, b: 0},
    'r': { m : M*M, b: M*M - 1},
    'd': { m: 1, b: (N * N - 1) * M * M}
}

var recdoors = {
    u: Math.floor(M*M/2),
    l: Math.floor(N*N/2)*M*M,
    r: Math.floor(N*N/2)* M*M + M*M - 1,
    d: Math.floor(M*M/2) + (N*N - 1) * M*M
}

const CACHE_FILE="/tmp/d12SPrec.json"

if (! fs.existsSync(CACHE_FILE)) {
    for (var rn in rooms) {
        var r = expand(rooms[rn].rec, 'mun')
        for (var e1 in edgeToLin) {
            for (var e2 in edgeToLin) {
                if (e2 <= e1) {
                    continue
                }
                var mi = edgeToLin[e1].m
                var bi = edgeToLin[e1].b
                for (var i = 0; i < N*N; i++) {
                    var ii = mi * i + bi
                    var mj = edgeToLin[e2].m
                    var bj = edgeToLin[e2].b
                    for (var j = 0; j < M*M; j++) {
                        var jj = mj * j + bj
                        if (r[ii] == '.' && r[jj] == '.') {
                            var p = spath(r, ii, jj, N*N, M*M)
                            if (p !== null) {
                                var tag = e1 + rn + e2
                                if (SPrec[tag]) {
                                    throw new Error ("multiple paths!")
                                }
                                SPrec[tag] = p.moves
                                tag = e2 + rn + e1
                                SPrec[tag] = p.moves.split('').reverse().map(revMove).join('') // symmetrize
                            }
                        }
                    }
                }
            }
        }
    }
    fs.writeFileSync(CACHE_FILE, JSON.stringify(SPrec))
    console.log("calculated and cached")
} else {
    SPrec = JSON.parse(fs.readFileSync(CACHE_FILE))
    console.log("read from cache")
}

// shortest path within a recursive room expansion, given the known shortest
// paths through rooms in the expansion.  Result is tagged by start_edge+room+end_edge
// and value is the path as an array of similar tags, e.g.
// lTr,lTr,l2u,d2r, ... where the adjacent edge letters are opposites of each other.
var SProom = {}

// map from each edge to the array of linear coordinates along it
var edges = {'u':[], 'd':[], 'l':[], 'r':[]}

for (var i = 0; i < N; i++) {
    edges['l'].push(i * M)
    edges['r'].push(i * M + M - 1)
}
for (var j = 0; j < M; j++) {
    edges['u'].push(j)
    edges['d'].push(j + (N - 1) * M)
}

for (var ir in rooms) {
    var r = rooms[ir]
    for (var m in moves) {
        for (var n in moves) {
            if (n <= m) {
                continue
            }
            var shortest = ''
            // loop through all positions on the two edges
            for (var posm of edges[m]) {
                for (var posn of edges[n]) {
                    var sp = spathadj(r.rec, posm, posn, m, n, SPrec, N, M)
                    if (sp === null) {
                        continue
                    }
                    if (shortest === '' || sp.length < shortest.length) {
                        shortest = sp
                    }
                }
            }
            if (shortest != '') {
                var tag = m + ir + n
                SProom[tag] = shortest
                tag = n + ir + m
                SProom[tag] = shortest.slice().reverse().map(x => x[2]+x[1]+x[0]) // symmetrize
            }
        }
    }
}

//console.log("SProom:",SProom)

// find all shortest paths for recursive expansion up to the desired depth

var recSP = [{}]
buildRecSP = (nrec) => {
    var n = 0
    for (var m in SPrec) {
        var room = SPrec[m]
        for (var i = 0; i < room.length; i++) {
            recSP[n][m] = SPrec[m].length
        }
    }
    for (n=1; n <= nrec; n++ ) {
        recSP.push({})
        for (var m in recSP[n-1]) {
            var shortest = ''
            // loop through all positions on the two edges
            for (var posm of edges[m[0]]) {
                for (var posn of edges[m[2]]) {
                    var sp = spathadj(rooms[m[1]].rec, posm, posn, m[0], m[2], recSP[n-1], N, M)
                    if (sp === null) {
                        continue
                    }
                    if (shortest === '' || sp.length < shortest.length) {
                        shortest = sp
                    }
                }
            }               
            if (shortest) {
                var sum = 0
                for (var pp of shortest) {
                    sum += recSP[n-1][pp]
                }
                recSP[n][m] = sum + shortest.length - 1
                recSP[n][m[2]+m[1]+m[0]] = sum + shortest.length - 1
            }
        }
    }
}

buildRecSP(8)
console.log(recSP[8]['lTr'])

// WIP:  maybe recursion needs to look at all paths from incoming edge to outgoing edge
// in recursive expansion.  Seems likely, and that the example data is
// a very special case.
