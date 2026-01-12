
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { MoodType, Voxel } from '../services/gemini';

interface Scene3DProps {
  mood: MoodType;
  customVoxels?: Voxel[] | null;
  isLoading?: boolean;
  isNight?: boolean;
}

const Scene3D: React.FC<Scene3DProps> = ({ mood, customVoxels, isLoading, isNight }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const moodRef = useRef<MoodType>(mood);
  const isNightRef = useRef<boolean>(!!isNight);
  const voxelGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    isNightRef.current = !!isNight;
  }, [isNight]);

  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(10, 8, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 10;
    controls.maxDistance = 25;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;

    // --- Mood Colors Configuration ---
    const moodConfigs = {
      neutral: { bg: 0x1a1c2c, light: 0xffd9b3, intensity: 1.5, catSpeed: 1.0 },
      happy: { bg: 0x2a2c4c, light: 0xffffcc, intensity: 2.2, catSpeed: 1.8 },
      sad: { bg: 0x0a1020, light: 0xb3c6ff, intensity: 1.0, catSpeed: 0.6 },
      anxious: { bg: 0x1e1e1e, light: 0xffe6e6, intensity: 1.8, catSpeed: 1.2 },
      tired: { bg: 0x050510, light: 0x8080ff, intensity: 0.6, catSpeed: 0.4 },
      excited: { bg: 0x303c5c, light: 0xfffaaa, intensity: 3.0, catSpeed: 2.5 },
    };

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(moodConfigs.neutral.light, 80, 50);
    pointLight.position.set(5, 8, 5);
    pointLight.castShadow = true;
    scene.add(pointLight);

    const fillLight = new THREE.DirectionalLight(0xffccaa, 0.5);
    fillLight.position.set(-10, 10, 10);
    scene.add(fillLight);

    // --- Helpers ---
    const createPlant = (x: number, z: number, scale: number) => {
      const plantGroup = new THREE.Group();
      const potGeo = new THREE.CylinderGeometry(0.8, 0.6, 1.5, 16);
      const potMat = new THREE.MeshStandardMaterial({ color: 0x8d7d6f });
      const pot = new THREE.Mesh(potGeo, potMat);
      pot.castShadow = true;
      plantGroup.add(pot);

      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f6b4a });
      for (let i = 0; i < 8; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), leafMat);
        leaf.scale.set(1.5, 0.2, 0.8);
        leaf.position.y = 1 + i * 0.2;
        leaf.position.x = Math.sin(i) * 0.5;
        leaf.position.z = Math.cos(i) * 0.5;
        leaf.rotation.y = i;
        leaf.rotation.z = 0.5;
        plantGroup.add(leaf);
      }

      plantGroup.position.set(x, 0.75, z);
      plantGroup.scale.setScalar(scale);
      scene.add(plantGroup);
    };

    const createRoom = () => {
      const rugGeo = new THREE.CircleGeometry(8, 32);
      const rugMat = new THREE.MeshStandardMaterial({ color: 0x5a6a8a, roughness: 1 });
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.rotation.x = -Math.PI / 2;
      rug.receiveShadow = true;
      scene.add(rug);

      const cushionColors = [0x93a3b1, 0xbab2a3, 0x8a96a3];
      for (let i = 0; i < 4; i++) {
        const cushionGeo = new THREE.SphereGeometry(1, 32, 32);
        const cushionMat = new THREE.MeshStandardMaterial({ color: cushionColors[i % 3], roughness: 0.9 });
        const cushion = new THREE.Mesh(cushionGeo, cushionMat);
        cushion.scale.set(3.5, 0.8, 3.5);
        cushion.position.set((Math.random() - 0.5) * 1, 0.4 + i * 0.4, (Math.random() - 0.5) * 1);
        cushion.rotation.y = Math.random() * Math.PI;
        cushion.rotation.z = (Math.random() - 0.5) * 0.2;
        cushion.receiveShadow = true;
        cushion.castShadow = true;
        scene.add(cushion);
      }

      const wallMat = new THREE.MeshStandardMaterial({ color: 0x242636 });
      const backWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), wallMat);
      backWall.position.set(0, 10, -10);
      scene.add(backWall);

      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), wallMat);
      sideWall.position.set(20, 10, 0);
      sideWall.rotation.y = -Math.PI / 2;
      scene.add(sideWall);

      const windowFrame = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshBasicMaterial({ color: 0x101220 }));
      windowFrame.position.set(-6, 12, -9.9);
      scene.add(windowFrame);

      const moon = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshBasicMaterial({ color: 0xffffdd }));
      moon.position.set(-4, 14, -9.8);
      scene.add(moon);

      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(5, 18, -9.5),
        new THREE.Vector3(10, 16, -5),
        new THREE.Vector3(18, 18, 5)
      ]);
      const wirePoints = wireCurve.getPoints(10);
      wirePoints.forEach((p) => {
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffefaa }));
        light.position.copy(p);
        scene.add(light);
        const bulbGlow = new THREE.PointLight(0xffefaa, 0.5, 5);
        bulbGlow.position.copy(p);
        scene.add(bulbGlow);
      });

      createPlant(-5, -2, 1.2);
      createPlant(12, 5, 2.0);
    };

    createRoom();

    const displayGroup = new THREE.Group();
    scene.add(displayGroup);
    voxelGroupRef.current = displayGroup;

    // --- High Quality Voxel Cat (Default) ---
    const buildDefaultCat = (parent: THREE.Group) => {
      const voxels: Voxel[] = [];
      const colors = {
        main: "#fafafa",
        shadow: "#f0f0f0",
        pink: "#ffb7c5",
        eye: "#222222"
      };

      // Curled Body Base
      for (let x = -2; x <= 2; x++) {
        for (let y = 0; y <= 2; y++) {
          for (let z = -2; z <= 2; z++) {
            if (Math.sqrt(x*x + z*z) < 2.5) {
              voxels.push({ x: x+5, y: y, z: z+5, color: colors.main });
            }
          }
        }
      }
      
      // Head
      for (let x = -1; x <= 1; x++) {
        for (let y = 2; y <= 4; y++) {
          for (let z = 1; z <= 3; z++) {
             voxels.push({ x: x+6, y: y, z: z+6, color: colors.main });
          }
        }
      }
      
      // Ears
      voxels.push({ x: 5, y: 5, z: 8, color: colors.main });
      voxels.push({ x: 5, y: 5, z: 7, color: colors.pink });
      voxels.push({ x: 7, y: 5, z: 8, color: colors.main });
      voxels.push({ x: 7, y: 5, z: 7, color: colors.pink });

      // Eyes (Closed)
      voxels.push({ x: 5, y: 3, z: 9, color: colors.eye });
      voxels.push({ x: 7, y: 3, z: 9, color: colors.eye });

      // Tail
      for(let i=0; i<4; i++) {
        voxels.push({ x: 3-i, y: 0, z: 5, color: colors.main });
      }

      const boxGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
      const instMesh = new THREE.InstancedMesh(boxGeo, boxMat, voxels.length);
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const colorObj = new THREE.Color();
      voxels.forEach((v, i) => {
        dummy.position.set(v.x * 0.5 - 2.5, v.y * 0.5 + 2.0, v.z * 0.5 - 2.5);
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
        instMesh.setColorAt(i, colorObj.set(v.color));
      });
      parent.add(instMesh);
      return instMesh;
    };

    // --- Custom Voxel Model ---
    const buildVoxels = (parent: THREE.Group, data: Voxel[]) => {
      const boxGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
      const boxMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
      
      const mesh = new THREE.InstancedMesh(boxGeo, boxMat, data.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      
      data.forEach((v, i) => {
        dummy.position.set(v.x * 0.6 - 3, v.y * 0.6 + 1.5, v.z * 0.6 - 3);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, color.set(v.color));
      });
      
      parent.add(mesh);
      return mesh;
    };

    let activeMesh: THREE.InstancedMesh | null = null;

    if (customVoxels) {
      activeMesh = buildVoxels(displayGroup, customVoxels);
    } else {
      activeMesh = buildDefaultCat(displayGroup);
    }

    const clock = new THREE.Clock();
    
    const animate = () => {
      const time = clock.getElapsedTime();
      requestAnimationFrame(animate);
      controls.update();

      const config = (moodConfigs as any)[moodRef.current] || moodConfigs.neutral;
      const nightFactor = isNightRef.current ? 0.2 : 1.0;
      
      pointLight.color.lerp(new THREE.Color(config.light), 0.05);
      pointLight.intensity = THREE.MathUtils.lerp(pointLight.intensity, 60 * config.intensity * nightFactor, 0.05);
      
      ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, 1.2 * nightFactor, 0.05);
      fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, 0.5 * nightFactor, 0.05);

      if (activeMesh) {
        // Breathing animation applied to the whole instance group
        const breathScale = 1 + Math.sin(time * 1.5 * config.catSpeed) * 0.02;
        displayGroup.scale.set(1, breathScale, 1);
        displayGroup.position.y = Math.sin(time * 2) * 0.05;
      }

      if (isLoading) {
        displayGroup.rotation.y += 0.05;
        displayGroup.scale.setScalar(0.8 + Math.sin(time * 5) * 0.1);
      } else {
        displayGroup.scale.setScalar(THREE.MathUtils.lerp(displayGroup.scale.x, 1, 0.1));
      }

      scene.position.y = Math.sin(time * 0.4) * 0.15;
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      const newWidth = containerRef.current?.clientWidth || width;
      const newHeight = containerRef.current?.clientHeight || height;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, [customVoxels, isLoading, isNight]);

  return <div ref={containerRef} className="w-full h-full" />;
};

export default Scene3D;
