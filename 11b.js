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

nannul = (x) => isNaN(x) ? null : x
rx = new RegExp('^acc = (((?:acc \\+ )(?<add>-?[0-9]+))|((?<subFrom>\\-?[0-9]+) - acc))((?: if acc )(?<comp>[<>])( (?<targ>-?[0-9]+)))?$')
parsed = lines.map( l => rx.exec(l).groups)
parsed.map( p => {
    p.add = nannul(Number(p.add))
    p.subFrom = nannul(Number(p.subFrom))
    p.targ = nannul(Number(p.targ))
    p.rev = (x) => {
	if (p.add !== null) {
	    return x - p.add
	} else {
	    return p.subFrom - x
	}
    }
    p.sat = (x) => {
	if (!p.comp) {
	    return true
	}
	if (p.comp == '<') {
	    return x < p.targ
	} else {
	    return x > p.targ
	}
    }
})

parsed = parsed.reverse()

ans = new Set().add(2026)
i = 0
for (p of parsed) {
    newAns = new Set()
    ans.forEach(x => {
	if (!p.comp) {
	    newAns.add(p.rev(x))
	    return
	}
	if (!p.sat(x)) {
	    newAns.add(x) // passed through because didn't satisfy the clause
	}
	x = p.rev(x)
	if (p.sat(x)) {
	    newAns.add(x)
	}
    })
    ans = newAns
    i++
}
console.log(i, parsed.length)
console.log(newAns.size)
console.log(ans.size)
