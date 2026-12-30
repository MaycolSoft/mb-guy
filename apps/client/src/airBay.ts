import * as T from "three";
import { islands, elevation } from "shared/air";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function relief() {
  return mergeGeometries(
    islands.map((i) => {
      const g = new T.PlaneGeometry(i.radius * 2.7, i.radius * 2.7, 54, 54)
        .rotateX(-Math.PI / 2)
        .translate(i.x, 0, i.z);
      const p = g.attributes.position,
        c = new Float32Array(p.count * 3);
      for (let j = 0; j < p.count; j++) {
        const y = elevation(i, p.getX(j), p.getZ(j));
        p.setY(j, y);
        new T.Color(
          y < -4
            ? 0x13bcbd
            : y < 4
              ? 0xffdd91
              : y < 12
                ? 0xb9da69
                : y < 45
                  ? 0x54ba72
                  : y < 95
                    ? 0x208974
                    : y < 165
                      ? 0x547584
                      : y < 215
                        ? 0x8992ad
                        : 0xfffaff,
        )
          .multiplyScalar(0.94 + 0.06 * Math.sin(j * 21))
          .toArray(c, j * 3);
      }
      g.computeVertexNormals();
      g.setAttribute("color", new T.BufferAttribute(c, 3));
      return g;
    }),
  );
}
const noise = `
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float field(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;
export function sea() {
  return new T.Mesh(
    new T.PlaneGeometry(15000, 15000, 240, 240).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `uniform float time;varying vec3 v;
 void main(){v=position;v.y+=sin(v.x*.032+time)*.75+cos(v.z*.026+time)*.55;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
      fragmentShader:
        noise +
        `
 uniform float time;varying vec3 v;
 void main(){vec3 eye=cameraPosition-v;float dist=length(eye);vec3 d=normalize(eye);
 vec2 p=v.xz*vec2(.037,.14);float w=field(p+time*.56)+.46*field(p*2.2-time*.43);
 vec3 n=normalize(vec3(.15*(w-.73),1.,.23*(field(p.yx-time*.3)-.5)));
 vec3 r=reflect(-d,n);float sun=max(0.,dot(r,normalize(vec3(-.6,.32,-1.))));
 vec3 c=mix(vec3(.01,.34,.66),vec3(.04,.78,.81),field(v.xz*.002)+.15*(w-.7));
 c=mix(c,vec3(.67,.91,1.),pow(1.-max(d.y,0.),3.));
 c+=vec3(1.,.88,.63)*(.32*pow(sun,32.)+pow(sun,450.));
 c+=smoothstep(1.13,1.33,w)*.52*(1.-smoothstep(550.,1800.,dist));
 gl_FragColor=vec4(mix(c,vec3(.68,.91,1.),smoothstep(1000.,4900.,dist)),1.);}`,
    }),
  );
}
export const atmosphere =
  noise +
  `
varying vec3 ray;uniform float time;
void main(){
 vec3 d=normalize(ray);float a=max(0.,dot(d,normalize(vec3(-.6,.32,-1.))));
 vec3 c=mix(vec3(.68,.91,1.),vec3(.09,.38,.95),smoothstep(-.04,.61,d.y));
 c+=vec3(1.,.77,.42)*(pow(a,28.)*.54+smoothstep(.995,.996,a));
 if(d.y>.015){
 // Integrate cloud opacity from the base to the sunlit crown.
 float trans=1.;vec3 sum=vec3(0.);
 for(int j=0;j<6;j++){
 float t=float(j)*.2;
 vec2 p=(cameraPosition.xz+vec2(time*7.,0.)+d.xz*(1390.+t*330.-cameraPosition.y)/d.y)*.00145;
 float density=field(p)+.42*field(p*2.6+t*.33)+.18*field(p*6.-t);
 float alpha=.68*smoothstep(.78,.99,density-.27*pow(abs(t*2.-1.),2.));
 vec3 cloud=mix(vec3(.67,.79,.97),vec3(1.,.99,.94),min(1.,t*1.6+alpha*.38));
 sum+=cloud*alpha*trans;trans*=1.-alpha;
 }
 c=mix(c,sum+c*trans,smoothstep(.015,.19,d.y));
 }
 gl_FragColor=vec4(c,1.);}
`;
