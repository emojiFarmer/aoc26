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
parsed.map( p => {
    p.x = Number(p.x)
    p.y = Number(p.y)
    p.dx = Number(p.dx)
    p.dy = Number(p.dy)
    tree[p.at || p.between || p.offset] = p
})

locOf = (l) => {
    var e = tree[l]
    if (e.at) {
	return [e.x, e.y]
    }
    if (e.offset) {
	var loc = locOf(e.loc3)
	return [e.dx + loc[0], e.dy + loc[1]]
    }
    if (e.between) {
	var l1 = locOf(e.loc1)
	var l2 = locOf(e.loc2)
	return [ (l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2]
    }
    throw new Error("whaaa?")
}

console.log(locOf('SHOVEL'))
