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

// accumulate pairs of locations to be merged, inferred
// from existing instructions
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
