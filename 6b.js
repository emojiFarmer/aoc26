lines = fs.readFileSync("d6.txt").toString().trim().split('\n')

// example
// lines = `
// 7-8
// 6-9,8
// 1-4,6
// 5-7,6,2
// 9-2,4
// 3-1
// 8-3
// `.trim().split('\n')

// edge from pair
edge = (x, y) => ([Math.min(x, y), Math.max(x, y)])

edges = new Set()
nodes = new Set()
lines.map( (l) => {
    var uv = l.split('-')
    var u = Number(uv[0])
    nodes.add(u)
    var vv = uv[1].split(',').map(Number)
    vv.map((v) => {
        nodes.add(v)
        edges.add(edge(u, v))
    })
})

// a map of each node to its neighbours
nodeMap = new Map()

// ensure node x is in the nodeMap
ensure = (x) => {if(!nodeMap.has(x)) nodeMap.set(x, new Set())}

// build nodeMap
for (e of edges) {
    ensure(e[0])
    ensure(e[1])
    nodeMap.get(e[0]).add(e[1])
    nodeMap.get(e[1]).add(e[0])
}

var N2 = nodeMap.size
// width of grid
var N = Math.sqrt(N2)

dropNode = (n) => {
    nodeMap.delete(n)
    nodeMap.forEach(v => v.delete(n))
}

var clone = structuredClone

// shell is all nodes whose neighbour count is < 4
var shell = new Map()
var corners = new Map()
nodeMap.forEach((v, k) => {
    if (v.size < 4) shell.set(k, v)
    if (v.size < 3) corners.set(k, v)
})

shellNodes = new Set(shell.keys())
shellOnly = new Map()
shell.forEach((v, k) => shellOnly.set(k, v.intersection(shellNodes)))

// track nodes visited
seen = new Set()

// array of nodes (row first)
var A = [[]]

// row in array, as we build
var row = 0

// node coordinates ([row, col])
var C = new Map()

// pick arbitrary corner and first adacent node on arbitrary edge
c1 = Array.from(corners.keys())[0]
a1 = Array.from(corners.get(c1).keys())[0]
A[0].push(c1, a1)
C.set(c1, [0, 0])
C.set(a1, [0, 1])

seen.add(c1).add(a1)

var cur = a1
// trace to next corner
while (! corners.has(cur)) {
    // move to next node in shell that hasn't been seen
    cur = Array.from(shellOnly.get(cur).difference(seen))[0]
    seen.add(cur)
    C.set(cur, [row, A[row].length])
    A[row].push(cur)
}

// build remaining lines, from previous row
while (A.length < N) {
    // each node in this row is only unseen neighbour of corresponding node in row above
    ++row
    A[row] = []
    for (var i = 0; i < N; ++i) {
        cur = Array.from(nodeMap.get(A[row - 1][i]).difference(seen))[0]
        seen.add(cur)
        A[row].push(cur)
        C.set(cur, [row, i])
    }
}

console.log(C.get(1)) // (27, 36) -> (47, 30)
console.log(C.get(2)) // ( 9,  7) -> (29, 59)
console.log(C.get(3)) // (36, 31) -> (56, 35)

console.log(C.get(2026)) // (14, 14)

// by inspection, (row, col) -> (20 + row, 66 - column)
console.log([20 + 14, 66 - 14])
