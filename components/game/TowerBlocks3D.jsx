'use client';
// components/game/TowerBlocks3D.jsx — Arena 3D interaktif Tower Blocks (Uno Balok 3D) dengan Three.js:
// - Menara balok 3D asli berputar 90° tiap tingkat, tepian bevel ExtrudeGeometry + tekstur label CanvasTexture (1-4, ⊘, ⇄, +2, ★)
// - Meja studio multi-bagian (alas batu, cincin kuningan metalik, dek kayu radial, bayangan kontak) + RoomEnvironment PBR
// - OrbitControls (putar 360° & zoom dengan sentuh/mouse) + Raycasting pilih balok langsung di ruang 3D
// - Animasi cabut balok meluncur keluar + fisika runtuh 3D dengan gravitasi & pantulan meja saat menara roboh!
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { labelBlok } from '@/engine/games/towerBlocks.js';
import { getar, putarSuara } from '@/lib/efek';

const BLOCK_W = 0.88;
const BLOCK_H = 0.52;
const BLOCK_L = 2.74;
const BLOCK_GAP_XZ = 0.04;
const STEP_X = BLOCK_W + BLOCK_GAP_XZ;

const PALET_WARNA = {
  merah: { hex: '#EF4444', gelap: '#991B1B', teks: '#FFFFFF', nama: 'Merah' },
  biru: { hex: '#2563EB', gelap: '#1E3A8A', teks: '#FFFFFF', nama: 'Biru' },
  hijau: { hex: '#10B981', gelap: '#065F46', teks: '#FFFFFF', nama: 'Hijau' },
  kuning: { hex: '#FACC15', gelap: '#A16207', teks: '#0F172A', nama: 'Kuning' },
  ungu: { hex: '#7C3AED', gelap: '#4C1D95', teks: '#FFFFFF', nama: 'Wild' },
};

const _vec3 = new THREE.Vector3();

function deteksiSoftwareWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buatGeometriBalokBevel() {
  const w = BLOCK_W * 0.94;
  const h = BLOCK_H * 0.92;
  const r = 0.055;
  const shape = new THREE.Shape();
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);

  const depth = BLOCK_L - 0.06;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  return geo;
}

