import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getBudEyeLidState, getBudEyePose, type EyeSide } from './budFace';
import { getBudFacePose } from './budExpression';

const eyeSphere = new THREE.SphereGeometry(1, 40, 28);
const irisSphere = new THREE.CircleGeometry(1, 64);
const pupilSphere = new THREE.SphereGeometry(1, 32, 24);
const glintSphere = new THREE.SphereGeometry(1, 18, 14);
const irisRimGeometry = new THREE.TorusGeometry(0.036, 0.0032, 8, 48);

function createIrisTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const center = 128;
  const gradient = context.createRadialGradient(center, center, 15, center, center, 124);
  gradient.addColorStop(0, '#22110e');
  gradient.addColorStop(0.19, '#5d3025');
  gradient.addColorStop(0.48, '#b95d43');
  gradient.addColorStop(0.76, '#8e3d31');
  gradient.addColorStop(1, '#3a211b');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);

  for (let index = 0; index < 144; index += 1) {
    const angle = (index / 144) * Math.PI * 2;
    const inner = 37 + (index % 5) * 2;
    const outer = 88 + ((index * 7) % 29);
    context.beginPath();
    context.moveTo(center + Math.cos(angle) * inner, center + Math.sin(angle) * inner);
    context.lineTo(center + Math.cos(angle) * outer, center + Math.sin(angle) * outer);
    context.strokeStyle = index % 4 === 0 ? 'rgba(238,164,103,0.46)' : 'rgba(57,25,20,0.34)';
    context.lineWidth = index % 3 === 0 ? 2 : 1;
    context.stroke();
  }
  context.beginPath();
  context.arc(center, center, 119, 0, Math.PI * 2);
  context.strokeStyle = 'rgba(39,21,17,0.85)';
  context.lineWidth = 8;
  context.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createLidGeometry(upper: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (upper) {
    shape.moveTo(-0.108, 0.012);
    shape.quadraticCurveTo(0, 0.079, 0.108, 0.012);
    shape.quadraticCurveTo(0.058, -0.002, 0, 0.002);
    shape.quadraticCurveTo(-0.058, -0.002, -0.108, 0.012);
  } else {
    shape.moveTo(-0.105, -0.018);
    shape.quadraticCurveTo(0, -0.067, 0.105, -0.018);
    shape.quadraticCurveTo(0.052, -0.031, 0, -0.033);
    shape.quadraticCurveTo(-0.052, -0.031, -0.105, -0.018);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    curveSegments: 16,
  });
}

function createBrowGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.112, 0.085, 0),
    new THREE.Vector3(-0.055, 0.11, 0.008),
    new THREE.Vector3(0.018, 0.112, 0.012),
    new THREE.Vector3(0.112, 0.078, 0),
  ]);
  return new THREE.TubeGeometry(curve, 28, 0.009, 8, false);
}

const irisTexture = createIrisTexture();
const socketMaterial = new THREE.MeshStandardMaterial({ color: '#253c22', roughness: 0.96 });
const scleraMaterial = new THREE.MeshPhysicalMaterial({ color: '#e8d2bb', roughness: 0.29, clearcoat: 0.42, clearcoatRoughness: 0.2 });
const irisMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', map: irisTexture ?? undefined, roughness: 0.48 });
const pupilMaterial = new THREE.MeshPhysicalMaterial({ color: '#100b0a', roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08 });
const glintMaterial = new THREE.MeshBasicMaterial({ color: '#fff2d9' });
const lidMaterial = new THREE.MeshStandardMaterial({ color: '#658d45', roughness: 0.9 });
const browMaterial = new THREE.MeshStandardMaterial({ color: '#365f2d', roughness: 0.94 });
const lowerLidMaterial = new THREE.MeshStandardMaterial({ color: '#526f3c', roughness: 0.91 });
const tearDuctMaterial = new THREE.MeshStandardMaterial({ color: '#ad6c55', roughness: 0.68 });
const upperLidGeometry = createLidGeometry(true);
const lowerLidGeometry = createLidGeometry(false);
const browGeometry = createBrowGeometry();

/** Layered eye fitted to the flower surface; all motion is applied through refs. */
export function BudEye({ side, motion }: { side: EyeSide; motion: MutableRefObject<number> }) {
  const eyeContent = useRef<THREE.Group>(null);
  const gaze = useRef<THREE.Group>(null);
  const upperLid = useRef<THREE.Mesh>(null);
  const lowerLid = useRef<THREE.Mesh>(null);
  const brow = useRef<THREE.Group>(null);
  const pose = useMemo(() => getBudEyePose(side), [side]);

  useFrame(({ clock }) => {
    const face = getBudFacePose(clock.elapsedTime + (side === -1 ? 0 : 0.014), motion.current);
    const lids = getBudEyeLidState(face.blink);
    if (eyeContent.current) eyeContent.current.scale.y = lids.eyeScaleY;
    if (gaze.current) {
      gaze.current.position.x = side * -0.011 + face.gazeX;
      gaze.current.position.y = face.gazeY;
    }
    if (upperLid.current) {
      upperLid.current.position.y = 0.008 - face.blink * 0.018 + face.browLift;
      upperLid.current.scale.y = 1 + face.blink * 0.58;
    }
    if (lowerLid.current) {
      lowerLid.current.position.y = -0.004 + face.blink * 0.014;
      lowerLid.current.scale.y = 1 + face.blink * 0.3;
    }
    if (brow.current) brow.current.rotation.z = side * face.browLift * 0.7;
  });

  return (
    <group position={pose.position} rotation={pose.rotation}>
      <mesh geometry={eyeSphere} material={socketMaterial} position={[0, 0, -0.004]} scale={[0.122, 0.082, 0.034]} />
      <group ref={eyeContent}>
        <mesh geometry={eyeSphere} material={scleraMaterial} position={[0, 0, 0.004]} scale={[0.105, 0.065, 0.030]} />
        <group ref={gaze}>
          <mesh geometry={irisSphere} material={irisMaterial} position={[0, -0.012, 0.036]} scale={[0.038, 0.044, 1]} />
          <mesh geometry={irisRimGeometry} material={socketMaterial} position={[0, -0.012, 0.037]} scale={[1.06, 1.22, 0.42]} />
          <mesh geometry={pupilSphere} material={pupilMaterial} position={[0, -0.015, 0.042]} scale={[0.018, 0.028, 0.008]} />
          <mesh geometry={glintSphere} material={glintMaterial} position={[-side * 0.009, 0.002, 0.049]} scale={[0.0065, 0.008, 0.0035]} />
          <mesh geometry={glintSphere} material={glintMaterial} position={[side * 0.009, -0.025, 0.047]} scale={[0.003, 0.004, 0.002]} />
        </group>
      </group>
      <mesh ref={upperLid} geometry={upperLidGeometry} material={lidMaterial} position={[0, 0.008, 0.031]} />
      <mesh ref={lowerLid} geometry={lowerLidGeometry} material={lowerLidMaterial} position={[0, -0.004, 0.03]} />
      <group ref={brow} position={[0, 0.002, 0.012]}>
        <mesh geometry={browGeometry} material={browMaterial} />
      </group>
      <mesh geometry={glintSphere} material={tearDuctMaterial} position={[side * -0.098, -0.008, 0.025]} scale={[0.009, 0.008, 0.006]} />
    </group>
  );
}
