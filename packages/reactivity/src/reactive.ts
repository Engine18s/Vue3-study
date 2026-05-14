import { isObject } from "@vue/shared";
import { mutableHandlers, ReactiveFlags, } from "./baseHandler";

//防止代理两次 做缓存
const reactiveMap = new WeakMap();

//

export function reactive(target) {
    return createReactiveObject(target)
}

function createReactiveObject(target) {
    if (!isObject(target)) {
        return;
    }
    if (target[ReactiveFlags.IS_REACTIVE]) {
        return target
    }
    //如果已经被代理过了 就直接返回
    const existingProxy = reactiveMap.get(target)
    if (existingProxy) {
        return existingProxy
    }
    let observed = new Proxy(target, mutableHandlers)
    reactiveMap.set(target, observed)
    return observed
}

export function toReactive(value) {
    return isObject(value) ? reactive(value) : value
}