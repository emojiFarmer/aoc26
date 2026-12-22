fs = require("fs")

raw = fs.readFileSync("d12.txt").toString().trim()

// example:
// raw = `
// Room "T":

// 92tt9
// 2929t
// TTt2T
// ttt29
// 99t9t

// ##.##
// ##..#
// ..#..
// #...#
// ##.##


// Room "t":

// t9tt9
// 9t2tt
// t9t9t
// tt22t
// 9tt29

// ##.##
// ##..#
// ..#..
// #..##
// ##.##


// Room "9":

// 92229
// ttt9t
// t2ttt
// t9t29
// 9tt9t

// ##.##
// ###.#
// ..#..
// #.###
// ##.##


// Room "2":

// 92299
// 222t2
// 222t2
// 9t222
// 29229

// ##.##
// #..##
// ..#..
// ##..#
// ##.##
// `.trim()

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

var HN = Math.floor(N / 2)
var HM = Math.floor(M / 2)
var MN = M * N

var moves = {
    u: -M,
    d: M,
    l: -1,
    r: 1
}

// can we do move m at position i (in linear coordinates 0...(M*N-1), given
// the shape of the room?
canDoMove = (i, m) => {
    if ((i%M == 0 && m == 'l')
	|| (i%M == M-1 && m == 'r')
	|| (i < M && m == 'u')
	|| (i >= MN - M && m == 'd')) return false
    return true
}

// doors in linear coordinates
var doors = {
    u: HM,
    l: HN*M,
    r: HN*M+M-1,
    d:HM+(N-1)*M
}

// breadth first search for shortest path
spath = (room, from, to, moves) => {
    var seen = {}
    var n = 0
    var nqueue = [from]
    var queue = []
    while (nqueue.length > 0) {
	queue = nqueue
	nqueue = []
	while (queue.length > 0) {
	    var pos = queue.shift()
	    if (pos == to) {
		return n
	    }
	    for (var m in moves) {
		if (canDoMove(pos, m)) {
		    var next = pos + moves[m]
		    if (room[next] != '.') {
			continue
		    }
		    if (seen[next]) {
			continue
		    }
		    seen[next] = true
		    nqueue.push(next)
		}
	    }
	}
	n++
    }
    return null
}

// expand: for each slot in the input, replace it with its
// mundane or its recursive expansion
// The input is a 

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
	    r.sp[m+n] = spath(r.mun, doors[m], doors[n], moves)
	}
    }
}


console.log(JSON.stringify(rooms))
	    
