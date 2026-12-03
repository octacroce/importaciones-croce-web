/* Importaciones Croce en Tienda Nube (Ipanema): lo que la tienda nativa no trae.
   - Secciones propias de un producto: se ven solo en ESE producto (por la URL: /productos/<url>/). Así la plantilla de
     producto sirve para todos y cada uno muestra solo lo suyo.
   - Videos cortos mudos: se bajan y se reproducen recién cuando aparecen en pantalla; se pausan al salir.
   - Precios sin ",00" (Tienda Nube siempre muestra 2 decimales; esto cambia solo el texto que se ve).
   - Ficha: el precio y "Agregar al carrito" del cierre usan el formulario nativo; barra fija de compra en el celu.
   - Packs (variantes de "Cantidad", 3/12): precio por cuadro y ahorro en los botones nativos y en el cierre, con los
     precios REALES de la ficha (data-variants). En la web no hay precios escritos a mano.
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
      // no se duplica con el botón del cierre ni tapa el pie
      const otro = $$("[data-ic-agregar], .section-footer").some(el => {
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

  /* ---------- Packs: variantes de "Cantidad" (1 cuadro, Pack x3, Pack x5) ----------
     Lee las variantes de la ficha nativa (data-variants: option0 = nombre, price_number = precio). Las unidades salen del
     número del nombre ("Pack x3" = 3); el ahorro se compara contra comprar de a 1 en la misma tienda. Los botones nativos
     siguen siendo los que eligen la variante: el cierre solo los toca. */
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

  function datosPacks() {
    const ficha = $("#single-product[data-variants]");
    if (!ficha) return null;
    let vs = [];
    try { vs = JSON.parse(ficha.getAttribute("data-variants")) || []; } catch (e) { return null; }
    const lista = vs.map(v => {
      const nombre = limpio(String(v.option0 || ""));
      return { nombre, n: parseInt((nombre.match(/\d+/) || ["1"])[0], 10), precio: numero(v.price_number), ok: v.available !== false };
    }).filter(x => x.nombre && x.precio && x.ok);
    if (lista.length < 2) return null;
    const uno = lista.find(x => x.n === 1);
    lista.forEach(x => { x.cu = x.precio / x.n; x.ahorro = uno && x.n > 1 ? Math.round(uno.precio * x.n - x.precio) : 0; });
    return { ficha, lista, porNombre: Object.fromEntries(lista.map(x => [x.nombre, x])) };
  }

  function packs() {
    const d = datosPacks();
    if (!d) return;
    const grupo = $$(".js-product-variants-group", d.ficha).find(g => {
      const bs = $$(".js-variant-button", g);
      return bs.length > 1 && bs.every(b => d.porNombre[nombreDe(b)]);
    });
    if (!grupo) return;
    const botones = $$(".js-variant-button", grupo);
    grupo.classList.add("ic-cantidad");
    botones.forEach(b => {
      if ($(".ic-var-precio", b)) return;
      const x = d.porNombre[nombreDe(b)];
      b.insertAdjacentHTML("beforeend", `<span class="ic-var-precio">${plata(x.precio)}</span>` +
        (x.n > 1 ? `<span class="ic-var-cu">${plata(x.cu)} por cuadro</span>` : "") +
        (x.ahorro > 0 ? `<span class="ic-var-ahorro">Ahorrás ${plata(x.ahorro)}</span>` : ""));
    });
    const elegida = nombreDe(botones.find(b => b.classList.contains("selected")) || botones[0]);
    $$("[data-ic-packs]").forEach(caja => {
      if (!caja.children.length) {
        caja.innerHTML = d.lista.map(x => `<label class="ic-pack"><input type="radio" name="ic-pack" value="${esc(x.nombre)}">` +
          `<span class="ic-pack__radio" aria-hidden="true"></span><span class="ic-pack__nombre">${esc(x.nombre)}</span>` +
          `<span class="ic-pack__precio">${plata(x.precio)}</span>` +
          (PARA[x.n] ? `<span class="ic-pack__para">${PARA[x.n]}</span>` : "") +
          (x.n > 1 ? `<span class="ic-pack__cu">${plata(x.cu)} c/u</span>` : "") +
          (x.ahorro > 0 ? `<span class="ic-pack__ahorro">Ahorrás ${plata(x.ahorro)}</span>` : "") + "</label>").join("");
        caja.addEventListener("change", e => {
          const b = $$(".js-variant-button", grupo).find(x => nombreDe(x) === e.target.value);
          if (b && !b.classList.contains("selected")) b.click();
          packs();
        });
      }
      $$("input", caja).forEach(r => {
        const si = r.value === elegida;
        if (r.checked !== si) r.checked = si;
        r.closest(".ic-pack").classList.toggle("ic-elegido", si);
      });
    });
  }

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
