import { relief, sea, atmosphere } from "./airBay.js";
import { effects } from "./airEffects.js";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  islands,
  towers,
  elevation,
  forward,
  tricks,
  paints,
  type Frame,
  type Point,
} from "shared/air";
import { surfaces } from "./airSurfaces.js";
import { airPickups, pickupDots, pickupMarkers } from "./airPickups.js";
import { airSound, missileWarning } from "./sound.js";
const V = T.Vector3;
// Bake static pieces into one draw per model.
function kit() {
  const parts: T.BufferGeometry[] = [];
  function add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const b = g.index ? g.toNonIndexed() : g;
    b.deleteAttribute("uv");
    b.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const color = new T.Color(c),
      colors = new Float32Array(b.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    b.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(b);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z, 0, angle);
  }
  function ball(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z);
  }
  return { add, box, ball, bake: () => mergeGeometries(parts) };
}
function model(j: number, paint?: number) {
  const { add, box, ball, bake } = kit(),
    white = 0xf2faff,
    dark = 0x182650,
    trim = j ? 0x00f6df : 0xff5028,
    body = paint ?? (j ? 0x455699 : white);
  ball(body, 0, 0, 0, j ? 1.85 : 1.28, 1.03, 7.6);
  ball(dark, 0, 0.78, -2.55, 0.91, 0.95, 2.43);
  ball(0x13bef9, 0, 0.91, -2.6, 0.82, 0.91, 2.21);
  ball(white, -0.28, 1.68, -3, 0.14, 0.12, 1);
  ball(dark, 0, 0, -6.74, 0.58, 0.49, 1.48);
  for (const s of [-1, 1]) {
    const shape = new T.Shape();
    shape.moveTo(0, -4);
    shape.lineTo(s * (j ? 6.4 : 7.6), 1.6);
    shape.lineTo(s * (j ? 6 : 7.5), j ? 2.1 : 3.2);
    shape.lineTo(0, 3.9);
    add(
      new T.ExtrudeGeometry(shape, {
        depth: 0.26,
        bevelThickness: 0.08,
        bevelSize: 0.09,
        bevelSegments: 1,
      }),
      body,
      0,
      0.22,
      0,
      Math.PI / 2,
    );
    box(trim, s * 4, 0.31, 0.02, 0.62, 0.09, 4.35, s * 0.91);
    box(dark, s * 2.5, -0.41, 1, 1.3, 0.87, 5.8);
    box(trim, s * 2.5, -0.4, -1.94, 1.36, 0.94, 0.22);
    ball(white, s * 4.8, -0.31, 1, 0.23, 0.24, 2.3);
    box(body, s * 2, 0, 5.12, 4.2, 0.28, 1.9, -s * 0.34);
    add(
      new T.BoxGeometry(0.26, 3.1, 2.04),
      body,
      s * 1.85,
      1.25,
      4.83,
      0.45,
      0,
      -s * (j ? 0.55 : 0.22),
    );
    add(
      new T.BoxGeometry(0.32, 0.53, 2.14),
      trim,
      s * (j ? 2.54 : 2.12),
      2.38,
      5.41,
      0.45,
      0,
      -s * (j ? 0.55 : 0.22),
    );
    if (!j || s === 1) {
      const x = j ? 0 : s * 0.96,
        r = j ? 1.04 : 0.74;
      add(
        new T.CylinderGeometry(r, r * 1.14, 6, 16),
        body,
        x,
        0,
        2.95,
        Math.PI / 2,
      );
      for (const [z, c, k] of [
        [6, dark, 1],
        [6.42, trim, 0.83],
        [6.53, white, 0.53],
      ])
        add(
          new T.CylinderGeometry(r * k, r * k, 0.65, 16),
          c,
          x,
          0,
          z,
          Math.PI / 2,
        );
    }
  }
  return bake();
}
function scenery() {
  const { add, box, ball, bake } = kit();
  for (const { x, z, y } of towers) {
    const w = 13 + Math.abs(x % 5);
    box(y > 48 ? 0x214583 : 0x4088ae, x, (y + 10) / 2, z, w, y - 10, 16);
    for (let k = 17; k < y; k += 7) box(0xe8f3ed, x, k, z, w + 1, 3, 17);
    box([0xffdda2, 0xff805f, 0x9de6ea][y % 3], x, y, z, w + 1, 2, 17);
    box(0x445d83, x + 2, y + 2, z, 6, 3, 8);
  }
  for (const i of islands) {
    if (i.h === 94) {
      for (let k = -2; k <= 2; k++) {
        const length = i.radius > 190 ? 154 : 112;
        box(0x557082, i.x + 26 * k + 13, 15.2, i.z, 6, 0.3, length);
        box(0x557082, i.x, 15.2, i.z + 26 * k + 13, length, 0.3, 6);
      }
    }
    for (let n = 0; n < 56; n++) {
      const x = i.x + Math.sin(n * 74 + i.z) * i.radius,
        z = i.z + Math.cos(n * 31 + i.x) * i.radius,
        y = elevation(i, x, z);
      if (
        y < 7 ||
        y > 68 ||
        (i.h === 94 && Math.max(Math.abs(x - i.x), Math.abs(z - i.z)) < 96)
      )
        continue;
      const r = 4 + (n % 6);
      add(
        new T.SphereGeometry(1, 6, 4).scale(r, r * 1.6, r),
        [0x107862, 0x409e50, 0x94c745][n % 3],
        x,
        y + r * 0.55,
        z,
      );
    }
  }
  box(0x243968, 0, 1, 0, 85, 25, 300);
  box(0x526995, 0, 16, 0, 104, 7, 326);
  box(0xffbd31, -31, 20, 0, 3, 1, 323);
  box(0xeefaff, 34, 30, 30, 19, 32, 57);
  box(0x20305b, 34, 48, 30, 25, 7, 62);
  for (let i = -7; i <= 7; i++) box(0xffffff, -7, 20, i * 21, 3, 1, 11);
  return bake();
}
export type Flight = {
  frame?: Frame;
  received?: number;
  id: number;
  jet: number;
  paint?: number;
  angle: number;
  look?: number;
  tilt?: number;
};
export function scene(canvas: HTMLCanvasElement, state: Flight) {
  const hud = canvas.parentElement!.querySelector<HTMLCanvasElement>(".radar")!;
  const ctx = hud.getContext("2d")!;
  const mobile = matchMedia("(pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !mobile });
  const maxRatio = Math.min(devicePixelRatio, mobile ? 1.25 : 1.5);
  let ratio = maxRatio,
    windowStart = performance.now(),
    frames = 0;
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(61, 1, 0.3, 9000);
  world.background = new T.Color(0x69ceff);
  world.fog = new T.FogExp2(0xace8ff, 0.00034);
  const sky = new T.Mesh(
    new T.SphereGeometry(6200, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        "varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      uniforms: { time: { value: 0 } },
      fragmentShader: atmosphere,
    }),
  );
  // El cielo va tras lo opaco: las nubes no se calculan donde no se ven.
  sky.renderOrder = 1;
  world.add(sky);
  const sun = new T.DirectionalLight(0xffefd6, 2.2);
  sun.position.set(4, 8, 3);
  world.add(sun, new T.HemisphereLight(0xffffff, 0x8398ff, 1.85));
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
  });
  const ocean = sea(),
    coast = relief();
  const land = scenery();
  // Una geometría por avión y pintura, creada al verse y compartida.
  const models = new Map<number, T.BufferGeometry>();
  function hull(jet: number, paint = 0) {
    const key = paint * 2 + jet;
    let g = models.get(key);
    if (!g) models.set(key, (g = model(jet, paints[paint]?.color)));
    return g;
  }
  const terrainMat = new T.MeshLambertMaterial({ vertexColors: true });
  // La costa va primero para no sombrear el mar que tapa.
  const solid = [coast, land].map((g) => new T.Mesh(g, terrainMat));
  for (const m of solid) m.renderOrder = -1;
  world.add(ocean, ...solid);
  const velocity = new V(),
    goal = new V(),
    rotation = new T.Quaternion(),
    angles = new T.Euler();
  const chase = new T.Quaternion(),
    shotPositions = new Map<number, T.Vector3>();
  const shotIds = new Set<number>();
  let maxShot = 0,
    previousAge = 0;
  const planes = Array.from({ length: 32 }, () => {
    const m = new T.Mesh(hull(0), mat);
    m.onBeforeRender = () => {
      if (
        m.renderOrder === 2 &&
        cam.position.y < 420 &&
        islands.some(
          (i) =>
            Math.abs(i.x - cam.position.x) < i.radius * 1.4 &&
            Math.abs(i.z - cam.position.z) < i.radius * 1.4 &&
            cam.position.y < elevation(i, cam.position.x, cam.position.z) + 35,
        )
      )
        renderer.clearDepth();
    };
    world.add(m);
    return m;
  });
  // Alerones, flaps y timones: un lote propio y otro para los demás.
  const own = surfaces(1),
    others = surfaces(31);
  own.mesh.renderOrder = 3;
  world.add(own.mesh, others.mesh);
  const powers = airPickups();
  world.add(powers.group);
  const fx = effects(),
    { points: particles, dot } = fx;
  world.add(particles);
  let sparks: {
      pos: T.Vector3;
      v: T.Vector3;
      t: number;
      flare?: boolean;
      smoke: boolean;
    }[] = [],
    last: Frame | undefined,
    shake = 0,
    raf = 0,
    prev = performance.now();
  // Vectores reutilizados para no crear basura en cada fotograma.
  const tip = new V(),
    nozzle = new V(),
    axis = new V(),
    dir = new V(),
    reticle = new V();
  let orbit = 0,
    nextAlarm = 0;
  const view = new T.Quaternion(),
    up = new V(0, 1, 0);
  const clock = (now: number) => {
    const dt = Math.min(0.08, (now - prev) / 1000);
    // Tras una pausa no se cuenta como lentitud.
    if (now - prev > 500) {
      frames = 0;
      windowStart = now;
    }
    prev = now;
    frames++;
    if (now - windowStart > 1800) {
      const fps = (frames * 1000) / (now - windowStart);
      if (state.frame && !document.hidden) {
        if (fps < 44) ratio = Math.max(0.75, ratio - 0.15);
        else if (fps > 57) ratio = Math.min(maxRatio, ratio + 0.05);
      }
      frames = 0;
      windowStart = now;
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (
      ratio !== renderer.getPixelRatio() ||
      cam.aspect !== w / h ||
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    ) {
      hud.width = w;
      hud.height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    ctx.clearRect(0, 0, w, h);
    fx.begin(canvas.height);
    sky.material.uniforms.time.value = ocean.material.uniforms.time.value =
      now * 0.001;
    const f = state.frame,
      me = f?.players[state.id],
      ease = 1 - Math.exp(-dt * 19);
    planes.forEach((m) => (m.visible = false));
    powers.update(f?.pickups, now);
    own.begin();
    others.begin();
    if (!f || !me) {
      const m = planes[0];
      m.visible = true;
      m.geometry = hull(state.jet, state.paint);
      m.position.set(0, 450 + Math.sin(now * 0.002) * 0.29, 0);
      m.rotation.set(0.08, state.angle, -0.13, "YXZ");
      const narrow = cam.aspect < 1.12;
      cam.position.set(0, 458, -(narrow ? Math.max(19, 15 / cam.aspect) : 17));
      cam.lookAt(narrow ? 0 : -6.5, narrow ? 443 : 450, 0);
    } else {
      const fresh = f !== last;
      // Integrate between snapshots. Cap prediction during network stalls.
      const age = Math.min(
        0.16,
        Math.max(0, (now - (state.received ?? now)) / 1000),
      );
      const step = f.time ? (fresh ? dt : Math.max(0, age - previousAge)) : 0;
      previousAge = age;
      const correction = 1 - Math.exp(-dt * 9);
      const reset = !last || (!last.players[me.id].hp && me.hp > 0);

      for (const p of f.players) {
        const m = planes[p.id];
        m.visible = p.hp > 0;
        // Draw the local aircraft last among opaque meshes when skimming ridges.
        m.renderOrder = p === me ? 2 : 0;
        m.geometry = hull(p.jet, p.paint);
        if (!m.visible) continue;
        velocity.copy(forward(p)).multiplyScalar(p.speed);
        goal.copy(p).addScaledVector(velocity, f.time ? age : 0);
        const snap =
          !last ||
          !last.players[p.id].hp ||
          m.position.distanceToSquared(goal) > 22500;
        if (snap) m.position.copy(goal);
        else m.position.addScaledVector(velocity, step).lerp(goal, correction);
        // Giro completo del tonel, con arranque y frenada suaves.
        let spin = 0;
        if (p.trick === 2) {
          const t = Math.min(1, 1 - Math.max(0, p.trickT - age) / tricks.roll);
          spin = p.rollDir * Math.PI * 2 * t * t * (3 - 2 * t);
        }
        rotation.setFromEuler(
          angles.set(p.pitch, p.yaw, -p.bank * 0.58 - spin, "YXZ"),
        );
        m.quaternion.slerp(rotation, snap ? 1 : ease);
        const pos = m.position;
        const range2 = p === me ? 0 : pos.distanceToSquared(cam.position);
        // De lejos las superficies no se distinguen.
        if (range2 < 160000)
          (p === me ? own : others).add(p, pos, m.quaternion, dt);
        if (range2 > 360000) continue;
        axis.set(0, 0, 1).applyQuaternion(m.quaternion);
        for (const s of [-1, 1]) {
          tip
            .set(s * (p.jet ? 6 : 7), 0, 3)
            .applyQuaternion(m.quaternion)
            .add(pos);
          for (let i = 0; i < 17; i++)
            dot(
              tip.addScaledVector(axis, p.speed * 0.0038),
              0.29 + i * 0.026,
              0xd0ffff,
              (1 - i / 17) * 0.65,
            );
          if (p.jet && s < 0) continue;
          nozzle
            .set(p.jet ? 0 : s * 0.96, 0, 6.9)
            .applyQuaternion(m.quaternion)
            .add(pos);
          for (let i = 0; i < (p.speed > 180 ? 11 : 5); i++)
            dot(
              nozzle.addScaledVector(axis, 0.49),
              (1.02 - i * 0.083) * (0.95 + 0.12 * Math.sin(now * 0.05)),
              i < 2 ? 0xffffff : p.speed > 180 ? 0xff9f37 : 0x20eaff,
              1 - i / 13,
            );
        }
        if (fresh && p.hp < 40)
          sparks.push({
            pos: pos.clone(),
            v: new V(0, 8, 0),
            t: 0.64,
            smoke: true,
          });
      }
      const focus = planes[me.id].position;
      // En el loop la cámara sigue nivelada: gira el avión, no el horizonte.
      const looping = me.trick === 1;
      // Follow a smoothed orientation relative to the plane, avoiding camera
      // distance oscillation as network updates arrive.
      rotation.setFromEuler(
        angles.set(looping ? 0 : me.pitch, me.yaw, -me.bank * 0.028, "YXZ"),
      );
      chase.slerp(rotation, reset ? 1 : 1 - Math.exp(-dt * 10));
      dir.copy(forward(me));
      orbit +=
        ((state.look || state.tilt || 0) - orbit) * (1 - Math.exp(-dt * 12));
      view.copy(chase).multiply(rotation.setFromAxisAngle(up, orbit));
      const turbo = Math.min(1, Math.max(0, (me.speed - 158) / 145));
      const range = Math.max(39, 21 / cam.aspect) + turbo * 6;
      cam.position.set(0, 12, range).applyQuaternion(view).add(focus);
      cam.quaternion.copy(view);
      cam.rotateX(-Math.atan2(12, range + 72));
      cam.fov += (62 + turbo * 10 - cam.fov) * (1 - Math.exp(-dt * 5));
      if (me.incoming && me.hp > 0 && f.time && now > nextAlarm) {
        missileWarning();
        nextAlarm = now + 750;
      }
      cam.updateProjectionMatrix();
      if (fresh) shotIds.clear();
      for (const s of f.shots) {
        if (fresh) shotIds.add(s.id);
        let visual = shotPositions.get(s.id);
        if (!visual) {
          visual = new V().copy(s);
          shotPositions.set(s.id, visual);
        }
        visual.lerp(s, ease);
        dot(visual, s.kind ? 3 : 1.6, s.kind ? 0xff4616 : 0xffe02f);
        if (fresh && s.kind && focus.distanceToSquared(s) < 640000)
          sparks.push({
            pos: new V().copy(s),
            v: new V(),
            t: 0.58,
            smoke: true,
          });
        if (fresh && s.id > maxShot) {
          const d = focus.distanceTo(s);
          if (d < 185)
            airSound(s.kind ? "rocket" : "cannon", Math.max(0, d - 60));
        }
      }
      if (fresh) {
        for (const id of shotIds) maxShot = Math.max(maxShot, id);
        for (const id of shotPositions.keys())
          if (!shotIds.has(id)) shotPositions.delete(id);
      }
      if (fresh)
        for (const e of f.events) {
          if (e.kind === "flare") {
            if (focus.distanceTo(e) < 900) {
              for (let i = 0; i < 22; i++)
                sparks.push({
                  pos: new V().copy(e),
                  v: new V(
                    Math.sin(i * 2.4) * 52,
                    -14 - Math.random() * 24,
                    Math.cos(i * 2.4) * 52,
                  ),
                  t: 1.05,
                  smoke: false,
                  flare: true,
                });
              if (focus.distanceTo(e) < 80) airSound("rocket", 55);
            }
            continue;
          }
          const big = e.kind === "boom";
          if (focus.distanceTo(e) < 350) {
            airSound(big ? "blast" : "impact", focus.distanceTo(e));
            shake = (big ? 0.42 : 0.1) * (1 - focus.distanceTo(e) / 350);
          }
          if (focus.distanceToSquared(e) > 1000000) continue;
          for (let i = 0; i < (big ? 36 : 7); i++)
            sparks.push({
              pos: new V().copy(e),
              v: new V().randomDirection().multiplyScalar(Math.random() * 90),
              t: big ? 0.86 : 0.26,
              smoke: i % 4 === 0,
            });
        }
      shake *= Math.exp(-dt * 7);
      cam.position.x += shake * (Math.random() - 0.5) * 3;
      let alive = 0;
      for (const s of sparks) {
        s.pos.addScaledVector(s.v, dt);
        if (s.smoke) {
          const fade = Math.min(
            1,
            Math.max(0, (s.pos.distanceTo(cam.position) - 50) / 65),
          );
          if (fade > 0)
            dot(s.pos, 6 + 14 * (1 - s.t), 0x8695ab, fade * s.t * 0.55);
        } else {
          dot(
            s.pos,
            s.flare ? 4 * s.t : s.t * 14,
            s.t > 0.55 ? 0xffdc55 : 0xff6021,
            Math.min(1, s.t * 3),
          );
          dot(s.pos, s.t * 3, 0xfffce5);
        }
        if ((s.t -= dt) > 0) sparks[alive++] = s;
      }
      sparks.length = alive;
      cam.updateMatrixWorld();
      reticle.copy(focus).addScaledVector(dir, 500).project(cam);
      const cx = ((1 + reticle.x) * w) / 2,
        cy = ((1 - reticle.y) * h) / 2;
      ctx.lineWidth = 2;
      ctx.shadowColor = "#162456";
      ctx.shadowBlur = 3;
      ctx.strokeStyle = me.lock >= 0 ? "#52ffba" : "white";
      if (reticle.z < 1 && !looping) {
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "white";
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      }
      for (const p of f.players) {
        if (p.hp <= 0 || p.id === me.id) continue;
        const screen = goal.copy(planes[p.id].position).project(cam);
        const x = ((1 + screen.x) * w) / 2,
          y = ((1 - screen.y) * h) / 2;
        const ally = p.team === me.team;
        if (p.human) {
          friendMarker(ctx, cam, planes[p.id].position, p, ally, focus, w, h);
          if (p.id === me.lock && screen.z <= 1) {
            ctx.strokeStyle = "#52ffba";
            ctx.lineWidth = 2;
            ctx.strokeRect(x - 16, y - 16, 32, 32);
          }
          continue;
        }
        ctx.strokeStyle = ally ? "#38faff" : "#ff3351";
        if (screen.z > 1 || x < 10 || x > w - 10 || y < 10 || y > h - 10) {
          if (!ally) {
            const a =
              Math.atan2(y - h / 2, x - w / 2) + (screen.z > 1 ? Math.PI : 0);
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, h * 0.29, a - 0.035, a + 0.035);
            ctx.stroke();
          }
          continue;
        }
        if (p.id === me.lock) {
          ctx.strokeStyle = "#52ffba";
          ctx.strokeRect(x - 12, y - 12, 24, 24);
        }
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 14);
        ctx.lineTo(x, y - 8);
        ctx.lineTo(x + 6, y - 14);
        ctx.stroke();
        if (focus.distanceTo(p) < 650) {
          ctx.fillStyle = "white";
          ctx.textAlign = "center";
          ctx.font = "bold 12px system-ui";
          ctx.fillText(
            p.name + " · " + Math.round(focus.distanceTo(p)) + " m",
            x,
            y - 21,
          );
        }
      }
      pickupMarkers(ctx, cam, f.pickups, focus, w, h);
      radar(ctx, f, me.id, w, h);
      last = f;
    }
    own.end();
    others.end();
    fx.end();
    sky.position.copy(cam.position);
    renderer.render(world, cam);
    raf = requestAnimationFrame(clock);
  };
  raf = requestAnimationFrame(clock);
  return () => {
    cancelAnimationFrame(raf);

    for (const item of [
      sky.geometry,
      sky.material,
      particles.geometry,
      particles.material,
      ocean.geometry,
      ocean.material,
      mat,
      terrainMat,
      coast,
      land,
      ...models.values(),
    ])
      item.dispose();
    powers.dispose();
    own.dispose();
    others.dispose();
    renderer.dispose();
  };
}

