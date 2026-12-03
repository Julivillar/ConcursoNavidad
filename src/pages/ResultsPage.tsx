import { PageHeader } from '../components/common/PageHeader'

export function ResultsPage() {
  return (
    <>
      <PageHeader
        title="Resultados"
        description="Los resultados se mostrarán únicamente tras su publicación."
      />
      <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6">
        Sin resultados publicados
      </div>
    </>
  )
}
