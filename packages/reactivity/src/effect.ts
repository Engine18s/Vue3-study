import { DirtyLevels } from "./constant"

function preCleanEffect(effect) {
    effect._depsLen = 0
    effect._trackId++//每次执行前 让effect的标识id自增 这样就可以区分出哪些dep是上一次effect收集的 哪些是本次effect收集的

}

function cleanDepEffect(effect, dep) {
    dep.delete(effect)
    if (dep.size === 0) {
        dep.clenup()
    }
}

function postCleanEffect(effect) {
    // effect.deps.length = 0
    if (effect._depsLen < effect.deps.length) {
        for (let i = effect._depsLen; i < effect.deps.length; i++) {
            cleanDepEffect(effect, effect.deps[i])
        }
        effect.deps.length = effect._depsLen//把effect.deps数组的长度设置为effect._depsLen 这样就清理掉了多余的dep
    }
}
export function effect(fn, options: any = {}) {
    // const _effect = new ReactiveEffect(fn, options.scheduler)
    const _effect = new ReactiveEffect(fn, () => {
        _effect.run()
    })
    _effect.run()
    // console.log(_effect);

    if (options) {
        Object.assign(_effect, options)
    }

    const runner = _effect.run.bind(_effect)
    runner.effect = _effect

    return runner
}

export let activeEffect = null
export class ReactiveEffect {
    _trackId = 0//用来标识effect的唯一id
    // _trackId作用
    // 1. 防止一个属性在痛一次effect中被重复收集
    // 2. 让effect重新收集依赖时 能区分出哪些dep是上一次effect收集的 哪些是本次effect收集的 从而实现清理掉不需要的dep

    deps = []//用来存储effect依赖的属性
    _depsLen = 0//用来标识effect依赖的属性的数量
    active = true//默认创建时是激活的
    _running = 0//用来标识effect是否正在执行中

    _dryLevel = DirtyLevels.Dirty//用来标识effect的dirtyLevel 0表示干净的 4表示脏的
    constructor(public fn, public scheduler) {

    }

    public get dirty() {

        return this._dryLevel === DirtyLevels.Dirty
    }

    public set dirty(value) {
        this._dryLevel = value ? DirtyLevels.Dirty : DirtyLevels.NoDirty
    }

    run() {

        this._dryLevel = DirtyLevels.NoDirty//每次执行effect时 都把effect的dirtyLevel设置为干净的 这样就表示这个effect已经被执行过了 依赖也已经被收集了 只有当依赖发生变化时 才会把effect的dirtyLevel设置为脏的 这样就表示这个effect需要重新执行了 依赖也需要重新收集了
        // 执行fn
        if (!this.active) {
            return this.fn()
        }
        let parent = activeEffect
        try {
            activeEffect = this;
            // effect 重新执行前 清理上一次的effect
            preCleanEffect(this)
            this._running++
            return this.fn()//执行fn 依赖收集
        } finally {
            this._running--
            postCleanEffect(this)
            // 执行完fn 还原activeEffect
            activeEffect = parent
        }
    }
    stop() {
        this.active = false
    }
}
export function tarckEffect(effect, dep) {

    // console.log(dep, effect)
    // 重新收集依赖 之前的effect可能依赖了很多属性 但是这次执行时 可能只依赖了一个属性 那么之前收集的其他属性就没有用处了 需要清理掉‘’
    console.log(dep.get(effect), effect._trackId, 'effect._trackId');
    if (dep.get(effect) !== effect._trackId) {
        dep.set(effect, effect._trackId)
        let oldDep = effect.deps[effect._depsLen]
        console.log('old', oldDep, effect._depsLen)
        if (oldDep !== dep) {
            if (oldDep) {
                cleanDepEffect(effect, oldDep)
            } else {
                effect.deps[effect._depsLen++] = dep
            }
        } else {
            effect._depsLen++
        }
    }

    // 让effect和dep互相关联起来
    // dep.set(effect, effect._trackId)

    // 让effect记录dep
    // effect.deps[effect._depsLen++] = dep
}

export function triggerEffect(dep) {

    for (const effect of dep.keys()) {
        if (effect._dryLevel < DirtyLevels.Dirty) {
            effect._dryLevel = DirtyLevels.Dirty
        }
        if (effect.scheduler) {
            //正在执行中的effect 就不执行scheduler 这样就避免了死循环
            if (!effect._running) {
                effect.scheduler()
            }
        }
        else {
            effect.run()
        }
    }

}
