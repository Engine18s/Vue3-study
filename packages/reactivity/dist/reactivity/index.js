// packages/reactivity/src/effect.ts
function preCleanEffect(effect2) {
  effect2._depsLen = 0;
  effect2._trackId++;
}
function cleanDepEffect(effect2, dep) {
  dep.delete(effect2);
  if (dep.size === 0) {
    dep.clenup();
  }
}
function postCleanEffect(effect2) {
  if (effect2._depsLen < effect2.deps.length) {
    for (let i = effect2._depsLen; i < effect2.deps.length; i++) {
      cleanDepEffect(effect2, effect2.deps[i]);
    }
    effect2.deps.length = effect2._depsLen;
  }
}
function effect(fn, options = {}) {
  const _effect = new ReactiveEffect(fn, () => {
    _effect.run();
  });
  _effect.run();
  if (options) {
    Object.assign(_effect, options);
  }
  const runner = _effect.run.bind(_effect);
  runner.effect = _effect;
  return runner;
}
var activeEffect = null;
var ReactiveEffect = class {
  //用来标识effect的dirtyLevel 0表示干净的 4表示脏的
  constructor(fn, scheduler) {
    this.fn = fn;
    this.scheduler = scheduler;
    this._trackId = 0;
    //用来标识effect的唯一id
    // _trackId作用
    // 1. 防止一个属性在痛一次effect中被重复收集
    // 2. 让effect重新收集依赖时 能区分出哪些dep是上一次effect收集的 哪些是本次effect收集的 从而实现清理掉不需要的dep
    this.deps = [];
    //用来存储effect依赖的属性
    this._depsLen = 0;
    //用来标识effect依赖的属性的数量
    this.active = true;
    //默认创建时是激活的
    this._running = 0;
    //用来标识effect是否正在执行中
    this._dryLevel = 4 /* Dirty */;
  }
  get dirty() {
    return this._dryLevel === 4 /* Dirty */;
  }
  set dirty(value) {
    this._dryLevel = value ? 4 /* Dirty */ : 0 /* NoDirty */;
  }
  run() {
    this._dryLevel = 0 /* NoDirty */;
    if (!this.active) {
      return this.fn();
    }
    let parent = activeEffect;
    try {
      activeEffect = this;
      preCleanEffect(this);
      this._running++;
      return this.fn();
    } finally {
      this._running--;
      postCleanEffect(this);
      activeEffect = parent;
    }
  }
  stop() {
    this.active = false;
  }
};
function tarckEffect(effect2, dep) {
  console.log(dep.get(effect2), effect2._trackId, "effect._trackId");
  if (dep.get(effect2) !== effect2._trackId) {
    dep.set(effect2, effect2._trackId);
    let oldDep = effect2.deps[effect2._depsLen];
    console.log("old", oldDep, effect2._depsLen);
    if (oldDep !== dep) {
      if (oldDep) {
        cleanDepEffect(effect2, oldDep);
      } else {
        effect2.deps[effect2._depsLen++] = dep;
      }
    } else {
      effect2._depsLen++;
    }
  }
}
function triggerEffect(dep) {
  for (const effect2 of dep.keys()) {
    if (effect2._dryLevel < 4 /* Dirty */) {
      effect2._dryLevel = 4 /* Dirty */;
    }
    if (effect2.scheduler) {
      if (!effect2._running) {
        effect2.scheduler();
      }
    } else {
      effect2.run();
    }
  }
}

// packages/shared/src/index.ts
function isObject(obj) {
  return typeof obj === "object" && obj !== null;
}
function isFunction(val) {
  return typeof val === "function";
}

// packages/reactivity/src/ractiveEffect.ts
var tarckMap = /* @__PURE__ */ new WeakMap();
function crateDep(cleanup, key) {
  const dep = /* @__PURE__ */ new Map();
  dep.clenup = cleanup;
  dep.name = key;
  return dep;
}
function track(target, key) {
  if (activeEffect) {
    let depsMap = tarckMap.get(target);
    if (!depsMap) {
      tarckMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(key, dep = crateDep(() => depsMap.delete(key), key));
    }
    tarckEffect(activeEffect, dep);
  }
  console.log("track", tarckMap);
}
function trigger(target, key, value, oldValue) {
  const depsMap = tarckMap.get(target);
  if (!depsMap) {
    return;
  }
  debugger;
  const dep = depsMap.get(key);
  if (dep) {
    triggerEffect(dep);
  }
}

