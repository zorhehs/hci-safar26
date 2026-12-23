// Makes a 4x4 identity matrix. Input: none. Output: 16 numbers in column order.
function mat4Identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

// Multiplies two 4x4 matrices. Input: a and b (column order). Output: a times b,
// so b is applied to a point first and a second.
function mat4Multiply(a, b) {
  const out = new Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

// Multiplies a list of matrices from left to right. Input: any number of matrices.
// Output: their product (the last one is applied to the point first).
function mat4Chain() {
  let result = mat4Identity();
  for (let i = 0; i < arguments.length; i++) result = mat4Multiply(result, arguments[i]);
  return result;
}

// Makes a translation matrix. Input: x, y, z shift. Output: 4x4 matrix.
function mat4Translate(x, y, z) {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

// Makes a scaling matrix. Input: scale along x, y, z. Output: 4x4 matrix.
function mat4Scale(x, y, z) {
  return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
}

// Makes a rotation about the x axis. Input: angle in radians. Output: 4x4 matrix.
function mat4RotateX(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}

// Makes a rotation about the y axis. Input: angle in radians. Output: 4x4 matrix.
function mat4RotateY(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
}

// Makes a rotation about the z axis (anticlockwise seen from +z). Input: angle in
// radians. Output: 4x4 matrix.
function mat4RotateZ(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

// Makes a perspective projection. Input: field of view in degrees, width/height
// ratio, near and far distance. Output: 4x4 matrix.
function mat4Perspective(fovDegrees, aspect, near, far) {
  const f = 1 / Math.tan((fovDegrees * Math.PI) / 360);
  const r = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * r, -1, 0, 0, 2 * far * near * r, 0];
}

// Subtracts two 3D vectors. Input: a, b. Output: a minus b.
function vec3Subtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

// Cross product of two 3D vectors. Input: a, b. Output: vector at right angles to both.
function vec3Cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

// Scales a 3D vector to length 1. Input: v. Output: unit vector (or v if it is zero).
function vec3Normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]);
  return len === 0 ? v : [v[0] / len, v[1] / len, v[2] / len];
}

// Makes a camera (view) matrix. Input: eye position, point to look at, up direction.
// Output: 4x4 matrix that moves the world in front of the camera.
function mat4LookAt(eye, target, up) {
  const z = vec3Normalize(vec3Subtract(eye, target));
  const x = vec3Normalize(vec3Cross(up, z));
  const y = vec3Cross(z, x);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}

// Builds the matrix that turns normals correctly (inverse transpose of the top-left
// 3x3 part). The cofactors are written transposed, because WebGL reads a matrix column by
// column; without that, a rotated object gets its normals turned the wrong way.
// Input: 4x4 model matrix. Output: 9 numbers in column order.
function normalMatrix(m) {
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
  const G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
  const det = a * A + b * B + c * C || 1;
  return [A / det, D / det, G / det, B / det, E / det, H / det, C / det, F / det, I / det];
}

// Turns a hue, saturation and lightness into red, green, blue. Input: hue 0-359,
// saturation and lightness 0-100. Output: [r, g, b] each 0-1.
function hslToRgb(hue, saturation, lightness) {
  const s = saturation / 100, l = lightness / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const table = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]];
  const p = table[Math.floor(hue / 60) % 6];
  return [p[0] + m, p[1] + m, p[2] + m];
}

// Makes a repeatable random number generator. Input: whole-number seed.
// Output: a function that returns the next number between 0 and 1.
function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Mixes two colours. Input: colours a and b, amount t from 0 (all a) to 1 (all b).
// Output: the mixed colour.
function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Turns an angle part of the way toward a goal angle along the shorter side.
// Input: current angle, goal angle (radians), share of the gap to close (0 to 1).
// Output: the new angle.
function turnToward(angle, goal, share) {
  let diff = goal - angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return angle + diff * Math.min(1, share);
}
