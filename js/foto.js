// Fotos de los binomios: se reducen en el móvil antes de subirlas (máx. 640 px, JPEG) y van al almacén de Supabase
// con una ruta fija por binomio, así subir otra sustituye la anterior. La URL pública lleva ?v= para saltar la caché.
import { cliente } from "./supabase.js";
import { SUPABASE_URL } from "./config.js";

export const LADO_MAXIMO = 640;
export function tamanoReducido(ancho, alto, maximo = LADO_MAXIMO) {
  const k = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * k), alto: Math.round(alto * k) };
}
export function rutaFoto(binomioId) { return `binomios/${binomioId}.jpg`; }

function cargarImagen(archivo) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error("No se pudo leer la imagen")); };
    img.src = url;
  });
}

/** Archivo de imagen → Blob JPEG reducido. */
export async function reducirFoto(archivo) {
  const img = await cargarImagen(archivo);
  const { ancho, alto } = tamanoReducido(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho; lienzo.height = alto;
  lienzo.getContext("2d").drawImage(img, 0, 0, ancho, alto);
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo convertir la foto"))), "image/jpeg", 0.85));
}

/** Sube la foto (quien tenga permiso: el propio participante, su jefe de equipo o administración) y la apunta en el binomio. */
export async function subirFoto(binomioId, archivo) {
  const sb = await cliente();
  const blob = await reducirFoto(archivo);
  const ruta = rutaFoto(binomioId);
  const { error } = await sb.storage.from("fotos").upload(ruta, blob, { upsert: true, contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message || String(error));
  const url = `${SUPABASE_URL}/storage/v1/object/public/fotos/${ruta}?v=${Date.now()}`;
  const r = await sb.rpc("poner_foto", { p_binomio: binomioId, p_url: url });
  if (r.error) throw new Error(r.error.message || String(r.error));
  return url;
}

export async function quitarFoto(binomioId) {
  const sb = await cliente();
  const r = await sb.rpc("poner_foto", { p_binomio: binomioId, p_url: null });
  if (r.error) throw new Error(r.error.message || String(r.error));
}
