input = "d3.txt"
lines = fs.readFileSync(input).toString().trim().split('\n')
trees = lines.map(l => l.split('').map(c => c == '#'))
N = trees.length
M = trees[0].length
sum = (a) => a.reduce((x, y) => x+y, 0)
ok = (i, j) => i >= 0 && j >= 0 && i < N && j < M
sqAt = (i, j, s, t) => ok(i, j) && trees[i][j] &&
    ok(i+s, j+t) && trees[i+s][j+t] &&
    ok(i+s-t, j+t+s) && trees[i+s-t][j+t+s] &&
    ok(i-t, j+s) && trees[i-t][j+s]
nSqAt = (i, j) => {
    n = 0
    for (s = 1; s <= N - 1 - i; s++) {
        for (t = 0; t <= M - 1 - j; t++) {
            n += sqAt(i, j, s, t)
        }
    }
    return n
}
tot = sum(trees.map((v, i) => sum(v.map((w, j) => nSqAt(i, j)))))
console.log(tot)
