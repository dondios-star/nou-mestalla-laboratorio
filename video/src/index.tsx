import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {TechnicalCheck} from './validation/TechnicalCheck';
import {NM01Prueba, DURATION, FPS} from './episodes/nm01/Episode';
import {fontsReady} from './shared/brand/fonts';

void fontsReady;
const Root = () => <>
  <Composition id="BaseTecnica" component={TechnicalCheck}
    width={1080} height={1920} fps={60} durationInFrames={300}/>
  <Composition id="NM01Prueba15" component={NM01Prueba}
    width={1080} height={1920} fps={FPS} durationInFrames={DURATION}/>
</>;
registerRoot(Root);
