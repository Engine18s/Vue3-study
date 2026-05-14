import { activeEffect, tarckEffect, triggerEffect } from "./effect";

const tarckMap = new WeakMap()

export function crateDep(cleanup, key) {
    const dep = new Map() as any
    dep.clenup = cleanup
    dep.name = key

    return dep

}
export function track(target, key) {
    // 依赖收集
    // 有 activeEffect 就说明这个effect正在执行 需要收集依赖
    if (activeEffect) {
        // console.log('track', target, key, activeEffect);
        let depsMap = tarckMap.get(target)//根据target取出对应值的map
        if (!depsMap) {
            tarckMap.set(target, (depsMap = new Map()))
        }
        let dep = depsMap.get(key)//根据key取出对应的effect集合
        if (!dep) {
            depsMap.set(key, dep = crateDep(() => depsMap.delete(key), key))
        }
        tarckEffect(activeEffect, dep)//把effect和dep关联起来

    }
    console.log('track', tarckMap)
}

//  ogj =>map
//          ->key=>map
//                 ->effect1
//                 ->effect2
export function trigger(target, key, value, oldValue) {
    // 触发更新
    const depsMap = tarckMap.get(target)
    if (!depsMap) {
        return
    }
    debugger
    const dep = depsMap.get(key)
    if (dep) {
        triggerEffect(dep)
    }
}