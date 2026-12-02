// Relación entre el plano dibujado y las coordenadas reales (Google Maps, GPS del móvil).
// El plano no es un mapa a escala: se «calibra» con tres o más puntos conocidos (lat/lng ↔ x/y en %)
// y se ajusta una transformación afín por mínimos cuadrados. Sirve para situar al usuario de forma
// aproximada y para dar a cada campo su enlace de Google Maps.

function resolver3(A, b) {
  // Sistema 3x3 por eliminación de Gauss
  const M = A.map((f, i) => [...f, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) throw new Error("Puntos de calibración alineados");
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const k = M[r][c] / M[c][c];
      for (let j = c; j < 4; j++) M[r][j] -= k * M[c][j];
    }
  }
  return M.map((f, i) => f[3] / f[i]);
}

/** Mínimos cuadrados: encuentra [a, b, c] tal que a·u + b·v + c ≈ w. */
function ajustar(puntos, u, v, w) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const b = [0, 0, 0];
  for (const p of puntos) {
    const fila = [u(p), v(p), 1];
    for (let i = 0; i < 3; i++) {
      b[i] += fila[i] * w(p);
      for (let j = 0; j < 3; j++) A[i][j] += fila[i] * fila[j];
    }
  }
  return resolver3(A, b);
}

export function ajusteAfin(calibracion) {
  if (!calibracion || calibracion.length < 3) throw new Error("Hacen falta al menos tres puntos de calibración");
  // Se trabaja con lng en el eje horizontal corregido por la latitud para que la escala sea parecida
  const lat0 = calibracion.reduce((s, p) => s + p.lat, 0) / calibracion.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const u = (p) => (p.lng + 6.2) * k * 1000; // valores pequeños, bien condicionados
  const v = (p) => (p.lat - 36.47) * 1000;
  const [ax, bx, cx] = ajustar(calibracion, u, v, (p) => p.x);
  const [ay, by, cy] = ajustar(calibracion, u, v, (p) => p.y);
  // Inversa (de x/y a u/v)
  const [au, bu, cu] = ajustar(calibracion, (p) => p.x, (p) => p.y, u);
  const [av, bv, cv] = ajustar(calibracion, (p) => p.x, (p) => p.y, v);
  return {
    aPlano(lat, lng) {
      const U = (lng + 6.2) * k * 1000, V = (lat - 36.47) * 1000;
      return { x: ax * U + bx * V + cx, y: ay * U + by * V + cy };
    },
    aCoordenadas(x, y) {
      const U = au * x + bu * y + cu, V = av * x + bv * y + cv;
      return { lat: V / 1000 + 36.47, lng: U / (k * 1000) - 6.2 };
    },
  };
}

export function distanciaMetros(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const r = (g) => (g * Math.PI) / 180;
  const dLat = r(lat2 - lat1), dLng = r(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Dónde está el usuario respecto al recinto: en zona (y dónde cae en el plano) o a qué distancia. */
export function situar(lat, lng, geo) {
  const d = distanciaMetros(lat, lng, geo.centro.lat, geo.centro.lng);
  const enZona = d <= (geo.radioMetros || 1000);
  if (!enZona) return { enZona: false, distanciaMetros: Math.round(d), x: null, y: null, fueraDelPlano: true };
  const { x, y } = ajusteAfin(geo.calibracion).aPlano(lat, lng);
  const fueraDelPlano = x < 0 || x > 100 || y < 0 || y > 100;
  return { enZona: true, distanciaMetros: Math.round(d), x, y, fueraDelPlano };
}

export function enlaceGoogleMaps(lat, lng) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function enlaceComoLlegar(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}&travelmode=driving`;
}
