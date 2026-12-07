fs = require("fs")

lines = fs.readFileSync('d7.txt').toString().trim().split('\n')

// lines = `
// A is at 10606,13707
// B is +17,-161 from A
// C is -91,+60 from D
// E is at 10379,13888
// G is +0,-0 from H
// SHOVEL is between F and C
// F is at 9960,13817
// D is between E and B
// ` .trim().split('\n')

rx = new RegExp('^(((?<at>[A-Z]+) is at (?<x>[0-9]+),(?<y>[0-9]+))|((?<between>[A-Z]+) is between (?<loc1>[A-Z]+) and (?<loc2>[A-Z]+))|((?<offset>[A-Z]+) is (?<dx>[+-][0-9]+),(?<dy>[+-][0-9]+) from (?<loc3>[A-Z]+)))$')

parsed = lines.map( l => rx.exec(l).groups)
tree = {}
treeAdd = (k, v) => {
    if (tree[k]) {
	tree[k].push(v)
    } else {
	tree[k] = [v]
    }
}

parsed.map( p => {
    p.x = Number(p.x)
    p.y = Number(p.y)
    p.dx = Number(p.dx)
    p.dy = Number(p.dy)
    treeAdd(p.at || p.between || p.offset, p)
    if (p.offset) {
	var p2 = {
	    offset: p.loc3,
	    loc3: p.offset,
	    dx: -p.dx,
	    dy: -p.dy
	}
	treeAdd(p.loc3, p2)
    }
    if (p.between) {
	var p2 = {
	    mirrors: "mirrors",
	    centre: p.between,
	    image: p.loc1
	}
	treeAdd(p.loc2, p2)
	var p3 = {
	    mirrors: "mirrors",
	    centre: p.between,
	    image: p.loc2
	}
	treeAdd(p.loc1, p3)
    }
})

knownLoc = {}
path = []

locOf = (l) => {
    if (knownLoc[l]) {
	return knownLoc[l]
    }
    if (knownLoc[l] === null) {
	return undefined
    }
    var loc
    var ee = tree[l]
    var n = 0
    for (var i in ee) {
	if (path.indexOf(l+i) >= 0) continue
	if (i > 0  && n > 0) { path.pop(); n--}
	path.push(l+i)
	n++
	var e = ee[i]
	if (e.at) {
	    loc = [e.x, e.y]
	    break
	}
	if (e.offset) {
	    var l3 = locOf(e.loc3)
	    if (!l3) continue
	    loc = [e.dx + l3[0], e.dy + l3[1]]
	    break
	}
	if (e.between) {
	    var l1 = locOf(e.loc1)
	    var l2 = locOf(e.loc2)
	    if (!l1 || !l2) continue
	    loc = [ (l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2]
	    break
	}
	if (e.mirrors) {
	    var c = locOf(e.centre)
	    var img = locOf(e.image)
	    if (!c || !img) continue
	    loc = [2*c[0] - img[0], 2*c[1] - img[1]]
	    break
	}
    }
    while (n-- > 0) {path.pop()}
    if (!loc) {
	knownLoc[l] = null // dead-end
	// console.log(l)
	// console.log(tree[l])
	return loc
    }
    knownLoc[l] = loc
    return loc
}

//Object.keys(tree).map( i => locOf(i))
//Object.keys(knownLoc).map( i => {if (knownLoc[i] !== null) console.log(i + '\t' + knownLoc[i][0] + '\t' + knownLoc[i][1])})
console.log(locOf('SHOVEL'))
console.log(locOf('X'))
