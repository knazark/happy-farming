import { useGLTF } from '@react-three/drei';

// The models are packed with Draco (assets-src/toybox/compress-models.sh). The unpacker ships with
// the game in public/draco, so nothing is fetched from another site.
useGLTF.setDecoderPath('/draco/');
