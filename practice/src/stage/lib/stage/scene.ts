// 爵士酒吧舞台。樂器是 Blender 做的模型；地板、地毯、布幕的光影先在 Blender（Cycles）算好，樂器本身即時打光。
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createDrumRig } from './drum-rig'
import { createStageNoteLabels } from './note-labels'
import type { Drum } from '../trio/drums'
import type { Part, PitchedPart } from '../trio/parts'

const files: Record<Part, string> = { piano: 'piano-v2', bass: 'bass-v2', drums: 'drums-v2' }
// Blender 的 (x, y) → three 的 (x, -z)；要跟烘焙時的 stage.py 一致
const layout: Record<Part, { x: number; y: number; turn: number; scale: number }> = {
  piano: { x: -1.08, y: .4, turn: 28, scale: .9 },
  bass: { x: .27, y: -.42, turn: -6, scale: 1 },
  drums: { x: 1.42, y: .25, turn: -12, scale: 1.1 },
}
const lamps: Record<Part, { at: number[]; to: number[]; power: number }> = {
  piano: { at: [-2.2, 3.9, 2.6], to: [-1.15, .7, -.35], power: 88 },
  bass: { at: [.75, 3.9, 2.4], to: [.13, .9, .45], power: 64 },
  drums: { at: [2.6, 3.8, 2.3], to: [1.35, .6, -.4], power: 80 },
}
const order: Part[] = ['piano', 'bass', 'drums']
const home = { eye: new THREE.Vector3(.7, 1.75, 7.3), look: new THREE.Vector3(.12, .99, 0) }
const closeUp: Record<Part, { eye: THREE.Vector3; look: THREE.Vector3 }> = {
  piano: { eye: new THREE.Vector3(-3.0, 1.75, 2.7), look: new THREE.Vector3(-1.45, .82, -.2) },
  bass: { eye: new THREE.Vector3(.75, 1.35, 3.3), look: new THREE.Vector3(.27, 1.0, .4) },
  drums: { eye: new THREE.Vector3(1.0, 1.7, 2.9), look: new THREE.Vector3(1.42, .68, -.25) },
}

