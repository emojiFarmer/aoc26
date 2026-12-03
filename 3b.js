input = "d3.txt"
lines = fs.readFileSync(input).toString().trim().split('\n')

// example 1
// lines = `
// #..#..#
// .......
// .......
// #..#..#
// .......
// .......
// #..#..#
// `.trim().split('\n')

// // example 2
// lines = `
// ..#....
// ....#..
// .#....#
// ...#...
// #....#.
// ..#....
// ....#..
// `.trim().split('\n')

trees = lines.map(l => l.split('').map(c => c == '#'))
N = trees.length
M = trees[0].length
// summer
sum = (a) => a.reduce((x, y) => x+y, 0)
/// coord check
ok = (i, j) => i >= 0 && j >= 0 && i < N && j < M
// is there a tree-cornered square at (i, j) (top, left) with side span (s, t) >= (0, 0)?
sqAt = (i, j, s) => ok(i, j) && trees[i][j] &&
    ok(i+s, j+t) && trees[i+s][j+t] &&
    ok(i+s-t, j+t+s) && trees[i+s-t][j+t+s] &&
    ok(i-t, j+s) && trees[i-t][j+s]
// max span of a square at (i, j) (top, left), allowing for
// span to go some amount right, then the rest down
mxSpan = (i, j) => Math.max(i, N - 1 - i) + M - 1 - j
// number of squares at (i, j) (top, left) with positive span
// first component of span must be at least 1, to avoid
// duplicates (next corner is always same row or lower, right one
// slot or further).
nSqAt = (i, j) => {
    n = 0
    spMax = mxSpan(i, j)
    if (spMax <= 0) {
        return 0
    }
    for (sp = 1; sp <= spMax; sp++) {
        for (s = 1; s <= sp; s++) {
            t = sp - s
            n += sqAt(i, j, s, t)
        }
    }
    return n
}
// total number of squares
tot = sum(trees.map((v, i) => sum(v.map((w, j) => nSqAt(i, j)))))
console.log(tot)
