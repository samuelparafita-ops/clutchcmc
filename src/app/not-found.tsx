import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="suelta">
      <h1>Esta página no existe</h1>
      <p>Puede que se haya borrado o que la dirección esté mal escrita.</p>
      <Link href="/facturacion" className="boton">Ir a Facturación</Link>
    </main>
  );
}