export function createTrioScene(host: HTMLDivElement, time: () => number) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x070303)
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 40)
  const noteLabels = createStageNoteLabels(scene, camera)
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = .95
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.append(renderer.domElement)

  scene.environment = clubReflections(renderer)
  scene.environmentIntensity = .55

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.enableDamping = true
  controls.minDistance = 2
  controls.maxDistance = 8.5
  controls.minPolarAngle = .95
  controls.maxPolarAngle = Math.PI / 2 - .03
  controls.minAzimuthAngle = -.85
  controls.maxAzimuthAngle = .85

  const level = { value: new THREE.Vector4(1, 1, 1, 1) }
  const enabled: Record<Part, boolean> = { piano: true, bass: true, drums: true }
  const spotlights = order.map(id => {
    const lamp = lamps[id]
    const light = new THREE.SpotLight(0xffd3a1, lamp.power, 0, .6, .9)
    light.position.fromArray(lamp.at)
    light.target.position.fromArray(lamp.to)
    light.castShadow = true
    light.shadow.mapSize.set(1024, 1024)
    light.shadow.bias = -.0004
    light.shadow.normalBias = .012
    light.shadow.camera.near = 1
    light.shadow.camera.far = 8
    light.shadow.radius = 3
    scene.add(light, light.target)
    return { id, light, power: lamp.power }
  })
  // 布幕反過來的紅光，把黑色琴身和鈸的輪廓勾出來
  const rim = new THREE.DirectionalLight(0xff7a50, .35)
  rim.position.set(-1, 1.6, -4)
  const fill = new THREE.DirectionalLight(0xffe2c4, .28)
  fill.position.set(1, 1.6, 6)
  scene.add(rim, fill)

  // ---- 烘焙好光影的地板、地毯、布幕 ----
  const images = new THREE.TextureLoader()
  const waits: Promise<unknown>[] = []
  function texture(name: string, srgb: boolean, repeat = false) {
    const map = new THREE.Texture()
    waits.push(images.loadAsync(`jam/stage/${name}`).then(loaded => { map.image = loaded.image; map.needsUpdate = true }))
    map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
    if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    return map
  }
  const lit = (options: { map?: THREE.Texture; color: number; light: THREE.Texture; glow: THREE.Texture; peak: number[]; world?: boolean; gain?: number }) =>
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        map: { value: options.map ?? null }, tint: { value: new THREE.Color(options.color) },
        light: { value: options.light }, glow: { value: options.glow }, level,
        peak: { value: new THREE.Vector4().fromArray(options.peak) }, gain: { value: options.gain ?? 1 },
      },
      defines: { ...(options.map ? { HAS_MAP: 1 } : {}), ...(options.world ? { FROM_FLOOR: 1 } : {}) },
      vertexShader: `varying vec2 vUv; varying vec2 vBake; attribute vec2 bake;
        void main(){ vUv = uv;
          vec4 p = modelMatrix * vec4(position,1.);
          #ifdef FROM_FLOOR
            vBake = vec2((p.x+5.)/10., (4.2-p.z)/7.2);
          #else
            vBake = bake;
          #endif
          gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `uniform sampler2D map, light, glow; uniform vec3 tint; uniform vec4 level, peak; uniform float gain;
        varying vec2 vUv; varying vec2 vBake;
        void main(){
          vec3 base = tint;
          #ifdef HAS_MAP
            base *= texture2D(map, vUv).rgb;
          #endif
          vec3 spots = texture2D(light, vBake).rgb; spots *= spots * peak.xyz * level.xyz;
          float up = texture2D(glow, vBake).r; up *= up * peak.w * level.w;
          vec3 e = (spots.x+spots.y+spots.z) * vec3(1.,.80,.58) + up * vec3(1.,.50,.28);
          gl_FragColor = vec4(base * e * gain, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  const floorLight = texture('floor-light.webp', false), floorGlow = texture('floor-glow.webp', false)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 7.2), lit({
    map: texture('wood.webp', true, true), color: 0xffffff, light: floorLight, glow: floorGlow, peak: PEAK.floor, world: true,
  }))
  const uv = floor.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10 / 1.7, uv.getY(i) * 7.2 / 1.7)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = .6
  scene.add(floor)
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.95), lit({
    map: texture('rug.webp', true), color: 0xffffff, light: floorLight, glow: floorGlow, peak: PEAK.floor, world: true,
  }))
  rug.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(-12))
  rug.position.set(1.44, .005, -.62)
  scene.add(rug)
  const curtain = new THREE.Mesh(curtainShape(), lit({
    color: 0x941f24, light: texture('curtain-light.webp', false), glow: texture('curtain-glow.webp', false), peak: PEAK.curtain, gain: .5,
  }))
  scene.add(curtain)

  let rig: ReturnType<typeof createDrumRig> | undefined
  const keys = new Map<number, { node: THREE.Object3D; rest: number; holds: Set<string> }>()
  const strings: { node: THREE.Object3D; rest: number; at: number; velocity: number }[] = []
  const instrumentMeshes: THREE.Mesh[] = []
  const partByMesh = new Map<THREE.Mesh, Part>()
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let disposed = false
  let viewportHeight = 0
  camera.position.copy(home.eye)
  controls.target.copy(home.look)
  controls.update()

  let journey: { eye: THREE.Vector3; look: THREE.Vector3 } | undefined
  let focused: Part | undefined
  controls.addEventListener('start', () => { journey = undefined })

  function resize() {
    const { clientWidth: width, clientHeight: height } = host
    if (!width || !height) return
    viewportHeight = height
    camera.aspect = width / height
    const distance = home.eye.distanceTo(home.look)
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.max(1.25, 2.5 / camera.aspect) / distance))
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  const loader = new GLTFLoader()
  const ready = Promise.all([...order.map(async id => {
    const { scene: model } = await loader.loadAsync(`jam/models/${files[id]}.glb`)
    if (disposed) return
    const place = layout[id]
    model.position.set(place.x, 0, -place.y)
    model.rotation.y = THREE.MathUtils.degToRad(place.turn)
    model.scale.setScalar(place.scale)
    model.traverse(object => {
      const key = object.name.match(/^PianoKey(\d+)$/)
      if (key) keys.set(+key[1], { node: object, rest: object.position.y, holds: new Set() })
      const string = object.name.match(/^BassString([0-3])$/)
      if (string) strings[+string[1]] = { node: object, rest: object.position.x, at: -1, velocity: 0 }
      if (!(object instanceof THREE.Mesh)) return
      instrumentMeshes.push(object)
      partByMesh.set(object, id)
      object.castShadow = !key && !/Stick/.test(object.parent?.name ?? '') && !/Stick/.test(object.name)
      object.receiveShadow = true
      for (const material of [object.material].flat()) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue
        if (material instanceof THREE.MeshPhysicalMaterial) {
          // 三盞燈的影子加上這些貼圖會超過手機的貼圖上限，琴就畫不出來
          material.anisotropy = 0
          material.anisotropyMap = material.clearcoatMap = material.clearcoatRoughnessMap = material.clearcoatNormalMap = null
        }
        if (/Chrome|Steel/.test(material.name)) { material.color.multiplyScalar(.72); material.roughness = Math.max(.22, material.roughness) }
        if (/Cymbal/.test(material.name)) { material.color.multiplyScalar(1.5); material.envMapIntensity = 2 }
        for (const map of [material.map, material.normalMap, material.roughnessMap]) if (map) map.anisotropy = 8
      }
    })
    scene.add(model)
    if (id === 'drums') {
      rig = createDrumRig(model)
      for (const [drum, piece] of Object.entries(rig.labelParts)) noteLabels.attach(drum as keyof typeof rig.labelParts, piece)
    } else noteLabels.attach(id, model)
  }), ...waits]).then(() => {
    // 樂器不移動，影子算過幾格就固定下來，省效能
    setTimeout(() => { renderer.shadowMap.autoUpdate = false }, 1500)
  })

  let lastFrame = 0
  const frame = (now: number) => {
    const delta = lastFrame ? Math.min(.1, (now - lastFrame) / 1000) : .016
    lastFrame = now
    const beatTime = time()
    rig?.animate(beatTime, delta)
    spotlights.forEach(({ id, light, power }, i) => {
      const to = THREE.MathUtils.damp(level.value.getComponent(i), enabled[id] ? 1 : .06, 8, delta)
      level.value.setComponent(i, to)
      light.intensity = power * to
    })
    for (const key of keys.values()) {
      key.node.position.y = THREE.MathUtils.damp(key.node.position.y, key.rest - (key.holds.size ? .011 : 0), 38, delta)
    }
    for (const string of strings) {
      const elapsed = beatTime - string.at
      string.node.position.x = string.rest + .006 * string.velocity * Math.exp(-elapsed * 6) * Math.sin(elapsed * 101)
    }
    if (journey) {
      const ease = 1 - Math.exp(-4 * delta)
      camera.position.lerp(journey.eye, ease)
      controls.target.lerp(journey.look, ease)
      if (camera.position.distanceTo(journey.eye) < .01) journey = undefined
    }
    controls.update()
    camera.updateMatrixWorld()
    noteLabels.update(now, delta, viewportHeight)
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)

  return {
    ready,
    run(on: boolean) { lastFrame = 0; renderer.setAnimationLoop(on ? frame : null) },
    showLiveNote: noteLabels.show,
    setNoteLabelsEnabled: noteLabels.setEnabled,
    /** 拉近看一件樂器；再點同一件就回到全景 */
    focus(part?: Part) {
      focused = part === focused ? undefined : part
      const to = focused ? closeUp[focused] : home
      journey = { eye: to.eye.clone(), look: to.look.clone() }
      return focused
    },
    pickInstrument(x: number, y: number) {
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.set(2 * (x - bounds.left) / bounds.width - 1, 1 - 2 * (y - bounds.top) / bounds.height)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(instrumentMeshes, false)[0]
      return hit && partByMesh.get(hit.object as THREE.Mesh)
    },
    setEnabled(part: Part, on: boolean) { enabled[part] = on },
    note(part: PitchedPart, id: string, pitch: number, velocity: number, on: boolean) {
      if (part === 'piano') {
        const key = keys.get(pitch)
        if (on) key?.holds.add(id)
        else key?.holds.delete(id)
      } else if (on) {
        const string = strings[pitch >= 43 ? 3 : pitch >= 38 ? 2 : pitch >= 33 ? 1 : 0]
        if (string) { string.at = time(); string.velocity = velocity }
      }
    },
    hit(drum: Drum, when: number, velocity: number) { rig?.trigger(drum, when, velocity) },
    dispose() {
      disposed = true
      observer.disconnect()
      controls.dispose()
      renderer.setAnimationLoop(null)
      noteLabels.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

/** 反射用的小房間：紅布幕、暖色頂燈、一道冷色側光，給亮漆和鍍鉻看的 */
function clubReflections(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene()
  const panel = (w: number, h: number, at: number[], color: number, power: number) => {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    material.color.set(color).multiplyScalar(power)
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
    mesh.position.fromArray(at)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  room.background = new THREE.Color(0x0c0705)
  panel(14, 5, [0, 1, -6], 0x7a1c14, .55)
  panel(14, 10, [0, -3, 0], 0x3a2013, .7)
  for (const x of [-4, 0, 4]) panel(1.6, .8, [x, 5, 3], 0xffd9a8, 16)
  panel(1, 4, [-6, 1.5, 3], 0x9db8ff, 2.2)
  panel(1.2, 3, [6, 1.5, 4], 0xffc890, 3)
  const generator = new THREE.PMREMGenerator(renderer)
  const map = generator.fromScene(room, .03).texture
  generator.dispose()
  return map
}

/** 跟 Blender 的 stage.py 用同一條公式，烘焙的陰影才會對到皺褶 */
function curtainShape() {
  const nu = 900, nv = 6
  const position: number[] = [], bake: number[] = [], index: number[] = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, a = (u - .5) * 2, s = u * 2 * Math.PI
    let fold = .085 * Math.sin(s * 27 + 1.3 * Math.sin(s * 3)) + .03 * Math.sin(s * 61 + 2 * Math.sin(s * 5))
    fold *= .75 + .25 * (1 - v)
    position.push(a * 4.6, 4.4 * v, -(2.35 - 1.5 * Math.abs(a) ** 2.6 + fold))
    bake.push(u, v)
    if (i < nu && j < nv) {
      const p = j * (nu + 1) + i
      index.push(p, p + 1, p + nu + 2, p, p + nu + 2, p + nu + 1)
    }
  }
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(bake, 2))
  shape.setAttribute('bake', new THREE.Float32BufferAttribute(bake, 2))
  shape.setIndex(index)
  return shape
}

const PEAK = {"floor": [1.2008, 1.0542, 1.2071, 0.0481], "curtain": [0.7217, 0.3376, 0.6727, 1.703]} /* 由 pack.py 填入 */
