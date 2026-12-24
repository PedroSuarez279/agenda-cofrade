(() => {
  const el = (tag, t) => {
      const e = document.createElement(tag);
      if (t !== undefined) e.textContent = t;
      return e;
    },
    btn = (p, t, f) => {
      const b = el("button", t);
      b.onclick = f;
      p.append(b);
      return b;
    },
    section = (p, t) => {
      const b = el("section");
      b.className = "ac3card";
      b.append(el("h3", t));
      p.append(b);
      return b;
    },
    open = (t) => {
      go("Ajustes");
      tool = t;
      show4();
    },
    groups = [
      ["Mi espacio", ["Perfil", "Semana Santa", "Contactos", "Historial"]],
      ["Preferencias", ["Personalización", "Notificaciones", "Privacidad"]],
      ["Archivos y datos", ["Importar datos", "Documentos y galería", "Copia completa"]],
      ["Mantenimiento", ["Aplicación"]],
    ];
  const prior = draw4;
  draw4 = function () {
    prior();
    if (page !== "Ajustes") return;
    const body = $("toolbody");
    if (!body) return;
    const menu = el("div");
    menu.className = "ac3menu";
    for (const [title, items] of groups) {
      const g = section(menu, title);
      for (const t of items)
        btn(g, t + "  ›", () => {
          tool = t;
          show4();
          body.scrollIntoView({ block: "start", behavior: "smooth" });
        });
    }
    const grid = v4.querySelector(".v4grid");
    if (grid) grid.replaceWith(menu);
  };
  const prev = show4;
  show4 = function () {
    prev();
    const z = $("toolbody");
    if (!z) return;
    if (tool === "Importar datos") {
      z.replaceChildren(el("h3", "Importar convocatorias"));
      for (const t of ["Importar fotografía", "Importar WhatsApp", "Importar calendario"])
        btn(z, t, () => {
          tool = t;
          show4();
        });
      z.append(el("p", "Revisa los datos antes de añadirlos."));
    }
    if (tool === "Aplicación") {
      z.replaceChildren(
        el("h3", "Agenda Cofrade 6.1"),
        el("p", "Datos locales · GitHub Pages · Cloudflare"),
        el("p", "Novedades: inicio renovado, ajustes agrupados, carnet digital, temporadas y galería."),
      );
      btn(z, "Buscar actualizaciones", async () => {
        try {
          const r = await navigator.serviceWorker.getRegistration();
          if (r) await r.update();
          location.replace("./?v=" + Date.now());
        } catch {
          z.append(el("p", "No se pudo comprobar la actualización."));
        }
      });
    }
    if (tool === "Perfil") {
      const b = section(z, "Carnet digital de costalero");
      const card = el("div");
      card.className = "ac3pass";
      b.append(card);
      const refresh = () => {
        const i = Number($("h4")?.value || 0),
          p = extra4["profile" + i] || {};
        card.replaceChildren(
          el("small", "CARNET PERSONAL · " + year),
          el("h2", extra4.name || "Mi carnet"),
          el("strong", names[i]),
          el(
            "p",
            [
              "Cuadrilla: " + (p[0] || "—"),
              "Trabajadera: " + (p[1] || "—"),
              "Puesto: " + (p[2] || "—"),
              "Capataz: " + (p[4] || "—"),
            ].join(" · "),
          ),
        );
        if (prefs["photo" + i]) {
          const img = el("img");
          img.src = prefs["photo" + i];
          img.alt = "Escudo";
          card.prepend(img);
        }
      };
      z.addEventListener("change", refresh);
      refresh();
    }
    if (tool === "Documentos y galería") {
      const b = section(z, "Álbum de recuerdos");
      const filter = el("select");
      filter.append(new Option("Todas las hermandades", ""), ...names.map((n, i) => new Option(n, i)));
      b.append(filter);
      const gallery = el("div");
      gallery.className = "ac3gallery";
      b.append(gallery);
      let urls = [];
      const refresh = async () => {
        urls.forEach(URL.revokeObjectURL);
        urls = [];
        gallery.replaceChildren();
        try {
          const docs = await docs4();
          if (!gallery.isConnected) return;
          for (const d of docs.filter(
            (d) =>
              d.year === year &&
              d.blob?.type?.startsWith("image/") &&
              (!filter.value || String(d.h) === filter.value),
          )) {
            const u = URL.createObjectURL(d.blob);
            urls.push(u);
            const a = el("a");
            a.href = u;
            a.download = d.name;
            const img = el("img");
            img.src = u;
            img.alt = d.name;
            img.loading = "lazy";
            a.append(img, el("small", names[d.h] || ""));
            gallery.append(a);
          }
          if (!gallery.children.length) gallery.append(el("p", "No hay fotografías en esta selección."));
        } catch {
          gallery.append(el("p", "No se pudo cargar la galería."));
        }
      };
      filter.onchange = refresh;
      refresh();
    }
    if (tool === "Copia completa") {
      const b = section(z, "Recordatorio de copia");
      const input = el("input");
      input.type = "checkbox";
      input.checked = !!extra4.backupReminder;
      b.append(input, el("span", " Avisar cada 30 días al abrir la agenda"));
      input.onchange = () => {
        extra4.backupReminder = input.checked;
        store4();
      };
      const old = $("full4").onclick;
      $("full4").onclick = async () => {
        await old();
      };
      btn(b, "He guardado una copia", () => {
        extra4.backupDate = Date.now();
        store4();
        show4();
      });
      b.append(
        el(
          "p",
          extra4.backupDate
            ? "Última copia confirmada: " + new Date(extra4.backupDate).toLocaleDateString("es-ES")
            : "Sin copia confirmada",
        ),
      );
    }
  };
  // El diseño nuevo arranca en claro, salvo que ya hubiera un tema elegido.
  if (!prefs.diseno2) {
    if (!extra4.bg || extra4.bg === "#17101f" || extra4.bg === "#160f20") prefs.light = true;
    prefs.diseno2 = true;
    persist();
  }
  const d = draw;
  draw = function () {
    d();
    if (page === "Inicio") {
      const x = $("extra");
      $("plusHome")?.remove();
      const next = data
        .filter(
          (e) =>
            !e.done &&
            !e.absent &&
            e.d.startsWith(String(year)) &&
            +new Date(e.d + "T" + (e.t || "23:59")) >= Date.now(),
        )
        .sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t))[0];
      if (next?.t && $("proNext")) {
        const p = el("p");
        p.id = "ac3count";
        $("proNext").before(p);
        const tick = () => {
          let m = Math.max(0, Math.floor((+new Date(next.d + "T" + next.t) - Date.now()) / 60000));
          p.textContent =
            "Faltan " +
            Math.floor(m / 1440) +
            " días · " +
            Math.floor((m % 1440) / 60) +
            " h · " +
            (m % 60) +
            " min";
        };
        tick();
      }
      const q = x.querySelector(".proquick");
      if (q) {
        q.replaceChildren();
        for (const [t, f] of [
          [
            "Calendario",
            () => {
              go("Agenda");
              calendar = true;
              render();
            },
          ],
          ["Hermandades", () => go("Hermandades")],
          ["Notificaciones", () => open("Notificaciones")],
          ["Semana Santa", () => open("Semana Santa")],
          [
            "Nueva convocatoria",
            () => {
              go("Agenda");
              openEdit();
            },
          ],
          ["Importar datos", () => open("Importar datos")],
        ])
          btn(q, t, f);
      }
      if (extra4.backupReminder && Date.now() - (extra4.backupDate || 0) > 2592000000) {
        const b = section(x, "Copia de seguridad pendiente");
        btn(b, "Revisar copia", () => open("Copia completa"));
      }
    }
  };
  draw();
})();

