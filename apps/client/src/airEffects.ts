import * as T from "three";
import type { Point } from "shared/air";
export function effects() {
  const capacity = 1600,
    geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(capacity * 3), 3);
  const tint = new T.BufferAttribute(new Float32Array(capacity * 4), 4);
  const sizes = new T.BufferAttribute(new Float32Array(capacity), 1);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("tint", tint);
  geometry.setAttribute("size", sizes);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { height: { value: 1 } },
    vertexShader: `uniform float height;attribute vec4 tint;attribute float size;varying vec4 ink;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);ink=tint;
 gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*height*projectionMatrix[1][1]/max(1.,-p.z),1.,150.);
 ink.a*=smoothstep(5.,22.,-p.z);}`,
    fragmentShader: `varying vec4 ink;
 void main(){vec2 uv=gl_PointCoord*2.-1.;float r=length(uv);
 float falloff=1.-smoothstep(.06,1.,r);
 gl_FragColor=vec4(ink.rgb,ink.a*falloff*falloff);}`,
  });
  const points = new T.Points(geometry, material),
    // Son pocos colores: se convierten una vez, no en cada partícula.
    colors = new Map<number, T.Color>();
  points.frustumCulled = false;
  let count = 0;
  return {
    points,
    begin(height: number) {
      count = 0;
      material.uniforms.height.value = height;
    },
    dot(p: Point, r: number, c: number, alpha = 1) {
      if (count >= capacity) return;
      positions.setXYZ(count, p.x, p.y, p.z);
      let color = colors.get(c);
      if (!color) colors.set(c, (color = new T.Color(c).convertLinearToSRGB()));
      tint.setXYZW(count, color.r, color.g, color.b, alpha);
      sizes.setX(count++, r * 2.4);
    },
    end() {
      geometry.setDrawRange(0, count);
      // Solo se sube a la GPU lo que se usa.
      for (const a of [positions, tint, sizes]) {
        a.clearUpdateRanges();
        if (!count) continue;
        a.addUpdateRange(0, count * a.itemSize);
        a.needsUpdate = true;
      }
    },
  };
}
