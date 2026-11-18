/**
 * Minimal WebGL2 equirectangular panorama renderer.
 * Draws a full-screen triangle and ray-casts each pixel into the panorama, with a
 * GPU crossfade between two scenes. Ported from the previous showroom viewer.
 */

const DEG = Math.PI / 180
const MAX_PIXEL_RATIO = 2

const VERTEX_SHADER = `#version 300 es
out vec2 vNdc;
void main() {
  // Full-screen triangle from the vertex id: (-1,-1), (3,-1), (-1,3).
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  vNdc = p;
  gl_Position = vec4(p, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vNdc;
out vec4 outColor;

uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform float uCoverage0;
uniform float uCoverage1;
uniform float uYawOffset0;
uniform float uYawOffset1;
uniform float uMix;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalfFov;
uniform float uAspect;

const float PI = 3.14159265358979;
const vec3 INK = vec3(13.0, 18.0, 34.0) / 255.0;

vec3 samplePanorama(sampler2D tex, vec3 ray, float yawOffset, float coverage) {
  float lon = atan(ray.x, ray.z) + yawOffset;
  float lat = asin(clamp(ray.y, -1.0, 1.0));
  float u = lon / (2.0 * PI) + 0.5;
  float v = 0.5 - lat / coverage;

  // Seam fix: at the longitude wrap u jumps by 1 and the derivatives explode, which
  // picks the smallest mip and draws a visible line. Take the u derivatives from a
  // copy whose wrap sits on the opposite side and keep the smaller of the two.
  float uAlt = fract(u + 0.5) - 0.5;
  float dux = dFdx(u);
  float duy = dFdy(u);
  float duxAlt = dFdx(uAlt);
  float duyAlt = dFdy(uAlt);
  vec2 ddx = vec2(abs(dux) < abs(duxAlt) ? dux : duxAlt, dFdx(v));
  vec2 ddy = vec2(abs(duy) < abs(duyAlt) ? duy : duyAlt, dFdy(v));

  vec3 color = textureGrad(tex, vec2(u, v), ddx, ddy).rgb;

  // Partial vertical coverage: soft fade to ink beyond the image's top / bottom edge.
  float outside = max(-v, v - 1.0);
  float fade = smoothstep(-0.015, 0.06, outside);
  return mix(color, INK, fade);
}

void main() {
  float cp = cos(uPitch);
  float sp = sin(uPitch);
  float cy = cos(uYaw);
  float sy = sin(uYaw);
  vec3 forward = vec3(sy * cp, sp, cy * cp);
  vec3 right = vec3(cy, 0.0, -sy);
  vec3 up = vec3(-sy * sp, cp, -cy * sp);
  vec3 ray = normalize(
    forward + right * (vNdc.x * uAspect * uTanHalfFov) + up * (vNdc.y * uTanHalfFov)
  );

  vec3 c0 = samplePanorama(uTex0, ray, uYawOffset0, uCoverage0);
  vec3 c1 = samplePanorama(uTex1, ray, uYawOffset1, uCoverage1);
  outColor = vec4(mix(c0, c1, uMix), 1.0);
}
`

const UNIFORMS = [
  'uTex0',
  'uTex1',
  'uCoverage0',
  'uCoverage1',
  'uYawOffset0',
  'uYawOffset1',
  'uMix',
  'uYaw',
  'uPitch',
  'uTanHalfFov',
  'uAspect',
] as const

type UniformName = (typeof UNIFORMS)[number]

export type PanoramaView = { yawDeg: number; pitchDeg: number; fovDeg: number }

type SceneTexture = { texture: WebGLTexture; coverage: number; yawOffset: number }

/** Frame listener: returns true while it still needs more frames (e.g. inertia). */
type FrameListener = (deltaMs: number) => boolean