(() => {
  const view = $("agendaView"),
    make = (tag, cls, t) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (t !== undefined) e.textContent = t;
      return e;
    };
  const head = make("header", "aghead");
  head.append(make("small", "", "MI TEMPORADA"), make("h2", "", "Agenda"), make("p", "agcount"));
  view.prepend(head);
  const filter = view.querySelector(".filters"),
    fh = view.querySelector(".filterhead"),
    details = make("details", "agfilters"),
    summary = make("summary", "", "Filtros de convocatorias");
  details.append(summary);
  fh.before(details);
  details.append(fh, filter);
  const tabs = view.querySelector(".tabs");
  $("list").textContent = "Lista";
  $("cal").textContent = "Calendario";
  $("add").textContent = "+ Nueva";
  $("search4").placeholder = "Buscar hermandad o convocatoria";
  const old = render;
  render = function () {
    old();
    if (page !== "Agenda") return;
    const all = filtered();
    head.querySelector("small").textContent = "TEMPORADA " + year;
    head.querySelector(".agcount").textContent =
      all.length + " convocatorias · " + all.filter((e) => !e.done && !e.absent).length + " pendientes";
    const list = all.filter((e) => !calendar || (day ? e.d === day : e.d.startsWith(year + "-" + pad(cm))));
    let previous = "";
    $("rows")
      .querySelectorAll("article")
      .forEach((a, i) => {
        const e = list[i];
        if (!e) return;
        const date = a.querySelector(".datebox"),
          info = a.querySelector(".details"),
          controls = a.querySelector(".controls"),
          actions = a.querySelector(".eventactions");
        if (!date || !info || !controls) return;
        a.classList.add("agcard");
        if (e.d !== previous) {
          const label = make(
            "div",
            "agday",
            new Date(e.d + "T12:00").toLocaleDateString("es-ES", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }),
          );
          a.before(label);
          previous = e.d;
        }
        date.replaceChildren(make("strong", "", e.t || "—"), make("small", "", e.t ? "HORAS" : "PENDIENTE"));
        const status = make(
          "span",
          "agstatus " + (e.done ? "agdone" : e.absent ? "agabsent" : ""),
          e.done ? "Realizada" : e.absent ? "Ausencia" : "Pendiente",
        );
        info.prepend(status);
        const first = Array.from(info.children).find(
          (x) => x.tagName === "SMALL" && x.textContent === (e.t || "Hora pendiente"),
        );
        if (first) first.remove();
        if (actions) {
          const more = make("details", "agmore");
          more.append(make("summary", "", "Más opciones"), actions);
          a.append(more);
        }
        const edit = controls.querySelector("button");
        if (edit) {
          edit.textContent = "⋯";
          edit.setAttribute("aria-label", "Editar convocatoria");
        }
      });
  };
  render();
})();

