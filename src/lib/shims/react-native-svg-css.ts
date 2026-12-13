// Stands in for "react-native-svg/css" (see metro.config.js). Only react-native-qrcode-svg imports it,
// to draw an SVG logo inside a QR code, and that pulls in a full CSS parser (about 520 KB). Kokio's QR
// codes have no logo. Its test fails if any code starts passing one.

export function LocalSvg(): never {
  throw new Error('SVG logos inside QR codes are not supported. See src/lib/shims/react-native-svg-css.ts.');
}
