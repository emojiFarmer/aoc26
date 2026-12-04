input = "d4.txt"
line = fs.readFileSync(input).toString().trim().split('\n').join('')

// example
// line = "rro???g?g?????r???????g???yy?v?o???vb?g???y??v?or????r?o????????r??v?r"

// can a unit of length n be repeated to get string s?
// a blocker would be more than one non-'?' character in
// two positions of s which differ by n
repFits = (s, n) => {
    // look at slots whose index is i (mod n)
    for (var i = 0; i < n; i++) {
        var val = ''
        for (var j = i; j < s.length; j += n) {
            // fine if s has a '?' there
            if (s[j] == '?') {
                continue
            }
            // bad if s has a different value than what we have found
            if (val != '' && s[j] != val) {
                return false
            }
            // set the (hopefully unique) value for this slot
            val = s[j]
        }
    }
    return true
}

// minimum repeating unit size that fits
minRep = (s) => {
    for (var i = 1; i <= s.length; i++) {
        if (repFits(s, i)) {
            return i
        }
    }
    throw new Error("whaaaat?")
}

// find the minimum # of instructions (i.e. repeating unit size) for each
// input line, and add them up

ans = minRep(line)
console.log(ans)
