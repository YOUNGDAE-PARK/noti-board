import * as THREE from 'three';
import { ROOM_COLORS } from '../data/campusData.js';

function inferFurnitureType(room) {
  if (room.furn) return room.furn;
  const n = room.name;
  if (/^\d-\d반|^\d{3}호/.test(n)) return 'classroom';
  if (/실습실|컴퓨터|프로젝트|멀티미디어|방송실|과학실|휴머노이드|KT실/.test(n)) return 'lab';
  if (/도서관|열람실|독서실/.test(n)) return 'library';
  if (/급식실|매점|휴게실/.test(n)) return 'cafeteria';
  if (/대강당|시청각실|세미나실|음악실/.test(n)) return 'auditorium';
  if (/교무실|교장실|행정실|사무실|관리실|상담실|Wee/.test(n)) return 'office';
  return 'none';
}

function buildDesksGrid(container, room, floorY, { isLab = false } = {}) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  const cols = Math.max(2, Math.floor((room.w - 1.2) / 1.4));
  const rows = Math.max(2, Math.floor((room.d - 1.4) / 1.2));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = room.x - room.w / 2 + 1.0 + c * ((room.w - 2.0) / Math.max(1, cols - 1));
      const dz = room.z - room.d / 2 + 1.2 + r * ((room.d - 2.2) / Math.max(1, rows - 1));
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.55, 0.5),
        isLab ? deskMat : woodMat
      );
      desk.position.set(dx, floorY + 0.3, dz);
      container.add(desk);
      if (isLab) {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.08), darkMat);
        mon.position.set(dx, floorY + 0.72, dz - 0.12);
        container.add(mon);
      }
    }
  }
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(2.6, room.w * 0.55), 0.9, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x14532d })
  );
  board.position.set(room.x, floorY + 1.1, room.z - room.d / 2 + 0.2);
  container.add(board);
}

const FURNITURE_BUILDERS = {
  classroom: (c, r, y) => buildDesksGrid(c, r, y, { isLab: false }),
  lab: (c, r, y) => buildDesksGrid(c, r, y, { isLab: true }),
  library: (container, room, floorY) => {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const shelves = Math.max(2, Math.floor((room.w - 1.2) / 1.8));
    for (let i = 0; i < shelves; i++) {
      const sx = room.x - room.w / 2 + 1.1 + i * 1.7;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, room.d * 0.55), woodMat);
      shelf.position.set(sx, floorY + 0.8, room.z);
      container.add(shelf);
    }
  },
  cafeteria: (container, room, floorY) => {
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
    const rows = Math.max(2, Math.floor((room.d - 1) / 1.5));
    const cols = Math.max(2, Math.floor((room.w - 1.5) / 2.2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = room.x - room.w / 2 + 1.2 + c * ((room.w - 2.4) / Math.max(1, cols - 1));
        const tz = room.z - room.d / 2 + 1.0 + r * ((room.d - 2.0) / Math.max(1, rows - 1));
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.75), deskMat);
        tbl.position.set(tx, floorY + 0.28, tz);
        container.add(tbl);
      }
    }
  },
  auditorium: (container, room, floorY) => {
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });
    const rows = Math.max(3, Math.floor((room.d - 1.5) / 1.2));
    for (let r = 0; r < rows; r++) {
      const rz = room.z - room.d / 2 + 1.0 + r * ((room.d - 2.0) / Math.max(1, rows - 1));
      const rowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(room.w * 0.75, 0.4 + r * 0.08, 0.65),
        seatMat
      );
      rowMesh.position.set(room.x, floorY + 0.25 + r * 0.04, rz);
      container.add(rowMesh);
    }
  },
  office: (container, room, floorY) => {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(room.w * 0.55, 0.55, room.d * 0.45), woodMat);
    tbl.position.set(room.x, floorY + 0.3, room.z);
    container.add(tbl);
  },
  dorm: (container, room, floorY) => {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    [-room.w * 0.28, 0, room.w * 0.28].forEach((ox) => {
      const bunk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 2.2), woodMat);
      bunk.position.set(room.x + ox, floorY + 0.8, room.z);
      container.add(bunk);
    });
  },
  gym_court: (container, room, floorY) => {
    const courtFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(room.w * 0.85, room.d * 0.82),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
    );
    courtFloor.rotation.x = -Math.PI / 2;
    courtFloor.position.set(room.x, floorY + 0.12, room.z);
    container.add(courtFloor);
  },
  pingpong: (container, room, floorY) => buildSportsTables(container, room, floorY, 0x1d4ed8),
  billiard: (container, room, floorY) => buildSportsTables(container, room, floorY, 0x15803d),
  squash: (container, room, floorY) => buildActivityBoxes(container, room, floorY, 0xf59e0b),
  fitness: (container, room, floorY) => buildActivityBoxes(container, room, floorY, 0x475569),
};

