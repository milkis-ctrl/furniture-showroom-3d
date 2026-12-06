import { useState } from 'react';
import Viewer3D from './components/Viewer3D';

interface Swatch {
  id: string;
  name: string;
  hex: string;
}

const SWATCHES: Swatch[] = [
  { id: 'moss', name: 'Мох', hex: '#3f5a4e' },
  { id: 'ink', name: 'Чернильный', hex: '#2e4057' },
  { id: 'mustard', name: 'Горчица', hex: '#b88a2b' },
  { id: 'clay', name: 'Глина', hex: '#b9776b' },
  { id: 'graphite', name: 'Графит', hex: '#3a3d40' },
];

const SPECS: [string, string][] = [
  ['Размеры (Ш × Г × В)', '70 × 72 × 105 см'],
  ['Высота сиденья', '45 см'],
  ['Каркас', 'Массив дуба, масло-воск'],
  ['Обивка', 'Рогожка'],
  ['Опоры', 'Нержавеющая сталь'],
  ['Нагрузка', 'до 130 кг'],
  ['Вес', '9,4 кг'],
  ['Гарантия', '5 лет'],
];

const PRICE = 28900;
const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

export default function App() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [swatch, setSwatch] = useState<Swatch>(SWATCHES[0]);
  const [autoRotate, setAutoRotate] = useState(!prefersReducedMotion);
  const [wireframe, setWireframe] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState(0);
  const [liked, setLiked] = useState(false);
  const [toast, setToast] = useState('');

  const addToCart = () => {
    setCart((c) => c + qty);
    setToast(`Добавлено: кресло «Норд», ${swatch.name.toLowerCase()} × ${qty}`);
    window.setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#top">Лесник</a>
        <nav className="topbar__nav" aria-label="Разделы">
          <a href="#top">Кресла</a>
          <a href="#specs">Характеристики</a>
          <a href="#delivery">Доставка</a>
        </nav>
        <button className="cart" type="button" aria-label={`Корзина, товаров: ${cart}`}>
          Корзина <span className="cart__count">{cart}</span>
        </button>
      </header>

      <main id="top" className="product">
        <section className="stage" aria-label="3D-просмотр товара">
          <Viewer3D
            objUrl={`${import.meta.env.BASE_URL}models/chair.obj`}
            mtlUrl={`${import.meta.env.BASE_URL}models/chair.mtl`}
            tintMaterial="upholstery"
            tintColor={swatch.hex}
            autoRotate={autoRotate}
            wireframe={wireframe}
            resetToken={resetToken}
          />
          <div className="toolbar" role="toolbar" aria-label="Управление просмотром">
            <button type="button" aria-pressed={autoRotate} onClick={() => setAutoRotate((v) => !v)}>
              Вращение
            </button>
            <button type="button" aria-pressed={wireframe} onClick={() => setWireframe((v) => !v)}>
              Каркас
            </button>
            <button type="button" onClick={() => setResetToken((n) => n + 1)}>
              Сбросить вид
            </button>
          </div>
          <p className="stage__hint">Тяните, чтобы повернуть · колесо мыши — приблизить</p>
        </section>

        <section className="buy" aria-labelledby="title">
          <p className="buy__crumbs">Мебель / Кресла</p>
          <h1 id="title">Кресло «Норд»</h1>
          <p className="buy__lead">
            Низкое кресло с наклонной спинкой и дубовыми подлокотниками. Мягкое сиденье не
            проседает, а обивка снимается и стирается при 30 °C.
          </p>

          <p className="buy__price">{money.format(PRICE)}</p>
          <p className="buy__note">Или от {money.format(Math.round(PRICE / 12))} в месяц на 12 месяцев</p>

          <fieldset className="swatches">
            <legend>
              Обивка: <strong>{swatch.name}</strong>
            </legend>
            <div className="swatches__row">
              {SWATCHES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="swatch"
                  style={{ ['--c' as string]: s.hex }}
                  aria-label={s.name}
                  aria-pressed={swatch.id === s.id}
                  onClick={() => setSwatch(s)}
                />
              ))}
            </div>
          </fieldset>

          <div className="buy__actions">
            <div className="qty" role="group" aria-label="Количество">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Меньше">−</button>
              <output aria-live="polite">{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="Больше">+</button>
            </div>
            <button type="button" className="btn btn--primary" onClick={addToCart}>
              Добавить в корзину · {money.format(PRICE * qty)}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              aria-pressed={liked}
              onClick={() => setLiked((v) => !v)}
            >
              {liked ? 'В избранном' : 'В избранное'}
            </button>
          </div>

          <ul className="perks">
            <li>В наличии на складе — отправим за 2 дня</li>
            <li>Бесплатный возврат в течение 30 дней</li>
          </ul>
        </section>
      </main>

      <section id="specs" className="specs">
        <h2>Характеристики</h2>
        <dl>
          {SPECS.map(([k, v]) => (
            <div key={k} className="specs__row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="delivery" className="delivery">
        <h2>Доставка и сборка</h2>
        <p>
          Кресло приезжает в одной коробке и собирается за десять минут одним ключом, который лежит
          в комплекте. Можно заказать подъём на этаж и сборку мастером.
        </p>
      </section>

      <footer className="footer">© Лесник. Демо-проект на React, TypeScript и Three.js.</footer>

      <div className="toast" role="status" data-show={toast ? 'true' : 'false'}>
        {toast}
      </div>
    </div>
  );
}