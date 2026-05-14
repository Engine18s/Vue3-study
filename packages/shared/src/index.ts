export function isObject(obj: any) {
    // return Object.prototype.toString.call(obj) === '[object Object]'
    return typeof obj === 'object' && obj !== null
}

export function isFunction(val) {
    return typeof val === 'function'
}