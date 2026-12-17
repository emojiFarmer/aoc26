// method:
//  - deduce which pairs of nodes are at the same position
//  - instead of linking them with (0,0) delta edges, rewrite the original
//    problem by replacing one node with the other (keep the one which is higher
//    alphabetically so we don't lose 'X'; there are no location names starting
//    with 'Y' or 'Z', which was maybe meant as a clue?

fs = require("fs");

// Loc represents a named location, with or without coordinates
class Loc {
    static _All = {}
    constructor( name, xy ) {
	if (Loc._All[name]) {
	    if (xy !== undefined) {
		Loc._All[name].xy = xy
	    }
	    return Loc._All[name]
	}
	this.name = name
	this.xy = xy
	Loc._All[name] = this
    }
    static byName( name ) {
	var rv = Loc._All[name]
	if (!rv) {
	    rv = new Loc( name )
	}
	return rv
    }
    
}

// Link represents a link between two or more locations.  There can also
// be numeric values associated with the link.
class Link {
    constructor(type, me, others, vals) {
	this[type] = true
	this.me = me
	this.others = others
	this.vals = vals
    }
    
    // make an offset link from location l1 to location l2 with delta = [dx, dy] from l1 to l2
    static makeOffset(l1, l2, delta) {
	return new Link('offset', l1, [l2], delta)
    }
    
    // make a between link from location l1 to locations l2 and l3:  l1 is between l2 and l3
    static makeBetween(l1, l2, l3) {
	return new Link('between', l1, [l2, l3].sort())
    }
    // make a reflection link where l1 is the image of l3 reflected in l2; these are derived from 'between' links
    static makeReflection(l1, l2, l3) {
	return new Link('reflection', l1, [l2, l3])
    }
    // an array of derived links that are implied by this one
    derive() {
	var rv = []
	if (this.offset) {
	    rv.push( Link.makeOffset(this.others[0], this.me, [-this.vals[0], -this.vals[1], true])) // true: marks derived offset
	} else if (this.between) {
	    rv.push( Link.makeReflection(this.others[0], this.me, this.others[1]))
	    rv.push( Link.makeReflection(this.others[1], this.me, this.others[0]))
	}
	return rv
    }
}   

dumpDelta = (d) => (d[0] > 0 ? "+" : "") + d[0] + "," + (d[1] > 0 ? "+" : "") + d[1]

dumpLoc = (l) => l[0] + "," + l[1]
	

// LocSet represents a set of locations and the links between them
class LocSet {
    constructor() {
	this.locs = new Map() // locations by name
	this.links = new Map() // set of links by source node name
    }
    // dumper
    dump() {
	this.locs.forEach((v, k) => {
	    if (v.xy) {
		console.log(v.name + " is at " + dumpLoc(v.xy))
	    }
	})
	this.links.forEach((v, k) => {
	    v.forEach((v) => {
		if (!(v.offset || v.between) || (v.offset && v.vals[2])) {
		    return
		}
		console.log(k.name + " is " +
			    (v.offset ?
			    dumpDelta(v.vals) + " from " + v.others[0].name
			    : "between " + v.others[0].name + " and " + v.others[1].name
			    ))
	    })
	})
			  
	console.log("locs:", this.locs.size, "; links:", this.links.size)
    }
    // add a new location
    addLoc(loc) {
	if (!this.locs.has(loc.name)) {
	    this.locs.set(loc.name, loc)
	}
    }
	    
    // add a new link and its derived links, if any
    addLink(link) {
	for (var l of [link, ...link.derive()]) {
	    this.addLoc(l.me)
	    for (var o in l.others) {
		this.addLoc(o)
	    }
	    if (!this.links.has(l.me)) {
		this.links.set(l.me, new Set())
	    }
	    this.links.get(l.me).add(l)
	}
    }

    static rx = new RegExp('^(((?<at>[A-Z]+) is at (?<x>-?[0-9]+),(?<y>-?[0-9]+))|((?<between>[A-Z]+) is between (?<loc1>[A-Z]+) and (?<loc2>[A-Z]+))|((?<offset>[A-Z]+) is (?<dx>[+-][0-9]+),(?<dy>[+-][0-9]+) from (?<loc3>[A-Z]+)))$')

