import type { ReactNode } from "react";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="/">НА ВЫХОД<span>↗</span></a>
        <nav className="site-nav" aria-label="Основная навигация">
          <a href="/#events">События</a>
          <a href="/venues">Площадки</a>
          <a href="/organizers">Организаторы</a>
        </nav>
        <a className="editor-link" href="/editor">Бэкофис <span aria-hidden="true">↗</span></a>
      </div>
    </header>
    <main className="wrap public-main">{children}</main>
    <footer className="wrap site-footer"><a className="brand" href="/">НА ВЫХОД<span>↗</span></a><span>Афиша Нижнего Новгорода</span></footer>
  </>;
}
