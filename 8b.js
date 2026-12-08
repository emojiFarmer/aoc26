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

need = pStart - 1 + pLen

rev = x => x.split('').reverse().join('')
x = seed
N = 1
while (x.length < need) {
    x = x + rev(x.substr(N - 1, N))
    N = N + 1
}

console.log(x.substr(pStart - 1, pLen))
    
