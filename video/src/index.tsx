import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {TechnicalCheck} from './validation/TechnicalCheck';
import {NM01Prueba, DURATION, FPS} from './episodes/nm01/Episode';
import {NM02LaCarrera, DURATION as NM02_DURATION, FPS as NM02_FPS} from './episodes/nm02/Episode';
import {IntroComun, DURATION as INTRO_DURATION, FPS as INTRO_FPS} from './episodes/intro/Intro';
import {D01Veinte, D01_DURATION, FPS as D01_FPS} from './episodes/d01/D01';
import {D03MaquinaTiempo, D03Respuesta, D03_DURATION, D03R_DURATION, FPS as D03_FPS} from './episodes/d03/D03';
import {fontsReady} from './shared/brand/fonts';
import {nm02FontsReady} from './episodes/nm02/fonts';

void fontsReady;
void nm02FontsReady;
const Root = () => <>
  <Composition id="BaseTecnica" component={TechnicalCheck}
    width={1080} height={1920} fps={60} durationInFrames={300}/>
  <Composition id="NM01Prueba15" component={NM01Prueba}
    width={1080} height={1920} fps={FPS} durationInFrames={DURATION}/>
  <Composition id="NM02LaCarrera" component={NM02LaCarrera} width={1080} height={1920} fps={NM02_FPS} durationInFrames={NM02_DURATION}/>
  <Composition id="IntroComun" component={IntroComun} width={1080} height={1920} fps={INTRO_FPS} durationInFrames={INTRO_DURATION}/>
  <Composition id="D01Veinte" component={D01Veinte} width={1080} height={1920} fps={D01_FPS} durationInFrames={D01_DURATION}/>
  <Composition id="D03MaquinaTiempo" component={D03MaquinaTiempo} width={1080} height={1920} fps={D03_FPS} durationInFrames={D03_DURATION}/>
  <Composition id="D03Respuesta" component={D03Respuesta} width={1080} height={1920} fps={D03_FPS} durationInFrames={D03R_DURATION}/>
</>;
registerRoot(Root);
