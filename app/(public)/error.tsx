"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="notice" role="alert">
    <h1>Не удалось загрузить афишу</h1>
    <p>Попробуйте обновить данные через несколько секунд.</p>
    <button className="button" onClick={reset}>Повторить</button>
  </section>;
}
