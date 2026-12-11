import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CapsuleCollider,
  RigidBody,
  useAfterPhysicsStep,
  useBeforePhysicsStep,
  useRapier,
} from '@react-three/rapier';
import * as THREE from 'three';
import { BudCharacter } from './BudCharacter';
import { recordPhysicsControllerCost } from '../../systems/diagnostics/performanceMetrics';
import {
  cameraRelativeMoveAxes,
  movementAxesFromInput,
  readMovementInput,
  shortestAngleDelta,
} from './movement';
import {
  PHYSICS_STEP_SECONDS,
  PLAYER_COLLIDER,
  PLAYER_MOVEMENT,
} from '../../systems/assets/scaleContract';
import {
  clearInput,
  consumeJustPressed,
  createInputState,
  pressInput,
  readGamepadMove,
  releaseInput,
} from '../../systems/input/inputState';

const CONTROLLED_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight',
]);

export function Player({ onPosition, initialPosition, initialFacingYaw = 0 }: {
  onPosition: (position: [number, number, number]) => void;
  initialPosition: [number, number, number];
  initialFacingYaw?: number;
}) {
  const body = useRef<any>(null);
  const facing = useRef<THREE.Group>(null);
  const input = useRef(createInputState());
  const verticalSpeed = useRef(0);
  const horizontalVelocity = useRef({ x: 0, z: 0 });
  const grounded = useRef(false);
  const motion = useRef(0);
  const currentDirection = useRef({ x: 0, z: 0 });
  const positionSnapshot = useRef<[number, number, number]>([
    initialPosition[0], initialPosition[1], initialPosition[2],
  ]);
  const { world } = useRapier();
  const { camera } = useThree();
  const rapierMovement = useMemo(() => ({ x: 0, y: 0, z: 0 }), []);
  const cameraForward = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const movementInput = useMemo(() => ({
    forward: false, backward: false, left: false, right: false,
  }), []);
  const axes = useMemo(() => ({ forward: 0, strafe: 0 }), []);
  const gamepadMove = useMemo(() => ({ x: 0, y: 0 }), []);
  const direction = useMemo(() => ({ x: 0, z: 0 }), []);
  const controller = useRef<any>(null);

  const resetInput = useCallback(() => clearInput(input.current), []);

  useEffect(() => {
    const characterController = world.createCharacterController(0.035);
    characterController.setMaxSlopeClimbAngle(Math.PI / 4);
    characterController.setMinSlopeSlideAngle(Math.PI / 6);
    characterController.enableAutostep(0.24, 0.18, false);
    characterController.enableSnapToGround(0.22);
    controller.current = characterController;

    const isEditableTarget = (eventTarget: EventTarget | null) => {
      const element = eventTarget as HTMLElement | null;
      return Boolean(element?.closest?.('input, textarea, select, [contenteditable="true"]'));
    };
    const down = (event: KeyboardEvent) => {
      if (!CONTROLLED_KEYS.has(event.code) || isEditableTarget(event.target)) return;
      event.preventDefault();
      pressInput(input.current, event.code, event.repeat);
    };
    const up = (event: KeyboardEvent) => {
      if (CONTROLLED_KEYS.has(event.code)) releaseInput(input.current, event.code);
    };
    const onVisibilityChange = () => { if (document.hidden) resetInput(); };

    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up);
    window.addEventListener('blur', resetInput);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', resetInput);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resetInput();
      world.removeCharacterController(characterController);
      controller.current = null;
    };
  }, [world, resetInput]);

  /** Rapier itself advances at a fixed 1/60 s step; movement is computed before each step. */
  useBeforePhysicsStep(() => {
    const rigidBody = body.current;
    const characterController = controller.current;
    if (!rigidBody || !characterController) return;
    const controllerStartedAt = typeof performance !== 'undefined' ? performance.now() : 0;

    camera.getWorldDirection(cameraForward);
    cameraForward.y = 0;
    if (cameraForward.lengthSq() > 1e-8) cameraForward.normalize();
    else cameraForward.set(0, 0, -1);

    readMovementInput(input.current.pressed, movementInput);
    movementAxesFromInput(movementInput, axes);
    const gamepad = typeof navigator !== 'undefined'
      ? readGamepadMove(navigator.getGamepads?.(), gamepadMove)
      : null;
    if (gamepad) {
      axes.forward = -gamepad.y;
      axes.strafe = gamepad.x;
    }
    cameraRelativeMoveAxes(cameraForward, axes, direction);

    const sprinting = input.current.pressed.has('ShiftLeft') || input.current.pressed.has('ShiftRight');
    const speed = sprinting ? PLAYER_MOVEMENT.runSpeed : PLAYER_MOVEMENT.walkSpeed;
    const position = rigidBody.translation();
    horizontalVelocity.current.x = THREE.MathUtils.damp(
      horizontalVelocity.current.x, direction.x * speed, PLAYER_MOVEMENT.acceleration, PHYSICS_STEP_SECONDS,
    );
    horizontalVelocity.current.z = THREE.MathUtils.damp(
      horizontalVelocity.current.z, direction.z * speed, PLAYER_MOVEMENT.acceleration, PHYSICS_STEP_SECONDS,
    );
    const velocityX = horizontalVelocity.current.x;
    const velocityZ = horizontalVelocity.current.z;
    currentDirection.current.x = velocityX;
    currentDirection.current.z = velocityZ;

    if (grounded.current && verticalSpeed.current < 0) verticalSpeed.current = -0.5;
    if (consumeJustPressed(input.current, 'Space') && grounded.current) {
      verticalSpeed.current = PLAYER_MOVEMENT.jumpSpeed;
    }
    verticalSpeed.current = Math.max(
      verticalSpeed.current - PLAYER_MOVEMENT.gravity * PHYSICS_STEP_SECONDS,
      -PLAYER_MOVEMENT.terminalVelocity,
    );

    rapierMovement.x = velocityX * PHYSICS_STEP_SECONDS;
    rapierMovement.y = verticalSpeed.current * PHYSICS_STEP_SECONDS;
    rapierMovement.z = velocityZ * PHYSICS_STEP_SECONDS;

    characterController.computeColliderMovement(rigidBody.collider(0), rapierMovement);
    const corrected = characterController.computedMovement();
    grounded.current = characterController.computedGrounded();
    if (grounded.current && verticalSpeed.current < 0) verticalSpeed.current = -0.5;

    target.set(
      position.x + corrected.x,
      position.y + corrected.y,
      position.z + corrected.z,
    );
    rigidBody.setNextKinematicTranslation(target);
    motion.current = THREE.MathUtils.clamp(Math.hypot(velocityX, velocityZ) / PLAYER_MOVEMENT.runSpeed, 0, 1);
    if (controllerStartedAt > 0) recordPhysicsControllerCost(performance.now() - controllerStartedAt);
  });

  useAfterPhysicsStep(() => {
    const position = body.current?.translation();
    if (!position) return;
    positionSnapshot.current[0] = position.x;
    positionSnapshot.current[1] = position.y;
    positionSnapshot.current[2] = position.z;
    onPosition(positionSnapshot.current);
  });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const facingGroup = facing.current;
    if (!facingGroup) return;
    const current = currentDirection.current;
    if (Math.hypot(current.x, current.z) > 0.04) {
      const desiredYaw = Math.atan2(current.x, current.z);
      facingGroup.rotation.y += shortestAngleDelta(facingGroup.rotation.y, desiredYaw)
        * (1 - Math.exp(-PLAYER_MOVEMENT.turnResponsiveness * dt));
    }
    facingGroup.position.y = PLAYER_MOVEMENT.visualRootOffset
      + Math.abs(Math.sin(clock.elapsedTime * 10)) * motion.current * 0.012;
  });

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={initialPosition}
      enabledRotations={[false, false, false]}
    >
      <CapsuleCollider
        args={[PLAYER_COLLIDER.halfHeight, PLAYER_COLLIDER.radius]}
        position={[0, PLAYER_COLLIDER.centerY, 0]}
      />
      <group ref={facing} rotation={[0, initialFacingYaw, 0]} userData={{ ignoreCameraCollision: true }}>
        <BudCharacter motion={motion} />
      </group>
    </RigidBody>
  );
}
