// Şehir fonu: oynanan alanın doğusu ve kuzeyinde alçak bloklar + uzakta Bayraklı benzeri kuleler (2 çizim çağrısı)
import * as THREE from '../js/three.module.min.js';
import { scene, tm, rnd } from './k.js';

const M = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const COLS = [0xf2ede3, 0xe8e0d0, 0xdcd6cc, 0xeadbc8, 0xf1e2d6, 0xd9cfc2];
const spots = [];
// doğu kuşağı (park + Alsancak arkası), kuzey kuşağı (Alsancak limanı tarafı)
for (let z = -470; z < 70; z += 9) for (let k = 0; k < 3; k++) { const x = (z > -268 && z < -144 ? 236 : 146) + k * 13 + rnd() * 6; spots.push([x, z + rnd() * 4, 8 + rnd() * 5, 6 + rnd() * 16 + k * 4]); }
for (let x = -20; x < 240; x += 9) for (let k = 0; k < 3; k++) spots.push([x + rnd() * 4, -428 - k * 13 - rnd() * 6, 8 + rnd() * 5, 6 + rnd() * 16 + k * 4]);
const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), tm(0xffffff), spots.length);
spots.forEach(([x, z, w, h], i) => { M.compose(V.set(x, 0, z), Q.setFromAxisAngle(V.clone().set(0, 1, 0), (rnd() - .5) * .2), S.set(w, h, w * (.8 + rnd() * .5))); blocks.setMatrixAt(i, M); blocks.setColorAt(i, C.setHex(COLS[i % COLS.length])); });
blocks.receiveShadow = false; scene.add(blocks);
// Bayraklı kuleleri (kuzeydoğu, uzak)
const TW = [];
for (let i = 0; i < 9; i++) TW.push([250 + i * 14 + rnd() * 8, -500 - rnd() * 60, 10 + rnd() * 4, 60 + rnd() * 70]);
const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), tm(0xffffff), TW.length);
TW.forEach(([x, z, w, h], i) => { M.compose(V.set(x, 0, z), Q.identity(), S.set(w, h, w)); towers.setMatrixAt(i, M); towers.setColorAt(i, C.setHex([0x9fc3d6, 0xb7d3e0, 0x8fb4c9][i % 3])); });
scene.add(towers);
