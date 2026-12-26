(() => {
  function storage() {
    const data = new Map()
    const methods = {
      get length() { return data.size },
      key(i) { return Array.from(data.keys())[i >>> 0] ?? null },
      getItem(k) { return data.get(String(k)) ?? null },
      setItem(k, v) { data.set(String(k), String(v)) },
      removeItem(k) { data.delete(String(k)) },
      clear() { data.clear() },
      [Symbol.toStringTag]: 'Storage'
    }
    return new Proxy(Object.create(methods), {
      get: (obj, k) => k in obj ? obj[k] : data.get(k),
      set(_, k, v) { methods.setItem(k, v); return true },
      deleteProperty(_, k) { return data.delete(k) || true },
      has: (obj, k) => k in obj || data.has(k),
      ownKeys: () => [...data.keys()],
      getOwnPropertyDescriptor(_, k) {
        if (data.has(k)) return { value: data.get(k), enumerable: true, configurable: true, writable: true }
      }
    })
  }
  try {
    for (const key of ['localStorage', 'sessionStorage']) {
      const value = storage()
      Object.defineProperty(window, key, { value, configurable: false, writable: false })
      if (window[key] !== value) throw Error(key)
    }
  } catch (error) {
    window.stop()
    document.open()
    document.write('<p>保存領域を分離できないため展示を停止しました。</p>')
    document.close()
    throw error
  }
})()
