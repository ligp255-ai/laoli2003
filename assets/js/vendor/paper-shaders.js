/*
 * Adapted from Paper Shaders (https://shaders.paper.design)
 * Copyright 2026 Paper. Licensed under Apache-2.0.
 * Modified for this static portfolio: reduced to Mesh Gradient and Image Dithering,
 * with local sizing, visibility pausing and theme-aware colors.
 * See the LICENSE and NOTICE files in this directory.
 */
(function (global) {
  "use strict";

  const MAX_MESH_COLORS = 6;

  const MESH_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_position;
uniform vec2 u_resolution;
uniform float u_scale;
out vec2 v_objectUV;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  float shortSide = max(1.0, min(u_resolution.x, u_resolution.y));
  v_objectUV = a_position * 0.5 * (u_resolution / shortSide) * u_scale;
}`;

  const MESH_FRAGMENT = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec4 u_colors[6];
uniform float u_colorsCount;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_grainMixer;
uniform float u_grainOverlay;

in vec2 v_objectUV;
out vec4 fragColor;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

float hash21(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}

float noise(vec2 n, vec2 seedOffset) {
  return valueNoise(n + seedOffset);
}

vec2 getPosition(int i, float t) {
  float a = float(i) * 0.37;
  float b = 0.6 + fract(float(i) / 3.0) * 0.9;
  float c = 0.8 + fract(float(i + 1) / 4.0);
  float x = sin(t * b + a);
  float y = cos(t * c + a * 1.5);
  return 0.5 + 0.5 * vec2(x, y);
}

void main() {
  vec2 uv = v_objectUV;
  uv += 0.5;
  vec2 grainUV = uv * 1000.0;

  float mixerGrain = 0.0;
  if (u_grainMixer > 0.0) {
    mixerGrain = 0.4 * u_grainMixer * (noise(grainUV, vec2(0.0)) - 0.5);
  }

  const float firstFrameOffset = 41.5;
  float t = 0.5 * (u_time + firstFrameOffset);
  float radius = smoothstep(0.0, 1.0, length(uv - 0.5));
  float center = 1.0 - radius;

  for (float i = 1.0; i <= 2.0; i++) {
    uv.x += u_distortion * center / i * sin(t + i * 0.4 * smoothstep(0.0, 1.0, uv.y)) * cos(0.2 * t + i * 2.4 * smoothstep(0.0, 1.0, uv.y));
    uv.y += u_distortion * center / i * cos(t + i * 2.0 * smoothstep(0.0, 1.0, uv.x));
  }

  vec2 uvRotated = uv - 0.5;
  uvRotated = rotate(uvRotated, -3.0 * u_swirl * radius);
  uvRotated += 0.5;

  vec3 color = vec3(0.0);
  float opacity = 0.0;
  float totalWeight = 0.0;

  for (int i = 0; i < 6; i++) {
    if (i >= int(u_colorsCount)) break;
    vec2 pos = getPosition(i, t) + mixerGrain;
    vec3 colorFraction = u_colors[i].rgb * u_colors[i].a;
    float opacityFraction = u_colors[i].a;
    float dist = length(uvRotated - pos);
    dist = pow(dist, 3.5);
    float weight = 1.0 / (dist + 1e-3);
    color += colorFraction * weight;
    opacity += opacityFraction * weight;
    totalWeight += weight;
  }

  color /= max(1e-4, totalWeight);
  opacity /= max(1e-4, totalWeight);

  if (u_grainOverlay > 0.0) {
    float grainOverlay = valueNoise(rotate(grainUV, 1.0) + vec2(3.0));
    grainOverlay = mix(grainOverlay, valueNoise(rotate(grainUV, 2.0) + vec2(-1.0)), 0.5);
    grainOverlay = pow(grainOverlay, 1.3);
    float grainOverlayV = grainOverlay * 2.0 - 1.0;
    vec3 grainOverlayColor = vec3(step(0.0, grainOverlayV));
    float grainOverlayStrength = u_grainOverlay * abs(grainOverlayV);
    grainOverlayStrength = pow(grainOverlayStrength, 0.8);
    color = mix(color, grainOverlayColor, 0.35 * grainOverlayStrength);
    opacity += 0.5 * grainOverlayStrength;
  }

  fragColor = vec4(color, clamp(opacity, 0.0, 1.0));
}`;

  const DITHER_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

  const DITHER_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;
uniform vec4 u_colorFront;
uniform vec4 u_colorBack;
uniform vec4 u_colorHighlight;
uniform sampler2D u_image;
uniform float u_imageAspectRatio;
uniform float u_type;
uniform float u_pxSize;
uniform bool u_originalColors;
uniform bool u_inverted;
uniform float u_colorSteps;

out vec4 fragColor;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec4 sampleImage(vec2 uv) {
  vec4 image = texture(u_image, uv);
  image.rgb /= max(image.a, 0.0001);
  return image;
}

float hash21(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}

float getUvFrame(vec2 uv, vec2 pad) {
  float aa = 0.0001;
  float left = smoothstep(-pad.x, -pad.x + aa, uv.x);
  float right = smoothstep(1.0 + pad.x, 1.0 + pad.x - aa, uv.x);
  float bottom = smoothstep(-pad.y, -pad.y + aa, uv.y);
  float top = smoothstep(1.0 + pad.y, 1.0 + pad.y - aa, uv.y);
  return left * right * bottom * top;
}

vec2 getImageUV(vec2 uv) {
  vec2 boxOrigin = vec2(0.5 - u_originX, u_originY - 0.5);
  float r = u_rotation * PI / 180.0;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.0) {
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.0) {
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  vec2 imageUV = uv;
  imageUV *= imageBoxScale;
  imageUV += boxOrigin * (imageBoxScale - 1.0);
  imageUV += graphicOffset;
  imageUV /= u_scale;
  imageUV.x *= u_imageAspectRatio;
  imageUV = graphicRotation * imageUV;
  imageUV.x /= u_imageAspectRatio;
  imageUV += 0.5;
  imageUV.y = 1.0 - imageUV.y;
  return imageUV;
}

const int bayer2x2[4] = int[4](0, 2, 3, 1);
const int bayer4x4[16] = int[16](
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5
);
const int bayer8x8[64] = int[64](
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21
);

float getBayerValue(vec2 uv, int size) {
  ivec2 pos = ivec2(fract(uv / float(size)) * float(size));
  int index = pos.y * size + pos.x;
  if (size == 2) return float(bayer2x2[index]) / 4.0;
  if (size == 4) return float(bayer4x4[index]) / 16.0;
  return float(bayer8x8[index]) / 64.0;
}

void main() {
  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - 0.5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + 0.5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 imageUV = getImageUV(normalizedUV);
  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec4 image = sampleImage(imageUV);
  float frame = getUvFrame(imageUV, pxSize / u_resolution);

  int type = int(floor(u_type));
  float dithering = 0.0;
  float lum = dot(vec3(0.2126, 0.7152, 0.0722), image.rgb);
  lum = u_inverted ? (1.0 - lum) : lum;

  if (type == 1) {
    dithering = step(hash21(ditheringNoiseUV), lum);
  } else if (type == 2) {
    dithering = getBayerValue(pxSizeUV, 2);
  } else if (type == 3) {
    dithering = getBayerValue(pxSizeUV, 4);
  } else {
    dithering = getBayerValue(pxSizeUV, 8);
  }

  float colorSteps = max(floor(u_colorSteps), 1.0);
  vec3 color = vec3(0.0);
  float opacity = 1.0;
  dithering -= 0.5;
  float brightness = clamp(lum + dithering / colorSteps, 0.0, 1.0);
  brightness = mix(0.0, brightness, frame);
  brightness = mix(0.0, brightness, image.a);
  float quantLum = floor(brightness * colorSteps + 0.5) / colorSteps;
  quantLum = mix(0.0, quantLum, frame);

  if (u_originalColors) {
    vec3 normColor = image.rgb / max(lum, 0.001);
    color = normColor * quantLum;
    float quantAlpha = floor(image.a * colorSteps + 0.5) / colorSteps;
    opacity = mix(quantLum, 1.0, quantAlpha);
  } else {
    vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
    float fgOpacity = u_colorFront.a;
    vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
    float bgOpacity = u_colorBack.a;
    vec3 hlColor = u_colorHighlight.rgb * u_colorHighlight.a;
    float hlOpacity = u_colorHighlight.a;
    fgColor = mix(fgColor, hlColor, step(1.02 - 0.02 * u_colorSteps, brightness));
    fgOpacity = mix(fgOpacity, hlOpacity, step(1.02 - 0.02 * u_colorSteps, brightness));
    color = fgColor * quantLum;
    opacity = fgOpacity * quantLum;
    color += bgColor * (1.0 - opacity);
    opacity += bgOpacity * (1.0 - opacity);
  }

  fragColor = vec4(color, opacity);
}`;

  function parseColor(value) {
    if (Array.isArray(value) && value.length >= 3) {
      return [Number(value[0]) || 0, Number(value[1]) || 0, Number(value[2]) || 0, value[3] == null ? 1 : Number(value[3])];
    }
    if (typeof value !== "string") return [0, 0, 0, 1];
    let hex = value.trim().replace(/^#/, "");
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("");
    }
    if (hex.length === 6) hex += "ff";
    if (!/^[0-9a-f]{8}$/i.test(hex)) return [0, 0, 0, 1];
    return [
      parseInt(hex.slice(0, 2), 16) / 255,
      parseInt(hex.slice(2, 4), 16) / 255,
      parseInt(hex.slice(4, 6), 16) / 255,
      parseInt(hex.slice(6, 8), 16) / 255
    ];
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Paper Shaders: unable to create shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Paper Shaders: shader compile failed " + message);
    }
    return shader;
  }

  function createProgram(gl, vertexSource, fragmentSource) {
    const program = gl.createProgram();
    if (!program) throw new Error("Paper Shaders: unable to create program");
    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error("Paper Shaders: program link failed " + message);
    }
    return program;
  }

  function createSurface(canvas, vertexSource, fragmentSource) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power"
    });
    if (!gl) throw new Error("Paper Shaders: WebGL2 is not supported");

    const program = createProgram(gl, vertexSource, fragmentSource);
    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(vao);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return { gl, program, buffer, vao };
  }

  function makeCanvas(className) {
    const canvas = document.createElement("canvas");
    canvas.className = className;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;";
    return canvas;
  }

  function setSize(host, canvas, maxDpr, maxPixels) {
    if (!host) return null;
    const rect = host.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;

    let dpr = Math.min(maxDpr, Math.max(1, window.devicePixelRatio || 1));
    const requestedPixels = rect.width * rect.height * dpr * dpr;
    if (requestedPixels > maxPixels) dpr *= Math.sqrt(maxPixels / requestedPixels);

    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width === width && canvas.height === height) {
      return { width, height, renderScale: width / rect.width };
    }

    canvas.width = width;
    canvas.height = height;
    return { width, height, renderScale: width / rect.width };
  }

  class MeshGradient {
    constructor(host, options) {
      if (!host) throw new Error("Paper Shaders: MeshGradient needs a host element");
      const config = options || {};
      this.host = host;
      this.canvas = makeCanvas("paper-mesh-canvas");
      host.appendChild(this.canvas);
      const surface = createSurface(this.canvas, MESH_VERTEX, MESH_FRAGMENT);
      this.gl = surface.gl;
      this.program = surface.program;
      this.speed = config.reducedMotion ? 0 : Math.max(0, config.speed == null ? 0.16 : config.speed);
      this.currentFrame = config.frame == null ? 9200 : config.frame;
      this.distortion = config.distortion == null ? 0.42 : config.distortion;
      this.swirl = config.swirl == null ? 0.32 : config.swirl;
      this.grainMixer = config.grainMixer == null ? 0.18 : config.grainMixer;
      this.grainOverlay = config.grainOverlay == null ? 0.05 : config.grainOverlay;
      this.visible = true;
      this.running = false;
      this.raf = 0;
      this.lastTime = 0;
      this.colors = [];
      this.uniforms = {
        time: this.gl.getUniformLocation(this.program, "u_time"),
        resolution: this.gl.getUniformLocation(this.program, "u_resolution"),
        scale: this.gl.getUniformLocation(this.program, "u_scale"),
        colors: this.gl.getUniformLocation(this.program, "u_colors[0]"),
        colorsCount: this.gl.getUniformLocation(this.program, "u_colorsCount"),
        distortion: this.gl.getUniformLocation(this.program, "u_distortion"),
        swirl: this.gl.getUniformLocation(this.program, "u_swirl"),
        grainMixer: this.gl.getUniformLocation(this.program, "u_grainMixer"),
        grainOverlay: this.gl.getUniformLocation(this.program, "u_grainOverlay")
      };
      this.gl.useProgram(this.program);
      this.gl.uniform1f(this.uniforms.scale, config.scale == null ? 1.12 : config.scale);
      this.gl.uniform1f(this.uniforms.distortion, this.distortion);
      this.gl.uniform1f(this.uniforms.swirl, this.swirl);
      this.gl.uniform1f(this.uniforms.grainMixer, this.grainMixer);
      this.gl.uniform1f(this.uniforms.grainOverlay, this.grainOverlay);
      this.setColors(config.colors || ["#f6f5f1", "#eadfd2", "#ef4e1f"]);
      this.resize();

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(host);
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          this.visible = entries.some((entry) => entry.isIntersecting);
          this.sync();
        },
        { threshold: 0.01 }
      );
      this.intersectionObserver.observe(host);
      this.handleVisibility = () => this.sync();
      document.addEventListener("visibilitychange", this.handleVisibility);
      this.sync();
    }

    setColors(colors) {
      const source = Array.isArray(colors) && colors.length ? colors : ["#f6f5f1", "#eadfd2", "#ef4e1f"];
      this.colors = source.slice(0, MAX_MESH_COLORS).map(parseColor);
      while (this.colors.length < MAX_MESH_COLORS) {
        this.colors.push(this.colors[this.colors.length - 1] || [0, 0, 0, 1]);
      }
      this.gl.useProgram(this.program);
      this.gl.uniform4fv(this.uniforms.colors, new Float32Array(this.colors.flat()));
      this.gl.uniform1f(this.uniforms.colorsCount, Math.min(source.length, MAX_MESH_COLORS));
      this.draw();
    }

    resize() {
      const size = setSize(this.host, this.canvas, 1.25, 1400000);
      if (!size) return;
      this.renderScale = size.renderScale;
      this.gl.useProgram(this.program);
      this.gl.viewport(0, 0, size.width, size.height);
      this.gl.uniform2f(this.uniforms.resolution, size.width, size.height);
      this.draw();
    }

    draw() {
      if (!this.gl || !this.program) return;
      this.gl.useProgram(this.program);
      this.gl.uniform1f(this.uniforms.time, this.currentFrame * 0.001);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
    }

    sync() {
      const shouldRun = this.speed > 0 && this.visible && !document.hidden;
      if (shouldRun && !this.running) {
        this.running = true;
        this.lastTime = 0;
        this.raf = requestAnimationFrame(this.tick);
      } else if (!shouldRun && this.running) {
        this.running = false;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
    }

    tick = (now) => {
      if (!this.running) return;
      const delta = this.lastTime ? Math.min(80, now - this.lastTime) : 16.67;
      this.lastTime = now;
      this.currentFrame += delta * this.speed;
      this.draw();
      this.raf = requestAnimationFrame(this.tick);
    };

    dispose() {
      this.running = false;
      cancelAnimationFrame(this.raf);
      this.resizeObserver?.disconnect();
      this.intersectionObserver?.disconnect();
      document.removeEventListener("visibilitychange", this.handleVisibility);
      this.gl.getExtension("WEBGL_lose_context")?.loseContext();
      this.canvas.remove();
    }
  }

  class ImageDither {
    constructor(options) {
      const config = options || {};
      this.canvas = makeCanvas("paper-dither-layer");
      const surface = createSurface(this.canvas, DITHER_VERTEX, DITHER_FRAGMENT);
      this.gl = surface.gl;
      this.program = surface.program;
      this.host = null;
      this.image = null;
      this.texture = null;
      this.pxSize = config.pxSize == null ? 3.2 : config.pxSize;
      this.colorSteps = config.colorSteps == null ? 4 : config.colorSteps;
      this.type = config.type == null ? 3 : config.type;
      this.colors = {
        front: parseColor(config.colorFront || "#14120f"),
        back: parseColor(config.colorBack || "#f6f5f1"),
        highlight: parseColor(config.colorHighlight || "#ef4e1f")
      };
      this.uniforms = {};
      [
        "u_resolution",
        "u_pixelRatio",
        "u_originX",
        "u_originY",
        "u_fit",
        "u_scale",
        "u_rotation",
        "u_offsetX",
        "u_offsetY",
        "u_colorFront",
        "u_colorBack",
        "u_colorHighlight",
        "u_image",
        "u_imageAspectRatio",
        "u_type",
        "u_pxSize",
        "u_originalColors",
        "u_inverted",
        "u_colorSteps"
      ].forEach((name) => {
        this.uniforms[name] = this.gl.getUniformLocation(this.program, name);
      });
      this.gl.useProgram(this.program);
      this.gl.uniform1f(this.uniforms.u_originX, 0.5);
      this.gl.uniform1f(this.uniforms.u_originY, 0.5);
      this.gl.uniform1f(this.uniforms.u_fit, 2);
      this.gl.uniform1f(this.uniforms.u_scale, 1);
      this.gl.uniform1f(this.uniforms.u_rotation, 0);
      this.gl.uniform1f(this.uniforms.u_offsetX, 0);
      this.gl.uniform1f(this.uniforms.u_offsetY, 0);
      this.gl.uniform4fv(this.uniforms.u_colorFront, this.colors.front);
      this.gl.uniform4fv(this.uniforms.u_colorBack, this.colors.back);
      this.gl.uniform4fv(this.uniforms.u_colorHighlight, this.colors.highlight);
      this.gl.uniform1f(this.uniforms.u_type, this.type);
      this.gl.uniform1f(this.uniforms.u_pxSize, this.pxSize);
      this.gl.uniform1f(this.uniforms.u_colorSteps, this.colorSteps);
      this.gl.uniform1i(this.uniforms.u_originalColors, 1);
      this.gl.uniform1i(this.uniforms.u_inverted, 0);
      this.gl.uniform1i(this.uniforms.u_image, 0);
      this.handleResize = () => this.resize();
      window.addEventListener("resize", this.handleResize, { passive: true });
    }

    attach(host) {
      if (!host) return;
      if (this.host === host && this.canvas.parentNode === host) return;
      this.host = host;
      host.appendChild(this.canvas);
      if (this.resizeObserver) this.resizeObserver.disconnect();
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(host);
      this.resize();
    }

    resize() {
      const size = setSize(this.host, this.canvas, 2, 900000);
      if (!size) return;
      this.renderScale = size.renderScale;
      this.gl.useProgram(this.program);
      this.gl.viewport(0, 0, size.width, size.height);
      this.gl.uniform2f(this.uniforms.u_resolution, size.width, size.height);
      this.gl.uniform1f(this.uniforms.u_pixelRatio, size.renderScale);
      this.draw();
    }

    setImage(image) {
      if (!image || !image.complete || !image.naturalWidth) return false;
      if (this.image === image && this.texture) {
        this.draw();
        return true;
      }

      this.gl.useProgram(this.program);
      if (this.texture) this.gl.deleteTexture(this.texture);
      this.texture = this.gl.createTexture();
      if (!this.texture) return false;
      this.gl.activeTexture(this.gl.TEXTURE0);
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, image);
      this.gl.uniform1i(this.uniforms.u_image, 0);
      this.gl.uniform1f(this.uniforms.u_imageAspectRatio, image.naturalWidth / image.naturalHeight);
      this.image = image;
      this.draw();
      return true;
    }

    draw() {
      if (!this.gl || !this.program || !this.image) return;
      this.gl.useProgram(this.program);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
    }

    dispose() {
      window.removeEventListener("resize", this.handleResize);
      this.resizeObserver?.disconnect();
      if (this.texture) this.gl.deleteTexture(this.texture);
      this.gl.getExtension("WEBGL_lose_context")?.loseContext();
      this.canvas.remove();
    }
  }

  global.PaperShaders = {
    createMeshGradient(host, options) {
      return new MeshGradient(host, options);
    },
    createImageDither(options) {
      return new ImageDither(options);
    }
  };
})(window);