const smoothstep = (t: number) => t * t * (3 - 2 * t)

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Shader compile failed: ${log ?? 'unknown error'}`)
  }
  return shader
}

function createProgram(gl: WebGL2RenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    throw new Error(`Program link failed: ${log ?? 'unknown error'}`)
  }
  return program
}

/** Downscales images larger than the GPU texture limit. */
function fitToTextureSize(image: HTMLImageElement, maxSize: number): TexImageSource {
  const { naturalWidth: width, naturalHeight: height } = image
  if (width <= maxSize && height <= maxSize) return image
  const scale = maxSize / Math.max(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(width * scale)
  canvas.height = Math.floor(height * scale)
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

export class PanoramaRenderer {
  /** Returns null when WebGL2 is unavailable. */
  static create(canvas: HTMLCanvasElement): PanoramaRenderer | null {
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    })
    if (!gl) return null
    try {
      return new PanoramaRenderer(canvas, gl)
    } catch (error) {
      console.error(error)
      return null
    }
  }

  private readonly program: WebGLProgram
  private readonly vao: WebGLVertexArrayObject
  private readonly uniforms: Record<UniformName, WebGLUniformLocation | null>
  private readonly maxTextureSize: number
  private readonly resizeObserver: ResizeObserver
  private readonly frameListeners = new Set<FrameListener>()
  private readonly afterFrameListeners = new Set<() => void>()

  private view: PanoramaView = { yawDeg: 0, pitchDeg: 0, fovDeg: 75 }
  private cssWidth = 1
  private cssHeight = 1
  private current: SceneTexture | null = null
  private incoming: SceneTexture | null = null
  private transition: { start: number; durationMs: number } | null = null
  private mix = 0
  private frameId = 0
  private lastFrameTime = 0
  private disposed = false

  private readonly canvas: HTMLCanvasElement
  private readonly gl: WebGL2RenderingContext

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas
    this.gl = gl
    this.program = createProgram(gl)
    this.vao = gl.createVertexArray()
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
    this.uniforms = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(this.program, name)]),
    ) as Record<UniformName, WebGLUniformLocation | null>

    gl.useProgram(this.program)
    gl.uniform1i(this.uniforms.uTex0, 0)
    gl.uniform1i(this.uniforms.uTex1, 1)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas)
    this.resize()
  }

  getView(): PanoramaView {
    return { ...this.view }
  }

  setView(view: Partial<PanoramaView>) {
    this.view = { ...this.view, ...view }
    this.requestFrame()
  }

  getSize() {
    return { width: this.cssWidth, height: this.cssHeight }
  }

  /**
   * Shows a panorama. With `transitionMs`, crossfades from the current one; the
   * outgoing scene keeps its on-screen orientation (`previousYawDeg`) during the fade.
   */
  setScene(
    image: HTMLImageElement,
    verticalCoverageDeg: number,
    options: { transitionMs?: number; previousYawDeg?: number } = {},
  ) {
    if (this.disposed) return
    const next: SceneTexture = {
      texture: this.createTexture(image),
      coverage: verticalCoverageDeg * DEG,
      yawOffset: 0,
    }
    const transitionMs = options.transitionMs ?? 0
    if (this.transition) this.finishTransition()

    if (!this.current || transitionMs <= 0) {
      if (this.current) this.gl.deleteTexture(this.current.texture)
      this.current = next
      this.mix = 0
    } else {
      const previousYaw = options.previousYawDeg ?? this.view.yawDeg
      this.current.yawOffset = (previousYaw - this.view.yawDeg) * DEG
      this.incoming = next
      this.mix = 0
      this.transition = { start: performance.now(), durationMs: transitionMs }
    }
    this.requestFrame()
  }

  /** Projects a direction (yaw/pitch in degrees) to CSS pixels on the canvas. */
  project(yawDeg: number, pitchDeg: number) {
    const { yawDeg: viewYaw, pitchDeg: viewPitch, fovDeg } = this.view
    const yaw = viewYaw * DEG
    const pitch = viewPitch * DEG
    const pointYaw = yawDeg * DEG
    const pointPitch = pitchDeg * DEG

    const x = Math.sin(pointYaw) * Math.cos(pointPitch)
    const y = Math.sin(pointPitch)
    const z = Math.cos(pointYaw) * Math.cos(pointPitch)
    const cosPitch = Math.cos(pitch)
    const sinPitch = Math.sin(pitch)
    const cosYaw = Math.cos(yaw)
    const sinYaw = Math.sin(yaw)

    const camX = x * cosYaw - z * sinYaw
    const camY = -x * sinYaw * sinPitch + y * cosPitch - z * cosYaw * sinPitch
    const camZ = x * sinYaw * cosPitch + y * sinPitch + z * cosYaw * cosPitch

    const tanHalfFov = Math.tan((fovDeg * DEG) / 2)
    const aspect = this.cssWidth / this.cssHeight
    if (camZ <= 0.01) return { x: 0, y: 0, visible: false }

    const ndcX = camX / (camZ * aspect * tanHalfFov)
    const ndcY = camY / (camZ * tanHalfFov)
    const px = ((ndcX + 1) / 2) * this.cssWidth
    const py = ((1 - ndcY) / 2) * this.cssHeight
    const margin = 60
    return {
      x: px,
      y: py,
      visible: px > -margin && px < this.cssWidth + margin && py > -margin && py < this.cssHeight + margin,
    }
  }

  addFrameListener(listener: FrameListener) {
    this.frameListeners.add(listener)
    this.requestFrame()
    return () => {
      this.frameListeners.delete(listener)
    }
  }

  addAfterFrameListener(listener: () => void) {
    this.afterFrameListeners.add(listener)
    return () => {
      this.afterFrameListeners.delete(listener)
    }
  }

  requestFrame() {
    if (this.disposed || this.frameId !== 0) return
    this.frameId = requestAnimationFrame(this.tick)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.frameId)
    this.frameId = 0
    this.resizeObserver.disconnect()
    this.frameListeners.clear()
    this.afterFrameListeners.clear()
    const { gl } = this
    if (this.current) gl.deleteTexture(this.current.texture)
    if (this.incoming) gl.deleteTexture(this.incoming.texture)
    this.current = null
    this.incoming = null
    gl.deleteVertexArray(this.vao)
    gl.deleteProgram(this.program)
  }

  private tick = (time: number) => {
    if (this.disposed) return
    // Mark a frame in progress so requestFrame() calls during listeners are ignored.
    this.frameId = -1
    const delta = this.lastFrameTime ? Math.min(time - this.lastFrameTime, 100) : 16
    this.lastFrameTime = time

    let needsMore = false
    for (const listener of this.frameListeners) {
      if (listener(delta)) needsMore = true
    }
    if (this.transition) {
      const t = Math.min(1, (time - this.transition.start) / this.transition.durationMs)
      this.mix = smoothstep(t)
      if (t >= 1) this.finishTransition()
      else needsMore = true
    }

    this.draw()
    for (const listener of this.afterFrameListeners) listener()

    this.frameId = 0
    if (needsMore) this.requestFrame()
    else this.lastFrameTime = 0
  }

  private finishTransition() {
    if (this.incoming) {
      if (this.current) this.gl.deleteTexture(this.current.texture)
      this.current = this.incoming
      this.incoming = null
    }
    this.transition = null
    this.mix = 0
  }

  private resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    const rect = this.canvas.getBoundingClientRect()
    this.cssWidth = Math.max(1, rect.width)
    this.cssHeight = Math.max(1, rect.height)
    const width = Math.max(1, Math.round(this.cssWidth * pixelRatio))
    const height = Math.max(1, Math.round(this.cssHeight * pixelRatio))
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    this.requestFrame()
  }

  private createTexture(image: HTMLImageElement) {
    const { gl } = this
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      fitToTextureSize(image, this.maxTextureSize),
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    return texture
  }

  private draw() {
    const { gl, uniforms, current } = this
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    if (!current) {
      gl.clearColor(13 / 255, 18 / 255, 34 / 255, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      return
    }
    const target = this.incoming ?? current
    gl.useProgram(this.program)
    gl.bindVertexArray(this.vao)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, current.texture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, target.texture)
    gl.uniform1f(uniforms.uCoverage0, current.coverage)
    gl.uniform1f(uniforms.uCoverage1, target.coverage)
    gl.uniform1f(uniforms.uYawOffset0, this.incoming ? current.yawOffset : 0)
    gl.uniform1f(uniforms.uYawOffset1, 0)
    gl.uniform1f(uniforms.uMix, this.incoming ? this.mix : 0)
    gl.uniform1f(uniforms.uYaw, this.view.yawDeg * DEG)
    gl.uniform1f(uniforms.uPitch, this.view.pitchDeg * DEG)
    gl.uniform1f(uniforms.uTanHalfFov, Math.tan((this.view.fovDeg * DEG) / 2))
    gl.uniform1f(uniforms.uAspect, this.cssWidth / this.cssHeight)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

const panoramaCache = new Map<string, Promise<HTMLImageElement>>()

/** Loads and decodes a panorama once; later calls reuse the same promise. */
export function loadPanorama(src: string): Promise<HTMLImageElement> {
  const cached = panoramaCache.get(src)
  if (cached) return cached
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      image
        .decode()
        .catch(() => undefined)
        .then(() => resolve(image))
    }
    image.onerror = () => reject(new Error(`Could not load panorama: ${src}`))
    image.src = src
  })
  promise.catch(() => panoramaCache.delete(src))
  panoramaCache.set(src, promise)
  return promise
}