function buatTeksturMejaKayu(maxAniso = 4) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 256);
  grad.addColorStop(0, '#9A6338');
  grad.addColorStop(0.6, '#7C4B27');
  grad.addColorStop(1, '#583318');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Serat kayu melingkar halus
  ctx.strokeStyle = 'rgba(30, 15, 5, 0.14)';
  for (let r = 18; r < 252; r += 9) {
    ctx.lineWidth = r % 27 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Panduan posisi tapak 3x3 balok di pusat meja
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 88, cy - 88, 176, 176);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buatTeksturSimbol(warnaId, teksSimbol, maxAniso = 4) {
  const st = PALET_WARNA[warnaId] || PALET_WARNA.ungu;
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Latar badge oval bergaya Uno
  ctx.fillStyle = st.hex;
  ctx.fillRect(0, 0, 192, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 176, 112);

  ctx.save();
  ctx.translate(96, 64);
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 38, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();
  ctx.restore();

  ctx.font = '900 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillText(teksSimbol, 99, 68);
  ctx.fillStyle = st.teks;
  ctx.fillText(teksSimbol, 96, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export default function TowerBlocks3D({
  fase,
  menara = [],
  targetBlok,
  bebasPilih = false,
  goyang = 0,
  ketat = false,
  giliranSaya = false,
  penonton = false,
  terakhirAksi = '',
  robohOlehNama = null,
  alasanRoboh = '',
  onTarik, // ({ tingkat, slot, presisi }) => void
}) {
  const mountRef = useRef(null);
  const popupRef = useRef(null);
  const [pilihan, setPilihan] = useState(null); // { t, slot, blok }

  const pilihanRef = useRef(null);
  pilihanRef.current = pilihan;

  const propsRef = useRef({
    fase, menara, targetBlok, bebasPilih, goyang, ketat, giliranSaya, penonton,
  });
  propsRef.current = {
    fase, menara, targetBlok, bebasPilih, goyang, ketat, giliranSaya, penonton,
  };

  const resetCamRef = useRef(null);
  const onTarikRef = useRef(onTarik);
  onTarikRef.current = onTarik;

  // Reset pilihan bila giliran, target, atau menara berubah
  useEffect(() => {
    setPilihan(null);
  }, [giliranSaya, menara.length, fase, targetBlok?.id]);

  const konfirmasiTarik = (target = pilihan) => {
    if (!target || !giliranSaya) return;
    getar(22, 'impactMedium');
    putarSuara('selectBlobby', { volume: 0.8 });
    setPilihan(null);
    onTarik?.({ tingkat: target.t, slot: target.slot });
  };

  // Inisialisasi & Loop Three.js (terisolasi dalam mountRef)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const isSoftwareGl = deteksiSoftwareWebGL();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 4;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1628');
    scene.fog = new THREE.Fog('#0E1628', 15, 42);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const initLevels = propsRef.current.menara?.length || 12;
    const initCenterY = Math.max(2.4, initLevels * BLOCK_H * 0.48);
    const initDist = Math.max(7.4, 4.4 + initLevels * 0.34);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 90);
    camera.position.set(initDist * 0.78, initCenterY + 3.2, initDist);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 28;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, initCenterY, 0);

    let penggunaSedangOrbit = false;
    controls.addEventListener('start', () => {
      penggunaSedangOrbit = true;
    });
    controls.addEventListener('end', () => {
      penggunaSedangOrbit = false;
    });

    resetCamRef.current = () => {
      const levels = propsRef.current.menara?.length || 12;
      const h = Math.max(2.4, levels * BLOCK_H * 0.48);
      const d = Math.max(7.4, 4.4 + levels * 0.34);
      camera.position.set(d * 0.78, h + 3.2, d);
      controls.target.set(0, h, 0);
      controls.update();
    };

    // Pencahayaan studio hangat/dingin (key, hemi fill, rim)
    const hemi = new THREE.HemisphereLight('#93C5FD', '#1E1B4B', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.2);
    keyLight.position.set(7, 15, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 34;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 14;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.9);
    rimLight.position.set(-8, 7, -7);
    scene.add(rimLight);

    // Panggung Meja Studio Multi-Bagian (THREE.Group, pivot alas y = 0)
    const studioGroup = new THREE.Group();
    const kayuTex = buatTeksturMejaKayu(maxAniso);

    const floorPlane = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({ color: '#0B1220', roughness: 0.92, metalness: 0.05 })
    );
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.78;
    floorPlane.receiveShadow = true;
    studioGroup.add(floorPlane);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.55, 3.9, 0.44, 48),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72, metalness: 0.18 })
    );
    plinth.position.y = -0.54;
    plinth.receiveShadow = true;
    studioGroup.add(plinth);

    const brassRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.48, 0.07, 16, 64),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.24, metalness: 0.88 })
    );
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = -0.04;
    studioGroup.add(brassRim);

    const tableDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.45, 3.45, 0.3, 48),
      new THREE.MeshStandardMaterial({ map: kayuTex, roughness: 0.42, metalness: 0.06 })
    );
    tableDeck.position.y = -0.15;
    tableDeck.receiveShadow = true;
    studioGroup.add(tableDeck);

    scene.add(studioGroup);

    // Grup Menara 3D (berayun di dasar y = 0)
    const towerPivot = new THREE.Group();
    scene.add(towerPivot);

    const geoBalok = buatGeometriBalokBevel();
    const geoBadge = new THREE.PlaneGeometry(0.68, 0.42);
    const cacheMatBalok = {};
    const cacheTexSimbol = {};

    const getMatBalok = (warnaId) => {
      if (!cacheMatBalok[warnaId]) {
        const st = PALET_WARNA[warnaId] || PALET_WARNA.ungu;
        cacheMatBalok[warnaId] = new THREE.MeshPhysicalMaterial({
          color: st.hex,
          roughness: 0.26,
          metalness: 0.05,
          clearcoat: 0.72,
          clearcoatRoughness: 0.2,
          emissive: new THREE.Color('#000000'),
          emissiveIntensity: 0,
        });
      }
      return cacheMatBalok[warnaId];
    };

    const getMatSimbol = (warnaId, teks) => {
      const k = `${warnaId}_${teks}`;
      if (!cacheTexSimbol[k]) {
        const tex = buatTeksturSimbol(warnaId, teks, maxAniso);
        cacheTexSimbol[k] = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.35,
          metalness: 0.04,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
      }
      return cacheTexSimbol[k];
    };

    // Peta mesh balok berdasarkan ID balok agar animasi antar-update mulus!
    const blokObjMap = new Map(); // id -> { group, hitMesh, bodyMat, targetPos, targetRotY, curPos, physicsVel, physicsRotVel }
    let clickableHits = [];
    let kunciMenara = '';
    let prevMenaraRef = null;
    let sudahRobohPhysics = false;

    const bangunAtauPerbaruiMenara = () => {
      const { menara: list, giliranSaya: gSaya, penonton: pen, fase: fs } = propsRef.current;
      const sel = pilihanRef.current;

      const hidupSet = new Set();
      clickableHits = [];

      list.forEach((layer, tIdx) => {
        const putar90 = tIdx % 2 === 1;
        const yPos = BLOCK_H * 0.5 + tIdx * BLOCK_H;

        layer.blok.forEach((b, sIdx) => {
          if (!b) return;
          hidupSet.add(b.id);
          const xLokal = (sIdx - 1) * STEP_X;
          let tx = putar90 ? 0 : xLokal;
          let tz = putar90 ? xLokal : 0;

          const sedangDipilih = sel?.t === tIdx && sel?.slot === sIdx;
          if (sedangDipilih) {
            // Geser keluar setengah balok ke sisi luar agar terlihat ditarik!
            const arahKeluar = sIdx === 0 ? -0.95 : sIdx === 2 ? 0.95 : 1.05;
            if (putar90) tx += arahKeluar;
            else tz += arahKeluar;
          }

          let ent = blokObjMap.get(b.id);
          if (!ent) {
            const grp = new THREE.Group();
            const matUtama = getMatBalok(b.warna).clone();
            const meshBody = new THREE.Mesh(geoBalok, matUtama);
            meshBody.castShadow = !isSoftwareGl;
            meshBody.receiveShadow = true;

            const teks = labelBlok(b);
            const matLabel = getMatSimbol(b.warna, teks);

            // Pasang label simbol di kedua ujung balok agar terbaca dari segala arah putaran kamera
            const badge1 = new THREE.Mesh(geoBadge, matLabel);
            badge1.position.set(0, 0, BLOCK_L * 0.5 + 0.008);
            meshBody.add(badge1);

            const badge2 = new THREE.Mesh(geoBadge, matLabel);
            badge2.position.set(0, 0, -(BLOCK_L * 0.5 + 0.008));
            badge2.rotation.y = Math.PI;
            meshBody.add(badge2);

            // Label juga di sisi luar kanan & kiri untuk balok pinggir
            const badgeSideR = new THREE.Mesh(geoBadge, matLabel);
            badgeSideR.position.set(BLOCK_W * 0.47 + 0.006, 0, 0);
            badgeSideR.rotation.y = Math.PI / 2;
            badgeSideR.scale.set(1.15, 0.9, 1);
            meshBody.add(badgeSideR);

            const badgeSideL = new THREE.Mesh(geoBadge, matLabel);
            badgeSideL.position.set(-(BLOCK_W * 0.47 + 0.006), 0, 0);
            badgeSideL.rotation.y = -Math.PI / 2;
            badgeSideL.scale.set(1.15, 0.9, 1);
            meshBody.add(badgeSideL);

            meshBody.userData.blokInfo = { t: tIdx, slot: sIdx, blok: b };
            grp.add(meshBody);
            // Muncul dari atas menara saat baru ditempatkan di puncak
            grp.position.set(tx, yPos + (tIdx >= list.length - 1 ? 2.4 : 0), tz);
            grp.rotation.y = putar90 ? Math.PI / 2 : 0;
            towerPivot.add(grp);

            ent = {
              group: grp,
              hitMesh: meshBody,
              bodyMat: matUtama,
              targetPos: new THREE.Vector3(tx, yPos, tz),
              targetRotY: putar90 ? Math.PI / 2 : 0,
              physicsVel: null,
              physicsRotVel: null,
            };
            blokObjMap.set(b.id, ent);
          }

          ent.hitMesh.userData.blokInfo = { t: tIdx, slot: sIdx, blok: b };
          ent.targetPos.set(tx, yPos, tz);
          ent.targetRotY = putar90 ? Math.PI / 2 : 0;

          const bisaKlik = fs === 'main' && gSaya && !pen;
          ent.hitMesh.userData.bisaKlik = bisaKlik;

          if (bisaKlik) clickableHits.push(ent.hitMesh);

          if (sedangDipilih) {
            ent.bodyMat.emissive.set('#FFFFFF');
            ent.bodyMat.emissiveIntensity = 0.36;
          } else {
            ent.bodyMat.emissive.set('#000000');
            ent.bodyMat.emissiveIntensity = 0;
          }
        });
      });

      // Bersihkan balok yang tak lagi ada (bila game di-reset)
      for (const [id, ent] of blokObjMap.entries()) {
        if (!hidupSet.has(id)) {
          towerPivot.remove(ent.group);
          ent.bodyMat.dispose();
          blokObjMap.delete(id);
        }
      }

      // Aktifkan fisika runtuh 3D sekali saat masuk fase 'roboh'
      if (fs === 'roboh' && !sudahRobohPhysics) {
        sudahRobohPhysics = true;
        for (const ent of blokObjMap.values()) {
          const p = ent.group.position;
          const dirX = p.x + (Math.random() - 0.5) * 2.2;
          const dirZ = p.z + (Math.random() - 0.5) * 2.2;
          const len = Math.max(0.3, Math.hypot(dirX, dirZ));
          const speed = 2.6 + Math.random() * 4.2 + p.y * 0.25;
          ent.physicsVel = new THREE.Vector3(
            (dirX / len) * speed,
            1.2 + Math.random() * 3.8,
            (dirZ / len) * speed
          );
          ent.physicsRotVel = new THREE.Vector3(
            (Math.random() - 0.5) * 7,
            (Math.random() - 0.5) * 6,
            (Math.random() - 0.5) * 7
          );
        }
      } else if (fs !== 'roboh') {
        sudahRobohPhysics = false;
      }
    };

    // Raycasting Tap vs Orbit Drag
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const perbaruiPosisiPopup = () => {
      const pop = popupRef.current;
      const sel = pilihanRef.current;
      if (!pop || !sel) return;
      const ent = blokObjMap.get(sel.blok.id);
      if (!ent) return;
      ent.group.getWorldPosition(_vec3);
      _vec3.project(camera);
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      const sx = (_vec3.x * 0.5 + 0.5) * w;
      const sy = (-_vec3.y * 0.5 + 0.5) * h;
      const popW = 164;
      const popH = 112;
      const keKiri = sx > w * 0.58;
      const px = Math.max(12, Math.min(w - popW - 12, keKiri ? sx - popW - 28 : sx + 32));
      const py = Math.max(64, Math.min(h - popH - 16, sy - popH * 0.5));
      pop.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0)`;
    };

    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 14) return; // Pengguna sedang menggeser orbit kamera, bukan mengetuk balok
      if (propsRef.current.fase !== 'main' || !propsRef.current.giliranSaya || propsRef.current.penonton) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      towerPivot.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableHits, true);
      if (hits.length > 0) {
        let hitObj = hits[0].object;
        while (hitObj && !hitObj.userData?.blokInfo) {
          hitObj = hitObj.parent;
        }
        const info = hitObj?.userData?.blokInfo;
        if (info) {
          putarSuara('panelTap1', { volume: 0.65 });
          getar(12, 'impactLight');
          const selBaru = { t: info.t, slot: info.slot, blok: info.blok };
          pilihanRef.current = selBaru;
          setPilihan(selBaru);
          requestAnimationFrame(perbaruiPosisiPopup);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let berhenti = false;

    function afterDraw(cb) {
      const gl = renderer.getContext();
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (berhenti) {
          gl.deleteSync?.(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (berhenti) return;
      const dt = Math.min(0.05, clock.getDelta());
      const tNow = clock.elapsedTime;
      const curP = propsRef.current;

      // Periksa perubahan menara/giliran/pilihan
      const kunciBaru = `${curP.menara.length}|${curP.fase}|${curP.giliranSaya}|${curP.targetBlok?.id || ''}|${pilihanRef.current?.blok?.id || ''}`;
      if (kunciBaru !== kunciMenara || curP.menara !== prevMenaraRef) {
        kunciMenara = kunciBaru;
        prevMenaraRef = curP.menara;
        bangunAtauPerbaruiMenara();
      }

      // Animasi goyangan menara saat bermain
      if (curP.fase === 'main') {
        const gAmp = (curP.goyang / 100) * 0.085;
        const targetZ = Math.sin(tNow * 2.2) * gAmp;
        const targetX = Math.cos(tNow * 1.7) * gAmp * 0.7;
        towerPivot.rotation.z = THREE.MathUtils.damp(towerPivot.rotation.z, targetZ, 6, dt);
        towerPivot.rotation.x = THREE.MathUtils.damp(towerPivot.rotation.x, targetX, 6, dt);
      } else if (curP.fase === 'roboh') {
        towerPivot.rotation.z = THREE.MathUtils.damp(towerPivot.rotation.z, 0, 5, dt);
        towerPivot.rotation.x = THREE.MathUtils.damp(towerPivot.rotation.x, 0, 5, dt);
      }

      // Update posisi tiap balok 3D
      for (const ent of blokObjMap.values()) {
        if (curP.fase === 'roboh' && ent.physicsVel) {
          ent.physicsVel.y -= 19 * dt;
          _vec3.copy(ent.physicsVel).multiplyScalar(dt);
          ent.group.position.add(_vec3);
          ent.group.rotation.x += ent.physicsRotVel.x * dt;
          ent.group.rotation.y += ent.physicsRotVel.y * dt;
          ent.group.rotation.z += ent.physicsRotVel.z * dt;
          if (ent.group.position.y < 0.22 && ent.physicsVel.y < 0) {
            ent.group.position.y = 0.22;
            ent.physicsVel.y *= -0.38;
            ent.physicsVel.x *= 0.72;
            ent.physicsVel.z *= 0.72;
            ent.physicsRotVel.multiplyScalar(0.65);
          }
        } else {
          ent.group.position.x = THREE.MathUtils.damp(ent.group.position.x, ent.targetPos.x, 12, dt);
          ent.group.position.y = THREE.MathUtils.damp(ent.group.position.y, ent.targetPos.y, 10, dt);
          ent.group.position.z = THREE.MathUtils.damp(ent.group.position.z, ent.targetPos.z, 12, dt);
          ent.group.rotation.x = THREE.MathUtils.damp(ent.group.rotation.x, 0, 10, dt);
          ent.group.rotation.y = THREE.MathUtils.damp(ent.group.rotation.y, ent.targetRotY, 12, dt);
          ent.group.rotation.z = THREE.MathUtils.damp(ent.group.rotation.z, 0, 10, dt);
        }
      }

      // Sesuaikan tinggi target kamera otomatis mengikuti tinggi menara jika tidak sedang di-drag user
      if (!penggunaSedangOrbit && curP.fase === 'main') {
        const tinggiTengah = Math.max(2.2, (curP.menara.length * BLOCK_H) * 0.5);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, tinggiTengah, 3.5, dt);
      }

      controls.update();
      renderer.render(scene, camera);
      perbaruiPosisiPopup();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    bangunAtauPerbaruiMenara();
    tick();

    return () => {
      berhenti = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      geoBalok.dispose();
      geoBadge.dispose();
      kayuTex.dispose();
      Object.values(cacheMatBalok).forEach((m) => m.dispose());
      Object.values(cacheTexSimbol).forEach((m) => { m.map?.dispose(); m.dispose(); });
      blokObjMap.forEach((ent) => ent.bodyMat.dispose());
      scene.environment?.dispose?.();
      renderer.dispose();
    };
  }, []);

  const pilihanStyle = pilihan ? PALET_WARNA[pilihan.blok.warna] || PALET_WARNA.ungu : null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E1628] text-white">
      {/* Kanvas 3D Three.js Terisolasi */}
      <div ref={mountRef} className="h-full w-full touch-none" />

      {/* Layar Kecil Mengambang di Samping Balok yang Diketuk */}
      {fase === 'main' && giliranSaya && !penonton && pilihan && (
        <div
          ref={popupRef}
          style={{ left: 0, top: 0 }}
          className="absolute z-30"
        >
          <div
            style={{ background: 'rgba(15, 23, 42, 0.95)' }}
            className="anim-pop flex w-[164px] flex-col gap-2 rounded-2xl border border-white/25 p-2.5 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <span
                style={{ background: pilihanStyle?.hex || '#7C3AED', color: pilihanStyle?.teks || '#FFFFFF' }}
                className="grid h-7 w-9 shrink-0 place-items-center rounded-lg border border-white/30 text-xs font-black"
              >
                {labelBlok(pilihan.blok)}
              </span>
              <span className="truncate text-xs font-extrabold text-white">
                {pilihanStyle?.nama || 'Wild'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => konfirmasiTarik(pilihan)}
              className="min-h-[38px] w-full rounded-xl bg-emerald-500 px-3 text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
            >
              Tarik
            </button>

            <button
              type="button"
              onClick={() => {
                putarSuara('panelTap1', { volume: 0.5 });
                setPilihan(null);
              }}
              className="min-h-[34px] w-full rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-slate-200 transition hover:bg-white/20 active:scale-95"
            >
              Tidak jadi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