(() => {
  const E = (t, c, v) => {
      let x = document.createElement(t);
      if (c) x.className = c;
      if (v !== undefined) x.textContent = v;
      return x;
    },
    B = (p, t, f) => {
      let b = E("button", "", t);
      b.onclick = f;
      p.append(b);
      return b;
    },
    open = (t) => {
      go("Ajustes");
      tool = t;
      show4();
    },
    card = (p, t) => {
      let b = E("section", "premiumCard");
      if (t) b.append(E("h3", "", t));
      p.append(b);
      return b;
    },
    date = (e) => new Date(e.d + "T" + (e.t || "23:59")),
    season = () => data.filter((e) => e.d.startsWith(String(year))),
    fmtDay = (d) => d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  function countdown() {
    const p = $("premiumCountdown");
    if (!p) return;
    let m = Math.max(0, Math.floor((+easter(year) - Date.now()) / 60000));
    p.replaceChildren();
    for (const [v, t] of [
      [Math.floor(m / 1440), "DÍAS"],
      [Math.floor((m % 1440) / 60), "HORAS"],
      [m % 60, "MINUTOS"],
    ]) {
      let b = E("div");
      b.append(E("strong", "", String(v).padStart(2, "0")), E("small", "", t));
      p.append(b);
    }
  }
  const old = draw;
  draw = function () {
    old();
    const x = $("extra");
    if (page === "Inicio") {
      const hero = x.querySelector(".prohero");
      if (hero) {
        hero.replaceChildren(
          E("small", "", "DOMINGO DE RAMOS"),
          E("div", "premiumCountdown"),
          E("p", "", fmtDay(easter(year))),
        );
        hero.children[1].id = "premiumCountdown";
        countdown();
      }
      const q = x.querySelector(".proquick");
      if (q) {
        q.replaceChildren();
        for (const [icon, t, f] of [
          [
            "▦",
            "Calendario",
            () => {
              go("Agenda");
              calendar = true;
              render();
            },
          ],
          ["✝", "Hermandades", () => go("Hermandades")],
          ["▣", "Mi carnet", () => open("Perfil")],
          ["♧", "Avisos", () => open("Notificaciones")],
          ["▧", "Galería", () => open("Documentos y galería")],
          ["✝", "Semana Santa", () => open("Semana Santa")],
        ]) {
          const b = B(q, "", f);
          b.append(E("span", "premiumIcon", icon), E("span", "", t));
        }
      }
    }
    if (page === "Estadísticas") {
      x.replaceChildren(E("h2", "premiumTitle", "Mis estadísticas"), E("p", "", "Temporada " + year));
      let a = season(),
        d = a.filter((e) => e.done).length,
        n = a.filter((e) => e.absent && !e.done).length,
        p = d + n ? Math.round((d * 100) / (d + n)) : 0;
      let b = card(x, "Asistencia registrada"),
        ring = E("div", "premiumRing");
      ring.style.setProperty("--percent", p + "%");
      ring.append(E("strong", "", d + n ? p + "%" : "—"));
      b.append(ring);
      let tiles = E("div", "premiumTiles");
      for (const [v, t] of [
        [d, "Realizadas"],
        [n, "Ausencias"],
        [a.length - d - n, "Pendientes"],
      ]) {
        let k = E("div");
        k.append(E("strong", "", v), E("small", "", t));
        tiles.append(k);
      }
      b.append(tiles);
      b = card(x, "Participación por hermandad");
      for (let i = 0; i < names.length; i++) {
        let z = a.filter((e) => e.h === i),
          d = z.filter((e) => e.done).length,
          n = z.filter((e) => e.absent && !e.done).length,
          p = d + n ? Math.round((d * 100) / (d + n)) : 0;
        let row = E("div", "premiumStat");
        row.append(E("span", "", names[i]), E("small", "", d + n ? p + "%" : "Sin registros"));
        b.append(row);
        let bar = E("div", "premiumBar"),
          fill = E("div");
        fill.style.width = p + "%";
        fill.style.background = colors[i];
        bar.append(fill);
        b.append(bar);
      }
      b = card(x, "Comparativa de temporadas");
      for (const y of [...new Set(data.map((e) => e.d.slice(0, 4)))].sort()) {
        let a = data.filter((e) => e.d.startsWith(y));
        b.append(
          E(
            "p",
            "",
            y + " · " + a.length + " convocatorias · " + a.filter((e) => e.done).length + " realizadas",
          ),
        );
      }
    }
    if (page === "Hermandades" && typeof proSelected !== "undefined" && proSelected !== null) {
      let i = proSelected,
        b = card(x, "Espacio de hermandad");
      for (const [t, f] of [
        [
          "Convocatorias",
          () => {
            go("Agenda");
            $("her").value = i;
            render();
          },
        ],
        ["Cuadrilla y carnet", () => open("Perfil")],
        ["Documentos y fotografías", () => open("Documentos y galería")],
        ["Recorridos y citaciones", () => open("Semana Santa")],
      ])
        B(b, t, f);
    }
  };
  const oldShow = show4;
  show4 = function () {
    oldShow();
    const z = $("toolbody");
    if (!z) return;
    z.classList.add("premiumTool");
    if (tool === "Semana Santa") {
      z.querySelectorAll("details").forEach((d, i) => {
        let day = new Date(easter(year));
        day.setDate(day.getDate() + i);
        let s = d.querySelector("summary");
        if (s) {
          s.classList.add("premiumDay");
          s.textContent = fmtDay(day) + " · " + s.textContent.split(" · ")[0];
        }
      });
    }
    if (tool === "Aplicación") {
      z.append(E("p", "", "Versión 6.1 Premium · interfaz renovada"));
    }
  };
  setInterval(countdown, 30000);
  draw();
})();

(() => {
  const E = (t, c, v) => {
    let x = document.createElement(t);
    if (c) x.className = c;
    if (v !== undefined) x.textContent = v;
    return x;
  };
  let annual = false;
  const old = render;
  render = function () {
    old();
    $("annualView")?.remove();
    if (page !== "Agenda" || !calendar) {
      annual = false;
      return;
    }
    const panel = $("plusCalendar");
    if (!panel) return;
    const controls = panel.querySelector(".pluscontrols");
    if (!controls) return;
    let b = E("button", "", "Año");
    b.setAttribute("aria-pressed", String(annual));
    b.onclick = () => {
      annual = !annual;
      render();
    };
    controls.append(b);
    for (const x of controls.querySelectorAll("button"))
      if (x !== b)
        x.addEventListener(
          "click",
          () => {
            annual = false;
            $("annualView")?.remove();
            render();
          },
          { once: true },
        );
    if (!annual) return;
    $("calendar").hidden = true;
    $("rows").hidden = true;
    const grid = E("section", "annualGrid");
    grid.id = "annualView";
    const events = filtered();
    for (let m = 0; m < 12; m++) {
      const month = E("div", "annualMonth");
      const date = new Date(year, m, 1, 12);
      month.append(E("strong", "", date.toLocaleDateString("es", { month: "long" })));
      const days = E("div", "annualDays");
      for (let i = 0; i < (date.getDay() + 6) % 7; i++) days.append(E("span"));
      for (let d = 1; d <= new Date(year, m + 1, 0).getDate(); d++) {
        let key = year + "-" + pad(m + 1) + "-" + pad(d),
          a = events.filter((e) => e.d === key),
          x = E("button", "", d);
        x.setAttribute("aria-label", key + " · " + a.length + " convocatorias");
        if (a.length) {
          x.classList.add("annualEvent");
          x.style.borderColor = colors[a[0].h];
        }
        x.onclick = () => {
          annual = false;
          cm = m + 1;
          day = key;
          $("month").value = "";
          $("list").click();
          render();
        };
        days.append(x);
      }
      month.append(days);
      grid.append(month);
    }
    panel.after(grid);
  };
  const show = show4;
  show4 = function () {
    show();
    if (tool !== "Documentos y galería") return;
    const z = $("toolbody"),
      box = $("docs4");
    if (!box) return;
    const folders = E("section", "premiumCard");
    folders.append(E("h3", "", "Carpetas por hermandad"));
    box.before(folders);
    docs4()
      .then((a) => {
        if (!folders.isConnected) return;
        for (let i = 0; i < names.length; i++) {
          const files = a.filter((d) => d.year === year && d.h === i);
          if (!files.length) continue;
          let f = E("details", "docFolder");
          f.append(E("summary", "", names[i] + " · " + files.length + " archivos"));
          for (const d of files) {
            let row = E("div", "docRow");
            row.append(E("span", "", d.name));
            let b = E("button", "", "Abrir");
            b.onclick = () => {
              let u = URL.createObjectURL(d.blob),
                a = E("a");
              a.href = u;
              a.download = d.name;
              a.click();
              setTimeout(() => URL.revokeObjectURL(u), 60000);
            };
            row.append(b);
            f.append(row);
          }
          folders.append(f);
        }
        if (folders.children.length === 1) folders.append(E("p", "", "No hay documentos en esta temporada."));
      })
      .catch(() => folders.append(E("p", "", "No se pudieron cargar las carpetas.")));
  };
  render();
})();

