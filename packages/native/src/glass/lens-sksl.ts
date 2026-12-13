// O shader de lente do motor da web (src/material/liquidGlass/engine.ts, FRAGMENT), reescrito em
// SkSL linha a linha para os caminhos que os componentes do refy usam: refração (botão, campo),
// dobra radial (cartão, painel, aviso, faixa) e vidro tingido (primário). Ficam de fora o que o
// refy não liga: vidro que derrete no vizinho, gota, segunda caixa, bisel e a foto do fosco.
//
// Diferenças obrigatórias do SkSL: sem gl_FragCoord (main recebe o ponto em pt e uDpr converte),
// sem textureLod (o fosco lê uma pirâmide de quatro cópias desfocadas, uB0..uB3) e sem fwidth
// (a borda suaviza em um pixel do aparelho, o que fwidth dá num vidro sem escala).
//
// Origem: Liquid Glass UI (MIT, Bilal Abdullah Gürşen, commit 476bd84).

/** Nível de mip (em pixels do aparelho, log2) de cada cópia da pirâmide. */
export const PYRAMID = [0, 2, 3.5, 5] as const;

export const LENS_SKSL = `
uniform shader uB0;
uniform shader uB1;
uniform shader uB2;
uniform shader uB3;
uniform float uDpr;
uniform float2 uBackOrigin;
uniform float uBackScale;
uniform float2 uSize;
uniform float2 uCenter;
uniform float2 uHalf;
uniform float2 uLightDir;
uniform float uUnit;
uniform float uDevicePx;
uniform float uBevel;
uniform float uBand;
uniform float4 uCorners;
uniform float4 uFieldCorners;
uniform float uRim;
uniform float uCaustic;
uniform float uInner;
uniform float uTopRefl;
uniform float uTopBase;
uniform float uRimWidth;
uniform float uFresnel;
uniform float uShadow;
uniform float uShadowSoft;
uniform float uShadowOffset;
uniform float uLightMix;
uniform float uEdgeClear;
uniform float3 uSurface;
uniform float3 uColor;
uniform float3 uBorder;
uniform float uBorderWidth;
uniform float uBorderAlpha;
uniform float4 uOutline;
uniform float uOutlineWidth;
uniform float uTextured;
uniform float uRefract;
uniform float uMag;
uniform float uDisp;
uniform float uBlurCenter;
uniform float uBlurEdge;
uniform float uBlurShift;
uniform float uFrost;
uniform float uFrostBlur;
uniform float uFrostMix;
uniform float uFrostEdge;
uniform float uSaturation;
uniform float uBendCurve;
uniform float uEdgeBand;
uniform float2 uRadial;
uniform float uCssPx;
uniform float uReach;
uniform float4 uMirror;
uniform float4 uSeen;
uniform float2 uBounce;
uniform float uFall;
uniform float uSoft;
uniform float2 uUnder;
uniform float4 uGlow;
uniform float4 uLight;

const float L1 = ${PYRAMID[1]}.0;
const float L2 = ${PYRAMID[2]};
const float L3 = ${PYRAMID[3]}.0;

// Unidades de desenho -> pixel da foto. Na web: toUv e o textureLod com mipmaps.
float2 toBack(float2 d) { return uBackOrigin + d * uUnit * uBackScale; }
float3 backAt(float2 p, float lod) {
  if (lod <= 0.0) return uB0.eval(p).rgb;
  if (lod < L1) return mix(uB0.eval(p).rgb, uB1.eval(p).rgb, lod / L1);
  if (lod < L2) return mix(uB1.eval(p).rgb, uB2.eval(p).rgb, (lod - L1) / (L2 - L1));
  if (lod < L3) return mix(uB2.eval(p).rgb, uB3.eval(p).rgb, (lod - L2) / (L3 - L2));
  return uB3.eval(p).rgb;
}
float3 backdrop(float2 d, float lod) { return backAt(toBack(d), lod); }
float3 around(float2 d, float spread) {
  return backAt(toBack(d), log2(max(spread * uUnit, 1.0)));
}
float3 frosted(float2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  float3 sum = float3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(p + r * float2(cos(a), sin(a)), lod) * w;
    total += w;
  }
  return sum / total;
}
float3 bent(float2 p, float2 bend, float split, float lod) {
  return float3(
    backdrop(p + bend * (1.0 + split), lod).r,
    backdrop(p + bend, lod).g,
    backdrop(p + bend * (1.0 - split), lod).b);
}
float roundRect(float2 p, float2 b, float r) {
  float2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float bodyRect(float2 p, float4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float shape(float2 p) { return bodyRect(p, uCorners); }
float field(float2 p) { return bodyRect(p, uFieldCorners); }
float dim1(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
float3 dim3(float3 k) { return pow(clamp(k, 0.0, 1.0), float3(1.0 / 2.2)); }
float height(float2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
float2 radialBend(float2 q, float d) {
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -q / max(length(q), 1e-4) * k * uRadial;
}
float3 frostedRadial(float2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  float3 sum = float3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float2 t = q + r * float2(cos(a), sin(a));
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(uCenter + t + radialBend(t, dt), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(uCenter + q + radialBend(q, dq), lod);
}

half4 main(float2 xy) {
  float2 px = xy * uDpr;
  float2 local = px / uUnit - uCenter;
  float dist = shape(local);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float ny = local.y / uHalf.y;
  float nx = local.x / uHalf.x;
  float ly = local.y;
  float2 lightDir = uLightDir;
  float3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  float3 mirrorShape = float3(uMirror.z, uReach, uSoft);

  // Sombra: perto e ambiente, presa ao vidro, sumindo antes da borda da tela.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  float outside = smoothstep(-4.0 * scale, 14.0 * scale, dist);
  float near = 1.0 - smoothstep(-6.0 * scale, uShadowSoft, shape(local - float2(0.0, uShadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, uShadowSoft * 1.5, shape(local - float2(0.0, uShadowOffset * 1.6)));
  float border = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((near + far) * uShadow * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  float4 outsideCol = float4(0.0, 0.0, 0.0, 1.0 - dim1(1.0 - sh));

  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    float2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
  }

  float aa = max(uDevicePx, 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  if (mask <= 0.0) return half4(outsideCol);

  float frostCover = uFrost;
  float frostBlur = uFrostBlur;
  float bendCurve = uBendCurve;
  float edgeBand = uEdgeBand;

  float e = 1.25 * scale;
  float h = height(local, bevel);
  float2 grad = float2(height(local + float2(e, 0.0), bevel) - h, height(local + float2(0.0, e), bevel) - h) / e;
  float3 normal = normalize(float3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  float2 dir = normalize(float2(shape(local + float2(e, 0.0)) - dist, shape(local + float2(0.0, e)) - dist) + 1e-6);

  float3 glass;
  if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < 1.0) {
      float3 frost = frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3)));
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(float3(dot(glass, float3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    float bendEdge = edge;
    float2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(float2(field(local + float2(e, 0.0)) - fd, field(local + float2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    float2 magnified = local / (uMag * h + 1.0);
    float2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35;
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    float2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < 1.0) {
      float3 frost = frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3)));
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    if (uSaturation != 1.0) glass = max(mix(float3(dot(glass, float3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else {
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  float top = (1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase;
  float3 topDim = dim3(1.0 - float3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  glass = mix(glass, uColor, frostCover * step(0.5, uTextured));
  float mirrorShare = 1.0;

  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim1(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim1(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim1(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);

  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  float2 rimAt = uCenter + local - dir * dist;
  float2 across = float2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  float3 seen = float3(0.0);
  float3 under = mirrors ? float3(0.0) : uSurface;
  if (mirrors) {
    for (int i = 0; i < 3; i++) {
      float sw = i == 0 ? uSeen.x : (i == 1 ? uSeen.y : uSeen.z);
      float ahead = look * (0.4 + 0.3 * float(i));
      float2 at = rimAt + dir * ahead;
      seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * sw;
      float2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * sw;
    }
  }
  float3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  float seenMax = max(max(seen.r, seen.g), seen.b);
  float3 bounce = mix(float3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  float3 rimCol = mix(float3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim));

  float3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  float3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  float glassL = max(dot(glass, float3(0.2126, 0.7152, 0.0722)), 1e-4);
  glass *= pow(glassL, 1.0 / (1.0 + glowAt)) / glassL;

  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (white > 0.0) glass = mix(glass, float3(1.0), min(white, 1.0));

  glass += float3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic;

  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);

  float4 col = mix(outsideCol, float4(clamp(glass, 0.0, 1.0), 1.0), mask);
  return half4(col);
}
`;