    // compile a line from the input
    compile(line) {
	var p = LocSet.rx.exec(line).groups
	p.x = Number(p.x);
	p.y = Number(p.y);
	p.dx = Number(p.dx);
	p.dy = Number(p.dy);
	if (p.at) {
	    nat++
	    this.addLoc(new Loc(p.at, [p.x, p.y]))
	} else if (p.offset) {
	    noff++
	    this.addLink(Link.makeOffset(Loc.byName(p.offset), Loc.byName(p.loc3), [p.dx, p.dy]))
	} else if (p.between) {
	    nbet++
	    this.addLink(Link.makeBetween(Loc.byName(p.between), Loc.byName(p.loc1), Loc.byName(p.loc2)))
	} else {
	    throw new Error("line can't be parsed: ", line)
	}
    }
}
    
raw = fs.readFileSync('d7.txt').toString().trim()

// raw = `
// A is at 10606,13707
// B is +17,-161 from A
// C is -91,+60 from D
// E is at 10379,13888
// G is +0,-0 from H
// SHOVEL is between F and C
// F is at 9960,13817
// D is between E and B
// `.trim()

// a location set

//for (;;) {
var lines = raw.split('\n')
var locs = new LocSet()
var nat = 0
var noff = 0
var nbet = 0
lines.map(l => locs.compile(l))
locs.dump()
console.log("nat",nat,"; noff", noff, "; nbet", nbet)

// accumulate pairs of locations to be merged, inferred
// from existing instructions; these are "NAME1,NAME2" pairs
// with NAME1 earlier in alphabetical order
var toMerge = new Set();

betweens = new Map();
betweenAdd = (n, l1, l2) => {
    var lab = (l1 < l2 ? l1 : l2) + "," + (l1 < l2 ? l2 : l1);
    if (!betweens.has(lab)) {
	betweens.set(lab, [n])
    } else {
	betweens.get(lab).map( v => toMerge.add(n + " is +0,+0 from " + v))
	betweens.get(lab).push(n)
    }
};

offsets = new Map();
offsetAdd = (n, l3, dx, dy) => {
    var lab = l3 + ":" + dx + "," + dy;
    if (!offsets.has(lab)) {
	offsets.set(lab, [n])
    } else {
	offsets.get(lab).map( v => toMerge.add(n + " is +0,+0 from " + v))
	offsets.get(lab).push(n)
    }
};

    

// look for nodes S so that S is between A and C and between A and B,
// which means C=B
var num = 0;
var addpair = (x, y) => {if (x != y) toMerge.add((x<y?x:y) + " is +0,+0 from " + (x<y?y:x));};
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 != e2 && e1.between && e2.between) {
		if (e1.loc1 == e2.loc1) {
		    addpair(e1.loc2, e2.loc2);
		} else if (e1.loc1 == e2.loc2) {
		    addpair(e1.loc2, e2.loc1);
		} else if (e1.loc2 == e2.loc1) {
		    addpair(e1.loc1, e2.loc2);
		} else if (e1.loc2 == e2.loc2) {
		    addpair(e1.loc1, e2.loc1);
		}
		num++;
	    }
	});
    });
});

// look for nodes S so that S is at the same offset from nodes A and B.
// which means A=B
var num2 = 0;
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 != e2 && e1.offset && e2.offset && e1.dx == e2.dx && e1.dy == e2.dy && e1.loc3 != e2.loc3) {
		addpair(e1.loc3, e2.loc3);
		num2++;
	    }
	});
    });
});

// look for nodes A that have both an offset relationship with B and a 'between/mirros' relationship
// with B and a third node C.  This implies an offset relationship between A and C.
var num3 = 0;
var addpairoffset = (x, y, dx, dy) => {if (x != y) toMerge.add(x + " is " +(dx >=0 ? "+"+dx : dx) +"," + (dy >= 0 ? "+"+dy : dy) + " from " + y)}
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 == e2) return
	    if (e1.between && e2.offset && (e2.loc3 == e1.loc1 || e2.loc3 == e1.loc2)) {
		if (e2.loc3 == e1.loc1) {
		    addpairoffset(v, e1.loc2, -e2.dx, -e2.dy)
		} else {
		    addpairoffset(v, e1.loc1, -e2.dx, -e2.dy)
		}
		num3++
		return
	    }
	    if (e1.mirrors && e2.offset && (e2.loc3 == e1.centre || e2.loc3 == e1.image)) {
		if (e2.loc3 == e1.centre) {
		    addpairoffset(v, e1.image, 2*e2.dx, 2*e2.dy);
		} else {
		    addpairoffset(v, e1.centre, e2.dx / 2, e2.dy / 2);
		}
		num3++;
	    }
	});
    });
});


