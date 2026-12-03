import { PageHeader } from '../components/common/PageHeader'

export function VotePage() {
  return (
    <>
      <PageHeader
        title="Votación"
        description="El formulario de votos se implementará en la Fase 4."
      />
      <div className="rounded-3xl border border-[#173f35]/10 bg-white p-6">
        Votación no disponible
      </div>
    </>
  )
}
