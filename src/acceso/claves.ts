import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const COSTE = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function derivar(clave: string, sal: Buffer): Promise<Buffer> {
  return new Promise((bien, mal) =>
    scrypt(clave.normalize("NFKC"), sal, 32, COSTE, (e, r) => (e ? mal(e) : bien(r))),
  );
}

export async function cifrarClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("base64url")}.${(await derivar(clave, sal)).toString("base64url")}`;
}

export async function claveCorrecta(clave: string, guardada: string): Promise<boolean> {
  const [sal, esperada] = guardada.split(".").map((p) => Buffer.from(p, "base64url"));
  if (!sal || !esperada) return false;
  const obtenida = await derivar(clave, sal);
  return obtenida.length === esperada.length && timingSafeEqual(obtenida, esperada);
}

export const huella = (texto: string) => createHash("sha256").update(texto).digest("hex");

export function mismoTexto(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(huella(a)), Buffer.from(huella(b)));
}
