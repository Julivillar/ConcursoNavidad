import { PageHeader } from '../components/common/PageHeader'

export function LoginPage() {
  return (
    <>
      <PageHeader
        title="Acceso privado"
        description="La autenticación se habilitará en la Fase 2."
      />
      <div className="max-w-md rounded-3xl border border-[#173f35]/10 bg-white p-6 shadow-sm">
        <p className="text-[#173f35]/70">Esta pantalla todavía no solicita credenciales.</p>
      </div>
    </>
  )
}
