/* Importaciones Croce en Tienda Nube (Ipanema): lo que la tienda nativa no trae.
   - Secciones propias de un producto: se ven solo en ESE producto (por la URL: /productos/<url>/). Así la plantilla de
     producto sirve para todos y cada uno muestra solo lo suyo.
   - Videos cortos mudos: se bajan y se reproducen recién cuando aparecen en pantalla; se pausan al salir.
   - Precios sin ",00" (Tienda Nube siempre muestra 2 decimales; esto cambia solo el texto que se ve).
   - Ficha: el precio y "Agregar al carrito" del cierre usan el formulario nativo; barra fija de compra en el celu.
   - Packs y diseños (3/12): precio por cuadro, ahorro y beneficios en los botones nativos y en el cierre, con los precios
     REALES de la ficha (data-variants), y una grilla de 10 diseños (se eligen tantos distintos como el pack) que elige la
     variante nativa "Diseños"; "Agregar al carrito" no agrega si faltan.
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
    if (b && !b.disabled) { e.preventDefault(); estadoPacks.origen = "cierre"; b.click(); }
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
     - Diseños (3/12, para testear demanda): una sola grilla con los 10 diseños (foto + nombre, agrupados por tipo), en la
       ficha y en el cierre. Se marcan tantos DISTINTOS como el pack ("Elegí tus 3 diseños", "Te falta elegir 1"). No hay
       ninguno marcado de antemano (el test tiene que decir qué eligen). El valor de la variante "Diseños" es el conjunto
       elegido en el orden fijo de la lista ("París + León + Ballena"), igual que cuadros_variantes.py. Mientras falten,
       la ficha nativa queda en una variante de relleno del mismo pack (para que el precio y las cuotas se vean bien) y
       "Agregar al carrito" NO agrega: avisa cuántos faltan y lleva a la grilla. Los 382 botones nativos de Diseños quedan
       escondidos.
     - Los diseños (nombre, grupo, foto) salen de la lista escondida [data-ic-disenos] del cierre; el pack del arranque,
       de data-ic-pack-inicial.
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
  const estadoPacks = { iniciado: false, elegidos: [], ctx: null, usuario: false, trabajo: 0, aviso: "", alerta: false, origen: null };
  const visibles = sel => $$(sel).filter(el => getComputedStyle(el.closest(".ic") || el).display !== "none");

  const combo = (lista, orden) => orden.filter(d => lista.includes(d)).join(" + ");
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
      return { nombre: li.getAttribute("data-diseno"), grupo: li.getAttribute("data-grupo") || "", img: img ? (img.getAttribute("src") || "") : "" };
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
  const elegidosDe = n => estadoPacks.elegidos.slice(0, n);
  // la variante de Diseños para el pack: lo elegido si está completo; si no, una de relleno (los n primeros) para el precio
  const disenosPara = (ctx, n) => elegidosDe(n).length === n ? combo(elegidosDe(n), ctx.orden) : combo(ctx.orden.slice(0, n), ctx.orden);
  const actualDe = ctx => ctx.porNombre[valorEn(ctx.grupoC)] ||
    ctx.porNombre[nombreDe($$(".js-variant-button", ctx.grupoC).find(b => b.classList.contains("selected")) || $(".js-variant-button", ctx.grupoC))];
  function elegirPack(ctx, nombre) {
    const n = ctx.porNombre[nombre].n;
    if (estadoPacks.elegidos.length > n) estadoPacks.elegidos = estadoPacks.elegidos.slice(0, n);   // se conserva hasta donde entra
    tocar(ctx.grupoC, nombre);
    if (ctx.grupoD) tocar(ctx.grupoD, disenosPara(ctx, n));
  }
  /* Deja la ficha nativa en "nombre" (y los diseños) y lo vuelve a intentar cada 250 ms hasta que quede, por si el JS de
     Tienda Nube todavía no llegó. El arranque (deUsuario = false) además espera 1,5 s estable y se corta si la persona
     toca algo. Un pedido nuevo reemplaza al anterior. */
  function asegurar(nombre, deUsuario) {
    const mio = ++estadoPacks.trabajo;
    let intentos = 0, estable = 0;
    const paso = () => {
      const ctx = estadoPacks.ctx;
      if (mio !== estadoPacks.trabajo || !ctx || !ctx.porNombre[nombre] || ++intentos > 120) return;
      if (!deUsuario && estadoPacks.usuario) return;
      const quiero = ctx.grupoD ? disenosPara(ctx, ctx.porNombre[nombre].n) : "";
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
  const faltanDe = ctx => { const a = actualDe(ctx); return a ? a.n - elegidosDe(a.n).length : 0; };

  // la grilla de diseños: título, estado ("Te falta elegir 1"), los 10 agrupados por tipo y la aclaración
  function pintarDisenos(cont, n, ctx) {
    const firma = ctx.orden.join("|");
    if (cont.getAttribute("data-ic-firma") !== firma) {
      cont.setAttribute("data-ic-firma", firma);
      const grupos = [];
      ctx.disenos.forEach(d => { let g = grupos.find(x => x.nombre === d.grupo); if (!g) grupos.push(g = { nombre: d.grupo, ds: [] }); g.ds.push(d); });
      cont.innerHTML = '<p class="ic-disenos-titulo"></p><p class="ic-disenos-estado" aria-live="polite"></p><div class="ic-disenos-grupos">' +
        grupos.map(g => '<div class="ic-disenos-grupo">' + (g.nombre ? `<p class="ic-disenos-grupo__t">${esc(g.nombre)}</p>` : "") +
          '<div class="ic-diseno-opciones">' + g.ds.map(d =>
            `<button type="button" class="ic-diseno-btn" aria-pressed="false" data-diseno="${esc(d.nombre)}">` +
            (d.img ? `<img src="${esc(d.img)}" alt="" width="160" height="160" decoding="async">` : "") +
            `<span class="ic-diseno-btn__txt">${esc(d.nombre)}</span></button>`).join("") + "</div></div>").join("") +
        '</div><p class="ic-disenos-nota" data-revisar="disenos-ilustrativos">Imágenes ilustrativas: el diseño final puede variar.</p>';
    }
    const el = elegidosDe(n), falta = n - el.length;
    const titulo = n === 1 ? "Elegí tu diseño" : `Elegí tus ${n} diseños`;
    const estado = estadoPacks.aviso || (falta <= 0 ? `Listo: ${combo(el, ctx.orden)}`
      : el.length === 0 ? (n === 1 ? "Tocá el que más te guste." : `Tocá ${n} diseños distintos.`)
      : `Te ${falta === 1 ? "falta" : "faltan"} elegir ${falta}.`);
    const t = $(".ic-disenos-titulo", cont), s = $(".ic-disenos-estado", cont);
    if (t.textContent !== titulo) t.textContent = titulo;
    if (s.textContent !== estado) s.textContent = estado;
    s.classList.toggle("ic-falta", estadoPacks.alerta && falta > 0);
    s.classList.toggle("ic-listo", falta <= 0 && !estadoPacks.aviso);
    $$(".ic-diseno-btn", cont).forEach(b => {
      const si = String(el.includes(b.getAttribute("data-diseno")));
      if (b.getAttribute("aria-pressed") !== si) b.setAttribute("aria-pressed", si);
    });
  }

  function packs() {
    const ctx = contextoPacks();
    if (!ctx) return;
    estadoPacks.ctx = ctx;
    const { grupoC, grupoD, porNombre } = ctx;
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

    // el arranque: el pack inicial (3/12: Pack x3), sin diseños elegidos
    if (!estadoPacks.iniciado) {
      estadoPacks.iniciado = true;
      const inicial = parseInt((ctx.caja && ctx.caja.getAttribute("data-ic-pack-inicial")) || "0", 10);
      const q = ctx.cant.find(x => x.n === inicial);
      if (q) asegurar(q.nombre, false);
    }
    // si la cantidad cambió desde los botones nativos: se conserva lo elegido hasta donde entra y se acomoda la variante
    const actual = actualDe(ctx);
    const n = actual ? actual.n : 1;
    if (estadoPacks.elegidos.length > n) estadoPacks.elegidos = estadoPacks.elegidos.slice(0, n);
    if (grupoD && actual) {
      const quiero = disenosPara(ctx, n);
      if (valorEn(grupoD) !== quiero) tocar(grupoD, quiero);
    }

    // la grilla en la ficha (debajo de los botones de Cantidad)
    if (grupoD) {
      let bloque = $(".ic-disenos-nativo", ctx.ficha);
      if (!bloque) {
        bloque = document.createElement("div");
        bloque.className = "ic-disenos-nativo";
        bloque.innerHTML = '<div class="ic-disenos-cont"></div>';
        grupoC.after(bloque);
      }
      pintarDisenos($(".ic-disenos-cont", bloque), n, ctx);
    }

    // el cierre: una tarjeta por pack y, en la elegida, la grilla de diseños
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
          estadoPacks.aviso = "";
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

  // tocar un diseño (en la ficha o en el cierre): se marca o se desmarca; con 1 cuadro, reemplaza al anterior
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".ic-diseno-btn");
    const ctx = estadoPacks.ctx;
    if (!b || !ctx || !ctx.grupoD) return;
    e.preventDefault();
    if (e.isTrusted) estadoPacks.usuario = true;
    const d = b.getAttribute("data-diseno");
    const actual = actualDe(ctx) || ctx.cant[0];
    const n = actual.n;
    let el = elegidosDe(n);
    estadoPacks.aviso = "";
    if (el.includes(d)) { if (n > 1) el = el.filter(x => x !== d); }
    else if (n === 1) el = [d];
    else if (el.length < n) el = el.concat(d);
    else estadoPacks.aviso = `Ya elegiste ${n}. Tocá uno elegido para cambiarlo.`;
    estadoPacks.elegidos = el;
    if (el.length === n) estadoPacks.alerta = false;
    tocar(ctx.grupoD, disenosPara(ctx, n));
    packs();
    asegurar(actual.nombre, true);
  });
  // si la persona toca un botón nativo de Cantidad, el arranque no la pisa
  document.addEventListener("click", e => {
    if (e.isTrusted && e.target.closest && e.target.closest(".js-variant-button, [data-ic-packs]")) estadoPacks.usuario = true;
  }, true);
  // "Agregar al carrito" (el nativo, el del cierre y el de la barra) NO agrega si faltan diseños: avisa y lleva a la grilla
  const frenarSiFalta = e => {
    const ctx = estadoPacks.ctx;
    if (!ctx || !ctx.grupoD) return;
    const falta = faltanDe(ctx);
    if (falta <= 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    estadoPacks.aviso = `Te ${falta === 1 ? "falta" : "faltan"} elegir ${falta} ${falta === 1 ? "diseño" : "diseños"} para agregar al carrito.`;
    estadoPacks.alerta = true;
    packs();
    const destino = estadoPacks.origen === "cierre" ? $("[data-ic-packs] .ic-elegido .ic-pack__disenos") : $(".ic-disenos-nativo");
    estadoPacks.origen = null;
    if (destino) destino.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#product_form .js-addtocart")) frenarSiFalta(e); }, true);
  document.addEventListener("submit", e => { if (e.target.id === "product_form") frenarSiFalta(e); }, true);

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
