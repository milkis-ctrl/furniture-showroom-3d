import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';

interface Viewer3DProps {
  objUrl: string;
  mtlUrl?: string;
  tintMaterial: string;
  tintColor: string;
  autoRotate: boolean;
  wireframe: boolean;
  resetToken: number;
}

type Status = 'loading' | 'ready' | 'error';

interface SceneApi {
  controls: OrbitControls;
  materials: THREE.Material[];
  tintable: THREE.MeshPhongMaterial[];
  resetCamera: () => void;
}

export default function Viewer3D(props: Viewer3DProps) {
  const { objUrl, mtlUrl, tintMaterial } = props;
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneApi | null>(null);
  const latest = useRef(props);
  latest.current = props;

  const [status, setStatus] = useState<Status>('loading');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    setStatus('loading');
    setProgress(0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a94, 0.6));

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(3, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 3;
    key.shadow.camera.bottom = -3;
    key.shadow.bias = -0.0004;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.8);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4, 64),
      new THREE.ShadowMaterial({ opacity: 0.22 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.autoRotateSpeed = 1.6;

    const target = new THREE.Vector3(0, 0.5, 0);
    const homePosition = new THREE.Vector3(2.4, 1.7, 3.2);
    const resetCamera = () => {
      camera.position.copy(homePosition);
      controls.target.copy(target);
      controls.update();
    };
    resetCamera();

    const api: SceneApi = { controls, materials: [], tintable: [], resetCamera };
    apiRef.current = api;

    const onModel = (model: THREE.Group) => {
      if (disposed) return;

      let box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const k = 2 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(k);
      box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -box.min.y, -center.z);

      const mats = new Set<THREE.Material>();
      model.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (!obj.geometry.attributes.normal) obj.geometry.computeVertexNormals();
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((m) => {
          if (m instanceof THREE.MeshPhongMaterial && m.color.getHex() === 0x000000) {
            m.color.set(0xb8bcc0);
          }
          mats.add(m);
        });
      });

      api.materials = [...mats];
      api.tintable = api.materials.filter(
        (m): m is THREE.MeshPhongMaterial =>
          m instanceof THREE.MeshPhongMaterial && m.name === latest.current.tintMaterial,
      );
      api.tintable.forEach((m) => m.color.set(latest.current.tintColor));
      api.materials.forEach((m) => {
        (m as THREE.MeshPhongMaterial).wireframe = latest.current.wireframe;
      });

      target.set(0, size.y * k * 0.45, 0);
      resetCamera();

      scene.add(model);
      setStatus('ready');
    };

    const onError = (err: unknown) => {
      if (disposed) return;
      console.error('Не удалось загрузить модель:', err);
      setStatus('error');
    };
    const onProgress = (e: ProgressEvent) => {
      if (!disposed && e.lengthComputable) setProgress(e.loaded / e.total);
    };

    const objLoader = new OBJLoader();
    const loadObj = () => objLoader.load(objUrl, onModel, onProgress, onError);

    if (mtlUrl) {
      const slash = mtlUrl.lastIndexOf('/') + 1;
      const mtlLoader = new MTLLoader();
      mtlLoader.setPath(mtlUrl.slice(0, slash));
      mtlLoader.load(
        mtlUrl.slice(slash),
        (materials) => {
          materials.preload();
          objLoader.setMaterials(materials);
          loadObj();
        },
        undefined,
        onError,
      );
    } else {
      loadObj();
    }

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      apiRef.current = null;
      ro.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          list.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [objUrl, mtlUrl, tintMaterial]);

  useEffect(() => {
    apiRef.current?.tintable.forEach((m) => m.color.set(props.tintColor));
  }, [props.tintColor, status]);

  useEffect(() => {
    if (apiRef.current) apiRef.current.controls.autoRotate = props.autoRotate;
  }, [props.autoRotate, status]);

  useEffect(() => {
    apiRef.current?.materials.forEach((m) => {
      (m as THREE.MeshPhongMaterial).wireframe = props.wireframe;
    });
  }, [props.wireframe, status]);

  useEffect(() => {
    if (props.resetToken > 0) apiRef.current?.resetCamera();
  }, [props.resetToken]);

  return (
    <div className="viewer">
      <div ref={hostRef} className="viewer__canvas" aria-label="Интерактивная 3D-модель" />
      {status === 'loading' && (
        <div className="viewer__overlay" role="status">
          Загружаем модель{progress > 0 ? ` · ${Math.round(progress * 100)}%` : '…'}
        </div>
      )}
      {status === 'error' && (
        <div className="viewer__overlay viewer__overlay--error" role="alert">
          Не удалось загрузить модель. Проверьте, что файл <code>{objUrl}</code> лежит в папке{' '}
          <code>public/</code>.
        </div>
      )}
    </div>
  );
}