import { useEffect, useRef, useState } from 'react'
import { useOS } from '../os/OSContext'

const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uAccent;
uniform float uTime;
uniform float uIntensity;
uniform int uStyle;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float value = 0.0, amp = 0.52;
  mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
  for (int i = 0; i < 5; i++) {
    value += amp * noise(p);
    p = rot * p * 2.03 + 13.7;
    amp *= 0.5;
  }
  return value;
}
void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = (frag * 2.0 - uResolution.xy) / min(uResolution.x, uResolution.y);
  uv.y *= -1.0;
  float t = uTime * 0.12;
  vec2 pointer = uPointer * vec2(0.22, 0.14);
  vec2 p = uv + pointer;
  float warp = fbm(p * 1.25 + vec2(t * 0.3, -t * 0.18));
  float field = fbm(p * 1.7 + vec2(warp * 1.8, t * 0.35));
  vec3 color = vec3(0.009, 0.018, 0.026);
  float glow = 0.0;

  if (uStyle == 0) {
    float ribbonA = exp(-abs(p.y + 0.18 + sin(p.x * 1.7 + t) * 0.25 + (field - 0.5) * 0.8) * 5.0);
    float ribbonB = exp(-abs(p.y - 0.36 + cos(p.x * 1.3 - t * 0.8) * 0.18 - warp * 0.28) * 7.0);
    color += uAccent * ribbonA * (0.11 + field * 0.19) * uIntensity;
    color += vec3(0.32, 0.12, 0.62) * ribbonB * 0.3 * uIntensity;
    color += vec3(0.03, 0.22, 0.28) * field * 0.24;
    glow = ribbonA;
  } else if (uStyle == 1) {
    float clouds = smoothstep(0.25, 0.95, field + warp * 0.28);
    float core = exp(-length(p - vec2(0.38, -0.05)) * 1.8);
    color += mix(vec3(0.12, 0.025, 0.22), uAccent * 0.38, field) * clouds * uIntensity;
    color += vec3(0.32, 0.055, 0.24) * core * 0.3 * uIntensity;
    glow = clouds;
  } else {
    float horizon = exp(-abs(p.y + 0.17 + (field - 0.5) * 0.18) * 9.0);
    float sun = 1.0 - smoothstep(0.29, 0.31, length(p - vec2(0.35, -0.18)));
    color += uAccent * horizon * 0.25 * uIntensity;
    color += vec3(0.55, 0.16, 0.24) * sun * 0.22;
    vec2 gridUv = vec2(p.x / max(0.08, p.y + 0.62), 1.0 / max(0.08, p.y + 0.62) + t);
    float grid = pow(1.0 - min(abs(fract(gridUv.x * 3.0) - 0.5), abs(fract(gridUv.y * 2.0) - 0.5)) * 2.0, 26.0);
    color += uAccent * grid * (1.0 - smoothstep(-0.75, 0.2, p.y)) * 0.08;
    glow = horizon;
  }

  vec2 starCell = floor((uv + vec2(t * 0.003, 0.0)) * 155.0);
  float star = step(0.994, hash21(starCell));
  float twinkle = 0.45 + 0.55 * sin(t * 3.0 + hash21(starCell + 2.0) * 6.2831);
  color += vec3(0.5, 0.72, 0.76) * star * twinkle * 0.32 * (1.0 - smoothstep(-0.2, 0.6, uv.y));
  float vignette = 1.0 - smoothstep(0.5, 1.65, length(uv * vec2(0.76, 0.9)));
  color *= 0.55 + 0.45 * vignette;
  color += uAccent * pow(max(0.0, 1.0 - length(uv - pointer * 2.0)), 5.0) * 0.008;
  color = color / (color + vec3(0.82));
  color = pow(color, vec3(0.88));
  fragColor = vec4(color, 1.0);
}`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Unable to create shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(message || 'Shader compilation failed')
  }
  return shader
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255) as [number, number, number]
}

export default function LiveWallpaper() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { preferences } = useOS()
  const [fallback, setFallback] = useState(false)
  const preferencesRef = useRef(preferences)
  preferencesRef.current = preferences

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!gl) {
      setFallback(true)
      window.__R0GU3_GPU__ = 'CSS fallback'
      return
    }
    let frame = 0
    let disposed = false
    let needsRender = true
    let lastFrame = 0
    let preferenceSignature = ''
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      const program = gl.createProgram()
      if (!program) throw new Error('Unable to create GPU program')
      const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
      const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
      gl.attachShader(program, vertex)
      gl.attachShader(program, fragment)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Shader link failed')
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      gl.useProgram(program)
      const uniforms = {
        resolution: gl.getUniformLocation(program, 'uResolution'),
        pointer: gl.getUniformLocation(program, 'uPointer'),
        accent: gl.getUniformLocation(program, 'uAccent'),
        time: gl.getUniformLocation(program, 'uTime'),
        intensity: gl.getUniformLocation(program, 'uIntensity'),
        style: gl.getUniformLocation(program, 'uStyle'),
      }
      const vao = gl.createVertexArray()
      gl.bindVertexArray(vao)
      setFallback(false)
      window.__R0GU3_GPU__ = 'WebGL2'

      const resize = () => {
        const quality = preferencesRef.current.performance
        const cap = quality === 'saver' ? 0.85 : quality === 'ultra' ? 2 : 1.35
        const dpr = Math.min(window.devicePixelRatio || 1, cap)
        const width = Math.max(1, Math.floor(canvas.clientWidth * dpr))
        const height = Math.max(1, Math.floor(canvas.clientHeight * dpr))
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
          gl.viewport(0, 0, width, height)
        }
        needsRender = true
      }
      const onPointer = (event: PointerEvent) => {
        pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2
        pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2
        needsRender = true
      }
      const onContextLost = (event: Event) => {
        event.preventDefault()
        setFallback(true)
        window.__R0GU3_GPU__ = 'CSS fallback'
      }
      const start = performance.now()
      const render = (now: number) => {
        if (disposed) return
        frame = requestAnimationFrame(render)
        if (document.hidden) return
        const current = preferencesRef.current
        const nextSignature = `${current.accent}-${current.intensity}-${current.speed}-${current.wallpaper}-${current.performance}`
        if (nextSignature !== preferenceSignature) { preferenceSignature = nextSignature; needsRender = true }
        const animated = current.motion && !reducedMotion
        const interval = current.performance === 'saver' ? 1000 / 24 : 1000 / 60
        if (!needsRender && !animated) return
        if (now - lastFrame < interval) return
        lastFrame = now
        resize()
        pointer.x += (pointer.tx - pointer.x) * 0.085
        pointer.y += (pointer.ty - pointer.y) * 0.085
        const time = animated ? (now - start) / 1000 * current.speed : 4.2
        gl.useProgram(program)
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height)
        gl.uniform2f(uniforms.pointer, pointer.x, pointer.y)
        gl.uniform3fv(uniforms.accent, hexToRgb(current.accent))
        gl.uniform1f(uniforms.time, time)
        gl.uniform1f(uniforms.intensity, current.intensity)
        gl.uniform1i(uniforms.style, current.wallpaper === 'aurora' ? 0 : current.wallpaper === 'nebula' ? 1 : 2)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        needsRender = false
      }
      resize()
      window.addEventListener('resize', resize)
      window.addEventListener('pointermove', onPointer, { passive: true })
      canvas.addEventListener('webglcontextlost', onContextLost)
      frame = requestAnimationFrame(render)
      return () => {
        disposed = true
        cancelAnimationFrame(frame)
        window.removeEventListener('resize', resize)
        window.removeEventListener('pointermove', onPointer)
        canvas.removeEventListener('webglcontextlost', onContextLost)
        gl.deleteVertexArray(vao)
        gl.deleteProgram(program)
      }
    } catch (error) {
      console.warn('R0GU3 live wallpaper switched to its lightweight fallback.', error)
      setFallback(true)
      window.__R0GU3_GPU__ = 'CSS fallback'
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className={`wallpaper wallpaper--${preferences.wallpaper}`} aria-hidden="true">
      <canvas ref={canvasRef} className={`wallpaper__canvas ${fallback ? 'is-hidden' : ''}`} />
      <div className="wallpaper__fallback" style={{ opacity: fallback ? 1 : 0 }}>
        <span className="fallback-orb fallback-orb--one" />
        <span className="fallback-orb fallback-orb--two" />
        <span className="fallback-orb fallback-orb--three" />
      </div>
      <div className="wallpaper__grain" />
      <div className="wallpaper__shade" />
    </div>
  )
}
