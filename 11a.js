lines = fs.readFileSync("d11.txt").toString().trim().split('\n')

// example

// lines = `
// acc = acc + 48 if acc < 460
// acc = 1538 - acc
// acc = 2109 - acc if acc > 1055
// acc = acc + 513
// acc = acc + -8 if acc > 1554
// acc = 3937 - acc
// acc = 4773 - acc if acc > 2385
// acc = acc + 1 if acc > 2380
// acc = 4765 - acc if acc < 2382
// acc = acc + -1 if acc < 2384
// acc = 4769 - acc if acc < 2385
// acc = acc + -359
// `.trim().split('\n')

acc = 2026

rx = new RegExp('^acc = (((?:acc \\+ )(?<add>-?[0-9]+))|((?<subFrom>\\-?[0-9]+) - acc))((?: if acc )(?<comp>[<>])( (?<targ>-?[0-9]+)))?$')
parsed = lines.map( l => rx.exec(l).groups)
parsed.map( p => {
    p.add = Number(p.add)
    p.subFrom = Number(p.subFrom)
    p.targ = Number(p.targ)
})

parsed.map (p => {
    if (p.comp === '>' && acc <= p.targ) return
    if (p.comp === '<' && acc >= p.targ) return
    if (p.add) acc += p.add
    if (p.subFrom) acc = p.subFrom - acc
})

console.log(acc)

    