lines = [...lines, ...Array.from(toMerge)]
parsed = lines.map( l => rx.exec(l).groups);
console.log(tree.size)
tree.clear()

parsed.map(compile);

// // Merge l1 and l2 under the name l1
// become = (l1, l2) => {
//     // first changes names in references
//     tree.forEach( v => {
// 	v.forEach( l => {
// 	    if (l.at === l2) {
// 		l.at = l1;
// 	    }
// }

knownLoc = new Map();

sweep = (v, k) => {
    if (knownLoc.has(k)) return
    v.forEach( (e) => {
	if (e.at) {
	    knownLoc.set(k, [e.x, e.y]);
	    return;
	}
	if (e.offset) {
	    var kl = knownLoc.get(e.loc3);
	    if (kl) {
		knownLoc.set(k, [e.dx + kl[0], e.dy + kl[1]]);
		return;
	    }
	}
	if (e.between) {
	    var l1 = knownLoc.get(e.loc1);
	    var l2 = knownLoc.get(e.loc2);
	    if (l1 && l2) {
		knownLoc.set(k, [(l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2]);
		return;
	    }
	}
	if (e.mirrors) {
	    var c = knownLoc.get(e.centre);
	    var img = knownLoc.get(e.image);
	    if (c && img) {
		knownLoc.set(k, [2*c[0] - img[0], 2*c[1] - img[1]]);
		return;
	    }
	}
    });
};

num = knownLoc.size;
for (;;) {
    tree.forEach(sweep);
    n = knownLoc.size;
    if (n == num) {
	break;
    }
    console.log(n)
    num = n;
}
console.log(knownLoc.size);
console.log(knownLoc.get('SHOVEL'));
console.log(knownLoc.get('X'));
// Object.keys(knownLoc).map( i=> {
//     console.log(i + "\t" + knownLoc[i][0] + "\t" + knownLoc[i][1])
// })

have = new Set();

desc = (l) => {
    if (have.has(l)) {
	return;
    }
    tree.get(l).forEach( e => {
	have.add(e.at || e.between || e.offset || e.mirrors);
	if (e.at) {
	    console.log(l + " is at " + e.x + "," + e.y)
	    // nothing
	} else if (e.between) {
	    desc(e.loc1);
	    desc(e.loc2);
	} else if (e.offset) {
	    desc(e.loc3);
	} else if (e.mirrors) {
	    desc(e.centre);
	    desc(e.image);
	}
    });
};
console.log(tree.size);
desc('X');
console.log(have.size);
console.log(Array.from(have.keys()));

locOf = (l) => {
    tree.get(l).forEach( e => {
	if (e.at) {
	    return [e.x, e.y];
	}
	if (e.offset) {
	    var loc = locOf(e.loc3);
	    return [e.dx + loc[0], e.dy + loc[1]];
	}
	if (e.between) {
	    var l1 = locOf(e.loc1);
	    var l2 = locOf(e.loc2);
	    return [ (l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2];
	}
	throw new Error("whaaa?");
    });
};
knownLoc.forEach(v => console.log(v[0] + "\t" + v[1]))
// next step:  merge nodes A, B where some node X satisfies X between A, C && X between B, C
fs = require("fs");

lines = fs.readFileSync('d7.txt').toString().trim().split('\n');

// lines = `
// A is at 10606,13707
// B is +17,-161 from A
// C is -91,+60 from D
// E is at 10379,13888
// G is +0,-0 from H
// SHOVEL is between F and C
// F is at 9960,13817
// D is between E and B
// ` .trim().split('\n')

rx = new RegExp('^(((?<at>[A-Z]+) is at (?<x>-?[0-9]+),(?<y>-?[0-9]+))|((?<between>[A-Z]+) is between (?<loc1>[A-Z]+) and (?<loc2>[A-Z]+))|((?<offset>[A-Z]+) is (?<dx>[+-][0-9]+),(?<dy>[+-][0-9]+) from (?<loc3>[A-Z]+)))$');

parsed = lines.map( l => rx.exec(l).groups);
tree = new Map();
treeAdd = (k, v) => {
    if (tree.has(k)) {
	tree.get(k).add(v);
    } else {
	var s = new Set().add(v);
	s.add(v);
	tree.set(k, s);
    }
}

// accumulate extra lines that set locs equal to each other
// based on deductions from existing lines
var toMerge = new Set();

betweens = new Map();
betweenAdd = (n, l1, l2) => {
    var lab = (l1 < l2 ? l1 : l2) + "," + (l1 < l2 ? l2 : l1);
    if (!betweens.has(lab)) {
	betweens.set(lab, [n])
    } else {
	betweens.get(lab).map( v => toMerge.add(n + " is +0,+0 from " + v))
	betweens.get(lab).push(n)
    }
};

offsets = new Map();
offsetAdd = (n, l3, dx, dy) => {
    var lab = l3 + ":" + dx + "," + dy;
    if (!offsets.has(lab)) {
	offsets.set(lab, [n])
    } else {
	offsets.get(lab).map( v => toMerge.add(n + " is +0,+0 from " + v))
	offsets.get(lab).push(n)
    }
};


compile = p => {
    p.x = Number(p.x);
    p.y = Number(p.y);
    p.dx = Number(p.dx);
    p.dy = Number(p.dy);
    if (p.at) {
	treeAdd(p.at, {
	    at: p.at,
	    x: p.x,
	    y: p.y
	});
    } else if (p.offset) {
	treeAdd(p.offset, {
	    offset: p.offset,
	    loc3: p.loc3,
	    dx: p.dx,
	    dy: p.dy
	});
	offsetAdd(p.offset, p.loc3, p.dx, p.dy);
	treeAdd(p.loc3, {
	    offset: p.loc3,
	    loc3: p.offset,
	    dx: -p.dx,
	    dy: -p.dy
	});
	offsetAdd(p.loc3, p.offset, -p.dx, -p.dy);
    } else if (p.between) {
	treeAdd(p.between, {
	    between: p.between,
	    loc1: p.loc1,
	    loc2: p.loc2
	});
	betweenAdd(p.between, p.loc1, p.loc2);
	treeAdd(p.loc2, {
	    mirrors: p.loc2,
	    centre: p.between,
	    image: p.loc1
	});
	treeAdd(p.loc1, {
	    mirrors: p.loc1,
	    centre: p.between,
	    image: p.loc2
	});
    } else {
	throw new Error("unknown edge type: ", p)
    }
};

parsed.map(compile);

// look for nodes S so that S is between A and C and between A and B,
// which means C=B
var num = 0;
var addpair = (x, y) => {if (x != y) toMerge.add((x<y?x:y) + " is +0,+0 from " + (x<y?y:x));};
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 != e2 && e1.between && e2.between) {
		if (e1.loc1 == e2.loc1) {
		    addpair(e1.loc2, e2.loc2);
		} else if (e1.loc1 == e2.loc2) {
		    addpair(e1.loc2, e2.loc1);
		} else if (e1.loc2 == e2.loc1) {
		    addpair(e1.loc1, e2.loc2);
		} else if (e1.loc2 == e2.loc2) {
		    addpair(e1.loc1, e2.loc1);
		}
		num++;
	    }
	});
    });
});