// packages/reactivity/src/baseHandler.ts
var mutableHandlers = {
  get(target, key, receiver) {
    if (key === "__v_isReactive" /* IS_REACTIVE */) {
      return true;
    }
    track(target, key);
    const res = Reflect.get(target, key, receiver);
    if (isObject(res)) {
      return reactive(res);
    }
    return res;
  },
  set(target, key, value, receiver) {
    let oldValue = target[key];
    const res = Reflect.set(target, key, value, receiver);
    if (oldValue !== value) {
      trigger(target, key, value, oldValue);
    }
    return res;
  }
};

// packages/reactivity/src/reactive.ts
var reactiveMap = /* @__PURE__ */ new WeakMap();
function reactive(target) {
  return createReactiveObject(target);
}
function createReactiveObject(target) {
  if (!isObject(target)) {
    return;
  }
  if (target["__v_isReactive" /* IS_REACTIVE */]) {
    return target;
  }
  const existingProxy = reactiveMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  let observed = new Proxy(target, mutableHandlers);
  reactiveMap.set(target, observed);
  return observed;
}
function toReactive(value) {
  return isObject(value) ? reactive(value) : value;
}

// packages/reactivity/src/ref.ts
function ref(value) {
  return createRef(value);
}
function createRef(value) {
  return new RefImpl(value);
}
var RefImpl = class {
  constructor(rawValue) {
    this.rawValue = rawValue;
    this.__v_isRef = true;
    this._value = toReactive(rawValue);
  }
  get value() {
    trackRefValue(this);
    return this._value;
  }
  set value(newValue) {
    if (newValue !== this.rawValue) {
      this.rawValue = newValue;
      this._value = toReactive(newValue);
      triggerRefValue(this);
    }
  }
};
function trackRefValue(ref2) {
  if (activeEffect) {
    const dep = ref2.dep || (ref2.dep = crateDep(() => ref2.dep = void 0, "ref value"));
    tarckEffect(activeEffect, dep);
  }
}
function triggerRefValue(ref2) {
  const dep = ref2.dep;
  if (dep) {
    triggerEffect(dep);
  }
}
function isRef(ref2) {
  return !!ref2.__v_isRef;
}
function unRef(ref2) {
  return isRef(ref2) ? ref2.value : ref2;
}
var ObjectRefImpl = class {
  constructor(object, key) {
    this.object = object;
    this.key = key;
    this.__v_isRef = true;
  }
  get value() {
    return this.object[this.key];
  }
  set value(newValue) {
    this.object[this.key] = newValue;
  }
};
function toRef(object, key) {
  return new ObjectRefImpl(object, key);
}
function toRefs(object) {
  const result = {};
  for (const key in object) {
    result[key] = toRef(object, key);
  }
  return result;
}
function proxyRefs(objectWithRefs) {
  return new Proxy(objectWithRefs, {
    get(target, key, receiver) {
      const res = Reflect.get(target, key, receiver);
      return isRef(res) ? res.value : res;
    },
    set(target, key, value, receiver) {
      const oldValue = target[key];
      if (isRef(oldValue) && !isRef(value)) {
        oldValue.value = value;
        return true;
      }
      return Reflect.set(target, key, value, receiver);
    }
  });
}

// packages/reactivity/src/computed.ts
var ComputedRefImpl = class {
  constructor(getter, setter) {
    this.setter = setter;
    this.effect = new ReactiveEffect(() => getter(this._value), () => triggerRefValue(this));
  }
  get value() {
    if (this.effect.dirty) {
      this._value = this.effect.run();
    }
    trackRefValue(this);
    return this._value;
  }
  set value(newValue) {
    this.setter(newValue);
  }
};
function computed(getterOrOptions) {
  const onlyGetter = isFunction(getterOrOptions);
  let getter;
  let setter;
  if (onlyGetter) {
    getter = getterOrOptions;
    setter = () => {
    };
  } else {
    getter = getterOrOptions.get;
    setter = getterOrOptions.set;
  }
  return new ComputedRefImpl(getter, setter);
}
export {
  ReactiveEffect,
  activeEffect,
  computed,
  effect,
  isRef,
  proxyRefs,
  reactive,
  ref,
  tarckEffect,
  toReactive,
  toRef,
  toRefs,
  trackRefValue,
  triggerEffect,
  triggerRefValue,
  unRef
};
//# sourceMappingURL=index.js.map
