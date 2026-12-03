export function LoadingState({ label = 'Cargando...' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#173f35]/10 bg-white p-6">
      <span
        className="h-5 w-5 animate-spin rounded-full border-2 border-[#c94b43]/30 border-t-[#c94b43]"
        aria-hidden="true"
      />
      <p role="status">{label}</p>
    </div>
  )
}
