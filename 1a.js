input = "d1.txt"
lines = fs.readFileSync(input).toString().trim().split('\n')
vals = lines.map(Number)
counts = {}
vals.map(v => counts[v] = 1 + (counts[v] ?? 0))
taggedCounts = Object.keys(counts).map(k => ({"val":k, "count":counts[k]}))
ranked = taggedCounts.sort((x, y) => y.count - x.count)
ans = ranked.slice(0, 3).map(x => x.val).reduce((x, y) => x*y, 1)
console.log(ans)
