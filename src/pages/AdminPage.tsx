import { PageHeader } from '../components/common/PageHeader'

export function AdminPage() {
  return (
    <>
      <PageHeader
        title="Administración"
        description="Las herramientas administrativas estarán disponibles en fases posteriores."
      />
      <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6">
        Acceso administrativo pendiente
      </div>
    </>
  )
}
