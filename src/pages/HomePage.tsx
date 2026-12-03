import { Link } from 'react-router-dom'
import { PageHeader } from '../components/common/PageHeader'

export function HomePage() {
  return (
    <>
      <PageHeader
        title="¡Bienvenidos al Concurso!"
        description="La edición 2026 está preparando su ambiente navideño."
      />
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#c94b43]">Estado</p>
          <h2 className="mt-2 text-2xl font-bold">Base del proyecto</h2>
          <p className="mt-3 text-[#173f35]/70">
            La aplicación está lista para comenzar las siguientes fases de desarrollo.
          </p>
        </div>
        <div className="rounded-3xl bg-[#173f35] p-6 text-white shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#ffdca8]">Acciones</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/gallery"
              className="rounded-xl bg-white px-4 py-3 font-semibold text-[#173f35]"
            >
              Ver galería
            </Link>
            <Link to="/login" className="rounded-xl border border-white/30 px-4 py-3 font-semibold">
              Acceso privado
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
