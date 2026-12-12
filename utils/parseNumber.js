export function parseNumber(s) {
    if (typeof s !== 'string' || s.length > 1_000_000_000) {
        return undefined
    }

    let num = 0
    let idx = 0
    while (idx < s.length) {
        let ch = s.charAt(idx)
        if (ch < '0' || ch > '9') {
            return undefined 
        }
        num = num * 10 + Number(ch)
        idx++
    }
    return num
}