(() => {
  const E = (t, c, v) => {
      let x = document.createElement(t);
      if (c) x.className = c;
      if (v !== undefined) x.textContent = v;
      return x;
    },
    B = (p, t, f) => {
      let b = E("button", "", t);
      b.type = "button";
      b.onclick = f;
      p.append(b);
      return b;
    },
    open = (t) => {
      go("Ajustes");
      tool = t;
      show4();
    },
    state = () => extra4.premium5 || (extra4.premium5 = {}),
    arr = (k) => state()[k] || (state()[k] = []),
    log = (t) => {
      arr("activity").unshift({ t, at: Date.now() });
      arr("activity").splice(100);
      store4();
    },
    field = (p, t, type = "text") => {
      let l = E("label", "", t),
        i = E(type === "textarea" ? "textarea" : "input");
      if (type !== "textarea") i.type = type;
      l.append(i);
      p.append(l);
      return i;
    },
    choose = (p) => {
      let l = E("label", "", "Hermandad"),
        s = E("select");
      s.append(...names.map((n, i) => new Option(n, i)));
      l.append(s);
      p.append(l);
      return s;
    },
    section = (p, t) => {
      let b = E("section", "premiumCard");
      b.append(E("h3", "", t));
      p.append(b);
      return b;
    },
    eventLabel = (e) => e.d + " · " + (e.t || "Sin hora") + " · " + names[e.h] + " · " + e.k,
    tools5 = [
      "Modo costalero",
      "Actividad",
      "Diario personal",
      "Trayectoria",
      "Buscar en toda la app",
      "Convocatorias recurrentes",
      "Papelera",
      "Exportar PDF",
      "Coincidencias",
      "Almacenamiento",
      "Ayuda y diagnóstico",
      "Meteorología",
      "Temas",
    ];
  let snapshot = new Map(data.map((e) => [e.id, JSON.stringify(e)]));
  const oldSave = save;
  save = function () {
    let next = new Map(data.map((e) => [e.id, JSON.stringify(e)]));
    let added = 0,
      changed = 0;
    for (const [id, v] of next) {
      if (!snapshot.has(id)) added++;
      else if (snapshot.get(id) !== v) changed++;
    }
    snapshot = next;
    oldSave();
    if (added || changed) log(added + " nuevas · " + changed + " modificadas");
  };
  $("del").onclick = () => {
    if (!edit || !confirm("¿Mover convocatoria a la papelera?")) return;
    arr("trash").push({ ...edit, deletedAt: Date.now() });
    store4();
    data = data.filter((e) => e.id !== edit.id);
    $("dlg").close();
    save();
    log("Convocatoria movida a papelera");
  };
  const oldEdit = openEdit;
  openEdit = function (e) {
    oldEdit(e);
    $("duplicate5")?.remove();
    if (e) {
      let b = B($("dlg").querySelector("nav"), "Duplicar", () => {
        edit = null;
        $("del").hidden = true;
        b.remove();
        $("ed").focus();
      });
      b.id = "duplicate5";
    }
  };
  const oldDraw = draw;
  draw = function () {
    oldDraw();
    if (page === "Inicio") {
      let x = $("extra"),
        b = section(x, "Mi vida cofrade");
      for (const t of ["Modo costalero", "Actividad", "Buscar en toda la app"]) B(b, t, () => open(t));
    }
    if (page === "Ajustes") {
      let menu = v4.querySelector(".ac3menu");
      if (menu) {
        let b = section(menu, "Herramientas Premium");
        for (const t of tools5)
          B(b, t, () => {
            tool = t;
            show4();
            $("toolbody").scrollIntoView({ block: "start" });
          });
      }
    }
  };
  const oldShow = show4;
  show4 = function () {
    oldShow();
    if (!tools5.includes(tool)) return;
    let z = $("toolbody");
    z.replaceChildren(E("h3", "", tool));
    let p = state();
    if (tool === "Modo costalero") {
      let h = choose(z),
        d = field(z, "Fecha", "date"),
        t = field(z, "Hora de citación", "time"),
        place = field(z, "Lugar");
      d.value = new Date().toISOString().slice(0, 10);
      let b = section(z, "Preparación"),
        out = E("p");
      z.append(out);
      const refresh = () => {
        let key = h.value + ":" + d.value,
          entry = p["kit" + key] || (p["kit" + key] = {});
        t.value = entry.time || "";
        place.value = entry.place || "";
        b.replaceChildren(E("h3", "", "Preparación"));
        for (const n of ["Costal", "Faja", "Calzado", "Ropa de salida", "Agua", "Documentación"]) {
          let l = E("label", "kit5"),
            i = E("input");
          i.type = "checkbox";
          i.checked = !!entry[n];
          i.onchange = () => {
            entry[n] = i.checked;
            store4();
          };
          l.append(i, E("span", "", n));
          b.append(l);
        }
        const update = () => {
          entry.time = t.value;
          entry.place = place.value;
          store4();
          let m = Math.max(0, Math.floor((+new Date(d.value + "T" + t.value) - Date.now()) / 60000));
          out.textContent = t.value
            ? "Faltan " + Math.floor(m / 60) + " h · " + (m % 60) + " min"
            : "Hora pendiente";
        };
        t.onchange = place.onchange = update;
        update();
      };
      h.onchange = d.onchange = refresh;
      refresh();
      B(z, "Abrir lugar en Mapas", () => {
        if (place.value)
          window.open("https://maps.apple.com/?q=" + encodeURIComponent(place.value), "_blank", "noopener");
      });
    }
    if (tool === "Actividad") {
      for (const a of arr("activity"))
        z.append(E("p", "", new Date(a.at).toLocaleString("es") + " · " + a.t));
      if (!arr("activity").length)
        z.append(E("p", "", "No hay actividad registrada desde la actualización."));
    }
    if (tool === "Diario personal" || tool === "Trayectoria") {
      let key = tool === "Diario personal" ? "diary" : "career",
        h = choose(z),
        d = field(z, "Fecha", "date"),
        n = field(z, tool === "Diario personal" ? "Recuerdo" : "Cuadrilla, puesto y experiencia", "textarea");
      B(z, "Guardar", () => {
        if (!d.value || !n.value.trim()) return;
        arr(key).unshift({ id: crypto.randomUUID(), h: +h.value, d: d.value, n: n.value });
        store4();
        log("Entrada guardada");
        show4();
      });
      for (const a of arr(key)) {
        let b = section(z, a.d + " · " + names[a.h]);
        b.append(E("p", "", a.n));
        B(b, "Eliminar", () => {
          if (confirm("¿Eliminar entrada?")) {
            p[key] = arr(key).filter((x) => x.id !== a.id);
            store4();
            show4();
          }
        });
      }
    }
    if (tool === "Buscar en toda la app") {
      let q = field(z, "Buscar"),
        results = E("div");
      z.append(results);
      q.oninput = () => {
        let v = q.value.trim().toLowerCase();
        results.replaceChildren();
        if (!v) return;
        for (const e of data
          .filter((e) => [eventLabel(e), e.p, e.notes].join(" ").toLowerCase().includes(v))
          .slice(0, 100))
          B(results, eventLabel(e), () => openEdit(e));
        for (const k of ["diary", "career"])
          for (const a of arr(k).filter((a) => a.n.toLowerCase().includes(v)))
            results.append(E("p", "", a.d + " · " + a.n));
        for (const t of tools5.filter((t) => t.toLowerCase().includes(v)))
          B(results, t, () => {
            tool = t;
            show4();
          });
      };
    }
    if (tool === "Convocatorias recurrentes") {
      let h = choose(z),
        d = field(z, "Primera fecha", "date"),
        t = field(z, "Hora", "time"),
        k = field(z, "Tipo"),
        place = field(z, "Lugar"),
        n = field(z, "Número de semanas", "number");
      n.value = 4;
      n.min = 1;
      n.max = 52;
      B(z, "Crear ensayos semanales", () => {
        if (!d.value || !k.value.trim() || !Number.isInteger(+n.value) || +n.value < 1 || +n.value > 52)
          return alert("Revisa los datos");
        if (!confirm("¿Crear hasta " + n.value + " convocatorias?")) return;
        for (let i = 0; i < +n.value; i++) {
          let x = new Date(d.value + "T12:00");
          x.setDate(x.getDate() + i * 7);
          let day = x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
          if (!data.some((e) => e.h === +h.value && e.d === day && e.t === t.value && e.k === k.value))
            data.push({
              id: crypto.randomUUID(),
              h: +h.value,
              d: day,
              t: t.value,
              k: k.value,
              p: place.value,
              done: false,
              absent: false,
            });
        }
        save();
        alert("Convocatorias guardadas");
      });
    }
    if (tool === "Papelera") {
      for (const a of arr("trash")) {
        let b = section(z, eventLabel(a));
        B(b, "Recuperar", () => {
          if (data.some((e) => e.id === a.id)) return alert("Ya existe");
          let { deletedAt, ...e } = a;
          data.push(e);
          p.trash = arr("trash").filter((x) => x.id !== a.id);
          store4();
          save();
          show4();
        });
        B(b, "Eliminar definitivamente", () => {
          if (confirm("¿Eliminar definitivamente?")) {
            p.trash = arr("trash").filter((x) => x.id !== a.id);
            store4();
            show4();
          }
        });
      }
    }
    if (tool === "Exportar PDF") {
      z.append(E("p", "", "Usa la opción Imprimir de iOS para guardar el informe como PDF."));
      B(z, "Preparar informe", () => {
        let report = E("section", "print5");
        report.id = "print5";
        report.append(E("h1", "", "Agenda Cofrade " + year));
        for (const e of data
          .filter((e) => e.d.startsWith(String(year)))
          .sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t)))
          report.append(
            E("p", "", eventLabel(e) + " · " + (e.done ? "Realizada" : e.absent ? "Ausencia" : "Pendiente")),
          );
        document.body.append(report);
        try {
          window.print();
        } finally {
          report.remove();
        }
      });
    }
    if (tool === "Coincidencias") {
      let map = new Map();
      for (const e of data.filter((e) => e.t && e.d.startsWith(String(year)))) {
        let k = e.d + " " + e.t;
        map.set(k, [...(map.get(k) || []), e]);
      }
      for (const [k, a] of map)
        if (a.length > 1) {
          let b = section(z, k);
          for (const e of a) B(b, eventLabel(e), () => openEdit(e));
        }
      if (z.children.length === 1) z.append(E("p", "", "Sin coincidencias exactas de hora."));
    }
    if (tool === "Almacenamiento") {
      let out = E("p", "", "Calculando…");
      z.append(out);
      docs4()
        .then((a) => {
          let bytes = a.reduce((n, d) => n + (d.blob?.size || 0), 0);
          out.textContent =
            a.length +
            " documentos · " +
            (bytes / 1048576).toFixed(2) +
            " MB. Datos de agenda: " +
            (new Blob([JSON.stringify(data)]).size / 1024).toFixed(1) +
            " KB";
        })
        .catch(() => (out.textContent = "No disponible"));
      B(z, "Copia de seguridad", () => {
        tool = "Copia completa";
        show4();
      });
    }
    if (tool === "Meteorología") {
      z.append(E("p", "", "Consulta la previsión oficial de AEMET antes de cada convocatoria."));
      let a = E("a", "", "Abrir AEMET");
      a.href = "https://www.aemet.es/es/eltiempo/prediccion/municipios";
      a.target = "_blank";
      a.rel = "noopener";
      z.append(a);
    }
    if (tool === "Ayuda y diagnóstico") {
      z.append(
        E("p", "", "Versión 6.1 · " + (navigator.onLine ? "Con conexión" : "Sin conexión")),
        E(
          "p",
          "",
          "Las convocatorias se guardan en este dispositivo. Exporta una copia completa periódicamente. El PIN es un bloqueo visual, no cifrado.",
        ),
      );
      B(z, "Notificaciones", () => {
        tool = "Notificaciones";
        show4();
      });
      B(z, "Privacidad", () => {
        tool = "Privacidad";
        show4();
      });
      B(z, "Aplicación", () => {
        tool = "Aplicación";
        show4();
      });
    }
    if (tool === "Temas") {
      for (const [n, b, a] of [
        ["Noche burdeos", "#17101f", "#e8c06a"],
        ["Negro y oro", "#101010", "#d4af37"],
        ["Burdeos", "#240d16", "#e9c6a0"],
        ["Azul noche", "#101a2b", "#d6b87b"],
        ["Verde esperanza", "#102019", "#d4bd85"],
        ["Marfil y burdeos", "#f2eee6", "#7a1f33"],
      ]) {
        let x = B(z, n, () => {
          extra4.bg = b;
          extra4.accent = a;
          prefs.light = n === "Marfil y burdeos";
          persist();
          store4();
          theme4();
          draw();
        });
        x.style.background = n === "Marfil y burdeos" ? "#f6f0e4" : b;
        x.style.color = a;
      }
    }
  };
  draw();
})();

