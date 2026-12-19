function stats(values) {
  if (!values.length) return null
  const v = [...values].sort((a,b)=>a-b)
  const at = p => v[Math.ceil(v.length*p)-1]
  return {mean:v.reduce((a,b)=>a+b,0)/v.length, p50:at(.5), p95:at(.95), p99:at(.99), max:v.at(-1)}
}
export function profiler(renderer, {target=60}={}) {
  const info = renderer.info
  if (!renderer.isWebGLRenderer || !Number.isFinite(target) || target<=0) throw Error("WebGLRenderer and positive target required")
  const intervals=[], cpu=[], calls=[], tris=[]
  let previous
  return {
    pause(){previous=undefined},
    frame(t,draw) {
      if (!Number.isFinite(t)) throw Error("Expected milliseconds")
      const old=info.autoReset
      info.autoReset=false
      try {
        info.reset()
        const start=performance.now()
        draw()
        cpu.push(performance.now()-start)
        if (t>previous) intervals.push(t-previous)
        previous=t
        calls.push(info.render.calls)
        tris.push(info.render.triangles)
      } finally {info.autoReset=old}
    },
    report() {
      const ms=stats(intervals)
      return {frames:cpu.length, intervals:intervals.length, target,
        fps:ms ? 1000/ms.mean:null, intervalMs:ms,
        overBudget:intervals.filter(v=>v>1000/target+.5).length,
        cpuMs:stats(cpu), calls:stats(calls), triangles:stats(tris),
        resources:{...info.memory, programs:info.programs?.length}}
    }
  }
}
