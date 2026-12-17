import { ShaderMaterial, type Texture } from 'three'

// Trace the reflected eye vector into the same alpine sky as the house.
// The slope field is sampled in metres, so ripples stay anchored to the pool.
export function water(sky: Texture) {
  return new ShaderMaterial({
    uniforms: { sunset: { value: sky }, time: { value: 0 } },
    vertexShader: `
      varying vec3 surface;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.);
        surface=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      #include <common>
      varying vec3 surface;
      uniform sampler2D sunset;
      uniform float time;
      float hash(vec2 p) {
        vec3 v=fract(vec3(p.xyx)*.1031);
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float field(vec2 p){
        vec2 cell=floor(p);
        vec2 q=fract(p);
        q=q*q*(3.-2.*q);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),q.x),
                   mix(hash(cell+vec2(0,1)),hash(cell+vec2(1)),q.x),q.y);
      }
      void main(){
        vec3 incident=normalize(surface-cameraPosition);
        vec2 uv=surface.xz*vec2(3.,10.);
        vec2 drift=vec2(.33,.54)*time;
        vec2 slope=vec2(field(uv-drift),field(uv+drift+13.))-.5;
        slope+=.51*(vec2(field(uv*2.8+drift),field(uv*3.3-drift))-.5);
        // Broader swells break up the short capillary ripples at grazing angles.
        slope+=.32*(vec2(field(uv*.28+drift*.57),field(uv*.19-drift*.33))-.5);
        vec3 n=normalize(vec3(slope.x*.105,1.,slope.y*.091));
        vec3 r=reflect(incident,n);
        float fresnel=pow(1.-max(0.,dot(-incident,n)),3.3);
        vec3 sky=texture2D(sunset,equirectUv(r),-1.).rgb;
        vec3 tile=mix(vec3(.009,.099,.111),vec3(.019,.175,.183),.5+slope.y);
        gl_FragColor=vec4(mix(tile,sky*1.16,.18+.77*fresnel),1.);
        // A tight sun lobe reflects the same directional key as the architecture.
        vec3 key=normalize(vec3(-16.,5.5,9.));
        float sparkle=pow(max(0.,dot(r,key)),640.);
        gl_FragColor.rgb+=vec3(1.,.71,.39)*sparkle*fresnel*2.4;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}
