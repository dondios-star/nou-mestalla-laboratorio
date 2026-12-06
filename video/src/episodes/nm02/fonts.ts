import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Tipografías del estilo Microgame (OFL, en public/fonts con sus licencias).
export const nm02FontsReady = Promise.all([
  loadFont({family: 'Titan', url: staticFile('fonts/TitanOne-Regular.ttf'), weight: '400'}),
  loadFont({family: 'Lilita', url: staticFile('fonts/LilitaOne-Regular.ttf'), weight: '400'}),
  loadFont({family: 'Arch', url: staticFile('fonts/ArchitectsDaughter-Regular.ttf'), weight: '400'}),
  loadFont({family: 'VT', url: staticFile('fonts/VT323-Regular.ttf'), weight: '400'}),
]);
