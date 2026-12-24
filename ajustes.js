/* Ajustes simplificados: oculta lo secundario sin borrarlo. */
(() => {
  const basicos = [
    "Perfil",
    "Notificaciones",
    "Privacidad",
    "Importar datos",
    "Documentos y galería",
    "Copia completa",
    "Convocatorias recurrentes",
    "Papelera",
    "Temas",
  ];
  const menus = [
    "Mi espacio",
    "Preferencias",
    "Archivos y datos",
    "Mantenimiento",
    "Herramientas Premium",
    "Experiencia cofrade",
    "Mi temporada personal",
  ];
  const main = document.querySelector("main");
  let todo = false;
  const ocultar = (el, si) => el.classList.toggle("aj-oculto", si && !todo);

  function limpiar() {
    const enAjustes = !!document.querySelector('#bottom [data-page="Ajustes"][aria-current="true"]');
    let boton = document.getElementById("aj-mas");
    if (!enAjustes) {
      boton?.remove();
      return;
    }
    for (const card of main.querySelectorAll(".ac3card, .premiumCard, .sixCard")) {
      const titulo = card.querySelector("h3")?.textContent.trim();
      if (!menus.includes(titulo)) continue;
      let visibles = 0;
      for (const b of card.querySelectorAll("button")) {
        const basico = basicos.includes(b.textContent.replace("›", "").trim());
        ocultar(b, !basico);
        if (basico) visibles++;
      }
      if (titulo === "Herramientas Premium") ocultar(card.querySelector("h3"), true);
      ocultar(card, !visibles);
    }
    for (const h of main.querySelectorAll(".panel > h2"))
      if (h.textContent.trim() === "Recordatorios") ocultar(h.parentElement, true);
    const version = document.getElementById("plusVersion");
    if (version) ocultar(version, true);
    if (!boton) {
      boton = document.createElement("button");
      boton.type = "button";
      boton.id = "aj-mas";
      boton.onclick = () => {
        todo = !todo;
        limpiar();
      };
      main.append(boton);
    }
    const texto = todo ? "Ver solo lo importante" : "Ver todas las opciones";
    if (boton.textContent !== texto) boton.textContent = texto;
  }

  new MutationObserver(limpiar).observe(main, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-current"],
  });
  limpiar();
})();
