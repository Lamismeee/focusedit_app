export default function LoadingOverlay({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center rounded-2xl bg-slate-950/70 backdrop-blur-md" role="status">
      <div className="text-center">
        <span className="spinner mx-auto h-9 w-9" />
        <p className="mt-3 text-sm font-medium text-cyan-100">{label}</p>
      </div>
    </div>
  );
}
