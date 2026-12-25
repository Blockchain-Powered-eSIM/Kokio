// Replaces react-native-css-interop's Metro transformer, which compiles `injectData({})` and pastes the
// styles into the output text afterwards. Tree shaking rebuilds modules from the AST, so the paste was lost
// and every className style came out empty. Compiling the styles in directly keeps them in the AST.
// Mirrors node_modules/react-native-css-interop/dist/metro/transformer.js: recheck it when NativeWind updates.

const { Buffer } = require("buffer");
const path = require("path");
const worker = require("metro-transform-worker");

module.exports.transform = async (config, projectRoot, filename, data, options) => {
  const transform = config.cssInterop_transformerPath
    ? require(config.cssInterop_transformerPath).transform
    : worker.transform;
  if (path.dirname(filename) !== config.cssInterop_outputDirectory || filename.endsWith(".css")) {
    return transform(config, projectRoot, filename, data, options);
  }
  const source = `import { injectData } from "react-native-css-interop/dist/runtime/native/styles";injectData(${data.toString("utf-8")});`;
  return transform(config, projectRoot, filename, Buffer.from(source), options);
};
