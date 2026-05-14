import { isObject } from "@vue/shared";
import { activeEffect } from "./effect";
import { track, trigger } from "./ractiveEffect";
import { reactive } from "./reactive";
import { ReactiveFlags } from "./constant";

export const mutableHandlers: ProxyHandler<any> = {
    get(target, key, receiver) {
        //如果访问的是这个属性 已经代理过了 就返回true
        // console.log('get', target, key, receiver);

        if (key === ReactiveFlags.IS_REACTIVE) {
            return true
        }
        // 依赖采集 - 收集数据和effect关联一起
        track(target, key)
        // console.log(activeEffect, '谁', key)
        // Reflect 是一个内置对象 它提供拦截 JavaScript 操作的方法。它与 Proxy 对象一起使用，提供了默认的行为实现。
        // Reflect防止 在Proxy的get和set中死循环 因为如果直接访问target[key] 就会触发Proxy的get和set 从而死循环 通过Reflect.get和Reflect.set就不会触发Proxy的get和set了
        const res = Reflect.get(target, key, receiver)
        if (isObject(res)) {
            //如果访问的属性值是一个对象 就继续代理 实现深度  懒代理
            return reactive(res)
        }
        return res
    },
    set(target, key, value, receiver) {

        // 触发更新
        // console.log('set', target, key, value, receiver);
        let oldValue = target[key]
        const res = Reflect.set(target, key, value, receiver)
        if (oldValue !== value) {
            // console.log('触发更新');
            trigger(target, key, value, oldValue)

        }
        return res
    }
}

export { ReactiveFlags };
