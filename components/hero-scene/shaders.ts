/** GLSL for the Nervix planet: lime-to-deep-green bands that drift, a gold terminator and a fresnel rim. */
export const PLANET_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vView;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`

export const PLANET_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uLime;
uniform vec3 uGold;
uniform vec3 uDeep;
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vView;

float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i), n100 = hash(i + vec3(1,0,0)), n010 = hash(i + vec3(0,1,0)), n110 = hash(i + vec3(1,1,0));
  float n001 = hash(i + vec3(0,0,1)), n101 = hash(i + vec3(1,0,1)), n011 = hash(i + vec3(0,1,1)), n111 = hash(i + vec3(1,1,1));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}
float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

void main() {
  vec3 p = vPos * 2.2 + vec3(0.0, uTime * 0.05, 0.0);
  float bands = sin(vPos.y * 5.5 + fbm(p) * 3.2 + uTime * 0.12) * 0.5 + 0.5;
  float land = smoothstep(0.45, 0.95, bands * 0.6 + fbm(p * 2.4) * 0.55);
  vec3 base = mix(uDeep * 0.7, uLime * 0.85, land);
  vec3 light = normalize(vec3(-0.6, 0.55, 0.7));
  float diffuse = clamp(dot(vNormal, light), 0.0, 1.0);
  float terminator = smoothstep(0.0, 0.25, diffuse) - smoothstep(0.25, 0.6, diffuse);
  vec3 color = base * (0.06 + pow(diffuse, 1.4) * 1.1) + uGold * terminator * 0.28;
  float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
  color += mix(uLime, uGold, 0.35) * rim * 0.55;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`

export const ATMOSPHERE_FRAGMENT = /* glsl */ `
uniform vec3 uLime;
uniform vec3 uGold;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  // Front faces of a slightly larger shell: clear in the middle, a soft rim at the silhouette.
  float rim = pow(1.0 - clamp(dot(vNormal, vView), 0.0, 1.0), 4.0);
  gl_FragColor = vec4(mix(uLime, uGold, 0.25) * rim * 0.9, rim);
  #include <colorspace_fragment>
}
`