(() => {
  const palettes = {
    "#17101f": ["#1c0b10", "#2b121a", "#3a1a24", "#5a2433", "#6e3a47", "#e8c06a", "#fbf0e6", "#d3b9b3"],
    "#101010": ["#101010", "#202020", "#292929", "#40382a", "#62563c", "#d4af37", "#faf7ef", "#c9c4b8"],
    "#240d16": ["#240d16", "#361822", "#48202d", "#653344", "#805060", "#e9c6a0", "#fff3f5", "#dec1c9"],
    "#101a2b": ["#101a2b", "#19263b", "#22334c", "#344b69", "#526781", "#d6b87b", "#f2f6ff", "#bac9df"],
    "#102019": ["#102019", "#192d24", "#233d30", "#345542", "#50715d", "#d4bd85", "#f2faf4", "#bdd2c4"],
    "#f2eee6": ["#f6f0e4", "#fffdf8", "#f1e8d8", "#f0dcda", "#e5d7bf", "#7a1f33", "#2b1a18", "#75615b"],
  };
  function apply() {
    const root = document.documentElement;
    const p = palettes[prefs.light ? "#f2eee6" : extra4.bg] || palettes["#17101f"];
    ["bg", "surface", "control", "active", "border", "accent", "text", "muted"].forEach((k, i) =>
      root.style.setProperty("--ac-" + k, p[i]),
    );
    root.classList.add("ac-theme");
    const claro = parseInt(p[0].slice(1, 3), 16) > 128;
    root.classList.toggle("ac-claro", claro);
    root.classList.toggle("ac-oscuro", !claro);
    let meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = p[0];
  }
  const old = theme4;
  theme4 = function () {
    old();
    apply();
  };
  const d = draw;
  draw = function () {
    d();
    apply();
  };
  draw();
})();

