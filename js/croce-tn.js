/* Importaciones Croce en Tienda Nube (Ipanema): lo que la tienda nativa no trae.
   - Secciones propias de un producto: se ven solo en ESE producto (por la URL: /productos/<url>/). Así la plantilla de
     producto sirve para todos y cada uno muestra solo lo suyo.
   - Videos cortos mudos: se bajan y se reproducen recién cuando aparecen en pantalla; se pausan al salir.
   - Precios sin ",00" (Tienda Nube siempre muestra 2 decimales; esto cambia solo el texto que se ve).
   - Ficha: el precio y "Agregar al carrito" del cierre usan el formulario nativo; barra fija de compra en el celu.
   - Packs y temas (3/12): precio por cuadro, ahorro y beneficios en los botones nativos y en el cierre, con los precios
     REALES de la ficha (data-variants), y un select de tema por cuadro que elige la variante nativa "Temas".
   - Aviso de "agregado" con "Ver carrito", "Ayuda" en el menú del celu y el aviso de cookies como pastilla.
   Se carga desde templates/layout/cart_drawer.json (está en todas las páginas). Lo copia armar_tienda_tn.py al repo público.
   Fuente: proyectos/importaciones-croce/03_web/fuentes/croce.js */
(() => {
  "use strict";
  if (window.IC_LISTO) return;
  window.IC_LISTO = true;
  const C = window.IC_CONFIG || {};
  const WA = C.whatsapp || "5492215231153";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limpio = s => (s || "").replace(/\s+/g, " ").trim();
  const raiz = document.documentElement;
  raiz.classList.add("ic-js");

  /* ---------- Producto actual -> secciones propias ---------- */
  // El script en línea de la ficha ya lo hizo antes de dibujar; esto es por si no corrió.
  function productoActual() {
    if (raiz.hasAttribute("data-ic-producto")) return;
    const de = texto => (texto || "").match(/\/productos\/([^/?#]+)/);
    const m = de(location.pathname) || de($('link[rel="canonical"]')?.getAttribute("href"));
    if (m) raiz.setAttribute("data-ic-producto", decodeURIComponent(m[1]).toLowerCase());
  }
  window.IC_PRODUCTO = () => raiz.getAttribute("data-ic-producto") || "";

  /* ---------- Precios sin ",00" ---------- */
  const CENTAVOS = /(\$\s?\d{1,3}(?:\.\d{3})*),00(?!\d)/g;
  const sinCentavos = s => (s || "").replace(CENTAVOS, "$1");
  function limpiarPrecios(nodo) {
    if (!nodo) return;
    if (nodo.nodeType === 3) {
      if (nodo.nodeValue.indexOf(",00") >= 0) {
        const nuevo = sinCentavos(nodo.nodeValue);
        if (nuevo !== nodo.nodeValue) nodo.nodeValue = nuevo;
      }
      return;
    }
    if (nodo.nodeType !== 1 && nodo.nodeType !== 9) return;
    const recorrido = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
    const lista = [];
    while (recorrido.nextNode()) {
      const n = recorrido.currentNode;
      if (n.nodeValue.indexOf(",00") >= 0 && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode && n.parentNode.nodeName)) lista.push(n);
    }
    lista.forEach(limpiarPrecios);
  }
  window.IC_SIN_CENTAVOS = sinCentavos;

  /* ---------- Videos cortos (muted, playsinline, loop; el archivo va en data-src) ---------- */
  function videos() {
    const lista = $$("video[data-src]:not([data-ic-listo])");
    if (!lista.length) return;
    const quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cargar = v => { if (!v.getAttribute("src")) { v.src = v.dataset.src; v.load(); } };
    const reproducir = v => {
      cargar(v);
      if (quieto) { v.controls = true; return; }
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.controls = true; });  // ahorro de batería en iPhone: queda con controles
    };
    lista.forEach(v => { v.dataset.icListo = "1"; v.muted = true; });
    if (!("IntersectionObserver" in window)) { lista.forEach(reproducir); return; }
    const io = new IntersectionObserver(entradas => entradas.forEach(e => {
      if (e.isIntersecting) reproducir(e.target);
      else if (!e.target.paused) e.target.pause();
    }), { rootMargin: "200px 0px" });
    lista.forEach(v => io.observe(v));
  }

  /* ---------- Aparición suave (solo lo que todavía está más abajo de la pantalla) ---------- */
  function revelar() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(entradas => entradas.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove("ic-espera"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    $$(".ic [data-revelar]:not([data-ic-visto])").forEach(el => {
      el.dataset.icVisto = "1";
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top > window.innerHeight) { el.classList.add("ic-espera"); io.observe(el); }
    });
  }

  /* ---------- Ficha: precio del cierre, "Agregar al carrito" de abajo y barra fija ---------- */
  const botonNativo = () => $("#product_form input.js-addtocart");
  const precioNativo = () => sinCentavos(limpio($("#price_display")?.textContent));

  function precioCierre() {
    const p = precioNativo();
    $$("[data-ic-precio]").forEach(x => { if (x.textContent !== p) x.textContent = p; });
  }

  document.addEventListener("click", e => {
    const a = e.target.closest("[data-ic-agregar]");
    if (!a) return;
    const b = botonNativo();
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });

  function barraFija() {
    const boton = botonNativo();
    if (!boton || $(".ic-barra")) return;
    const barra = document.createElement("div");
    barra.className = "ic-barra";
    barra.setAttribute("aria-hidden", "true");
    barra.innerHTML = '<div class="ic-barra__texto"><strong></strong><span></span></div>' +
      '<button type="button" class="ic-barra__btn" tabindex="-1">Agregar al carrito</button>';
    document.body.appendChild(barra);
    $(".ic-barra__btn", barra).addEventListener("click", () => boton.click());
    let espera = false;
    const revisar = () => {
      espera = false;
      const arriba = boton.getBoundingClientRect().bottom < 0 && !boton.disabled && boton.offsetParent !== null;
      // no se duplica con los packs ni el botón del cierre, ni tapa el pie
      const otro = $$("[data-ic-packs], [data-ic-agregar], .section-footer").some(el => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
      });
      const ver = arriba && !otro;
      // el botón flotante de WhatsApp no tapa los packs ni el precio mientras la compra nativa está en pantalla (celu)
      const form = $("#product_form"), rf = form && form.getBoundingClientRect();
      document.body.classList.toggle("ic-wa-espera", !!rf && window.innerWidth < 980 && rf.bottom > 0 && rf.top < window.innerHeight);
      if (ver) {
        $("strong", barra).textContent = limpio($(".js-product-name")?.textContent);
        $("span", barra).textContent = precioNativo();
      }
      barra.classList.toggle("ic-visible", ver);
      barra.setAttribute("aria-hidden", String(!ver));
      document.body.classList.toggle("ic-con-barra", ver);
    };
    window.addEventListener("scroll", () => { if (!espera) { espera = true; requestAnimationFrame(revisar); } }, { passive: true });
    window.addEventListener("resize", revisar);
    revisar();
  }

  /* ---------- Packs y temas: variantes "Cantidad" (1 cuadro, Pack x3, Pack x5) y "Temas" ----------
     - Cantidad: los botones nativos muestran precio, precio por cuadro, ahorro y (desde data-ic-beneficios-desde)
       "Envío gratis · N cuotas sin interés de $X". El cierre repite los packs como tarjetas.
     - Temas: el comprador elige el tema de CADA cuadro con un select por cuadro (en la ficha y en el cierre). El valor de
       la variante "Temas" es la combinación sin orden, en el orden fijo de los temas ("2 Ciudades + 1 Animales"), igual
       que cuadros_variantes.py. Se elige tocando los botones nativos: el pedido muestra qué eligió. Los 34 botones
       nativos de Temas quedan escondidos.
     - Los temas y su orden salen de la lista [data-ic-temas] del cierre; el pack del arranque, de data-ic-pack-inicial.
     - Precios: de data-variants (lo que cobra Tienda Nube). Nada escrito a mano. */
  const PARA = { 1: "Para probar", 3: "Para regalar y quedarte uno", 5: "Para armar la colección" };
  const plata = n => "$" + Math.round(n).toLocaleString("es-AR");
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ESC[c]);
  const numero = v => {
    if (typeof v === "number") return v > 0 ? v : 0;
    const s = String(v || "").trim();
    const n = /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : parseFloat(s.replace(/[^\d,]/g, "").replace(",", "."));
    return isFinite(n) && n > 0 ? n : 0;
  };
  const nombreDe = b => limpio((b.querySelector("[data-name]") || b).getAttribute("data-name") || b.getAttribute("title"));
  const estadoPacks = { iniciado: false, temas: [], ctx: null };
  const visibles = sel => $$(sel).filter(el => getComputedStyle(el.closest(".ic") || el).display !== "none");

  function combo(lista, orden) {
    if (lista.length === 1) return lista[0];
    return orden.map(t => [t, lista.filter(x => x === t).length]).filter(x => x[1]).map(x => `${x[1]} ${x[0]}`).join(" + ");
  }
  function desarmar(valor, orden) {   // "2 Ciudades + 1 Animales" -> ["Ciudades", "Ciudades", "Animales"]
    if (orden.includes(valor)) return [valor];
    const lista = [];
    String(valor || "").split(" + ").forEach(p => {
      const m = p.match(/^(\d+) (.+)$/);
      if (m && orden.includes(m[2])) for (let i = 0; i < +m[1]; i++) lista.push(m[2]);
    });
    return lista;
  }
  window.IC_COMBO = combo;

  function contextoPacks() {
    const ficha = $("#single-product[data-variants]");
    if (!ficha) return null;
    let vs = [];
    try { vs = JSON.parse(ficha.getAttribute("data-variants")) || []; } catch (e) { return null; }
    vs = vs.map(v => ({ c: limpio(String(v.option0 || "")), t: limpio(String(v.option1 || "")), precio: numero(v.price_number), ok: v.available !== false }))
      .filter(v => v.c && v.precio && v.ok);
    if (vs.length < 2) return null;
    const caja = visibles("[data-ic-packs]")[0];
    const desde = numero(caja && caja.getAttribute("data-ic-beneficios-desde"));
    const cuotas = parseInt((caja && caja.getAttribute("data-ic-cuotas")) || "0", 10);
    const cant = [];
    vs.forEach(v => {
      if (!cant.some(x => x.nombre === v.c)) cant.push({ nombre: v.c, n: parseInt((v.c.match(/\d+/) || ["1"])[0], 10), precio: v.precio });
    });
    const uno = cant.find(x => x.n === 1);
    cant.forEach(x => {
      x.cu = x.precio / x.n;
      x.ahorro = uno && x.n > 1 ? Math.round(uno.precio * x.n - x.precio) : 0;
      x.beneficios = desde > 0 && x.precio >= desde;
      x.cuota = x.beneficios && cuotas > 1 ? x.precio / cuotas : 0;
    });
    const grupo = nombres => $$(".js-product-variants-group", ficha).find(g => {
      const bs = $$(".js-variant-button", g);
      return bs.length > 0 && bs.every(b => nombres.has(nombreDe(b)));
    });
    const grupoC = grupo(new Set(cant.map(x => x.nombre)));
    if (!grupoC) return null;
    const fuente = visibles("[data-ic-temas]")[0];
    const orden = fuente ? $$("[data-tema]", fuente).map(li => li.getAttribute("data-tema")) : [];
    const grupoT = orden.length && vs.some(v => v.t) ? grupo(new Set(vs.map(v => v.t))) : null;
    return { ficha, cant, porNombre: Object.fromEntries(cant.map(x => [x.nombre, x])), grupoC, grupoT, orden, cuotas, caja, fuente };
  }

  const elegidoEn = g => { const bs = $$(".js-variant-button", g); return nombreDe(bs.find(b => b.classList.contains("selected")) || bs[0]); };
  const tocar = (g, nombre) => {
    const b = g && $$(".js-variant-button", g).find(x => nombreDe(x) === nombre);
    if (b && !b.classList.contains("selected")) b.click();
  };
  const temasDe = (n, orden) => {   // los temas de los primeros n cuadros (recuerda lo elegido si se cambia de pack)
    while (estadoPacks.temas.length < n) estadoPacks.temas.push(orden[0]);
    return estadoPacks.temas.slice(0, n);
  };
  function elegirPack(ctx, nombre) {
    tocar(ctx.grupoC, nombre);
    if (ctx.grupoT) tocar(ctx.grupoT, combo(temasDe(ctx.porNombre[nombre].n, ctx.orden), ctx.orden));
  }
  const beneficios = (x, ctx) => x.beneficios
    ? `Envío gratis${x.cuota ? ` · ${ctx.cuotas} cuotas sin interés de ${plata(x.cuota)}` : ""}`
    : (ctx.cant.some(y => y.beneficios) ? "El envío lo ves antes de pagar" : "");

  function filasTemas(caja, n, orden) {
    if (caja.children.length !== n) {
      caja.innerHTML = Array.from({ length: n }, (_, i) =>
        `<label class="ic-tema-fila"><span>${n === 1 ? "Tema" : "Cuadro " + (i + 1)}</span><span class="ic-select">` +
        `<select data-ic-slot="${i}" aria-label="Tema del cuadro ${i + 1}">` +
        orden.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("") + "</select></span></label>").join("");
    }
    const elegidos = temasDe(n, orden);
    $$("select", caja).forEach((s, i) => { if (s.value !== elegidos[i]) s.value = elegidos[i]; });
  }

  function packs() {
    const ctx = contextoPacks();
    if (!ctx) return;
    estadoPacks.ctx = ctx;
    const { grupoC, grupoT, porNombre, orden } = ctx;
    grupoC.classList.add("ic-cantidad");
    $$(".js-variant-button", grupoC).forEach(b => {
      if ($(".ic-var-precio", b)) return;
      const x = porNombre[nombreDe(b)];
      const extra = beneficios(x, ctx);
      b.insertAdjacentHTML("beforeend", `<span class="ic-var-precio">${plata(x.precio)}</span>` +
        (x.n > 1 ? `<span class="ic-var-cu">${plata(x.cu)} por cuadro</span>` : "") +
        (x.ahorro > 0 ? `<span class="ic-var-ahorro">Ahorrás ${plata(x.ahorro)}</span>` : "") +
        (extra ? `<span class="ic-var-extra${x.beneficios ? " ic-var-extra--si" : ""}" data-revisar="envio-gratis-cuotas">${extra}</span>` : ""));
    });
    if (grupoT) grupoT.classList.add("ic-oculto");

    // el arranque: lo que trae la ficha y, si hay, el pack inicial (3/12: arranca elegido el Pack x3)
    if (!estadoPacks.iniciado) {
      estadoPacks.iniciado = true;
      if (grupoT) estadoPacks.temas = desarmar(elegidoEn(grupoT), orden);
      const inicial = parseInt((ctx.caja && ctx.caja.getAttribute("data-ic-pack-inicial")) || "0", 10);
      const q = ctx.cant.find(x => x.n === inicial);
      if (q) elegirPack(ctx, q.nombre);
    }
    // si la cantidad cambió desde los botones nativos, los temas se acomodan a la cantidad nueva
    const actual = porNombre[elegidoEn(grupoC)];
    if (grupoT && actual) {
      const quiero = combo(temasDe(actual.n, orden), orden);
      if (elegidoEn(grupoT) !== quiero) tocar(grupoT, quiero);
    }
    const n = actual ? actual.n : 1;

    // los selects de temas en la ficha (debajo de los botones de Cantidad)
    if (grupoT) {
      let bloque = $(".ic-temas-nativo", ctx.ficha);
      if (!bloque) {
        bloque = document.createElement("div");
        bloque.className = "ic-temas-nativo";
        bloque.innerHTML = '<p class="ic-temas-nativo__titulo">Elegí el tema de cada cuadro</p>' +
          (ctx.fuente ? `<ul class="ic-temas-fotos ic-temas-fotos--chico">${ctx.fuente.innerHTML}</ul>` : "") +
          '<div class="ic-temas-filas"></div><p class="ic-temas-nota" data-revisar="disenos-distintos">Si llevás varios del mismo tema, van diseños distintos.</p>';
        grupoC.after(bloque);
      }
      filasTemas($(".ic-temas-filas", bloque), n, orden);
    }

    // el cierre: una tarjeta por pack y, en la elegida, un select por cuadro
    const elegida = actual ? actual.nombre : ctx.cant[0].nombre;
    visibles("[data-ic-packs]").forEach(caja => {
      if (!caja.children.length) {
        caja.innerHTML = ctx.cant.map(x => {
          const extra = beneficios(x, ctx);
          return `<div class="ic-pack" data-ic-pack="${esc(x.nombre)}"><label class="ic-pack__cabeza">` +
            `<input type="radio" name="ic-pack" value="${esc(x.nombre)}"><span class="ic-pack__radio" aria-hidden="true"></span>` +
            `<span class="ic-pack__nombre">${esc(x.nombre)}</span><span class="ic-pack__precio">${plata(x.precio)}</span>` +
            (PARA[x.n] ? `<span class="ic-pack__para">${PARA[x.n]}</span>` : "") +
            (x.n > 1 ? `<span class="ic-pack__cu">${plata(x.cu)} c/u</span>` : "") +
            (x.ahorro > 0 ? `<span class="ic-pack__ahorro">Ahorrás ${plata(x.ahorro)}</span>` : "") +
            (extra ? `<span class="ic-pack__extra${x.beneficios ? " ic-pack__extra--si" : ""}" data-revisar="envio-gratis-cuotas">${extra}</span>` : "") +
            "</label>" + (grupoT ? '<div class="ic-temas-filas ic-pack__temas"></div>' : "") + "</div>";
        }).join("");
        caja.addEventListener("change", e => {
          if (e.target.name !== "ic-pack" || !estadoPacks.ctx) return;
          elegirPack(estadoPacks.ctx, e.target.value);
          packs();
        });
      }
      $$(".ic-pack", caja).forEach(card => {
        const si = card.getAttribute("data-ic-pack") === elegida;
        card.classList.toggle("ic-elegido", si);
        const r = $("input", card);
        if (r.checked !== si) r.checked = si;
        const filas = $(".ic-pack__temas", card);
        if (filas) {
          if (si) filasTemas(filas, n, orden);
          else if (filas.children.length) filas.innerHTML = "";
        }
      });
    });
  }

  // un select de tema (en la ficha o en el cierre) -> se guarda y se elige la variante nativa
  document.addEventListener("change", e => {
    const s = e.target.closest && e.target.closest("select[data-ic-slot]");
    const ctx = estadoPacks.ctx;
    if (!s || !ctx || !ctx.grupoT) return;
    estadoPacks.temas[+s.getAttribute("data-ic-slot")] = s.value;
    const n = ctx.porNombre[elegidoEn(ctx.grupoC)].n;
    tocar(ctx.grupoT, combo(temasDe(n, ctx.orden), ctx.orden));
    packs();
  });

  /* ---------- Aviso de "agregado": "Ver carrito" ---------- */
  function verCarritoEnAviso() {
    const caja = $(".js-notification-cart .notification-info-container");
    if (!caja || $(".ic-ver-carrito", caja)) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ic-ver-carrito";
    b.textContent = "Ver carrito";
    b.addEventListener("click", () => {
      $(".js-cart-notification-close-private")?.click();
      $('.js-cart-container [data-target="#modal-cart"]')?.click();
    });
    caja.appendChild(b);
  }

  /* ---------- Menú del celu: "Ayuda" ---------- */
  const FLECHA = '<svg class="ic-i-nativo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function menuAyuda() {
    const cuerpo = $("#nav-hamburger > .modal-body");
    if (!cuerpo || $(".ic-menu-extra", cuerpo)) return;
    cuerpo.insertAdjacentHTML("beforeend", '<div class="ic-menu-extra"><p>Ayuda</p>' +
      `<a href="/#como-comprar">Cómo comprar ${FLECHA}</a>` +
      `<a href="/#preguntas">Preguntas frecuentes ${FLECHA}</a>` +
      `<a href="https://wa.me/${WA}" target="_blank" rel="noopener">Escribinos por WhatsApp ${FLECHA}</a></div>`);
  }

  /* ---------- Aviso de cookies (pastilla): no tapa la primera pantalla ni los botones de compra ---------- */
  function cookies() {
    let espera = null;
    const revisar = () => {
      espera = null;
      const zona = window.innerHeight - 70;
      const tapa = $$(".ic-hero .ic-botones, #product_form .product-actions, .ic-cierre__compra").some(el => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.bottom > zona && r.top < window.innerHeight;
      });
      raiz.classList.toggle("ic-cookies-espera", window.scrollY < window.innerHeight * 0.5 || tapa);
    };
    window.addEventListener("scroll", () => { if (!espera) espera = requestAnimationFrame(revisar); }, { passive: true });
    window.addEventListener("resize", revisar);
    revisar();
  }

  function todo() {
    packs();
    precioCierre();
    verCarritoEnAviso();
    menuAyuda();
    videos();
  }
  let pendiente = false;
  new MutationObserver(registros => {
    for (const r of registros) {
      if (r.type === "characterData") limpiarPrecios(r.target);
      else r.addedNodes.forEach(limpiarPrecios);
    }
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; todo(); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });

  productoActual();
  limpiarPrecios(document.body);
  todo();
  revelar();
  barraFija();
  cookies();
  window.IC_OK = true;
})();
