fs = require("fs")

//raw = fs.readFileSync("d12.txt").toString().trim()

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

lines2CharArray = l => l.split('\n').join('').split('')
rect = (l, N) => Array.from(l.matchAll(new RegExp('.{'+N+'}','g'))).map(x=>x[0]).join('\n')

var roomlines = raw.split('\n\n\n')
var r = new RegExp('Room "(?<tag>[^"]+)":\n\n(?<rec>([a-zA-Z0-9]+\n)+)\n(?<mun>([#.]+\n?)+)')
var rooms = {}
var N, M

// By inspection, rooms are all the same size, and the mundane expansion has
// doors only at the centre of each edge.  Parse and confirm!
roomlines.map( v => {
    var g = v.match(r).groups
    var m = g.mun.indexOf('\n')
    var n = (g.mun.length + 1) / (m + 1)
    if (!M) {
	M = m
    } else {
	if (M != m) {
	    throw new Error("inconsistent width", M, m)
	}
    }
    if (!N) {
	N = n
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
	if (((row == 0 || row == N - 1) && mun[i] != (col == Math.floor(M / 2) ? '.' : '#'))
	    || ((col == 0 || col == M - 1) && mun[i] != (row == Math.floor(N / 2) ? '.' : '#')))
	    throw new Error("unexpected door pattern:\n"+rect(mun, M))
    }
    rooms[g.tag] = {mun, rec}
})

// constants determined from dimensions

var HN = Math.floor(N / 2) // index of mid row
var HM = Math.floor(M / 2) // index of mid column

var moves = {  // moves, as changes in linear coordinate
    u: -M,
    d: M,
    l: -1,
    r: 1
}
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
    var moves = {  // moves, as changes in linear coordinate
	u: -M,
	d: M,
	l: -1,
	r: 1
    }
    var seen = {[from]:""}
    var nqueue = [from]
    var queue = []

    while (nqueue.length > 0) {
	queue = nqueue
	nqueue = []
	while (queue.length > 0) {
	    var pos = queue.shift()
	    if (pos == to) {
		return seen[pos]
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
		    nqueue.push(next)
		}
	    }
	}
    }
    return null
}

// breadth first search for shortest path in recursive (not mundane)
// rooms, with cell adjacencies given like so:
// {"2lu":24,"2dr":24,"Tlr":40,"tru":24,"tdl":24}
// which says the only two paths allowed through a cell with 't'
// are between the cell on the left(l) and the cell above(u)
// and between the cell below(d) and the cell to the right (r)
spathadj = (room, from, to, moveIn, moveOut, adj, N, M) => {
    var MN = M * N             // basic grid size
    var moves = {  // moves, as changes in linear coordinate
	u: -M,
	d: M,
	l: -1,
	r: 1
    }
    var revMove = m => ({u: 'd', d: 'u', l: 'r', r: 'l'}[m])
	
    var seen = {[from]:""}
    var nqueue = [{pos:from, prevDir: revMove(moveIn)}]
    var queue = []
    var prevDir = revMove(moveIn)
    while (nqueue.length > 0) {
	queue = nqueue
	nqueue = []
	while (queue.length > 0) {
	    var {pos, prevDir} = queue.shift()
	    console.log("pos=",pos,"; prevDir=",prevDir,", cur=",room[pos])
	    if (pos == to && adj[room[pos] + prevDir + moveOut]) {
		return seen[pos]
	    }
	    for (var m in moves) {
		if (adj[room[pos] + prevDir + m]) {
		    var next = pos + moves[m]
		    if (seen[next]) {
			continue
		    }
		    seen[next] = seen[pos] + m
		    nqueue.push({pos:next, prevDir: revMove(m)})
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

trace = (room, from, path, N, M) => {
    var rv = room.split('')
    rv[from] = 'S'
    var moves = {  // moves, as changes in linear coordinate
	u: -M,
	d: M,
	l: -1,
	r: 1
    }
    for (m of path) {
	from += moves[m]
	rv[from] = 'O'
    }
    return rv.join('')
}

// find shortest paths between all pairs of doors
// in each mundane expansion
for (var ir in rooms) {
    var r = rooms[ir]
    r.sp = {}
    for (m in moves) {
	for (n in moves) {
	    if (n <= m) {
		continue
	    }
	    r.sp[m+n] = spath(r.mun, doors[m], doors[n], N, M)
	    r.sp[n+m] = r.sp[m+n] // symmetrize
	}
    }
}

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
var SP={}

// map for getting linear transforms from coordinates along edge to linear coordinate in cell,
// for each edge

var edgeToLin = {
    'l': { m: M*M, b: 0},
    'u': { m: 1, b: 0},
    'r': { m : M*M, b: M*M - 1},
    'd': { m: 1, b: (N * N - 1) * M * M}
}

for (var rn in rooms) {
    var r = expand(rooms[rn].rec, 'mun')
    // console.log("Room",rn)
    // console.log(rect(r, M*M))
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
			    var tag = rn + e1 + e2
			    if (SP[tag]) {
				throw new Error ("multiple paths!")
			    }
			    SP[tag] = p.length
			    SP[rn + e2 + e1] = p.length // symmetrize
			}
		    }
		}
	    }
	}
    }
}

// new function that finds a shortest path through each room's recursive expansion
// but only allowing moves that have a shortest path (through the current room)
// between the incoming edge of the current room and the incoming edge of the possible
// next room.

// then, expand the path sequences recursively, summing shortest path lengths at the final stage.

console.log(JSON.stringify(SP))

		

