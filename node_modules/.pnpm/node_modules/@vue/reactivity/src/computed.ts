import { isFunction } from "@vue/shared";
import { ReactiveEffect } from "./effect";
import { trackRefValue, triggerRefValue } from "./ref";

class ComputedRefImpl {
    public _value
    public effect
    public dep

    constructor(getter, public setter) {
        this.effect = new ReactiveEffect(() => getter(this._value), () => triggerRefValue(this))
    }

    get value() {
        if (this.effect.dirty) {
            this._value = this.effect.run()
        }
        // Always collect outer effect for computed.value access, even when using cache.
        trackRefValue(this)
        return this._value
    }

    set value(newValue) {
        this.setter(newValue)
    }
}

export function computed(getterOrOptions) {
    const onlyGetter = isFunction(getterOrOptions)
    let getter
    let setter

    if (onlyGetter) {
        getter = getterOrOptions
        setter = () => {}
    } else {
        getter = getterOrOptions.get
        setter = getterOrOptions.set
    }

    return new ComputedRefImpl(getter, setter)
}
