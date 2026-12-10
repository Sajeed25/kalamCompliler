import Header from "./Header";
import Icon, { ICON_NAMES } from "./Icon";

/** All of Kalam's icons on one page (#/icons), for checking the artwork. */
export default function IconGallery() {
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-6">
          {ICON_NAMES.map((n) => (
            <li key={n} className="card flex flex-col items-center gap-2 p-3" data-testid={`icon-${n}`}>
              <Icon name={n} size={72} />
              <span className="flex items-center gap-1 text-sm">
                <Icon name={n} size={24} /> {n}
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
