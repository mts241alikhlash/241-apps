export interface GravityBox {
  id: string
  width: number
  height: number
}

export interface GravityBody extends GravityBox {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  va: number
  dragging?: boolean
}

export interface StageBounds {
  width: number
  height: number
}

export interface PhysicsStepOptions {
  gravity?: number
  restitution?: number
  friction?: number
  airDamping?: number
  settleSpeedThreshold?: number
  pad?: number
}

export interface StepResult {
  settled: boolean
  kineticEnergy: number
}

const DEFAULT_GRAVITY = 1350
const DEFAULT_RESTITUTION = 0.36
const DEFAULT_FRICTION = 0.88
const DEFAULT_AIR_DAMPING = 0.992
const DEFAULT_SETTLE_SPEED = 10
const DEFAULT_PAD = 8
const COLLISION_GAP = 4

export function clampBodyToBounds(
  body: GravityBody,
  bounds: StageBounds,
  pad = DEFAULT_PAD,
): void {
  const minX = pad
  const maxX = Math.max(pad, bounds.width - body.width - pad)
  const minY = pad
  const maxY = Math.max(pad, bounds.height - body.height - pad)

  if (body.x < minX) body.x = minX
  else if (body.x > maxX) body.x = maxX

  if (body.y < minY) body.y = minY
  else if (body.y > maxY) body.y = maxY
}

export function createInitialBodies(
  items: GravityBox[],
  bounds: StageBounds,
  pad = DEFAULT_PAD,
): GravityBody[] {
  const usableWidth = Math.max(120, bounds.width - pad * 2)
  const gap = 10
  let cursorX = pad
  let cursorY = pad
  let rowHeight = 0

  return items.map((item, index) => {
    const width = Math.min(item.width, usableWidth)
    if (cursorX > pad && cursorX + width > pad + usableWidth) {
      cursorX = pad
      cursorY += rowHeight + 12
      rowHeight = 0
    }

    const x = Math.min(cursorX, Math.max(pad, bounds.width - width - pad))
    const y = cursorY
    cursorX += width + gap
    rowHeight = Math.max(rowHeight, item.height)

    const dir = index % 2 === 0 ? 1 : -1

    return {
      ...item,
      width,
      x,
      y,
      vx: dir * (16 + (index % 3) * 12),
      vy: 0,
      angle: dir * (2 + (index % 3) * 1.5),
      va: dir * -6,
      dragging: false,
    }
  })
}

