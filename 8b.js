fs = require("fs")
lines = fs.readFileSync('d8.txt').toString().trim().split('\n')

// example
// lines = `
// Seed: abcde
// Password start: 60
// Password length: 8
// `.trim().toString().split('\n')

seed = lines[0].replace('Seed: ', '')
pStart = Number(lines[1].replace('Password start: ', '')) + 100000000000000
pLen = Number(lines[2].replace('Password length: ', ''))

// index of smallest triangular number <= x
invTri = x => {
    var i = Math.floor(Math.sqrt(2 * x))
    if (i * (i + 1) / 2 < x) {
        i++
    }
    return i
}

// length of string after step N
lenAfter = (N) => seed.length + N * (N + 1) / 2

// at what step did string reach length at least x?
stageOf = (x) => x < seed.length ? 0 : invTri(x - seed.length)

// index of char in string after previous stage that was copied to get char at index x?
// (index is origin 0)
prev = (x) => {
    if (x < seed.length) {
        return x
    }
    var N = stageOf(x + 1)
    var lenPrev = lenAfter(N - 1)
    var d = x - (lenPrev - 1)
    return 2 * N - 1 - d
}

// index in seed from which char at x came
seedLoc = (x) => {
    while (x >= seed.length) {
        x = prev(x)
    }
    return x
}

// the answer
ans = ""
for (i = 0; i < pLen; i++) {
    ans = ans + seed[seedLoc(pStart - 1 + i)]
}
