import { Config } from '@remotion/cli/config';
// WebGL needs a GL backend in headless Chrome; swiftshader works everywhere (switch to "angle" on a GPU machine).
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
