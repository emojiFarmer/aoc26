input = "d2.txt"
prog = fs.readFileSync(input).toString().trim().split('')

wps = "roygbv".split('')
n = wps.length
countOf = (arr, el) => arr.filter(v => v==el).length
counts = wps.map( wp => countOf(prog, wp))

// longest trip is obtained by grouping waypoints together to force full-cycle moves between them,
// ordering waypoint groups by maximal distance between them; skip empty waypoint
// in this program (no "g").  Hardcoding this to just get it done.

//         "r"                "v"                       "b"                 "g"                   "y"                             "o"
t = n * counts[0]+(n-1)+n*(counts[n-1]-1) + (n-1) + n*(counts[n-2]-1) + /* skip */ (n-2) + n * (counts[n-4] - 1) + (n-1) + n * (counts[n-5] - 1)
console.log(t)