const humanColor = (ally: boolean) => (ally ? "#6dff5c" : "#ff62e0");

const scratchLocal = new V(),
  scratchScreen = new V();

// Las personas se ven a cualquier distancia; fuera de pantalla, flecha al borde.
function friendMarker(
  ctx: CanvasRenderingContext2D,
  cam: T.PerspectiveCamera,
  position: T.Vector3,
  p: Point & { name: string },
  ally: boolean,
  focus: T.Vector3,
  w: number,
  h: number,
) {
  const local = scratchLocal
      .copy(position)
      .applyMatrix4(cam.matrixWorldInverse),
    behind = local.z > 0,
    screen = scratchScreen.copy(position).project(cam);
  let x = ((1 + screen.x) * w) / 2,
    y = ((1 - screen.y) * h) / 2;
  const off = behind || x < 24 || x > w - 24 || y < 70 || y > h - 24;
  ctx.save();
  ctx.fillStyle = humanColor(ally);
  ctx.strokeStyle = "#0b1238";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (off) {
    const a = Math.atan2(-local.y, local.x || 0.001),
      dx = Math.cos(a),
      dy = Math.sin(a);
    const k = Math.min(
      (w / 2 - 28) / Math.abs(dx || 0.001),
      (h / 2 - 90) / Math.abs(dy || 0.001),
    );
    x = w / 2 + dx * k;
    y = h / 2 + dy * k;
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-8, 11);
  } else {
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x - 8, y - 18);
    ctx.lineTo(x, y - 27);
    ctx.lineTo(x + 8, y - 18);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.font = "bold 14px system-ui";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#0b1238";
  ctx.fillStyle = humanColor(ally);
  const label = p.name + " · " + Math.round(focus.distanceTo(p)) + " m",
    half = ctx.measureText(label).width / 2 + 4,
    tx = Math.max(half, Math.min(w - half, x)),
    ty = off ? y + (y < h / 2 ? 30 : -22) : y - 33;
  ctx.strokeText(label, tx, ty);
  ctx.fillText(label, tx, ty);
  ctx.restore();
}

