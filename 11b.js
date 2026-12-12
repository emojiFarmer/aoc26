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

// quick and dirty integer interval arithmetic
class iv {
    constructor(a, b) {
	if (a === undefined) {
	    this.empty = true
	}
	b = b??a
	this.a = Math.min(a, b)
	this.b = Math.max(a, b)
    }
    static is(n) {
	return n.constructor.name === 'iv'
    }
    laps(x) {
	return ! (this.a > x.b + 1 || x.a > this.b + 1)
    }
    before(x) {
	return (! this.laps(x)) && this.b < x.a
    }
    after(x) {
	return (! this.laps(x)) && this.a > x.b
    }    
    intersect(x) {
	if (! this.laps(x)) {
	    return new iv()
	}
	return new iv(Math.max(this.a, x.a), Math.min(this.b, x.b))
    }
    sub(x) {
	if (! this.laps(x)) {
	    return [this]
	}
	if (x.a <= this.a && x.b >= this.b) {
	    return [new iv()]
	}
	if (this.a < x.a && this.b > x.b) {
	    return [new iv(this.a, x.a-1), new iv(x.b+1, this.b)]
	}
	if (x.a <= this.a) {
	    return [new iv(x.b+1, this.b)]
	} else {
	    return [new iv(this.a, x.a-1)]
	}
    }
}


class ivset {
    constructor(...n) {
	if (n.length == 0) {
	    this.ivs = []
	} else if (iv.is(n[0])) {
	    this.ivs = [n[0]]
	} else {
	    this.ivs = [new iv(...n)]
	}
    }
    static is(s) {
	return s.constructor.name === 'ivset'
    }
    add(...s) {
	if (! ivset.is(...s)) {
	    s = new ivset(...s)
	}
	this.ivs.splice(this.ivs.length, 0, ...(s.ivs))
	this.norm()
    }
    norm() {
	this.ivs.sort((x, y) => (x.a-y.a))
	var i = 0
	while (i < this.ivs.length - 1) {
	    if (this.ivs[i].b >= this.ivs[i+1].a-1) {
		this.ivs.splice(i, 2, new iv(this.ivs[i].a, this.ivs[i+1].b))
	    } else {
		i++
	    }
	}
    }
    intersect(s) {
	var rv = new ivset()
	var i = 0
	var j = 0
	while (i < this.ivs.length && j < s.ivs.length) {
	    if (this.ivs[i].before(s.ivs[j])) {
		i++
		continue
	    }
	    if (s.ivs[j].before(this.ivs[i])) {
		j++
		continue
	    }
	    rv.add(this.ivs[i].intersect(s.ivs[j]))
	    if (this.ivs[i].b <= s.ivs[j].b) {
		i++
	    } else {
		j++
	    }
	}
	return rv
    }
    invert() {
	if (this.ivs.length == 0) {
	    return new ivset(-Infinity, Infinity)
	}
	var rv = new ivset()
	var x = -Infinity
	for (var i = 0; i < this.ivs.length; i++) {
	    if (x < this.ivs[i].a) {
		rv.add(x, this.ivs[i].a - 1)
	    }
	    x = this.ivs[i].b + 1
	}
	var e = this.ivs.slice(-1)[0].b
	if (e < Infinity) {
	    rv.add(e+1, Infinity)
	}
	return(rv)
    }
    sub(s) {
	return this.intersect(s.invert())
    }
}

x = new ivset(10, 20)
x.add(30, 40)
x.add(50,60)
y = new ivset(15,35)
x.intersect(y)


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
