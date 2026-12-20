import React, { useState as state, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ChartNoAxesCombined,
  LayoutGrid,
  Map,
  ShoppingBasket,
  FlaskConical,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Plus,
  Info,
  X,
  ArrowRight,
  Download,
  Sun,
  Moon,
  TrendingUp,
  Search,
  TriangleAlert,
  Check,
  ChartSpline,
  ShieldCheck,
  Leaf,
  Activity,
  ExternalLink,
  SlidersHorizontal,
  ArrowLeft,
  ShoppingCart,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
async function loadPrices() {
  const fallback = () => fetch("./prices.json").then(r => r.json());
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return fallback();
  try {
    const r = await fetch("https://raw.githubusercontent.com/rrasa/pangan-ai/main/public/prices.json", {signal: AbortSignal.timeout(10000)});
    if (!r.ok) throw Error("Snapshot unavailable");
    const next = await r.json();
    if (next.codes.length !== 9 || !next.data["0-0"].tests || next.metrics.length !== 90) throw Error("Invalid snapshot");
    return next;
  } catch {
    return fallback();
  }
}
const [D, paths] = window.PANGAN || await Promise.all([loadPrices(),fetch("./map.json").then(r => r.json())]);

const items = [
  "Cabai Rawit Merah",
  "Beras Medium I",
  "Bawang Merah",
  "Bawang Putih",
  "Telur Ayam Ras",
  "Daging Ayam Ras",
  "Daging Sapi",
  "Minyak Goreng Curah",
  "Gula Pasir Lokal",
];
const full = [
  "Cabai rawit merah",
  "Beras kualitas medium I",
  "Bawang merah ukuran sedang",
  "Bawang putih ukuran sedang",
  "Telur ayam ras segar",
  "Daging ayam ras segar",
  "Daging sapi kualitas 1",
  "Minyak goreng curah",
  "Gula pasir lokal",
];
const unit = (k) => (k === 7 ? "liter" : "kg");
const fmt = (n) => Math.round(n).toLocaleString("id-ID"),
  rp = (n) => "Rp" + fmt(n),
  pct = (n) => Math.abs(n).toFixed(2).replace(".", ",") + "%",
  sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "");
const dates = D.dates,
  last = dates.at(-1),
  date = (s = last, year = false) =>
    new Date(s + "T00:00:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      ...(year ? { year: "numeric" } : {}),
    });
const after = (h) =>
  new Date(Date.parse(last) + h * 86400000).toISOString().slice(0, 10);
const get = (i, k) => D.data[i + "-" + k],
  value = (d) => d?.y.at(-1),
  change = (d) =>
    100 * (value(d) / d.y.slice(0, -1).filter(Boolean).at(-1) - 1);
const pred = (d, h) => d.fc.find((v) => v[3] === h),
  rise = (d, h) => 100 * (pred(d, h)[0] / value(d) - 1);
const metrics = (k, h) => D.metrics.find((m) => m.h === h && m.k === k);
const models = ["Harga terakhir", "Rerata 5 laporan", "LightGBM", "XGBoost"];
const pages = ["Ringkasan", "Peta Harga", "Simulasi Belanja", "Lab Model"],
  hashes = ["ringkasan", "peta", "simulasi", "lab"],
  icons = [LayoutGrid, Map, ShoppingBasket, FlaskConical];