function radar(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  id: number,
  w: number,
  h: number,
) {
  const p = f.players[id],
    r = Math.min(61, Math.max(35, Math.min(w, h) * 0.105)),
    scale = r / 1450;
  ctx.save();
  ctx.translate(w - r - 16, 74 + r);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#082044ce";
  ctx.fill();
  ctx.strokeStyle = "#9bfaff";
  ctx.stroke();
  ctx.clip();
  // El desenfoque de sombra es caro en móvil y dentro del radar no se nota.
  ctx.shadowColor = "transparent";
  ctx.rotate(p.yaw);
  ctx.scale(scale, scale);
  ctx.translate(-p.x, -p.z);
  ctx.fillStyle = "#428392";
  for (const i of islands) {
    ctx.beginPath();
    ctx.arc(i.x, i.z, i.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  pickupDots(ctx, f.pickups, scale);
  ctx.lineWidth = 1 / scale;
  ctx.strokeStyle = "#bcfaff66";
  for (const radius of [725, 1450]) {
    ctx.beginPath();
    ctx.arc(p.x, p.z, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const q of f.players) {
    if (!q.hp || q === p || q.human) continue;
    ctx.fillStyle =
      q.id === p.lock ? "#58ffac" : q.team === p.team ? "#51efff" : "#ff5461";
    ctx.beginPath();
    ctx.arc(q.x, q.z, (q.id === p.lock ? 4 : 2.5) / scale, 0, Math.PI * 2);
    ctx.fill();
  }
  // Personas: punto grande; fuera del alcance, pegado al borde.
  for (const q of f.players) {
    if (!q.hp || q === p || !q.human) continue;
    const dx = q.x - p.x,
      dz = q.z - p.z,
      k = Math.min(1, 1300 / (Math.hypot(dx, dz) || 1));
    ctx.fillStyle = humanColor(q.team === p.team);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2 / scale;
    ctx.beginPath();
    ctx.arc(p.x + dx * k, p.z + dz * k, 5 / scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.translate(p.x, p.z);
  ctx.scale(1 / scale, 1 / scale);
  ctx.rotate(-p.yaw);
  ctx.shadowColor = "#162456";
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 5);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5, 5);
  ctx.fill();
  ctx.restore();
}
