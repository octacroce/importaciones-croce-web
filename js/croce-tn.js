/* Importaciones Croce en Tienda Nube (Ipanema): lo que la tienda nativa no trae.
   - Secciones propias de un producto: se ven solo en ESE producto (por la URL: /productos/<url>/). Así la plantilla de
     producto sirve para todos y cada uno muestra solo lo suyo.
   - Videos cortos mudos: se bajan y se reproducen recién cuando aparecen en pantalla; se pausan al salir.
   - Precios sin ",00" (Tienda Nube siempre muestra 2 decimales; esto cambia solo el texto que se ve).
   - Ficha: el precio y "Agregar al carrito" del cierre usan el formulario nativo; barra fija de compra en el celu.
   - Packs y diseños (3/12): precio por cuadro, ahorro y beneficios en los botones nativos y en el cierre, con los precios
     REALES de la ficha (data-variants), y una fila de diseños por cuadro que elige la variante nativa "Diseños".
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

  /* ---------- Packs y diseños: variantes "Cantidad" (1 cuadro, Pack x3, Pack x5) y "Diseños" ----------
     - Cantidad: los botones nativos muestran precio, precio por cuadro, ahorro y (desde data-ic-beneficios-desde)
       "Envío gratis · N cuotas sin interés de $X". El cierre repite los packs como tarjetas.
     - Diseños (3/12, usuario: "que sepa cuál le toca", como Gatsby): por cada cuadro, una fila con los diseños como
       botones con foto, nombre y subtítulo (Nueva York, París, Londres, León, Castillo de colores), en la ficha y en el
       cierre. El valor de la variante "Diseños" es la combinación sin orden, en el orden fijo de la lista
       ("2 París + 1 León"), igual que cuadros_variantes.py. Se elige tocando los botones nativos: el pedido muestra qué
       eligió. Los 166 botones nativos de Diseños quedan escondidos.
     - Los diseños (nombre, subtítulo, foto, si es ilustrativa) salen de la lista escondida [data-ic-disenos] del cierre;
       el pack del arranque, de data-ic-pack-inicial.
     - OJO (en vivo, 3/12): el JS de Tienda Nube (store.js) se carga DESPUÉS que este (lo agrega LS.ready). Hasta que
       llega, tocar un botón nativo no hace nada. Por eso asegurar() reintenta hasta que los selects nativos digan lo
       pedido; el arranque se corta si la persona toca algo (clic real, isTrusted).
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
  const estadoPacks = { iniciado: false, disenos: [], ctx: null, usuario: false, trabajo: 0 };
  const visibles = sel => $$(sel).filter(el => getComputedStyle(el.closest(".ic") || el).display !== "none");

  function combo(lista, orden) {
    if (lista.length === 1) return lista[0];
    return orden.map(t => [t, lista.filter(x => x === t).length]).filter(x => x[1]).map(x => `${x[1]} ${x[0]}`).join(" + ");
  }
  function desarmar(valor, orden) {   // "2 París + 1 León" -> ["París", "París", "León"]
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
    // la lista está escondida (hidden) adentro del cierre, que solo se ve en este producto
    const fuente = $$("[data-ic-disenos]").find(ul => getComputedStyle(ul.closest(".ic") || ul).display !== "none");
    const disenos = fuente ? $$("[data-diseno]", fuente).map(li => {
      const img = $("img", li);
      return { nombre: li.getAttribute("data-diseno"), sub: li.getAttribute("data-sub") || "", img: img ? (img.getAttribute("src") || "") : "",
               ilustrativa: li.hasAttribute("data-ilustrativa") };
    }) : [];
    const orden = disenos.map(d => d.nombre);
    const grupoD = orden.length && vs.some(v => v.t) ? grupo(new Set(vs.map(v => v.t))) : null;
    return { ficha, cant, porNombre: Object.fromEntries(cant.map(x => [x.nombre, x])), grupoC, grupoD, orden, disenos, cuotas, caja };
  }

  // lo que de verdad está elegido en el formulario nativo (el <select> escondido de cada grupo es lo que se manda)
  const valorEn = g => { const s = g && $("select", g); return s ? limpio(s.value) : ""; };
  const tocar = (g, nombre) => {
    const b = g && $$(".js-variant-button", g).find(x => nombreDe(x) === nombre);
    if (b && !(b.classList.contains("selected") && valorEn(g) === nombre)) b.click();
  };
  const disenosDe = (n, orden) => {   // los diseños de los primeros n cuadros (recuerda lo elegido si se cambia de pack)
    while (estadoPacks.disenos.length < n) estadoPacks.disenos.push(orden[0]);
    return estadoPacks.disenos.slice(0, n);
  };
  function elegirPack(ctx, nombre) {
    tocar(ctx.grupoC, nombre);
    if (ctx.grupoD) tocar(ctx.grupoD, combo(disenosDe(ctx.porNombre[nombre].n, ctx.orden), ctx.orden));
  }
  /* Deja la ficha nativa en "nombre" (y los diseños elegidos) y lo vuelve a intentar cada 250 ms hasta que quede, por si el
     JS de Tienda Nube todavía no llegó. El arranque (deUsuario = false) además espera 1,5 s estable y se corta si la
     persona toca algo. Un pedido nuevo reemplaza al anterior. */
  function asegurar(nombre, deUsuario) {
    const mio = ++estadoPacks.trabajo;
    let intentos = 0, estable = 0;
    const paso = () => {
      const ctx = estadoPacks.ctx;
      if (mio !== estadoPacks.trabajo || !ctx || !ctx.porNombre[nombre] || ++intentos > 120) return;
      if (!deUsuario && estadoPacks.usuario) return;
      const quiero = ctx.grupoD ? combo(disenosDe(ctx.porNombre[nombre].n, ctx.orden), ctx.orden) : "";
      const listo = valorEn(ctx.grupoC) === nombre && (!ctx.grupoD || valorEn(ctx.grupoD) === quiero);
      if (listo) {
        if (++estable >= (deUsuario ? 1 : 6)) { packs(); return; }
      } else {
        estable = 0;
        elegirPack(ctx, nombre);
        packs();
      }
      setTimeout(paso, 250);
    };
    paso();
  }
  const beneficios = (x, ctx) => x.beneficios
    ? `Envío gratis${x.cuota ? ` · ${ctx.cuotas} cuotas sin interés de ${plata(x.cuota)}` : ""}`
    : (ctx.cant.some(y => y.beneficios) ? "El envío lo ves antes de pagar" : "");

  // los diseños: una fila por cuadro con las fotos de los 5 diseños (tocables) y, debajo, cuál le toca ("León · Animal en
  // dorado"). En la compu cada foto lleva además su nombre. El elegido queda marcado (aria-checked: borde, fondo y tilde).
  function pintarDisenos(cont, n, ctx) {
    const firma = n + "|" + ctx.orden.join("|");
    if (cont.getAttribute("data-ic-firma") !== firma) {
      cont.setAttribute("data-ic-firma", firma);
      const ilustrativas = ctx.disenos.filter(d => d.ilustrativa).map(d => d.nombre);
      const listaY = l => l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l[0];
      cont.innerHTML = '<div class="ic-disenos-filas">' + Array.from({ length: n }, (_, i) =>
        `<div class="ic-diseno-fila${n === 1 ? " ic-diseno-fila--sola" : ""}">` +
        (n > 1 ? `<span class="ic-diseno-num" aria-hidden="true">${i + 1}</span>` : "") +
        `<div class="ic-diseno-cuerpo"><div class="ic-diseno-opciones" role="radiogroup" aria-label="${n === 1 ? "Diseño" : "Diseño del cuadro " + (i + 1)}">` +
        ctx.disenos.map(d => `<button type="button" class="ic-diseno-btn" role="radio" aria-checked="false" data-ic-slot="${i}" data-diseno="${esc(d.nombre)}" title="${esc(d.nombre)}">` +
          (d.img ? `<img src="${esc(d.img)}" alt="" width="160" height="160" decoding="async">` : "") +
          `<span class="ic-diseno-btn__txt"><strong>${esc(d.nombre)}</strong>${d.sub ? `<small>${esc(d.sub)}</small>` : ""}</span></button>`).join("") +
        '</div><p class="ic-diseno-elegido"></p></div></div>').join("") + "</div>" +
        (ilustrativas.length ? `<p class="ic-disenos-nota" data-revisar="disenos-ilustrativos">${esc(listaY(ilustrativas))}: ${ilustrativas.length > 1 ? "imágenes ilustrativas" : "imagen ilustrativa"}.</p>` : "");
    }
    const elegidos = disenosDe(n, ctx.orden);
    $$(".ic-diseno-cuerpo", cont).forEach((cuerpo, i) => {
      $$(".ic-diseno-btn", cuerpo).forEach(b => {
        const si = String(b.getAttribute("data-diseno") === elegidos[i]);
        if (b.getAttribute("aria-checked") !== si) b.setAttribute("aria-checked", si);
      });
      const d = ctx.disenos.find(x => x.nombre === elegidos[i]);
      const texto = d ? `${n > 1 ? `Cuadro ${i + 1}: ` : ""}<strong>${esc(d.nombre)}</strong>${d.sub ? ` · ${esc(d.sub)}` : ""}` : "";
      const p = $(".ic-diseno-elegido", cuerpo);
      if (p.innerHTML !== texto) p.innerHTML = texto;
    });
  }

  function packs() {
    const ctx = contextoPacks();
    if (!ctx) return;
    estadoPacks.ctx = ctx;
    const { grupoC, grupoD, porNombre, orden } = ctx;
    grupoC.classList.add("ic-cantidad");
    $$(".js-variant-button", grupoC).forEach(b => {
      if ($(".ic-var-precio", b)) return;
      const x = porNombre[nombreDe(b)];
      const extra = beneficios(x, ctx);
      b.insertAdjacentHTML("beforeend", `<span class="ic-var-precio">${plata(x.precio)}</span>` +
        (x.n > 1 ? `<span class="ic-var-cu">${plata(x.cu)} por cuadro</span>` : "") +
        (x.ahorro > 0 ? `<span class="ic-var-ahorro">Ahorrás ${plata(x.ahorro)}</span>` : "") +
        (extra ? `<span class="ic-var-extra${x.beneficios ? " ic-var-extra--si" : ""}">${extra}</span>` : ""));
    });
    if (grupoD) grupoD.classList.add("ic-oculto");

    // el arranque: lo que trae la ficha y, si hay, el pack inicial (3/12: arranca elegido el Pack x3)
    if (!estadoPacks.iniciado) {
      estadoPacks.iniciado = true;
      if (grupoD) estadoPacks.disenos = desarmar(valorEn(grupoD), orden);
      const inicial = parseInt((ctx.caja && ctx.caja.getAttribute("data-ic-pack-inicial")) || "0", 10);
      const q = ctx.cant.find(x => x.n === inicial);
      if (q) asegurar(q.nombre, false);
    }
    // si la cantidad cambió desde los botones nativos, los diseños se acomodan a la cantidad nueva
    const actual = porNombre[valorEn(grupoC)] || porNombre[nombreDe($$(".js-variant-button", grupoC).find(b => b.classList.contains("selected")) || $(".js-variant-button", grupoC))];
    if (grupoD && actual) {
      const quiero = combo(disenosDe(actual.n, orden), orden);
      if (valorEn(grupoD) !== quiero) tocar(grupoD, quiero);
    }
    const n = actual ? actual.n : 1;

    // los diseños en la ficha (debajo de los botones de Cantidad)
    if (grupoD) {
      let bloque = $(".ic-disenos-nativo", ctx.ficha);
      if (!bloque) {
        bloque = document.createElement("div");
        bloque.className = "ic-disenos-nativo";
        bloque.innerHTML = '<p class="ic-disenos-nativo__titulo">Elegí el diseño de cada cuadro</p><div class="ic-disenos-cont"></div>';
        grupoC.after(bloque);
      }
      pintarDisenos($(".ic-disenos-cont", bloque), n, ctx);
    }

    // el cierre: una tarjeta por pack y, en la elegida, el diseño de cada cuadro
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
            (extra ? `<span class="ic-pack__extra${x.beneficios ? " ic-pack__extra--si" : ""}">${extra}</span>` : "") +
            "</label>" + (grupoD ? '<div class="ic-pack__disenos"></div>' : "") + "</div>";
        }).join("");
        caja.addEventListener("change", e => {
          if (e.target.name !== "ic-pack" || !estadoPacks.ctx) return;
          if (e.isTrusted) estadoPacks.usuario = true;
          elegirPack(estadoPacks.ctx, e.target.value);
          packs();
          asegurar(e.target.value, true);
        });
      }
      $$(".ic-pack", caja).forEach(card => {
        const si = card.getAttribute("data-ic-pack") === elegida;
        card.classList.toggle("ic-elegido", si);
        const r = $("input", card);
        if (r.checked !== si) r.checked = si;
        const disenos = $(".ic-pack__disenos", card);
        if (disenos) {
          if (si) pintarDisenos(disenos, n, ctx);
          else if (disenos.children.length) { disenos.innerHTML = ""; disenos.removeAttribute("data-ic-firma"); }
        }
      });
    });
  }

  // un botón de diseño (en la ficha o en el cierre) -> se guarda y se elige la variante nativa
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".ic-diseno-btn");
    const ctx = estadoPacks.ctx;
    if (!b || !ctx || !ctx.grupoD) return;
    e.preventDefault();
    if (e.isTrusted) estadoPacks.usuario = true;
    estadoPacks.disenos[+b.getAttribute("data-ic-slot")] = b.getAttribute("data-diseno");
    const actual = ctx.porNombre[valorEn(ctx.grupoC)] || ctx.cant[0];
    tocar(ctx.grupoD, combo(disenosDe(actual.n, ctx.orden), ctx.orden));
    packs();
    asegurar(actual.nombre, true);
  });
  // si la persona toca un botón nativo de Cantidad, el arranque no la pisa
  document.addEventListener("click", e => {
    if (e.isTrusted && e.target.closest && e.target.closest(".js-variant-button, [data-ic-packs]")) estadoPacks.usuario = true;
  }, true);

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
      const tapa = $$(".ic-hero .ic-botones, #product_form .product-actions, .ic-disenos-nativo, .ic-cierre__compra").some(el => {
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
