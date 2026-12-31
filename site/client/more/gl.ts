/** The little of WebGL that a picture on one triangle needs. */

const corner = `#version 300 es
out vec2 uv;
void main() { uv = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); gl_Position = vec4(uv * 2. - 1., 0, 1); }`

export const noise = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) { float n = 0., a = .5; for (int i = 0; i < 5; i++) { n += a * noise(p); p = mat2(.8, .6, -.6, .8) * p * 2.03 + 7.1; a *= .5; } return n; }
`

/** Sends a uniform: numbers, or a texture at a place. */
export type Send = (name: string, ...values: (number | [WebGLTexture, number])[]) => void

/** Compiles a fragment shader. Call it to use it: it returns what sends its uniforms. */
export function program(gl: WebGL2RenderingContext, code: string) {
  const made = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, corner], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\nin vec2 uv;\nout vec4 color;\n' + code]] as const) {
    const part = gl.createShader(type)!
    gl.shaderSource(part, text)
    gl.compileShader(part)
    gl.attachShader(made, part)
  }
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(made) || gl.getShaderInfoLog(gl.getAttachedShaders(made)![1]!) || 'WebGL')
  const places: Record<string, WebGLUniformLocation | null> = {}
  const send: Send = (name, ...values) => {
    const at = (places[name] ??= gl.getUniformLocation(made, name))
    const [first] = values
    if (!Array.isArray(first)) return gl[`uniform${values.length as 1}fv`](at, values as number[])
    gl.activeTexture(gl.TEXTURE0 + first[1])
    gl.bindTexture(gl.TEXTURE_2D, first[0])
    gl.uniform1i(at, first[1])
  }
  return () => {
    gl.useProgram(made)
    return send
  }
}

export const triangle = (gl: WebGL2RenderingContext) => gl.drawArrays(gl.TRIANGLES, 0, 3)
export const lose = (gl: WebGL2RenderingContext) => gl.getExtension('WEBGL_lose_context')?.loseContext()
