const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// three.js ships separate CommonJS and ES module builds. Pin every import to one
// file so the app never loads two copies (which breaks 3D objects shared between
// our code and @react-three/fiber).
// require.resolve("three") points at build/three.cjs; the ES module build sits beside it.
const THREE_ENTRY = path.join(path.dirname(require.resolve("three")), "three.module.js");
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "three") return { type: "sourceFile", filePath: THREE_ENTRY };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
