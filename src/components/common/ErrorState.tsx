export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-[#c94b43]/30 bg-[#fff7f5] p-6">
      <p className="font-semibold text-[#9f3029]">{message}</p>
    </div>
  )
}