(() => {
  const E = (t, c, v) => {
      const x = document.createElement(t);
      if (c) x.className = c;
      if (v !== undefined) x.textContent = v;
      return x;
    },
    B = (p, t, f) => {
      const b = E("button", "", t);
      b.type = "button";
      b.onclick = f;
      p.append(b);
      return b;
    },
    open = (t) => {
      go("Ajustes");
      tool = t;
      show4();
    },
    card = (p, t) => {
      const b = E("section", "sixCard");
      if (t) b.append(E("h3", "", t));
      p.append(b);
      return b;
    },
    state = () => extra4.premium6 || (extra4.premium6 = {}),
    arr = (k) => state()[k] || (state()[k] = []),
    season = () => data.filter((e) => e.d.startsWith(String(year))),
    fmt = (e) => new Date(e.d + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" }),
    next = () =>
      season()
        .filter((e) => !e.done && !e.absent && +new Date(e.d + "T" + (e.t || "23:59")) >= Date.now())
        .sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t))[0],
    icons = {
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
      church: '<path d="M12 2v6m-3-3h6M3 22V12l9-5 9 5v10M9 22v-6h6v6M1 22h22"/>',
      contact:
        '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5 16q4-6 8 0m2-6h3m-3 4h3"/>',
      bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
      images:
        '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 17 6-5 4 4 4-6 4 5"/>',
      feet: '<ellipse cx="8" cy="8" rx="3" ry="5"/><ellipse cx="16" cy="16" rx="3" ry="5"/>',
    },
    icon = (k) => {
      const s = E("span", "sixIcon");
      s.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
        icons[k] +
        "</svg>";
      return s;
    },
    tools = [
      "Logros cofrades",
      "Mapa cofrade",
      "Marchas procesionales",
      "Gastos cofrades",
      "Álbum por temporadas",
      "Modo Semana Santa",
      "Resumen anual",
      "Tarjetas para Instagram",
      "Carnet digital",
    ];
  function tick() {
    if (document.hidden) return;
    for (const x of document.querySelectorAll("[data-six-time]")) {
      let m = Math.max(0, Math.floor((Number(x.dataset.sixTime) - Date.now()) / 60000));
      x.textContent =
        x.dataset.days === "yes"
          ? Math.floor(m / 1440) + " días"
          : Math.floor(m / 1440) + " días · " + Math.floor((m % 1440) / 60) + " h · " + (m % 60) + " min";
    }
  }
  const old = draw;
  draw = function () {
    old();
    const x = $("extra");
    if (page === "Inicio") {
      x.replaceChildren();
      let h = E("header", "sixHeader");
      h.append(
        E("small", "", "TEMPORADA " + year),
        E("h2", "", "Mi Agenda Cofrade"),
        E(
          "p",
          "",
          (new Date().getHours() < 12
            ? "Buenos días"
            : new Date().getHours() < 20
              ? "Buenas tardes"
              : "Buenas noches") + (extra4.name ? ", " + extra4.name : ""),
        ),
      );
      let bell = B(h, "", () => open("Notificaciones"));
      bell.append(icon("bell"));
      bell.setAttribute("aria-label", "Avisos");
      x.append(h);
      let b = card(x);
      b.classList.add("sixHero");
      let img = E("img");
      img.src = "./icon-512.png?v=3";
      img.alt = "Nazareno";
      b.append(img, E("small", "", "CAMINO A LA SEMANA SANTA"));
      let c = E("strong", "sixBig");
      c.dataset.sixTime = +easter(year);
      c.dataset.days = "yes";
      b.append(
        c,
        E(
          "p",
          "",
          "Domingo de Ramos · " + easter(year).toLocaleDateString("es-ES", { day: "numeric", month: "long" }),
        ),
      );
      let e = next();
      b = card(x);
      b.append(E("small", "", "PRÓXIMA CONVOCATORIA"));
      if (e) {
        b.append(
          E("h2", "", names[e.h]),
          E("p", "", e.k + " · " + fmt(e) + " · " + (e.t || "Hora pendiente")),
          E("p", "", e.p || "Lugar pendiente"),
        );
        if (e.t) {
          let c = E("strong", "sixBig");
          c.dataset.sixTime = +new Date(e.d + "T" + e.t);
          b.append(c);
        }
        B(b, "Ver convocatoria", () => openEdit(e));
      } else b.append(E("p", "", "No hay convocatorias pendientes"));
      let q = E("div", "sixQuick");
      for (const [k, t, f] of [
        [
          "calendar",
          "Calendario",
          () => {
            go("Agenda");
            calendar = true;
            render();
          },
        ],
        ["church", "Hermandades", () => go("Hermandades")],
        ["contact", "Mi carnet", () => open("Carnet digital")],
        ["bell", "Avisos", () => open("Notificaciones")],
        ["images", "Galería", () => open("Álbum por temporadas")],
        ["feet", "Costalero", () => open("Modo costalero")],
      ]) {
        let b = B(q, "", f);
        b.append(icon(k), E("span", "", t));
      }
      x.append(q);
      b = card(x);
      b.classList.add("sixStats");
      for (const [n, t] of [
        [season().length, "Convocatorias"],
        [new Set(season().map((e) => e.h)).size, "Hermandades"],
        [season().filter((e) => e.done).length, "Realizadas"],
      ]) {
        let a = E("div");
        a.append(E("strong", "", n), E("small", "", t));
        b.append(a);
      }
      b = card(x, "Mi vida cofrade");
      for (const t of ["Modo Semana Santa", "Actividad", "Buscar en toda la app"]) B(b, t, () => open(t));
      tick();
    }
    if (page === "Ajustes") {
      let menu = v4.querySelector(".ac3menu");
      if (menu) {
        let b = card(menu, "Experiencia cofrade");
        for (const t of tools)
          B(b, t, () => {
            tool = t;
            show4();
            $("toolbody").scrollIntoView({ block: "start" });
          });
      }
    }
    if (page === "Hermandades" && typeof proSelected !== "undefined" && proSelected !== null) {
      let i = proSelected,
        a = season().filter((e) => e.h === i),
        b = card(x, "Mi trayectoria · " + names[i]),
        p = extra4["profile" + i] || {};
      b.append(
        E("p", "", "Cuadrilla: " + (p[0] || "Sin configurar")),
        E("p", "", "Capataz: " + (p[4] || "Sin configurar")),
        E("p", "", a.length + " convocatorias · " + a.filter((e) => e.done).length + " realizadas"),
      );
      let f = E("input");
      f.type = "file";
      f.accept = "image/*";
      f.onchange = async () => {
        if (!f.files[0]) return;
        try {
          let bitmap = await createImageBitmap(f.files[0]),
            canvas = E("canvas"),
            scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.round(bitmap.width * scale);
          canvas.height = Math.round(bitmap.height * scale);
          canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          bitmap.close();
          state()["cover" + i] = canvas.toDataURL("image/jpeg", 0.72);
          store4();
          draw();
        } catch {
          alert("No se pudo guardar la portada");
        }
      };
      if (state()["cover" + i]) {
        let img = E("img", "sixCover");
        img.src = state()["cover" + i];
        b.prepend(img);
      }
      b.append(E("label", "", "Fotografía de portada"), f);
    }
  };
  const oldShow = show4;
  show4 = function () {
    oldShow();
    if (!tools.includes(tool)) return;
    let z = $("toolbody");
    z.replaceChildren(E("h2", "", tool));
    const field = (label, type = "text") => {
      let l = E("label", "", label),
        i = E("input");
      i.type = type;
      l.append(i);
      z.append(l);
      return i;
    };
    if (tool === "Logros cofrades") {
      let n = season().filter((e) => e.done).length;
      for (const [v, t] of [
        [1, "Primera convocatoria"],
        [5, "Cinco convocatorias"],
        [10, "Diez convocatorias"],
        [25, "Costalero constante"],
      ])
        card(z, (n >= v ? "✓ " : "○ ") + t).append(E("p", "", Math.min(n, v) + " / " + v));
    }
    if (tool === "Mapa cofrade") {
      for (const e of season().filter((e) => e.p))
        B(z, names[e.h] + " · " + e.p, () =>
          window.open("https://maps.apple.com/?q=" + encodeURIComponent(e.p), "_blank", "noopener"),
        );
    }
    if (tool === "Marchas procesionales") {
      let n = field("Nombre de la marcha"),
        u = field("Enlace HTTPS", "url");
      B(z, "Guardar", () => {
        try {
          if (!n.value.trim() || new URL(u.value).protocol !== "https:") return;
          arr("music").push({ n: n.value, u: u.value });
          store4();
          show4();
        } catch {
          alert("Introduce un enlace válido");
        }
      });
      arr("music").forEach((a, i) => {
        let b = card(z, a.n);
        B(b, "Escuchar", () => window.open(a.u, "_blank", "noopener"));
        B(b, "Eliminar", () => {
          arr("music").splice(i, 1);
          store4();
          show4();
        });
      });
    }
    if (tool === "Gastos cofrades") {
      let n = field("Concepto"),
        v = field("Importe en euros", "number"),
        d = field("Fecha", "date");
      v.min = 0;
      v.step = ".01";
      B(z, "Guardar gasto", () => {
        if (!n.value.trim() || !d.value || !Number.isFinite(+v.value) || +v.value <= 0) return;
        arr("expenses").push({ n: n.value, v: +v.value, d: d.value });
        store4();
        show4();
      });
      let a = arr("expenses").filter((e) => e.d.startsWith(String(year)));
      card(z, "Total de temporada").append(
        E(
          "strong",
          "sixBig",
          a.reduce((s, e) => s + e.v, 0).toLocaleString("es-ES", { style: "currency", currency: "EUR" }),
        ),
      );
      for (const e of a) {
        let b = card(z, e.n);
        b.append(E("p", "", e.d + " · " + e.v.toFixed(2) + " €"));
        B(b, "Eliminar", () => {
          if (confirm("¿Eliminar gasto?")) {
            state().expenses = arr("expenses").filter((x) => x !== e);
            store4();
            show4();
          }
        });
      }
    }
    if (tool === "Álbum por temporadas") {
      let s = E("select");
      z.append(s);
      let gallery = E("div", "ac3gallery");
      z.append(gallery);
      docs4()
        .then((a) => {
          if (!z.isConnected || !s.isConnected) return;
          let photos = a.filter((d) => d.blob?.type?.startsWith("image/"));
          s.append(...[...new Set([year, ...photos.map((d) => d.year)])].sort().map((y) => new Option(y, y)));
          s.value = year;
          let urls = [];
          const refresh = () => {
            urls.forEach(URL.revokeObjectURL);
            urls = [];
            gallery.replaceChildren();
            for (const d of photos.filter((d) => String(d.year) === s.value)) {
              let img = E("img");
              img.loading = "lazy";
              img.alt = d.name;
              let u = URL.createObjectURL(d.blob);
              urls.push(u);
              img.src = u;
              gallery.append(img);
            }
            if (!gallery.children.length) gallery.append(E("p", "", "Sin fotografías"));
          };
          s.onchange = refresh;
          refresh();
        })
        .catch(() => z.append(E("p", "", "No se pudo cargar el álbum")));
    }
    if (tool === "Modo Semana Santa") {
      let start = easter(year);
      for (let i = 0; i < 8; i++) {
        let d = new Date(start);
        d.setDate(d.getDate() + i);
        let key = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()),
          b = card(z, d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }));
        let a = season().filter((e) => e.d === key);
        for (const e of a) B(b, names[e.h] + " · " + e.k + " · " + (e.t || "Pendiente"), () => openEdit(e));
        if (!a.length) b.append(E("p", "", "Sin convocatorias"));
      }
      B(z, "Preparación del costalero", () => open("Modo costalero"));
    }
    if (tool === "Resumen anual") {
      let a = season(),
        n = a.filter((e) => e.done).length,
        m = a.filter((e) => e.absent && !e.done).length;
      card(z, "Temporada " + year).append(
        E("p", "", a.length + " convocatorias · " + n + " realizadas · " + m + " ausencias"),
        E("strong", "sixBig", n + m ? Math.round((n * 100) / (n + m)) + "% asistencia" : "Sin registros"),
      );
      B(z, "Exportar informe", () => open("Exportar PDF"));
    }
    if (tool === "Tarjetas para Instagram") {
      let s = E("select");
      let a = season();
      s.append(...a.map((e, i) => new Option(names[e.h] + " · " + fmt(e), i)));
      z.append(s);
      B(z, "Crear tarjeta PNG", () => {
        let e = a[+s.value];
        if (!e) return;
        let c = E("canvas");
        c.width = 1080;
        c.height = 1920;
        let g = c.getContext("2d");
        g.fillStyle = "#17101f";
        g.fillRect(0, 0, 1080, 1920);
        g.strokeStyle = "#e5c48a";
        g.lineWidth = 5;
        g.strokeRect(65, 65, 950, 1790);
        g.textAlign = "center";
        g.fillStyle = "#e5c48a";
        g.font = "44px Georgia";
        g.fillText("AGENDA COFRADE · " + year, 540, 300, 900);
        g.font = "bold 80px Georgia";
        g.fillText(names[e.h], 540, 800, 900);
        g.font = "48px system-ui";
        g.fillText(e.k, 540, 970, 900);
        g.fillText(fmt(e) + " · " + (e.t || "Hora pendiente"), 540, 1080, 900);
        g.fillText(e.p || "", 540, 1190, 900);
        c.toBlob((blob) => {
          if (!blob) return;
          let u = URL.createObjectURL(blob),
            a = E("a");
          a.href = u;
          a.download = "convocatoria.png";
          a.click();
          setTimeout(() => URL.revokeObjectURL(u), 60000);
        }, "image/png");
      });
    }
    if (tool === "Carnet digital") {
      let b = card(z, "CARNET PERSONAL · " + year);
      b.classList.add("sixHero");
      let img = E("img");
      img.src = "./icon-180.png?v=3";
      img.alt = "Nazareno";
      b.append(img, E("h2", "", extra4.name || "Mi carnet"), E("p", "", "Costalero"));
      B(z, "Editar datos", () => open("Perfil"));
    }
  };
  document.addEventListener("visibilitychange", tick);
  setInterval(() => {
    if (!document.hidden && page === "Inicio") tick();
  }, 60000);
  draw();
})();

