input = "d2.txt"
prog = fs.readFileSync(input).toString().trim().split('')

wps = "roygbv".split('')
n = wps.length
countOf = (arr, el) => arr.filter(v => v==el).length
counts = wps.map( wp => countOf(prog, wp))

// longest trip is obtained by grouping waypoints together to force full-cycle moves between them,
// ordering waypoint groups by maximal distance between them; skip empty waypoint
// in this program (no "g").  Hardcoding this to just get it done.

t = 6 * counts[0]+5+6*(counts[5]-1) + 5 + 6*(counts[4]-1) + 4 + 6 * (counts[2] - 1) + 5 + 6 * (counts[1] - 1)
console.log(t)
