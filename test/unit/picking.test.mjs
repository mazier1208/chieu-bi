import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/vendor/three.js';
import { Stage } from '../../public/js/scene/stage.js';

test('Chọn 64 ô theo mặt sàn từ nhiều góc nhìn, kể cả khi có quân chắn tia', () => {
  const camera = new THREE.PerspectiveCamera(45, 1.5, 0.1, 100);
  const stage = Object.assign(Object.create(Stage.prototype), { camera, rig: { size: [1200, 800] } });
  Object.defineProperty(stage, 'pieces', { get() { throw Error('Không được dò mô hình'); } });
  for (const [x, y, z] of [[0, 12, 10], [0, 12, -10], [10, 8, 10], [-12, 7, 0], [0, 15, 0]]) {
    camera.position.set(x, y, z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (let rank = 0; rank < 8; rank++) for (let file = 0; file < 8; file++) {
      for (const offset of [0, -0.49, 0.49]) {
        const p = new THREE.Vector3(file - 3.5 + offset, 0, 3.5 - rank + offset).project(camera);
        const k = stage.pick((1 + p.x) * 600, (1 - p.y) * 400);
        assert.equal(k.board, rank * 16 + file);
      }
    }
  }
});

test('Ngoài bàn vẫn trả điểm kéo, tia song song hoặc hướng lên không chọn ô', () => {
  const pick = (x, y) => Stage.prototype.pick.call({ ray: () => ({
    origin: { x, y: 5, z: 0 }, direction: { x: 0, y, z: 0 },
  }) }, 0, 0);
  assert.deepEqual(pick(4.01, -1), { board: -1, point: [4.01, 0] });
  for (const dy of [0, 1]) assert.deepEqual(pick(0, dy), { board: -1, point: null });
});