// look for nodes S so that S is at the same offset from nodes A and B.
// which means A=B
var num2 = 0;
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 != e2 && e1.offset && e2.offset && e1.dx == e2.dx && e1.dy == e2.dy && e1.loc3 != e2.loc3) {
		addpair(e1.loc3, e2.loc3);
		num2++;
	    }
	});
    });
});

// look for nodes A that have both an offset relationship with B and a 'between/mirros' relationship
// with B and a third node C.  This implies an offset relationship between A and C.
var num3 = 0;
var addpairoffset = (x, y, dx, dy) => {if (x != y) toMerge.add(x + " is " +(dx >=0 ? "+"+dx : dx) +"," + (dy >= 0 ? "+"+dy : dy) + " from " + y)}
tree.forEach( (v, k) => {
    v.forEach( e1 => {
	v.forEach (e2 => {
	    if (e1 == e2) return
	    if (e1.between && e2.offset && (e2.loc3 == e1.loc1 || e2.loc3 == e1.loc2)) {
		if (e2.loc3 == e1.loc1) {
		    addpairoffset(v, e1.loc2, -e2.dx, -e2.dy)
		} else {
		    addpairoffset(v, e1.loc1, -e2.dx, -e2.dy)
		}
		num3++
		return
	    }
	    if (e1.mirrors && e2.offset && (e2.loc3 == e1.centre || e2.loc3 == e1.image)) {
		if (e2.loc3 == e1.centre) {
		    addpairoffset(v, e1.image, 2*e2.dx, 2*e2.dy);
		} else {
		    addpairoffset(v, e1.centre, e2.dx / 2, e2.dy / 2);
		}
		num3++;
	    }
	});
    });
});


