// no decimals, no starting 0s, no empty strings, only safe integer range
export function parseInteger(n) {
    if (typeof n === 'number') {
        const decimalPart = n % 1
        if (decimalPart !== 0) {
            throw new Error('Decimals not allowed')
        }
        if (n < 0) {
            throw new Error('Negative integers not allowed')
        }
        return n
    }
    if (
        typeof n !== 'string' ||
        n.length > (Number.MAX_SAFE_INTEGER + '').length ||
        n.length === 0 ||
        n.charAt(0) === '0'
    ) {
        throw new Error('Invalid input')
    }

    let num = 0
    let idx = 0
    while (idx < n.length) {
        const ch = n.charAt(idx)
        if (ch < '0' || ch > '9') {
            throw new Error('Non digit character present in string')
        }
        num = num * 10 + Number(ch)
        if (num >= Number.MAX_SAFE_INTEGER) {
            throw new Error('Very large integer')
        }
        idx++
    }
    return num
}