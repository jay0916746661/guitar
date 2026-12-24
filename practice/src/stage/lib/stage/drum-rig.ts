/*
Copyright 2026 Google LLC

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

import * as THREE from 'three'
import { strikeLeadTime, type Drum } from '../trio/drums'

const targets = {
  snare: 'SnareStrike', tom: 'TomStrike', closedHat: 'HiHatStrike', openHat: 'HiHatStrike', ride: 'RideStrike',
} as const

type StickDrum = keyof typeof targets
type Hit = { time: number; velocity: number }
type StickHit = Hit & {
  drum: StickDrum
  fromPosition: THREE.Vector3
  fromRotation: THREE.Quaternion
}
const up = new THREE.Vector3(0, 1, 0)
const stickLength = .394

export function createDrumRig(model: THREE.Object3D) {
  function part(name: string) {
    const node = model.getObjectByName(name)
    if (!node) throw new Error(`Drum rig is missing ${name}`)
    return { node, position: node.position.clone(), rotation: node.quaternion.clone() }
  }

  const targetNodes = {
    snare: part(targets.snare).node,
    tom: part(targets.tom).node,
    closedHat: part(targets.closedHat).node,
    openHat: part(targets.openHat).node,
    ride: part(targets.ride).node,
  }
  const sticks = [part('LeftStick'), part('RightStick')]
  const elbows = [part('LeftElbow').position, part('RightElbow').position]
  const kick = part('KickHead')
  const beater = part('KickBeater')
  const kickPedal = part('KickPedal')
  const snare = part('SnareHead')
  const tom = part('TomHead')
  const ride = part('RideCymbal')
  const hat = part('HiHatTop')
  const pedal = part('HiHatPedal')
  const hits = new Map<Drum, Hit>()
  const stickHits: Array<StickHit | undefined> = []
  const target = new THREE.Vector3()
  const direction = new THREE.Vector3()
  const grip = new THREE.Vector3()
  const elbow = new THREE.Vector3()
  const strikeRotation = new THREE.Quaternion()
  let hatOpen = false
  let lastStick = -9
  const lying = [
    { grip: new THREE.Vector3(.43, .694, -.60), tip: new THREE.Vector3(.27, .664, -.29) },
    { grip: new THREE.Vector3(.29, .700, -.59), tip: new THREE.Vector3(.43, .676, -.24) },
  ].map(({ grip, tip }) => ({ position: grip, rotation: new THREE.Quaternion().setFromUnitVectors(up, tip.clone().sub(grip).normalize()) }))
  let ready = 0
  const restPosition = new THREE.Vector3()
  const restRotation = new THREE.Quaternion()
  for (const [index, stick] of sticks.entries()) { stick.node.position.copy(lying[index].position); stick.node.quaternion.copy(lying[index].rotation) }
  let pedalPosition = 0
  let visiblePedal = 0

  function trigger(drum: Drum, time: number, velocity: number) {
    const hit = { time, velocity }
    hits.set(drum, hit)
    if (drum !== 'kick' && drum !== 'pedal') lastStick = time
    if (drum === 'pedal' || drum === 'closedHat') hatOpen = false
    if (drum === 'openHat') hatOpen = true
    if (drum === 'kick' || drum === 'pedal') return
    // Right-handed setup: the right hand crosses over to the hi-hat.
    const preferred = drum === 'snare' ? 0 : 1
    const other = 1 - preferred
    const busy = stickHits[preferred]
    const alternate = stickHits[other]
    const index = busy && time - busy.time < .065 && (!alternate || time - alternate.time >= .065)
      ? other : preferred
    const stick = sticks[index].node
    stickHits[index] = { ...hit, drum, fromPosition: stick.position.clone(), fromRotation: stick.quaternion.clone() }
  }

  function decay(time: number, hit: Hit | undefined, speed: number) {
    if (!hit || time < hit.time) return 0
    return (.30 + .70*hit.velocity) * Math.exp(-(time - hit.time)*speed)
  }

  function wobble(time: number, drum: Drum, rate: number, speed: number) {
    const hit = hits.get(drum)
    return hit ? decay(time, hit, speed)*Math.sin((time-hit.time)*rate) : 0
  }

  function animate(time: number, delta: number) {
    const kickMotion = decay(time, hits.get('kick'), 13)
    kick.node.position.z = kick.position.z - .008*kickMotion
    beater.node.quaternion.copy(beater.rotation)
    beater.node.rotateX(.38*kickMotion)
    kickPedal.node.quaternion.copy(kickPedal.rotation)
    kickPedal.node.rotateX(.12*kickMotion)
    snare.node.position.y = snare.position.y - .003*decay(time,hits.get('snare'),18)
    tom.node.position.y = tom.position.y - .004*decay(time,hits.get('tom'),14)

    ride.node.quaternion.copy(ride.rotation)
    ride.node.rotateX(.21*wobble(time,'ride',42,4))
    ride.node.rotateZ(.09*wobble(time,'ride',55,5))

    const pedalHit = decay(time,hits.get('pedal'),10)
    const closure = Math.max(pedalPosition, pedalHit)
    visiblePedal = THREE.MathUtils.damp(visiblePedal, closure, 32, delta)
    pedal.node.quaternion.copy(pedal.rotation)
    pedal.node.rotateX(.12*visiblePedal)
    const hatHeight = (hatOpen ? .022 : 0) * (1-visiblePedal) - .012*visiblePedal
    const hatHit = wobble(time,'openHat',71,10) + wobble(time,'closedHat',88,18)
    hat.node.position.y = THREE.MathUtils.damp(hat.node.position.y,hat.position.y + hatHeight, 30, delta)
    hat.node.quaternion.copy(hat.rotation)
    hat.node.rotateZ(.12*hatHit)

    model.updateMatrixWorld(true)
    ready = THREE.MathUtils.damp(ready, time - lastStick < 1.6 && lastStick > 0 ? 1 : 0, 9, delta)
    for (const [index, stick] of sticks.entries()) {
      const hit = stickHits[index]
      restPosition.copy(lying[index].position).lerp(stick.position, ready)
      restPosition.y += .12*Math.sin(ready*Math.PI)
      restRotation.copy(lying[index].rotation).slerp(stick.rotation, ready)
      if (!hit) {
        stick.node.position.copy(restPosition)
        stick.node.quaternion.copy(restRotation)
        continue
      }
      const lead = strikeLeadTime(hit.drum)
      const dt = time-hit.time
      if (dt >= .34) {
        stick.node.position.copy(restPosition)
        stick.node.quaternion.copy(restRotation)
        stickHits[index] = undefined
        continue
      }
      targetNodes[hit.drum].getWorldPosition(target)
      stick.node.parent!.worldToLocal(target)
      // Aim from the seated elbow. Raise the arm when reaching a higher cymbal.
      elbow.copy(elbows[index])
      elbow.y = Math.max(elbow.y,target.y + .10)
      direction.copy(target).sub(elbow).normalize()
      grip.copy(target).addScaledVector(direction,-stickLength)
      const prep = THREE.MathUtils.clamp(1 + dt/lead, 0, 1)
      const height = .07 + .07*hit.velocity
      const lift = dt < 0
        ? height * (1 - THREE.MathUtils.smoothstep(prep,.55,1))
        : height * Math.sin(Math.min(1,dt/.14) * Math.PI/2)
      grip.y += lift*.20
      target.y += lift
      direction.copy(target).sub(grip).normalize()
      strikeRotation.setFromUnitVectors(up,direction)

      if (dt < 0) {
        const reach = THREE.MathUtils.smoothstep(prep,0,.70)
        stick.node.position.copy(hit.fromPosition).lerp(grip,reach)
        stick.node.quaternion.copy(hit.fromRotation).slerp(strikeRotation,reach)
      } else {
        const settle = THREE.MathUtils.smoothstep(dt,.115,.34)
        stick.node.position.copy(grip).lerp(restPosition,settle)
        stick.node.quaternion.copy(strikeRotation).slerp(restRotation,settle)
      }
    }
  }

  return {
    labelParts: {
      kick: kick.node, snare: snare.node, tom: tom.node,
      closedHat: hat.node, ride: ride.node, pedal: pedal.node,
    },
    trigger,
    animate,
    setPedal(closed: number) {
      pedalPosition = closed
      if (closed >= .5) hatOpen = false
    },
  }
}
