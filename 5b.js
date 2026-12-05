// represent display value as a Number

rep = (x, a, b) => Number(String(x).replaceAll(String(a), String(b)))
oct = (x) => Number(Number(x).toString(8))
bksp = (x) => Math.floor(x / 10)

// example
// [9] [*9] [/2] [1->9] [oct] [bksp]
// b = [
//     x => 10 * x + 9,
//     x => x * 9,
//     x => Math.floor(x / 2),
//     x => rep(x, 1, 9),
//     x => oct(x),
//     x => bksp(x)
//     ]

// problem
// [/3] [1->9] [1] [*5] [6] [bksp] [0->8] [oct] [*7]
b = [
    x => Math.floor(x / 3),
    x => rep(x, 1, 9),
    x => 10 * x + 1,
    x => 5 * x,
    x => 10 * x + 6,
    x => bksp(x),
    x => rep(x, 0, 8),
    x => oct(x),
    x => 7 * x
]

// wrap b with 4-digit protection
b2 = b.map((f) => ((x) => {var y = f(x); return y < 10000 ? y : x}))

var v = new Set([0])
for (var i = 0; ; ++i) {
    var s = v.size
    var a = Array.from(v)
    a.map((x) => b2.map((f) => v.add(f(x))))
    if (s == v.size) {
        break
    }
}
ans = Array.from(v).reduce((x, y) => x+y, 0)
console.log(ans)


    
    
    
