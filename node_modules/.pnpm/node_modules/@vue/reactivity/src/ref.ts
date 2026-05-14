import { reactive, toReactive } from "./reactive"

export function ref(value) {
    return createRef(value)
}

function createRef(value) {
    return new RefImpl(value)
}

class RefImpl {
    public __v_isRef = true
    public _value
    public dep
    constructor(public rawValue) {
        this._value = toReactive(rawValue)
    }

    get value() {
        // 依赖收集
        // track(this, 'value')
        trackRefValue(this)
        return this._value
    }

    set value(newValue) {
        if (newValue !== this.rawValue) {
            this.rawValue = newValue
            this._value = toReactive(newValue)
            // 触发更新
            triggerRefValue(this)
            // trigger(this, 'value')
        }
    }
}


import { activeEffect, tarckEffect, triggerEffect } from "./effect";
import { crateDep } from "./ractiveEffect"

export function trackRefValue(ref) {

    if (activeEffect) {
        const dep = ref.dep || (ref.dep = crateDep(() => (ref.dep = undefined), 'ref value'))
        tarckEffect(activeEffect, dep)
    }
}

export function triggerRefValue(ref) {
    const dep = ref.dep
    if (dep) {
        triggerEffect(dep)
    }
}



export function isRef(ref) {
    return !!ref.__v_isRef
}

export function unRef(ref) {
    return isRef(ref) ? ref.value : ref
}

class ObjectRefImpl {
    public __v_isRef = true
    constructor(public object, public key) {
    }

    get value() {
        return this.object[this.key]
    }
    set value(newValue) {
        this.object[this.key] = newValue
    }

}

export function toRef(object, key) {
    return new ObjectRefImpl(object, key)
}

export function toRefs(object) {
    const result = {}
    for (const key in object) {
        result[key] = toRef(object, key)
    }
    return result
}

export function proxyRefs(objectWithRefs) {
    return new Proxy(objectWithRefs, {
        get(target, key, receiver) {
            const res = Reflect.get(target, key, receiver)
            return isRef(res) ? res.value : res
        },
        set(target, key, value, receiver) {
            const oldValue = target[key]
            if (isRef(oldValue) && !isRef(value)) {
                oldValue.value = value
                return true
            }
            return Reflect.set(target, key, value, receiver)
        }
    })
}

