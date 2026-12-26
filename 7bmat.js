fs = require('fs')

lines = `
A is at 10606,13707
B is +17,-161 from A
C is -91,+60 from D
E is at 10379,13888
G is +0,-0 from H
SHOVEL is between F and C
F is at 9960,13817
D is between E and B
` .trim().split('\n')

// lines = fs.readFileSync('d7.txt').toString().trim().split('\n')

rx = new RegExp('^(((?<at>[A-Z]+) is at (?<x>[0-9]+),(?<y>[0-9]+))|((?<between>[A-Z]+) is between (?<loc1>[A-Z]+) and (?<loc2>[A-Z]+))|((?<offset>[A-Z]+) is (?<dx>[+-][0-9]+),(?<dy>[+-][0-9]+) from (?<loc3>[A-Z]+)))$')

// represent a system of linear equations, with a coefficient matrix and a right hand side.
// elements of the coefficient matrix are numbers, but elements of the right-hand-side (RHS) array
// can be compound types (e.g. points represented as [x,y]).  The variables described by the
// system have the same type as the elements of the RHS.  They should have methods 'add' and 'mul' which
// add or multiply by another element of the same type.  This permits performing the same operations
// on the RHS as are performed on the coefficient matrix rows.
// columns are named (variables) and rows are constraints.
// 
class Sys {
    constructor() {
	this.n = 0 // # rows
	this.m = 0 // # columns
	this.rows = []
	this.colNames = []
	this.colByName = {}
	this.rhs = []
    }
    addCol(x) {
	if (x in this.colByName) {
	    //	    throw new Error("already have column " + x)
	    return // idempotent
	}
	this.colByName[x] = this.colNames.length
	this.colNames.push(x)
	for (var r of this.rows) {
	    r.push(0)
	}
	this.m++
    }
    delCol(x) {
	if (!this.colByName[x]) {
	    //	    throw new Error("no column named " + x)
	    return // idempotent
	}
	var i = this.colByName[x]
	this.colNames.splice(i, 1)
	for (var r of this.rows) {
	    r.splice(i, 1)
	}
	for (var n in this.colByName) {
	    if (this.colByName[n] >= i) {
		this.colByName[n]--
	    }
	}
	delete(this.colByName[x])
	this.m--
    }
    swapCols(x, y) {
	if (! x in this.colByName) {
	    throw new Error("no column named " + x)
	}
	if (! y in this.colByName) {
	    throw new Error("no column named " + y)
	}
	if (x == y) {
	    return
	}
	var ix = this.colByName[x]
	var iy = this.colByName[y]
	var tmp = ix
	
	this.colByName[x] = iy
	this.colByName[y] = tmp
	for (var r of this.rows) {
	    var tmp = r[ix]
	    r[ix] = r[iy]
	    r[iy] = tmp
	}
	tmp = this.colNames[ix]
	this.colNames[ix] = this.colNames[iy]
	this.colNames[iy] = tmp
    }
    
    addRow(map=null,rhs=0) { // map is colName->coefficient; rhs is a single value of the same type as the variables (e.g. an [x,y] pair)
	var row = [].constructor(this.m).fill(0)
	if (map) {
	    for (var k in map) {
		if (! (k in this.colByName)) {
		    throw new Error('non-existent column: ' + k)
		}
		row[this.colByName[k]] = map[k]
	    }
	}
	this.rows.push(row)
	this.rhs.push(rhs)
	this.n++
    }
    
    delRow(i) {
	if (i < 0 || i >= this.n) {
	    throw new Error('non-existent row:' + i)
	}
	this.rows.splice(i, i+1)
	this.rhs.splice(i, i+1)
	this.n--
    }
    
    swapRow(i1, i2) {
	if (i1 < 0 || i1 >= this.n) {
	    throw new Error('non-existent row:' + i1)
	}
	if (i2 < 0 || i2 >= this.n) {
	    throw new Error('non-existent row:' + i2)
	}
	if (i1 == i2) return
	var tmp = this.rows[i1]
	this.rows[i1] = this.rows[i2]
	this.rows[i2] = tmp
	tmp = this.rhs[i1]
	this.rhs[i1] = this.rhs[i2]
	this.rhs[i2] = tmp
    }
    
    addRowMultiple(i1, i2, m) {
	if (i1 < 0 || i1 >= this.n) {
	    throw new Error('non-existent row:' + i1)
	}
	if (i2 < 0 || i2 >= this.n) {
	    throw new Error('non-existent row:' + i2)
	}
	for (var j = 0; j < this.m; j++) {
	    this.rows[i1][j] += m * this.rows[i2][j]
	}
	this.rhs[i1] = this.rhs[i1].Add(this.rhs[i2].Mul(m))
    }
}

class Loc {
    constructor(x,y) {
	this.x = x
	this.y = y
    }

    Add(l) {
	return new Loc(this.x + l.x, this.y + l.y)
    }

    Mul(m) {
	return new Loc(this.x * m, this.y * m)
    }
}
	
	
m = new Sys()
parsed = lines.map( l => rx.exec(l).groups)
parsed.map( p => {
    p.x = Number(p.x)
    p.y = Number(p.y)
    p.dx = Number(p.dx)
    p.dy = Number(p.dy)
    if (p.at) {
	m.addCol(p.at)
	m.addRow({[p.at]:1}, new Loc(p.x, p.y))
    } else if (p.offset) {
	m.addCol(p.offset)
	m.addCol(p.loc3)
	m.addRow({[p.offset]:1, [p.loc3]:-1}, new Loc(p.dx, p.dy))
    } else {
	m.addCol(p.between)
	m.addCol(p.loc1)
	m.addCol(p.loc2)
	m.addRow({[p.between]: 2, [p.loc1]:-1, [p.loc2]:-1}, new Loc(0, 0))
    }
})

console.log(JSON.stringify(m))