function buildSportsTables(container, room, floorY, colorHex) {
  [-1.4, 1.4].forEach((oz) => {
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.65, 1.3),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 })
    );
    tbl.position.set(room.x, floorY + 0.36, room.z + oz);
    container.add(tbl);
  });
}

function buildActivityBoxes(container, room, floorY, colorHex) {
  [-1.6, 1.6].forEach((ox) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.9, 2.2),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 })
    );
    box.position.set(room.x + ox, floorY + 0.5, room.z);
    container.add(box);
  });
}

export function createRoomMesh(room, floorY, createLabelSprite, height = 2.4) {
  const roomGroup = new THREE.Group();
  const baseColor = ROOM_COLORS[room.type] || 0x94a3b8;

  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(room.w - 0.18, 0.14, room.d - 0.18),
    new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.75, metalness: 0.05 })
  );
  floorMesh.position.set(room.x, floorY + 0.07, room.z);
  floorMesh.receiveShadow = true;
  floorMesh.userData = { roomName: room.name, roomType: room.type };

  const wallBox = new THREE.Mesh(
    new THREE.BoxGeometry(room.w - 0.18, height, room.d - 0.18),
    new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.6,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );
  wallBox.position.set(room.x, floorY + height / 2, room.z);
  wallBox.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(wallBox.geometry),
      new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })
    )
  );

  const builder = FURNITURE_BUILDERS[inferFurnitureType(room)];
  if (builder) builder(roomGroup, room, floorY);

  roomGroup.add(floorMesh, wallBox);

  const lbl = createLabelSprite(room.name, 'rgba(15,23,42,0.86)', '#f8fafc', 0.62);
  lbl.position.set(room.x, floorY + height + 0.9, room.z);
  return { mesh: floorMesh, group: roomGroup, lbl };
}

export function createGableRoofGeo(spanWidth, height, ridgeLength, ridgeAxis = 'z') {
  const sh = new THREE.Shape();
  sh.moveTo(-spanWidth / 2, 0);
  sh.lineTo(spanWidth / 2, 0);
  sh.lineTo(0, height);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: ridgeLength, bevelEnabled: false });
  geo.translate(0, 0, -ridgeLength / 2);
  if (ridgeAxis === 'x') {
    geo.rotateY(Math.PI / 2);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createHippedRoofGeo(width, depth, height, ridgeZ = 4.2) {
  const hw = width / 2;
  const hd = depth / 2;
  const hr = ridgeZ / 2;
  const FL = [-hw, 0, hd];
  const FR = [hw, 0, hd];
  const BR = [hw, 0, -hd];
  const BL = [-hw, 0, -hd];
  const RF = [0, height, hr];
  const RB = [0, height, -hr];

  const positions = new Float32Array([
    ...FL, ...FR, ...RF,
    ...BR, ...BL, ...RB,
    ...BL, ...FL, ...RF,
    ...BL, ...RF, ...RB,
    ...FR, ...BR, ...RB,
    ...FR, ...RB, ...RF,
    ...FL, ...BL, ...BR,
    ...FL, ...BR, ...FR,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
