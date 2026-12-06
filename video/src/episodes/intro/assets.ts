import {staticFile} from 'remotion';
import {useLoader} from '@react-three/fiber';
import {ImageLoader} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// Carga con Suspense de React Three Fiber: ThreeCanvas de Remotion espera a que termine antes de capturar.
export const useGLB = (path: string) => useLoader(GLTFLoader, staticFile(path));
export const useImg = (path: string) => useLoader(ImageLoader, staticFile(path));

export const IMG = {
  retrato: 'assets/intro/lamine/01-retrato.png',
  retratoT: 'assets/intro/lamine/01-retrato-transparente.png',
  dorsal: 'assets/intro/lamine/02-dorsal-19.png',
  europa: 'assets/intro/lamine/03-europa.png',
  europaT: 'assets/intro/lamine/03-europa-transparente.png',
  mundial: 'assets/intro/lamine/04-mundial.png',
  mundialT: 'assets/intro/lamine/04-mundial-transparente.png',
};
