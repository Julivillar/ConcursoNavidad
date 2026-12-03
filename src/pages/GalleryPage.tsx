import { PageHeader } from '../components/common/PageHeader'

export function GalleryPage() {
  return (
    <>
      <PageHeader
        title="Galería"
        description="Las candidaturas aparecerán aquí en fases posteriores."
      />
      <div className="rounded-3xl border border-dashed border-[#173f35]/20 bg-white p-8 text-center text-[#173f35]/60">
        Galería vacía
      </div>
    </>
  )
}