export function stepGravityBodies(
  bodies: GravityBody[],
  bounds: StageBounds,
  dtSeconds: number,
  options: PhysicsStepOptions = {},
): StepResult {
  if (bodies.length === 0) {
    return { settled: true, kineticEnergy: 0 }
  }

  const dt = Math.min(Math.max(dtSeconds, 0), 0.04)
  if (dt === 0) {
    return { settled: false, kineticEnergy: 0 }
  }

  const gravity = options.gravity ?? DEFAULT_GRAVITY
  const restitution = options.restitution ?? DEFAULT_RESTITUTION
  const friction = options.friction ?? DEFAULT_FRICTION
  const airDamping = options.airDamping ?? DEFAULT_AIR_DAMPING
  const settleSpeed = options.settleSpeedThreshold ?? DEFAULT_SETTLE_SPEED
  const pad = options.pad ?? DEFAULT_PAD
  const dampingFactor = Math.pow(airDamping, dt * 60)
  const floorY = Math.max(pad, bounds.height - pad)
  const usableWidth = Math.max(80, bounds.width - pad * 2)

  for (const body of bodies) {
    if (body.dragging) continue

    body.vy += gravity * dt
    body.vx *= dampingFactor
    body.vy *= dampingFactor

    body.x += body.vx * dt
    body.y += body.vy * dt
    body.angle = Math.max(-12, Math.min(12, (body.angle + body.va * dt) * 0.96))
    body.va *= 0.9

    if (body.x < pad) {
      body.x = pad
      body.vx = Math.abs(body.vx) * restitution
    } else if (body.x + body.width > bounds.width - pad) {
      body.x = Math.max(pad, bounds.width - pad - body.width)
      body.vx = -Math.abs(body.vx) * restitution
    }

    if (body.y < pad) {
      body.y = pad
      body.vy = Math.abs(body.vy) * restitution * 0.5
    } else if (body.y + body.height >= floorY) {
      body.y = Math.max(pad, floorY - body.height)
      if (Math.abs(body.vy) < 42) {
        body.vy = 0
      } else {
        body.vy = -Math.abs(body.vy) * restitution
      }
      body.vx *= friction
    }
  }

  const supported = new Set<string>()
  for (const body of bodies) {
    if (body.y + body.height >= floorY - 1) {
      supported.add(body.id)
    }
  }

  const order = bodies
    .map((body, idx) => ({ body, idx }))
    .sort((u, v) => v.body.y - u.body.y)
    .map((entry) => entry.idx)

  for (let pass = 0; pass < 12; pass += 1) {
    let anyOverlap = false
    for (let oi = 0; oi < order.length; oi += 1) {
      for (let oj = oi + 1; oj < order.length; oj += 1) {
        const i = order[oi]
        const j = order[oj]
        const a = bodies[i]
        const b = bodies[j]

        const acx = a.x + a.width * 0.5
        const acy = a.y + a.height * 0.5
        const bcx = b.x + b.width * 0.5
        const bcy = b.y + b.height * 0.5

        let dx = bcx - acx
        let dy = bcy - acy
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
          dx = ((j - i) % 2 === 0 ? 1 : -1) * 8
          dy = -((j - i) % 3) * 4
        }

        const minHalfW = (a.width + b.width) * 0.5 + COLLISION_GAP
        const minHalfH = (a.height + b.height) * 0.5 + COLLISION_GAP

        const overlapX = minHalfW - Math.abs(dx)
        const overlapY = minHalfH - Math.abs(dy)

        if (overlapX <= 0 || overlapY <= 0) continue
        anyOverlap = true

        const aBottomPinned =
          Boolean(a.dragging) ||
          a.y + a.height >= floorY - 0.5 ||
          supported.has(a.id)
        const bBottomPinned =
          Boolean(b.dragging) ||
          b.y + b.height >= floorY - 0.5 ||
          supported.has(b.id)
        const aTopPinned = Boolean(a.dragging) || a.y <= pad + 0.5
        const bTopPinned = Boolean(b.dragging) || b.y <= pad + 0.5

        const verticalSqueezed =
          (aBottomPinned && bTopPinned) ||
          (bBottomPinned && aTopPinned) ||
          (aBottomPinned && a.y - overlapY < pad) ||
          (bBottomPinned && b.y - overlapY < pad)

        const signX = dx !== 0 ? (dx > 0 ? 1 : -1) : j % 2 === 0 ? 1 : -1
        const aHorizBlocked =
          Boolean(a.dragging) ||
          (signX > 0
            ? a.x <= pad + 0.5
            : a.x + a.width >= bounds.width - pad - 0.5)
        const bHorizBlocked =
          Boolean(b.dragging) ||
          (signX > 0
            ? b.x + b.width >= bounds.width - pad - 0.5
            : b.x <= pad + 0.5)

        const canFitSideBySide =
          a.width + b.width + COLLISION_GAP <= usableWidth
        const canResolveHoriz =
          canFitSideBySide && !(aHorizBlocked && bHorizBlocked)

        if (canResolveHoriz && (overlapX < overlapY || verticalSqueezed)) {
          if (aHorizBlocked && !bHorizBlocked) {
            b.x += signX * overlapX
          } else if (bHorizBlocked && !aHorizBlocked) {
            a.x -= signX * overlapX
          } else if (!a.dragging && !b.dragging) {
            a.x -= signX * overlapX * 0.5
            b.x += signX * overlapX * 0.5
          }

          const relVx = b.vx - a.vx
          if (relVx * signX < 0) {
            const impulse = -(1 + restitution) * relVx * 0.5
            if (!a.dragging) a.vx -= impulse
            if (!b.dragging) b.vx += impulse
          }
        } else {
          const signY = dy >= 0 ? 1 : -1
          const aVertPinned =
            Boolean(a.dragging) || (signY > 0 ? aTopPinned : aBottomPinned)
          const bVertPinned =
            Boolean(b.dragging) || (signY > 0 ? bBottomPinned : bTopPinned)

          if (aVertPinned && !bVertPinned) {
            b.y += signY * overlapY
          } else if (bVertPinned && !aVertPinned) {
            a.y -= signY * overlapY
          } else if (!a.dragging && !b.dragging) {
            a.y -= signY * overlapY * 0.5
            b.y += signY * overlapY * 0.5
          }

          if (signY > 0 && bBottomPinned) supported.add(a.id)
          if (signY < 0 && aBottomPinned) supported.add(b.id)

          if (canFitSideBySide && Math.abs(dx) < minHalfW * 0.6) {
            if (!a.dragging) a.vx -= signX * 140 * dt
            if (!b.dragging) b.vx += signX * 140 * dt
          } else {
            if (!a.dragging) a.vx *= friction
            if (!b.dragging) b.vx *= friction
          }

          const relVy = b.vy - a.vy
          if (relVy * signY < 0) {
            const rawImpulse = -(1 + restitution) * relVy * 0.5
            if (!a.dragging) a.vy -= rawImpulse
            if (!b.dragging) b.vy += rawImpulse
            if (Math.abs(relVy) < 48) {
              if (!a.dragging && signY > 0) a.vy = Math.min(a.vy, 0)
              if (!b.dragging && signY < 0) b.vy = Math.min(b.vy, 0)
            }
          }
        }

        if (!a.dragging) clampBodyToBounds(a, bounds, pad)
        if (!b.dragging) clampBodyToBounds(b, bounds, pad)
      }
    }
    if (!anyOverlap) break
  }

  let hasResidualOverlap = false
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i]
      const b = bodies[j]
      if (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      ) {
        hasResidualOverlap = true
      }
    }
  }

  let totalEnergy = 0
  let anyDragging = false
  let allSupported = true

  for (const body of bodies) {
    if (body.dragging) {
      anyDragging = true
      continue
    }
    clampBodyToBounds(body, bounds, pad)

    const isResting =
      body.y + body.height >= floorY - 1 || supported.has(body.id)
    if (!isResting) {
      allSupported = false
    } else if (Math.abs(body.vy) < 28) {
      body.vy = 0
    }

    const speed = Math.hypot(body.vx, body.vy)
    if (!hasResidualOverlap && isResting && speed < settleSpeed) {
      body.vx = 0
      body.vy = 0
      body.va = 0
    }

    totalEnergy += 0.5 * (body.vx * body.vx + body.vy * body.vy)
  }

  const settled =
    !anyDragging &&
    !hasResidualOverlap &&
    allSupported &&
    bodies.every((body) => Math.hypot(body.vx, body.vy) < settleSpeed) &&
    totalEnergy < bodies.length * 12

  if (settled) {
    for (const body of bodies) {
      body.vx = 0
      body.vy = 0
      body.va = 0
    }
    return { settled: true, kineticEnergy: 0 }
  }

  return { settled: false, kineticEnergy: totalEnergy }
}
