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

dropNode = (n) => {
    nodeMap.delete(n)
    nodeMap.forEach(v => v.delete(n))
}

// to get centre, peel the square
// outer layer is all nodes whose neighbour count is < 4
while (nodeMap.size > 1) {
    var outer = []
    nodeMap.forEach((v, k) => {if (v.size < 4) outer.push(k)})
    outer.map(n => dropNode(n))
}

console.log(Array.from(nodeMap.keys())[0])
