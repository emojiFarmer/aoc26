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
        return ! (this.a > x.b || x.a > this.b)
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
    add(s) {
        var rv = new ivset()
        rv.ivs = [...this.ivs, ...s.ivs]
        rv.norm()
        return(rv)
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
            rv.ivs.push(this.ivs[i].intersect(s.ivs[j]))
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
                rv.ivs.push(new iv(x, this.ivs[i].a - 1))
            }
            x = this.ivs[i].b + 1
        }
        var e = this.ivs.slice(-1)[0].b
        if (e < Infinity) {
            rv.ivs.push(new iv(e+1, Infinity))
        }
        rv.norm()
        return(rv)
    }
    sub(s) {
        return this.intersect(s.invert())
    }
    // apply a function to all endpoints of intervals, then clean up
    apply(f) {
        var rv = new ivset()
        rv.ivs = this.ivs.map(i => new iv(f(i.a), f(i.b)))
        rv.norm()
        return rv
    }
    // size
    size() {
        var n = 0
        for (var i of this.ivs) {
            if (i.a == -Infinity) {
                return Infinity
            } else if (i.b == Infinity) {
                return Infinity
            }
            n += i.b - i.a + 1
        }
        return n
    }
}

parsed.map( p => {
    p.add = nannul(Number(p.add))
    p.subFrom = nannul(Number(p.subFrom))
    p.targ = nannul(Number(p.targ))
    p.fwd = (x) => {
        if ((p.comp === '>' && x <= p.targ) || (p.comp === '<' && x >= p.targ)) {
            return x
        }
        if (p.add !== null) {
            return x + p.add
        } else {
            return p.subFrom - x
        }
    }
    p.rev = (x) => {
        if (p.add !== null) {
            return x - p.add
        } else {
            return p.subFrom - x
        }
    }
    if (! p.comp) {
        p.domain = new ivset(new iv(-Infinity, Infinity))
    } else if (p.comp == '<') {
        p.domain = new ivset(new iv(-Infinity, p.targ - 1))
    } else {
        p.domain = new ivset(new iv(p.targ + 1, Infinity))
    }
})

fwd = (s, p) => s.apply(p.fwd)
rev = (s, p) => s.sub(p.domain).add(s.apply(p.rev).intersect(p.domain))
    

parsed = parsed.reverse()

// now work backward through program, but with intervals

ans = new ivset(2026)
i = 0
for (p of parsed) {
//  console.log(++i)
//  console.log("ans: ", ans)
//  console.log(p)
    var newAns = rev(ans, p)
//  var checkAns = fwd(newAns, p)
//  console.log("chk: ", ans)
//  console.log("new: ", newAns)
    ans = newAns
}
//var checkAns = fwd(newAns, p)
//console.log("chk: ", ans)
//console.log(i, parsed.length)
console.log(ans.size())

