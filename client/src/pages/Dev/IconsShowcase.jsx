import Icon from "../../components/brand/Icon";
import Logo from "../../components/brand/Logo";
import { BRAND, ICON_NAMES } from "../../config/brand";

export default function IconsShowcase() {
  return (
    <div className="min-h-screen bg-brand-50 p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Logo variant="full" size="md" />
            <h1 className="text-2xl font-bold text-brand-900 mt-3">
              {BRAND.name} Icon System ({ICON_NAMES.length} icons)
            </h1>
            <p className="text-sm text-gray-600">
              Lưới 24x24, nét 2px, bo tròn, hỗ trợ currentColor qua SVG sprite.
            </p>
          </div>
          <div className="bg-gradient-to-br from-brand-700 to-brand-500 p-4 rounded-2xl">
            <Logo variant="full" size="sm" tone="light" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {ICON_NAMES.map((name) => (
            <div
              key={name}
              className="bg-white rounded-2xl border border-green-100 p-5 flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-md transition-shadow"
            >
              <Icon name={name} size={32} className="text-brand-600" title={name} />
              <span className="text-xs font-mono font-semibold text-brand-900">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