lines = [...lines, ...Array.from(toMerge)]
parsed = lines.map( l => rx.exec(l).groups);
console.log(tree.size)
tree.clear()

parsed.map(compile);

// // Merge l1 and l2 under the name l1
// become = (l1, l2) => {
//     // first changes names in references
//     tree.forEach( v => {
// 	v.forEach( l => {
// 	    if (l.at === l2) {
// 		l.at = l1;
// 	    }
// }

knownLoc = new Map();

sweep = (v, k) => {
    if (knownLoc.has(k)) return
    v.forEach( (e) => {
	if (e.at) {
	    knownLoc.set(k, [e.x, e.y]);
	    return;
	}
	if (e.offset) {
	    var kl = knownLoc.get(e.loc3);
	    if (kl) {
		knownLoc.set(k, [e.dx + kl[0], e.dy + kl[1]]);
		return;
	    }
	}
	if (e.between) {
	    var l1 = knownLoc.get(e.loc1);
	    var l2 = knownLoc.get(e.loc2);
	    if (l1 && l2) {
		knownLoc.set(k, [(l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2]);
		return;
	    }
	}
	if (e.mirrors) {
	    var c = knownLoc.get(e.centre);
	    var img = knownLoc.get(e.image);
	    if (c && img) {
		knownLoc.set(k, [2*c[0] - img[0], 2*c[1] - img[1]]);
		return;
	    }
	}
    });
};

num = knownLoc.size;
for (;;) {
    tree.forEach(sweep);
    n = knownLoc.size;
    if (n == num) {
	break;
    }
    console.log(n)
    num = n;
}
console.log(knownLoc.size);
console.log(knownLoc.get('SHOVEL'));
console.log(knownLoc.get('X'));
// Object.keys(knownLoc).map( i=> {
//     console.log(i + "\t" + knownLoc[i][0] + "\t" + knownLoc[i][1])
// })

have = new Set();

desc = (l) => {
    if (have.has(l)) {
	return;
    }
    tree.get(l).forEach( e => {
	have.add(e.at || e.between || e.offset || e.mirrors);
	if (e.at) {
	    console.log(l + " is at " + e.x + "," + e.y)
	    // nothing
	} else if (e.between) {
	    desc(e.loc1);
	    desc(e.loc2);
	} else if (e.offset) {
	    desc(e.loc3);
	} else if (e.mirrors) {
	    desc(e.centre);
	    desc(e.image);
	}
    });
};
console.log(tree.size);
desc('X');
console.log(have.size);
console.log(Array.from(have.keys()));

locOf = (l) => {
    tree.get(l).forEach( e => {
	if (e.at) {
	    return [e.x, e.y];
	}
	if (e.offset) {
	    var loc = locOf(e.loc3);
	    return [e.dx + loc[0], e.dy + loc[1]];
	}
	if (e.between) {
	    var l1 = locOf(e.loc1);
	    var l2 = locOf(e.loc2);
	    return [ (l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2];
	}
	throw new Error("whaaa?");
    });
};
knownLoc.forEach(v => console.log(v[0] + "\t" + v[1]))