const img = (k) => window.FOODS?.[k] || "./food" + k + ".webp";
function Delta({ n }) {
  let Icon = n > 0 ? ArrowUpRight : n < 0 ? ArrowDownRight : Minus;
  return (
    <span className={"delta " + (n > 0 ? "up" : n < 0 ? "down" : "flat")}>
      <Icon size={15} strokeWidth={2.5} />
      {pct(n)}
    </span>
  );
}
function Spark({ d }) {
  let a = d.y.slice(-21).filter(Boolean),
    min = Math.min(...a),
    max = Math.max(...a),
    p = a.map((v, i) => [
      (i * 100) / (a.length - 1),
      max === min ? 16 : 30 - (27 * (v - min)) / (max - min),
    ]);
  return (
    <svg
      className="spark"
      viewBox="0 0 100 34"
      preserveAspectRatio="none"
      style={{
        color:
          change(d) > 0 ? "#ef704f" : change(d) < 0 ? "#18a67b" : "#9baba7",
      }}
    >
      <polyline
        points={p.join(" ")}
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
function Trend({ d, h, k }) {
  const [hover, setHover] = state(null);
  useEffect(() => setHover(null), [d, h]);
  const hist = d.y
      .slice(-45)
      .map((p, i) => ({ p, t: dates.at(i - 45) }))
      .filter((x) => x.p),
    future = d.fc
      .filter((x) => x[3] <= h)
      .map(([p, e, _, day]) => ({ p, e, t: after(day) })),
    points = [...hist, ...future];
  const vs = points.flatMap(({ p, e = 0 }) => [p - e, p + e]),
    mn = Math.min(...vs),
    mx = Math.max(...vs),
    step = Math.max(50, Math.ceil((mx - mn) / 4 / 100) * 100),
    lo = Math.floor(mn / step) * step,
    hi = Math.max(lo + 4 * step, Math.ceil(mx / step) * step);
  const y = (v) => 16 + ((hi - v) / (hi - lo)) * 202,
    x = (t) =>
      4 +
      (604 * (Date.parse(t) - Date.parse(points[0].t))) /
        (Date.parse(after(h)) - Date.parse(points[0].t));
  const border = x(last),
    line = (a, f = 0) =>
      a.map((v) => x(v.t) + "," + y(v.p + f * (v.e || 0))).join(" ");
  const f = [hist.at(-1), ...future],
    cur = points[hover];
  return (
    <div
      className="plot"
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        let rect = e.currentTarget.getBoundingClientRect(),
          cx = (615 * (e.clientX - rect.left)) / rect.width;
        setHover(
          points.reduce(
            (a, v, j) =>
              Math.abs(x(v.t) - cx) < Math.abs(x(points[a].t) - cx) ? j : a,
            0,
          ),
        );
      }}
    >
      <svg
        viewBox="0 0 615 235"
        preserveAspectRatio="none"
        aria-label="Grafik harga historis dan prediksi"
        role="img"
      >
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="#69eaba" stopOpacity=".34" />
            <stop offset="1" stopColor="#69eaba" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={"M0 " + (16 + i * 50.5) + "H615"}
            stroke="#ffffff33"
            strokeDasharray="3 5"
          />
        ))}
        <polygon
          points={line(hist) + " " + border + ",218 4,218"}
          fill="url(#fill)"
        />
        <polygon
          points={line(f, 1) + " " + line([...f].reverse(), -1)}
          fill="#ffc96a"
          opacity=".17"
        />
        <polyline
          points={line(hist)}
          fill="none"
          stroke="#73edbe"
          strokeWidth="3"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={"M" + border + " 5V218"}
          stroke="#ecfff8"
          strokeDasharray="4 5"
          opacity=".6"
        />
        <polyline
          points={line(f)}
          stroke="#ffd269"
          fill="none"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeDasharray="6 6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {cur && <path d={"M" + x(cur.t) + " 5V218"} stroke="#ffffff88" />}
      </svg>
      {[0, 1, 2, 3, 4].map((i) => (
        <small
          className="yt"
          key={i}
          style={{ top: (16 + i * 50.5) / 2.35 + "%" }}
        >
          {fmt(hi - ((hi - lo) * i) / 4)}
        </small>
      ))}
      {[0, 13, 26, 39, points.length - 1].map((j, i) => (
        <small
          key={i}
          className={"xt l" + i}
          style={{ left: x(points[j].t) / 6.15 + "%" }}
        >
          {date(points[j].t)}
        </small>
      ))}
      {[hist.at(-1), f.at(-1), cur].map(
        (pt, i) =>
          pt && (
            <span
              key={i}
              className={"point p" + i}
              style={{ left: x(pt.t) / 6.15 + "%", top: y(pt.p) / 2.35 + "%" }}
            />
          ),
      )}
      {cur && (
        <div
          className="tip"
          style={{ left: Math.max(16, Math.min(84, x(cur.t) / 6.15)) + "%" }}
        >
          {date(cur.t, true)} · {cur.e ? "Prediksi" : "Aktual"}
          <b>
            {rp(cur.p)}/{unit(k)}
          </b>
          {cur.e > 0 && <small>±{rp(cur.e)}</small>}
        </div>
      )}
    </div>
  );
}
function Tabs({ h, setH }) {
  return (
    <div className="tabs">
      {[7, 14, 30].map((a) => (
        <button key={a} aria-pressed={a === h} onClick={() => setH(a)}>
          {a} hari
        </button>
      ))}
    </div>
  );
}
function Select({ icon: Icon, list, v, on, label }) {
  return (
    <label className="select">
      <Icon size={18} />
      <select
        aria-label={label}
        value={v}
        onChange={(e) => on(+e.target.value)}
      >
        {list.map(
          (n, i) =>
            n && (
              <option key={i} value={i}>
                {n}
              </option>
            ),
        )}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
function Hero({ d, k, h, setH, setDialog, go }) {
  let [p, e] = pred(d, h);
  return (
    <section className="hero">
      <svg
        className="contours"
        viewBox="0 0 550 380"
        preserveAspectRatio="none"
      >
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={
              "M-60 " +
              (215 + 10 * i) +
              " Q140 " +
              (525 + i * 12) +
              " " +
              (306 + i * 9) +
              " " +
              (150 + i * 10) +
              " T620 " +
              (-55 + i * 11)
            }
            fill="none"
            stroke="currentColor"
          />
        ))}
      </svg>
      <div className="focus">
        <button
          className="product"
          onClick={() => setDialog("Pilih komoditas")}
        >
          {items[k]} <ChevronDown size={21} />
        </button>
        <div className="price">
          {rp(value(d))}
          <small> /{unit(k)}</small>
        </div>
        <div className="compare">
          <Delta n={change(d)} /> vs laporan lalu
        </div>
        <img className="food" key={k} src={img(k)} alt="" />
        <button className="projection" onClick={() => go(3)}>
          <span>
            <TrendingUp size={16} />
            Prediksi {h} hari <ArrowUpRight size={15} />
          </span>
          <b>
            {rp(p)}{" "}
            <em>
              {sign(p - value(d))}
              {pct(rise(d, h))}
            </em>
          </b>
          <small>
            Kisaran {rp(p - e)} – {rp(p + e)}
          </small>
        </button>
      </div>
      <div className="graph">
        <div className="charttop">
          <div className="legend">
            <span>Aktual</span>
            <span>Prediksi AI</span>
          </div>
          <Tabs {...{ h, setH }} />
        </div>
        <Trend {...{ d, h, k }} />
        <div className="chartnote">
          <button onClick={() => go(3)}>
            {models[metrics(k, h).best]} · Uji akurasi{" "}
            <ArrowUpRight size={14} />
          </button>
          <button onClick={() => setDialog("Cara membaca prediksi")}>
            <Info size={14} /> Tentang grafik
          </button>
        </div>
      </div>
    </section>
  );
}
function Market({ i, k, pick, setDialog }) {
  const row = useRef();
  return (
    <section className="market">
      <div className="sectionhead">
        <h2>Pantauan harga</h2>
        <div className="actions">
          <button className="link" onClick={() => setDialog("Semua komoditas")}>
            Lihat semua <ArrowRight size={16} />
          </button>
          {[-1, 1].map((dir) => (
            <button
              key={dir}
              aria-label={dir < 0 ? "Sebelumnya" : "Berikutnya"}
              className="round"
              onClick={() =>
                row.current.scrollBy({
                  left: dir * (row.current.children[0].offsetWidth + 16) * 2,
                  behavior: "smooth",
                })
              }
            >
              {dir === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </div>
      <div className="slider" ref={row}>
        {items.map((n, j) => {
          let d = get(i, j);
          return (
            <button
              className="item"
              aria-pressed={j === k}
              key={n}
              disabled={!d}
              onClick={() => pick(j)}
            >
              <div>
                <img src={img(j)} alt="" />
                {d && <Delta n={change(d)} />}
              </div>
              <span>{n}</span>
              <strong>
                {d ? rp(value(d)) : "Tidak tersedia"}{" "}
                {d && <small>/{unit(j)}</small>}
              </strong>
              {d && <Spark d={d} />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function Region({ k, i, choose, go, mini = false }) {
  let [over, setOver] = state(0),
    [q, setQ] = state(""),
    [desc, setDesc] = state(true);
  const [at, seek] = state(dates.length - 1),
    [play, run] = state(false);
  useEffect(() => {
    if (!play) return;
    let id = setInterval(
      () => seek((a) => (a >= dates.length - 1 ? dates.length - 65 : a + 1)),
      410,
    );
    return () => clearInterval(id);
  }, [play]);
  const current = (j) => get(j, k)?.y[at];
  let list = D.names
    .map((name, j) => ({ name, j, v: current(j) }))
    .slice(1)
    .sort((a, b) => (b.v || 0) - (a.v || 0));
  let values = list.map((x) => x.v).filter(Boolean),
    max = values[0] ?? 0,
    min = values.at(-1) ?? 0;
  const colors = ["#b7e4c8", "#7acd9e", "#36ad82", "#188266", "#085343"];
  let color = (v) =>
    v
      ? colors[Math.min(4, Math.floor((5 * (v - min)) / (max - min || 1)))]
      : "#ccd3ce";
  let cur = over || i;
  return (
    <div className={mini ? "mapmini panel" : "region"}>
      <div className={"mapbox " + (mini ? "" : "panel")}>
        <div className="sectionhead">
          <h2>{mini ? "Peta harga" : "Harga per provinsi"}</h2>
          {mini ? (
            <button className="link" onClick={() => go(1)}>
              Buka peta <ArrowUpRight size={17} />
            </button>
          ) : (
            <span className="muted">{values.length} provinsi</span>
          )}
        </div>
        <p>
          {items[k]} · {rp(min)} – {rp(max)}/{unit(k)}
        </p>
        <svg
          className="geo"
          viewBox="0 0 955 366"
          aria-label="Peta harga provinsi"
        >
          <g>
            {list.map(({ name, j, v }) => (
              <path
                key={j}
                d={paths[name]}
                fill={color(v)}
                stroke={j === cur ? "#ff7138" : "#fff"}
                strokeWidth={j === cur ? 3 : 0.9}
                onPointerEnter={() => setOver(j)}
                onPointerLeave={() => setOver(0)}
                onClick={() => v && choose(j)}
              >
                <title>
                  {name} · {v ? rp(v) : "Data kosong"}
                </title>
              </path>
            ))}
          </g>
        </svg>
        <div className="scale">
          Rendah{" "}
          {colors.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}{" "}
          Tinggi <i style={{ background: "#ccd3ce" }} /> Kosong
        </div>
        <div className="regiontip">
          <MapPin size={17} />
          {D.names[cur]}
          <b>{current(cur) ? rp(current(cur)) : "Tidak tersedia"}</b>
        </div>
        {!mini && (
          <div className="timeline">
            <button className="link" onClick={() => run(!play)}>
              {play ? "Jeda" : "Putar"}
            </button>
            <input
              type="range"
              aria-label="Tanggal peta"
              min={dates.length - 65}
              max={dates.length - 1}
              value={at}
              onChange={(e) => {
                run(false);
                seek(+e.target.value);
              }}
            />
            <b>{date(dates[at], true)}</b>
          </div>
        )}
      </div>
      {!mini && (
        <div className="panel tablepanel">
          <div className="sectionhead">
            <h2>Peringkat harga</h2>
            <button onClick={() => setDesc(!desc)} className="link">
              {desc ? "Tertinggi ↓" : "Terendah ↑"}
            </button>
          </div>
          <label className="search">
            <Search size={17} />
            <input
              placeholder="Cari provinsi"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <div className="rank">
            {(desc ? list : [...list].reverse())
              .filter((x) => x.name.toLowerCase().includes(q.toLowerCase()))
              .map(({ name, v, j }) => (
                <button
                  key={j}
                  disabled={!v}
                  onClick={() => choose(j)}
                  aria-pressed={j === i}
                >
                  <i style={{ background: color(v) }} />
                  {name}
                  <b>{v ? rp(v) : "–"}</b>
                </button>
              ))}
            {!list.some((x) =>
              x.name.toLowerCase().includes(q.toLowerCase()),
            ) && <p>Provinsi tidak ditemukan.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
function Warning({ i, h, pick }) {
  let arr = items
    .map((_, k) => (get(i, k) ? [k, rise(get(i, k), h)] : null))
    .filter(Boolean)
    .sort((a, b) => b[1] - a[1]);
  return (
    <section className="panel warning">
      <h2>Sinyal harga</h2>
      <p>Prediksi perubahan dalam {h} hari</p>
      {arr.slice(0, 4).map(([k, r]) => (
        <button key={k} onClick={() => pick(k)}>
          <img src={img(k)} />
          <span>
            {items[k]}
            <small>
              {r >= 15
                ? "Sangat tinggi"
                : r >= 10
                  ? "Tinggi"
                  : r >= 5
                    ? "Waspada"
                    : r < -1
                      ? "Menurun"
                      : "Stabil"}
            </small>
          </span>
          <Delta n={r} />
        </button>
      ))}
      <small>Ambang kenaikan 5%, 10%, dan 15% merupakan aturan simulasi.</small>
    </section>
  );
}
function Basket({ i, h, cart, setCart }) {
  const total = (f) =>
      cart.reduce((a, n, k) => (n && get(i, k) ? a + n * f(get(i, k)) : a), 0),
    a = total(value),
    b = total((d) => pred(d, h)[0]);
  const edit = (k, v) =>
    setCart(
      cart.map((n, j) =>
        j === k ? Math.min(999, Math.max(0, Math.round(v * 10) / 10)) : n,
      ),
    );
  let missing = cart.some((n, k) => n && !get(i, k));
  return (
    <div className="basket">
      <section className="panel">
        <div className="sectionhead">
          <h2>Daftar belanja</h2>
          <button className="link" onClick={() => setCart(items.map(() => 0))}>
            Kosongkan
          </button>
        </div>
        {items.map((name, k) => (
          <div key={k} className="basketrow">
            <img src={img(k)} />
            <div>
              {name}
              <small>
                {get(i, k)
                  ? rp(value(get(i, k))) + "/" + unit(k)
                  : "Data kosong"}
              </small>
            </div>
            <div className="qty">
              <button
                aria-label={"Kurangi " + name}
                onClick={() => edit(k, cart[k] - 1)}
                disabled={!cart[k]}
              >
                <Minus size={15} />
              </button>
              <input
                aria-label={name + " dalam " + unit(k)}
                type="number"
                step=".1"
                min="0"
                max="999"
                value={cart[k] || ""}
                placeholder="0"
                onChange={(e) => edit(k, +e.target.value)}
              />
              <button
                aria-label={"Tambah " + name}
                onClick={() => edit(k, cart[k] + 1)}
                disabled={!get(i, k)}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        ))}
      </section>
      <aside className="bill panel">
        <ShoppingBasket size={36} />
        <h2>Estimasi belanja</h2>
        <p>
          {D.names[i]} · {date(after(h), true)}
        </p>
        {missing ? (
          <p role="alert">
            Harga sebagian barang kosong. Hapus barang tersebut atau pilih
            wilayah lain untuk menghitung total.
          </p>
        ) : (
          <>
            <span>Harga terakhir</span>
            <h3>{rp(a)}</h3>
            <span>Prediksi {h} hari</span>
            <h3>{rp(b)}</h3>
            <strong>
              {a === b
                ? "Tidak berubah"
                : (b > a ? "Lebih mahal " : "Lebih hemat ") +
                  rp(Math.abs(a - b))}
            </strong>
          </>
        )}
        <p>
          Jumlah dalam kg atau liter. Harga pasar dapat berbeda dari perkiraan
          ini.
        </p>
      </aside>
    </div>
  );
}
function Backtest({ d, i, h, k }) {
  const rows = d.tests[h],
    [res, setRes] = state(false);
  if (!rows.length)
    return <div className="panel lab">Data uji wilayah ini belum cukup.</div>;
  const means = [3, 4].map(
    (col) =>
      rows.reduce((s, r) => s + Math.abs(r[col] - r[2]), 0) / rows.length,
  );
  const curves = res
    ? [rows.map((r) => r[2] - r[3]), rows.map(() => 0)]
    : [rows.map((r) => r[2]), rows.map((r) => r[3])];
  const hi = Math.max(...curves.flat()),
    lo = Math.min(...curves.flat()),
    x = (j) => 4 + (j * 792) / Math.max(1, rows.length - 1),
    y = (v) => 154 - (143 * (v - lo)) / (hi - lo || 1);
  return (
    <section className="panel lab">
      <div className="sectionhead">
        <h2>
          {res ? "Selisih aktual − prediksi" : "Aktual vs prediksi"} ·{" "}
          {D.names[i]}
        </h2>
        <button className="link" onClick={() => setRes(!res)}>
          {res ? "Tampilkan harga" : "Lihat residual"} <ChartSpline size={16} />
        </button>
      </div>
      <p>
        {items[k]} · {rows.length} prediksi berjarak {h} hari · Garis hijau{" "}
        {res ? "menunjukkan residual" : "menunjukkan harga aktual"}, jingga{" "}
        {res ? "garis nol" : "prediksi AI"}.
      </p>
      <div className="backchart">
        <span>{rp(hi)}</span>
        <span>{rp(lo)}</span>
        <svg viewBox="0 0 800 164" preserveAspectRatio="none">
          {curves.map((a, l) => (
            <polyline
              key={l}
              points={a.map((v, j) => x(j) + "," + y(v)).join(" ")}
              fill="none"
              stroke={l ? "#ed8641" : "#18a67b"}
              strokeWidth="2.6"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeDasharray={l ? "6 4" : undefined}
            />
          ))}
        </svg>
        <div>
          {date(rows[0][1], true)}
          <b>{date(rows.at(-1)[1], true)}</b>
        </div>
      </div>
      <p>
        Rata-rata selisih absolut di {D.names[i]} sebesar <b>{rp(means[0])}</b>{" "}
        untuk AI dan <b>{rp(means[1])}</b> bila memakai harga terakhir.{" "}
        {means[0] > means[1]
          ? "Harga terakhir lebih akurat pada periode ini."
          : means[0] === means[1]
            ? "Hasilnya sama."
            : "AI lebih akurat pada periode ini."}
      </p>
    </section>
  );
}
function Lab({ d, k, h, i }) {
  let m = metrics(k, h),
    [p, e, shap] = pred(d, h);
  function csv() {
    const data = [
      "tanggal,wilayah,komoditas,harga_rupiah,unit,jenis",
      ...d.y
        .map((v, j) =>
          v
            ? [dates[j], D.names[i], full[k], v, unit(k), "aktual"].join(",")
            : null,
        )
        .filter(Boolean),
      ...d.fc
        .filter((x) => x[3] <= h)
        .map(([v, , , day]) =>
          [after(day), D.names[i], full[k], v, unit(k), "prediksi"].join(","),
        ),
    ];
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data.join("\n")], { type: "text/csv" }),
    );
    a.download = "pangan-" + k + "-" + i + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function feature(f) {
    let w = f.match(/\d+/)?.[0];
    return (
      {
        k: "Komoditas",
        i: "Wilayah",
        p: "Harga terakhir",
        nat: "Perbandingan dengan nasional",
        cycle: "Siklus tahunan",
        cycle2: "Siklus tahunan",
        day: "Hari dalam pekan",
      }[f] ||
      (f.startsWith("lag")
        ? "Perubahan "
        : f.startsWith("mean")
          ? "Selisih dari rerata "
          : "Volatilitas ") +
        w +
        " hari kerja"
    );
  }
  return (
    <>
      <Backtest {...{ d, k, i, h }} />
      <div className="panel lab">
        <div className="sectionhead">
          <h2>Uji pada data historis</h2>
          <button className="link" onClick={csv}>
            <Download size={17} /> Unduh CSV
          </button>
        </div>
        <p>
          {full[k]} · Seluruh wilayah yang tersedia · {fmt(m.count)} prediksi
          uji · {date(m.start, true)} – {date(m.end, true)}
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Metode</th>
                <th>MAE (Rp)</th>
                <th>RMSE (Rp)</th>
                <th>WAPE</th>
              </tr>
            </thead>
            <tbody>
              {models.map((n, j) => (
                <tr key={j} className={j === m.best ? "selected" : ""}>
                  <td>
                    {n}
                    {j === m.best ? " · AI terpilih" : ""}
                  </td>
                  <td>{fmt(m.mae[j])}</td>
                  <td>{fmt(m.rmse[j])}</td>
                  <td>{m.wape[j].toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Semakin kecil galat, semakin baik. MAE terendah di periode uji
          diperoleh <b>{models[m.mae.indexOf(Math.min(...m.mae))]}</b>. Model AI
          dipilih dari LightGBM dan XGBoost pada periode validasi sebelumnya.
        </p>
      </div>
      <div className="twocol">
        <div className="panel">
          <h2>Kontribusi fitur</h2>
          <p>
            {models[m.best]} · {D.names[i]} · {h} hari
          </p>
          {shap.map(([f, x]) => (
            <div key={f} className="feature">
              <div>
                {feature(f)}
                <b>
                  {sign(x)}
                  {rp(Math.abs(x))}
                </b>
              </div>
              <i
                style={{
                  width: Math.abs(x / shap[0][1]) * 100 + "%",
                  background: x > 0 ? "#f68a60" : "#29ab84",
                }}
              />
            </div>
          ))}
          <p>
            Empat nilai SHAP terbesar menunjukkan pengaruh terhadap keluaran
            model relatif terhadap nilai dasarnya. Hubungan ini tidak
            membuktikan sebab-akibat.
          </p>
        </div>
        <div className="panel">
          <h2>Metode & batasan</h2>
          <p>
            Data pasar tradisional PIHPS sejak {date(dates[0], true)}. Harga,
            tren, rasio nasional, variasi harga dan kalender dihitung dari data
            yang tersedia pada saat prediksi.
          </p>
          <p>
            Pengujian memakai urutan waktu dengan dua jendela berturut-turut
            masing-masing 90 hari. Model dilatih ulang sebelum uji dan sebelum
            proyeksi. Target akhir pekan memakai laporan Jumat.
          </p>
          <p>
            Kisaran {rp(p - e)} – {rp(p + e)} memakai persentil ke-80 galat
            relatif absolut historis untuk komoditas dan horizon ini. Cuaca,
            gangguan pasokan, dan kebijakan mendadak belum dimodelkan.
          </p>
        </div>
      </div>
    </>
  );
}
function App() {
  const [i, I] = state(0),
    [k, K] = state(0),
    [h, setH] = state(14),
    [dialog, setDialog] = state(""),
    [dark, setDark] = state(false),
    [cart, setCart] = state([1, 5, 0, 0, 1, 0, 0, 1, 0]);
  const route = () => Math.max(0, hashes.indexOf(location.hash.slice(1)));
  const [page, P] = state(route),
    modal = useRef();
  useEffect(() => {
    const nav = () => {
      P(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", nav);
    return () => window.removeEventListener("hashchange", nav);
  }, []);
  useEffect(() => {
    if (dialog) modal.current.showModal();
    else modal.current.close();
  }, [dialog]);
  function go(n) {
    location.hash = hashes[n];
    window.scrollTo(0, 0);
  }
  let d = get(i, k);
  function pick(j) {
    K(j);
    setDialog("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  let props = { i, k, h, d, pick, setDialog, go, setH, choose: I };
  return (
    <div className={dark ? "app dark" : "app"}>
      <header>
        <div className="wrap header">
          <button onClick={() => go(0)} className="brand">
            <svg viewBox="0 0 48 48" width="41">
              <path
                fill="#168761"
                d="M4 17Q29 14 27 43Q4 44 4 17M27 27Q17 4 45 4Q45 24 27 27"
              />
              <path fill="#ff773c" d="M30 43Q28 28 45 26Q45 43 30 43" />
            </svg>
            Pangan<span>.AI</span>
          </button>
          <nav>
            {pages.map((n, j) => {
              let Icon = icons[j];
              return (
                <button
                  key={j}
                  aria-current={page === j ? "page" : undefined}
                  onClick={() => go(j)}
                >
                  <Icon size={18} />
                  {n}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              className="round"
              aria-label="Ubah tema"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="round"
              aria-label="Tentang data"
              onClick={() => setDialog("Sumber data")}
            >
              <Info />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="toolbar">
          <div>
            <h1>{page ? pages[page] : "Ringkasan pasar"}</h1>
            <div className="dateline">
              <i />
              Data terakhir · {date(last, true)}
            </div>
          </div>
          <div className="options">
            {(page === 1 || page === 3) && (
              <Select
                icon={Leaf}
                list={items.map((x, j) => (get(i, j) ? x : null))}
                label="Komoditas"
                v={k}
                on={K}
              />
            )}
            <Select
              icon={MapPin}
              list={D.names.map((n, j) => (get(j, k) ? n : null))}
              v={i}
              label="Wilayah"
              on={I}
            />
            {(page === 2 || page === 3) && <Tabs {...{ h, setH }} />}
          </div>
        </div>
        {page === 0 && (
          <>
            <Hero {...props} />
            <Market {...props} />
            <div className="twocol">
              <Region {...props} mini />
              <Warning {...props} />
            </div>
          </>
        )}
        {page === 1 && <Region {...props} />}
        {page === 2 && <Basket {...{ i, h, cart, setCart }} />}
        {page === 3 && <Lab {...props} />}
        <footer>
          <span>Pangan.AI · Muhammad Rasya Samrid Pratama</span>
          <button onClick={() => setDialog("Sumber data")}>
            Sumber & metodologi <Info size={15} />
          </button>
        </footer>
      </main>
      <dialog
        ref={modal}
        onClose={() => setDialog("")}
        onClick={(e) => {
          if (e.target === modal.current) setDialog("");
        }}
      >
        <article>
          <div className="sectionhead">
            <h2>{dialog}</h2>
            <button
              className="round"
              aria-label="Tutup"
              onClick={() => setDialog("")}
            >
              <X />
            </button>
          </div>
          {dialog === "Sumber data" ? (
            <>
              <p>
                Harga pasar tradisional dari{" "}
                <a
                  href="https://www.bi.go.id/hargapangan/Website/"
                  target="_blank"
                  rel="noreferrer"
                >
                  PIHPS Bank Indonesia ↗
                </a>
                , {date(dates[0], true)} – {date(last, true)}. Ini salinan data
                historis, bukan harga langsung. Wilayah tanpa harga terbaru atau
                riwayat yang cukup tidak dapat dipilih.
              </p>
              <p>
                Batas provinsi mengikuti{" "}
                <a
                  href="https://github.com/ans-4175/peta-indonesia-geojson"
                  target="_blank"
                  rel="noreferrer"
                >
                  peta 34 wilayah ↗
                </a>{" "}
                untuk menyesuaikan cakupan PIHPS. Data nasional diambil langsung
                dari baris nasional.
              </p>
              <p>
                Pangan.AI adalah proyek independen untuk eksplorasi data. Hasil
                model bisa berbeda dari harga di pasar setempat.
              </p>
            </>
          ) : dialog === "Cara membaca prediksi" ? (
            <>
              <p>
                Garis hijau menunjukkan laporan harga. Garis kuning
                menghubungkan estimasi AI untuk beberapa tanggal mendatang. Area
                kuning menggambarkan kisaran galat historis.
              </p>
              <p>
                Harga {full[k]} di {D.names[i]} pada {date(after(h), true)}{" "}
                diperkirakan {rp(pred(d, h)[0])}/{unit(k)}. Nilai ini dapat
                meleset. Bandingkan dengan metode sederhana di Lab Model.
              </p>
              <button
                className="link"
                onClick={() => {
                  setDialog("");
                  go(3);
                }}
              >
                Buka Lab Model <ArrowRight size={18} />
              </button>
            </>
          ) : (
            items.map((n, j) => (
              <button
                className="choice"
                key={n}
                disabled={!get(i, j)}
                onClick={() => pick(j)}
              >
                <img src={img(j)} />
                <span>
                  {n}
                  <small>
                    {get(i, j)
                      ? rp(value(get(i, j))) + "/" + unit(j)
                      : "Data kosong"}
                  </small>
                </span>
                {j === k && <Check />}
              </button>
            ))
          )}
        </article>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);

