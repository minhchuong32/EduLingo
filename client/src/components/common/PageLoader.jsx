import Logo from "../brand/Logo";

export default function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
      <Logo variant="icon" size="md" className="animate-pulse" />
      <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
