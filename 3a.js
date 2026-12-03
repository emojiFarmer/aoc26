input = "d3.txt"
lines = fs.readFileSync(input).toString().trim().split('\n')

// example 1
//
// lines = `
// #.#.#
// .....
// #.#.#
// .....
// #.#.#
// `.trim().split('\n')

// example 2
//
// lines = `
// #####
// #####
// #####
// #####
// #####
// `.trim().split('\n')

trees = lines.map(l => l.split('').map(c => c == '#'))
N = trees.length
M = trees[0].length
// summer
sum = (a) => a.reduce((x, y) => x+y, 0)
// is there a tree-cornered square at (i, j) (top, left) with side span s >= 0?
sqAt = (i, j, s) => trees[i][j] && trees[i+s][j] && trees[i][j+s] && trees[i+s][j+s]
// max span of a square at (i, j) (top, left)
mxSpan = (i, j) => Math.min(N - i, M - j)
// number of squares at (i, j) (top, left) with positive span
nSqAt = (i, j) => {
    n = 0
    sMax = mxSpan(i, j)
    for (s = 1; s < sMax; s++) n += sqAt(i, j, s)
    return n
}
// total number of squares
tot = sum(trees.map((v, i) => sum(v.map((w, j) => nSqAt(i, j)))))
console.log(tot)
