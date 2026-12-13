// O shader dos controles de vidro da web (src/material/liquidGlass/controls/glass/runtime.ts,
// FRAGMENT), reescrito em SkSL para Switch, Slider e Checkbox. A lente, a refração com dispersão,
// o reflexo de cima, o fosco de repouso, a sombra interna, a luz e o fresnel da borda, a cáustica,
// a luz do dedo e a sombra são as mesmas contas, na mesma ordem.
//
// A diferença: na web o que fica sob a lente é uma camada de Canvas2D (trilho, preenchimento,
// caixa e marca) lida com textureLod. Aqui a mesma cena é calculada no shader, por distância às
// formas (scene): o trilho que muda de cor a cada quadro do arrasto não precisa de imagem nova, e
// o desfoque do mip vira a borda suavizada na largura que o nível cobre.
//
// Origem: Liquid Glass UI (MIT, Bilal Abdullah Gürşen, commit 476bd84).

export const CONTROLS_SKSL = `
uniform float2 uSize;
uniform float uDpr;
uniform float uUnit;
uniform float2 uCenter;
uniform float2 uStretch;
uniform float2 uHalf;
uniform float uRadius;
uniform float uBevel;
uniform float uRefract;
uniform float2 uShift;
uniform float uMag;
uniform float uDisp;
uniform float uBlurC;
uniform float uBlurE;
uniform float uBlurShift;
uniform float3 uSurface;
uniform float uTopRefl;
uniform float3 uFrostCenter;
uniform float3 uFrostEdge;
uniform float uFrost;
uniform float uInner;
uniform float2 uLightDir;
uniform float uLightMix;
uniform float uDevicePx;
uniform float uRim;
uniform float uCaustic;
uniform float4 uLight;
uniform float uLensOn;
uniform float uShSoft;
uniform float uShOff;
uniform float uShOp;
// A cena sob a lente, em unidades de desenho a partir do canto da tela.
// uScene: 1 trilho (Switch, Slider), 2 caixa com marca (Checkbox).
uniform float uScene;
// Trilho: x, y do centro da linha, comprimento, altura. Caixa: x, y do canto, lado, raio.
uniform float4 uShape;
uniform float4 uTrackColor;
uniform float4 uAccent;
// Trilho: onde o preenchimento acaba. Caixa: quanto da marca já se desenhou (0 a 1).
uniform float uFill;

float box(float2 p, float2 c, float2 b, float r) {
  float2 q = abs(p - c) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float segment(float2 p, float2 a, float2 b) {
  float2 pa = p - a;
  float2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}
// Cobertura de uma forma de distância d, suavizada na largura w (unidades de desenho).
float cover(float d, float w) { return clamp(0.5 - d / (2.0 * w), 0.0, 1.0); }
float4 over(float4 top, float4 under) { return top + under * (1.0 - top.a); }

// A camada de baixo, pré-multiplicada, como a textura da web. lod: o nível de mip que a web leria.
float4 scene(float2 p, float lod) {
  float w = max(0.5 * exp2(lod), 0.5) / uUnit;
  float4 col = float4(0.0);
  if (uScene < 1.5) {
    float x = uShape.x;
    float y = uShape.y;
    float len = uShape.z;
    float h = uShape.w;
    float track = box(p, float2(x + len * 0.5, y), float2(len * 0.5, h * 0.5), h * 0.5);
    col = float4(uTrackColor.rgb, 1.0) * uTrackColor.a * cover(track, w);
    if (uFill > x && uAccent.a > 0.0) {
      float end = max(x + h, uFill);
      float fill = box(p, float2((x + end) * 0.5, y), float2((end - x) * 0.5, h * 0.5), h * 0.5);
      col = over(float4(uAccent.rgb, 1.0) * uAccent.a * cover(fill, w), col);
    }
  } else {
    float b = uShape.z;
    float2 c = uShape.xy + b * 0.5;
    float d = box(p, c, float2(b * 0.5), uShape.w);
    float k = cover(d, w);
    col = float4(uTrackColor.rgb, 1.0) * uTrackColor.a * k;
    float t = uFill;
    if (t > 0.0) {
      col = over(float4(uAccent.rgb, 1.0) * t * k, col);
      if (t > 0.02) {
        float2 a0 = c + float2(-0.27, 0.02) * b;
        float2 a1 = c + float2(-0.08, 0.2) * b;
        float2 a2 = c + float2(0.29, -0.2) * b;
        float l1 = length(a1 - a0);
        float l2 = length(a2 - a1);
        float drawn = (l1 + l2) * t;
        float m = 1e5;
        if (drawn > 0.0) m = segment(p, a0, a0 + (a1 - a0) * min(drawn / l1, 1.0));
        if (drawn > l1) m = min(m, segment(p, a1, a1 + (a2 - a1) * min((drawn - l1) / l2, 1.0)));
        float mark = cover(m - b * 0.065, w);
        col = over(float4(1.0) * t * mark, col);
      }
    }
  }
  return col;
}
float4 backAt(float2 at, float lod) {
  float2 lo = float2(0.0005) * uSize / uUnit;
  return scene(clamp(at, lo, uSize / uUnit - lo), lod);
}

half4 main(float2 xy) {
  float2 px = xy * uDpr;
  float2 p = px / uUnit;
  float4 base = scene(p, 0.0);

  float2 local = (p - uCenter) / uStretch;
  float2 q = abs(local) - uHalf + float2(uRadius);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;

  float2 qH = abs(local) - uHalf + float2(uRadius);
  float h = sqrt(1.0 - pow(1.0 - pow(clamp(-(length(max(qH, 0.0)) + min(max(qH.x, qH.y), 0.0) - uRadius) / uBevel, 0.0, 1.0), 0.7142857142857143), 2.0));
  float2 qHx = abs(local + float2(1.25, 0.0)) - uHalf + float2(uRadius);
  float2 qHy = abs(local + float2(0.0, 1.25)) - uHalf + float2(uRadius);
  float hX = sqrt(1.0 - pow(1.0 - pow(clamp(-(length(max(qHx, 0.0)) + min(max(qHx.x, qHx.y), 0.0) - uRadius) / uBevel, 0.0, 1.0), 0.7142857142857143), 2.0));
  float hY = sqrt(1.0 - pow(1.0 - pow(clamp(-(length(max(qHy, 0.0)) + min(max(qHy.x, qHy.y), 0.0) - uRadius) / uBevel, 0.0, 1.0), 0.7142857142857143), 2.0));
  float3 normal = normalize(float3(-((float2(hX - h, hY - h) / float2(1.25)) * float2(42.0)), 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = smoothstep(uBevel * 0.35, 0.0, -dist);
  float2 qDx = abs(local + float2(1.25, 0.0)) - uHalf + float2(uRadius);
  float2 qDy = abs(local + float2(0.0, 1.25)) - uHalf + float2(uRadius);
  float2 sdfDir = normalize(float2(
    length(max(qDx, 0.0)) + min(max(qDx.x, qDx.y), 0.0) - uRadius - dist,
    length(max(qDy, 0.0)) + min(max(qDy.x, qDy.y), 0.0) - uRadius - dist));

  // Refração com dispersão; onde nada foi desenhado, a superfície em que o controle está.
  float2 refr = -(sdfDir * uRefract * pow(edge, 1.6));
  float2 origin = uCenter + uShift;
  float2 magnified = local * (1.0 / (uMag * h + 1.0));
  float disp = uDisp * 0.35;
  float lod = max(mix(uBlurC, uBlurE, pow(edge, 1.3)) + uBlurShift, 0.0);
  float4 texelR = backAt(origin + magnified + refr * (disp + 1.0), lod);
  float4 texelG = backAt(origin + magnified + refr, lod);
  float4 texelB = backAt(origin + magnified + refr * (1.0 - disp), lod);
  float3 glass = float3(
    (texelR.rgb + (1.0 - texelR.a) * uSurface).r,
    (texelG.rgb + (1.0 - texelG.a) * uSurface).g,
    (texelB.rgb + (1.0 - texelB.a) * uSurface).b);

  // Reflexo de cima
  float nx = local.x / uHalf.x;
  glass = glass * pow(clamp(float3(1.0) - float3(1.0, 1.0, 0.72) * (smoothstep(0.75, -0.05, local.y / uHalf.y) * (nx * -0.12 + 1.0) * uTopRefl * 0.6 + 0.02), float3(0.0), float3(1.0)), float3(0.45454545454545453));

  // Fosco de repouso
  glass = mix(glass, mix(uFrostCenter, uFrostEdge, pow(depth, 1.6)), uFrost);

  // Sombra interna
  float up = clamp(-sdfDir.y, 0.0, 1.0);
  float left = clamp(-sdfDir.x, 0.0, 1.0);
  float right = clamp(sdfDir.x, 0.0, 1.0);
  float down = clamp(sdfDir.y, 0.0, 1.0);
  glass = glass * pow(clamp(1.0 - smoothstep(uBevel * -0.19, uBevel * -0.024, dist) * (up + left * 0.6 + right * 0.3 + down * 0.15) * uInner * 2.2, 0.0, 1.0), 0.45454545454545453);
  glass = glass * pow(clamp(1.0 - smoothstep(uBevel * -0.73, uBevel * -0.13, dist) * left * uInner * 2.0, 0.0, 1.0), 0.45454545454545453);
  float band = (dist + uBevel * 0.45) / (uBevel * 0.26);
  glass = glass * pow(clamp(1.0 - exp(-(band * band)) * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * uInner * 1.5, 0.0, 1.0), 0.45454545454545453);

  // Luz da borda e fresnel
  float lightCos = dot(sdfDir, uLightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float3 rimCol = mix(float3(1.0), mix(float3(0.82, 0.9, 1.08), float3(1.2, 0.95, 0.78), smoothstep(0.1, -0.5, nx)), down * 0.6);
  float away = clamp(-lightCos, 0.0, 1.0);
  float lean = uLightMix * 0.4;
  rimCol = mix(rimCol, float3(0.12, 0.6, 1.2), mix(left, away, lean) * 0.85);
  float rimW = max(uDevicePx * 1.1, 1.0);
  float ly = local.y / 30.0;
  glass = glass + rimCol * (
    smoothstep(rimW * 1.6, 0.0, abs(dist + rimW * 1.8))
      * mix(right * right * exp(-(ly * ly)) * 0.9 + down * down * 0.2 + left * left * 0.55, facing * facing * 0.9 + away * away * 0.55, lean) * uRim
    + pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0) * mix(right, facing, lean) * 0.02);

  // Cáustica
  glass = glass + float3(1.0, 0.92, 0.86) * (smoothstep(0.72, 0.98, depth) * down * uCaustic);

  // Luz do dedo (LIGHT do motor)
  glass = mix(glass, float3(1.0), uLight.w * max(1.0 - length(p - uCenter - uLight.xy) / max(uLight.z, 0.001), 0.0));

  // A borda da lente, um pixel suave (fwidth de dist é um pixel do aparelho em unidades de desenho)
  float aa = max(uDevicePx / min(uStretch.x, uStretch.y), 0.0001);
  float mask = smoothstep(aa, -aa, dist) * uLensOn;

  // Sombra do vidro (perto e ambiente), presa ao vidro e sumindo na borda da tela
  float2 qNear = abs(local - float2(0.0, uShOff)) - uHalf + float2(uRadius);
  float2 qFar = abs(local - float2(0.0, uShOff * 1.6)) - uHalf + float2(uRadius);
  float sh = clamp(
    ((1.0 - smoothstep(-6.0, uShSoft, length(max(qNear, 0.0)) + min(max(qNear.x, qNear.y), 0.0) - uRadius)) * uShOp
      + (1.0 - smoothstep(-10.0, uShSoft * 1.5, length(max(qFar, 0.0)) + min(max(qFar.x, qFar.y), 0.0) - uRadius)) * uShOp)
    * (smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08) * smoothstep(-4.0, 14.0, dist), 0.0, 0.85)
    * smoothstep(0.0, 14.0, min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y)));
  float keep = pow(clamp(1.0 - sh * uLensOn, 0.0, 1.0), 0.45454545454545453);

  float4 col = mix(float4(base.rgb * keep, base.a + (1.0 - base.a) * (1.0 - keep)), float4(clamp(glass, float3(0.0), float3(1.0)), 1.0), mask);
  return half4(max(col, float4(0.0)));
}
`;
