input = "d2.txt"
prog = fs.readFileSync(input).toString().trim()

wps = "roygbv".split('')
wps2 = [...wps, ...wps]
distNext = (pos, wp) => 1 + wps2.slice(1 + (pos % wps.length)).indexOf(wp)
pos = 0
prog.split('').map( wp => { pos += distNext(pos, wp) })
console.log(pos)