(() => {
  const E = (t, c, v) => {
      let x = document.createElement(t);
      if (c) x.className = c;
      if (v !== undefined) x.textContent = v;
      return x;
    },
    B = (p, t, f) => {
      let b = E("button", "", t);
      b.type = "button";
      b.onclick = f;
      p.append(b);
      return b;
    },
    open = (t) => {
      go("Ajustes");
      tool = t;
      show4();
    },
    card = (p, t) => {
      let b = E("section", "sixCard");
      b.append(E("h3", "", t));
      p.append(b);
      return b;
    },
    tools = ["Mi próxima convocatoria", "Mi balance cofrade", "Modo concentración"],
    next = () =>
      data
        .filter(
          (e) =>
            !e.done &&
            !e.absent &&
            e.d.startsWith(String(year)) &&
            +new Date(e.d + "T" + (e.t || "23:59")) >= Date.now(),
        )
        .sort((a, b) => (a.d + a.t).localeCompare(b.d + b.t))[0];
  const old = draw;
  draw = function () {
    old();
    if (page === "Inicio") {
      let b = card($("extra"), "Mi espacio personal");
      for (const t of tools) B(b, t, () => open(t));
    }
    if (page === "Ajustes") {
      let menu = v4.querySelector(".ac3menu");
      if (menu) {
        let b = card(menu, "Mi temporada personal");
        for (const t of tools)
          B(b, t, () => {
            tool = t;
            show4();
          });
      }
    }
  };
  const prev = show4;
  show4 = function () {
    prev();
    if (!tools.includes(tool)) return;
    let z = $("toolbody");
    z.replaceChildren(E("h2", "", tool));
    if (tool === "Mi balance cofrade") {
      let a = data.filter((e) => e.d.startsWith(String(year))),
        done = a.filter((e) => e.done),
        abs = a.filter((e) => e.absent && !e.done),
        expenses = (extra4.premium6?.expenses || []).filter((e) => e.d.startsWith(String(year)));
      let b = card(z, "Temporada " + year);
      for (const [n, t] of [
        [done.length, "Convocatorias realizadas"],
        [abs.length, "Ausencias"],
        [a.length - done.length - abs.length, "Pendientes"],
        [done.filter((e) => /ensayo/i.test(e.k)).length, "Ensayos realizados"],
        [
          expenses
            .reduce((s, e) => s + Number(e.v || 0), 0)
            .toLocaleString("es-ES", { style: "currency", currency: "EUR" }),
          "Gastos registrados",
        ],
      ])
        b.append(E("strong", "sixBig", n), E("p", "", t));
      B(z, "Ver trayectoria", () => open("Trayectoria"));
      B(z, "Ver gastos", () => open("Gastos cofrades"));
      return;
    }
    let e = next();
    if (!e) {
      z.append(E("p", "", "No hay próximas convocatorias"));
      return;
    }
    let b = card(z, names[e.h]);
    b.append(
      E("strong", "sixBig", e.t || "Hora pendiente"),
      E("p", "", new Date(e.d + "T12:00").toLocaleDateString("es-ES", { dateStyle: "full" })),
      E("p", "", e.k),
      E("p", "", e.p || "Lugar pendiente"),
    );
    if (e.p)
      B(b, "Abrir Mapas", () =>
        window.open("https://maps.apple.com/?q=" + encodeURIComponent(e.p), "_blank", "noopener"),
      );
    B(b, "Preparar equipamiento", () => open("Modo costalero"));
    B(b, "Ver convocatoria", () => openEdit(e));
    if (tool === "Modo concentración") {
      B(z, "Pantalla completa", async () => {
        try {
          if (b.requestFullscreen) await b.requestFullscreen();
          else alert("Pantalla completa no disponible en este dispositivo");
        } catch {
          alert("Pantalla completa no disponible");
        }
      });
      B(b, "Salir de pantalla completa", () => {
        if (document.fullscreenElement) document.exitFullscreen();
      });
    }
  };
  draw();
})();
