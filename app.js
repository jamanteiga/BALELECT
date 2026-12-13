(() => {
  "use strict";

  const KS_OPCIONES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
  const STORAGE_KEY = "balelect_multiproject_rebt_v1";
  const TIPOS_CONTENEDOR = [
    "edificio", "servicios_comunes", "vivienda", "unidad", "planta", "estancia",
    "cuadro_electrico", "rtr_ict", "tierra_equipotencial", "spl_gestor"
  ];

  // Referencias verificadas en el cuaderno REBT (RD 842/2002, act. 03/09/2025)
  const REBT_META = {
    reglamento: "Real Decreto 842/2002, de 2 de agosto (BOE núm. 224, de 18/09/2002; última mod. 03/09/2025; Ref. BOE-A-2002-18099)",
    itc02Resolucion: "Resolución de 20 de marzo de 2025 (DGEIPYME) — coexistencia general hasta 01/10/2025 y plazos específicos en tabla",
    minBasicaW: 5750,
    minElevadaW: 9200,
    superficieElevadaM2: 160,
    poderCorteMinIgaA: 4500,
    sensibilidadAltaMa: 30,
    seguroIbtbEur: 600000,
    seguroIbteEur: 900000
  };

  let ultimaDocumentacionMd = "";
  let ultimaDocumentacionHtml = "";
  let ultimoSlugProyecto = "balelect-rebt";
  let nodoSeleccionadoId = null;

  function escapeHtml(valor) {
    return String(valor ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizarKs(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num)) return 1.0;
    const clamped = Math.min(1.0, Math.max(0.1, num));
    return Math.round(clamped * 10) / 10;
  }

  function normalizarCosPhi(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num)) return 0.95;
    return Math.min(1.0, Math.max(0.5, Math.round(num * 100) / 100));
  }

  function generarIdUnico(prefijo = "nodo") {
    const rnd = Math.random().toString(36).slice(2, 7);
    return `${prefijo}-${Date.now().toString(36)}-${rnd}`;
  }

  function slugify(texto) {
    return (texto || "proyecto")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "proyecto";
  }

  // Coeficiente de simultaneidad en viviendas según ITC-BT-10 Tabla 1
  function coeficienteSimultaneidadViviendas(n) {
    const num = Math.max(0, Math.floor(Number(n) || 0));
    if (num === 0) return 0;
    const tabla = {
      1: 1, 2: 2, 3: 3, 4: 3.8, 5: 4.6, 6: 5.4, 7: 6.2, 8: 7, 9: 7.8, 10: 8.5,
      11: 9.2, 12: 9.9, 13: 10.6, 14: 11.3, 15: 11.9, 16: 12.5, 17: 13.1, 18: 13.7,
      19: 14.3, 20: 14.8, 21: 15.3
    };
    if (tabla[num] !== undefined) return tabla[num];
    return 15.3 + (num - 21) * 0.5;
  }

  function crearNodoEstancia({ nombre = "Estancia nueva", plantilla = "estancia_general" } = {}) {
    return {
      id: generarIdUnico("est"),
      tipo: "estancia",
      nombre,
      meta: { plantilla },
      hijos: []
    };
  }

  function crearNodoInfraestructura(tipoInfra = "cuadro_electrico") {
    const mapaNombres = {
      cuadro_electrico: "Cuadro eléctrico (CGMP / Diferenciales 30 mA)",
      rtr_ict: "Armario RTR / PAU (ICT)",
      tierra_equipotencial: "Puesta a tierra y enlace equipotencial (ITC-BT-18)",
      spl_gestor: "Sistema de Protección de Línea — SPL (ITC-BT-52)"
    };
    const tipoValido = ["cuadro_electrico", "rtr_ict", "tierra_equipotencial", "spl_gestor"].includes(tipoInfra)
      ? tipoInfra
      : "cuadro_electrico";
    return {
      id: generarIdUnico("infra"),
      tipo: tipoValido,
      nombre: mapaNombres[tipoValido],
      meta: {},
      hijos: []
    };
  }

  function crearNodoReceptor({
    nombre = "Receptor",
    categoria = "enchufe_general",
    potenciaW = 250,
    cantidad = 1,
    ks = 0.5,
    cosPhi = 0.95,
    sistemaAlimentacion = "monofasico",
    fases = ["L1"],
    circuito = "C2 / Tomas generales",
    activo = true,
    spl = false
  } = {}) {
    return {
      id: generarIdUnico("rec"),
      tipo: "receptor",
      nombre,
      meta: {
        categoria,
        potenciaW: Math.max(0, Number(potenciaW) || 0),
        cantidad: Math.max(1, Math.floor(Number(cantidad) || 1)),
        ks: normalizarKs(ks),
        cosPhi: normalizarCosPhi(cosPhi),
        sistemaAlimentacion,
        fases: Array.isArray(fases) && fases.length ? fases : ["L1"],
        circuito,
        activo: Boolean(activo),
        spl: Boolean(spl),
        domotizado: categoria === "domotica_control",
        domoticaProtocolo: categoria === "domotica_control" ? "KNX" : "ninguno",
        domoticaTipo: categoria === "domotica_control" ? "actuador" : "ninguno",
        domoticaDireccion: "",
        telecomServicio: categoria === "telecomunicaciones_ict" ? "tba_rj45" : "ninguno",
        telecomToma: categoria === "telecomunicaciones_ict" ? "BAT_RJ45" : "ninguno",
        telecomCantidadTomas: categoria === "telecomunicaciones_ict" ? 1 : 0,
        usbModo: "ninguno",
        usbPotenciaW: 0,
        modoAlimentacion: sistemaAlimentacion === "trifasico" ? "400v" : "230v",
        enlaceEthernetRtr: categoria === "datos_red" || categoria === "telecomunicaciones_ict",
        metrosRtr: 0
      },
      hijos: []
    };
  }

  const PROYECTOS_INICIALES = [
    {
      id: "proj-vivienda-abegondo",
      tipo: "vivienda",
      nombre: "Vivienda Unifamiliar Abegondo (220 m²)",
      meta: {
        emplazamiento: "Abegondo (A Coruña)",
        rebtTipologia: "vivienda_unifamiliar",
        superficieM2: 220,
        numViviendas: 1,
        sistemaAlimentacion: "trifasico",
        tensionCompuestaV: 400,
        tensionSimpleV: 230,
        splActivo: true,
        limitesCarga: {
          limitePotenciaKw: 17.32,
          calibreAmperios: 25,
          criterioFase: "fase_230v",
          umbralPreventivoPct: 80
        }
      },
      hijos: [
        {
          id: "infra-tierra-viv",
          tipo: "tierra_equipotencial",
          nombre: "Puesta a tierra (ITC-BT-18)",
          meta: { electrodo: "pica_cobre_anillo", enlaceEquipotencial: true },
          hijos: [
            {
              id: "rec-tierra-base",
              tipo: "receptor",
              nombre: "Enlace equipotencial y toma de tierra general",
              meta: {
                categoria: "tierra_seguridad",
                fases: ["L1"],
                potenciaW: 0,
                cantidad: 1,
                ks: 1.0,
                cosPhi: 1.0,
                activo: true,
                circuito: "PE / ITC-BT-18"
              },
              hijos: []
            }
          ]
        },
        {
          id: "planta-baja-viv",
          tipo: "planta",
          nombre: "Planta Baja",
          meta: { cota: "0.00 m" },
          hijos: [
            {
              id: "cuadro-cgmp-viv",
              tipo: "cuadro_electrico",
              nombre: "Cuadro General (CGMP / Diferenciales 30 mA — ITC-BT-17)",
              meta: { ubicacionCuadro: "Entrada / Planta Baja", alturaM: 1.6 },
              hijos: []
            },
            {
              id: "rtr-ict-viv",
              tipo: "rtr_ict",
              nombre: "Armario RTR / PAU (FO, RTV, Switch PoE y Pasarela)",
              meta: { categoriaCable: "Cat 6", canalizacionSeparada: true },
              hijos: [
                {
                  id: "rec-pau-fibra-viv",
                  tipo: "receptor",
                  nombre: "ONT Fibra Óptica + Router operador (PAU)",
                  meta: {
                    categoria: "telecomunicaciones_ict",
                    telecomServicio: "fibra_optica_fo",
                    telecomToma: "PAU_RTR",
                    telecomCantidadTomas: 1,
                    modoAlimentacion: "230v",
                    enlaceEthernetRtr: true,
                    metrosRtr: 0,
                    fases: ["L1"],
                    potenciaW: 24,
                    cantidad: 1,
                    ks: 1.0,
                    cosPhi: 0.95,
                    activo: true,
                    circuito: "RTR / Telecomunicaciones"
                  },
                  hijos: []
                },
                {
                  id: "rec-switch-poe-viv",
                  tipo: "receptor",
                  nombre: "Switch PoE 8 puertos + Repartidor RTV",
                  meta: {
                    categoria: "telecomunicaciones_ict",
                    telecomServicio: "tba_rj45",
                    telecomToma: "PAU_RTR",
                    telecomCantidadTomas: 8,
                    modoAlimentacion: "230v",
                    enlaceEthernetRtr: true,
                    metrosRtr: 0,
                    fases: ["L1"],
                    potenciaW: 45,
                    cantidad: 1,
                    ks: 0.8,
                    cosPhi: 0.95,
                    activo: true,
                    circuito: "RTR / Switch PoE"
                  },
                  hijos: []
                },
                {
                  id: "rec-pasarela-domotica-viv",
                  tipo: "receptor",
                  nombre: "Fuente bus KNX + Pasarela IP Domótica",
                  meta: {
                    categoria: "domotica_control",
                    domotizado: true,
                    domoticaProtocolo: "KNX",
                    domoticaTipo: "pasarela_central",
                    domoticaDireccion: "1.1.0",
                    fases: ["L1"],
                    potenciaW: 20,
                    cantidad: 1,
                    ks: 1.0,
                    cosPhi: 0.95,
                    activo: true,
                    circuito: "CGMP / Bus Domótico"
                  },
                  hijos: []
                }
              ]
            },
            {
              id: "est-cocina-salon-viv",
              tipo: "estancia",
              nombre: "Cocina-salón",
              meta: { plantilla: "cocina_salon" },
              hijos: [
                {
                  id: "rec-induccion-viv",
                  tipo: "receptor",
                  nombre: "Placa de inducción",
                  meta: {
                    categoria: "toma_dedicada_fuerza",
                    sistemaAlimentacion: "monofasico",
                    fases: ["L1"],
                    potenciaW: 7400,
                    cantidad: 1,
                    ks: 0.8,
                    cosPhi: 0.98,
                    activo: true,
                    circuito: "C3 / Cocina y horno"
                  },
                  hijos: []
                },
                {
                  id: "rec-ap-wifi-salon",
                  tipo: "receptor",
                  nombre: "Punto de acceso Wi-Fi PoE — Salón",
                  meta: {
                    categoria: "datos_red",
                    modoAlimentacion: "poe",
                    enlaceEthernetRtr: true,
                    metrosRtr: 12,
                    potenciaW: 15,
                    cantidad: 1,
                    ks: 1.0,
                    cosPhi: 0.95,
                    activo: true,
                    circuito: "RTR / Red"
                  },
                  hijos: []
                }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "proj-garaje-spl-rebt",
      tipo: "estancia",
      nombre: "Garaje Trifásico con Recarga VE y SPL (ITC-BT-52)",
      meta: {
        emplazamiento: "Abegondo (A Coruña)",
        rebtTipologia: "garaje_ve",
        superficieM2: 180,
        numViviendas: 1,
        sistemaAlimentacion: "trifasico",
        tensionCompuestaV: 400,
        tensionSimpleV: 230,
        splActivo: true,
        limitesCarga: {
          limitePotenciaKw: 13.84,
          calibreAmperios: 20,
          criterioFase: "trifasica_400v",
          umbralPreventivoPct: 80
        }
      },
      hijos: [
        {
          id: "rec-ve-01",
          tipo: "receptor",
          nombre: "Cargador VE 01 (Gestionado por SPL)",
          meta: {
            categoria: "toma_dedicada_fuerza",
            sistemaAlimentacion: "trifasico",
            fases: ["L1", "L2", "L3"],
            potenciaW: 7400,
            cantidad: 1,
            ks: 0.7,
            cosPhi: 0.99,
            spl: true,
            activo: true,
            circuito: "C-VE1 / SPL"
          },
          hijos: []
        },
        {
          id: "rec-alumbrado-garaje",
          tipo: "receptor",
          nombre: "Alumbrado garaje (Emergencia / General)",
          meta: {
            categoria: "alumbrado",
            sistemaAlimentacion: "monofasico",
            fases: ["L2"],
            potenciaW: 360,
            cantidad: 4,
            ks: 0.8,
            cosPhi: 0.95,
            spl: false,
            activo: true,
            circuito: "C1 / Alumbrado"
          },
          hijos: []
        }
      ]
    }
  ];

  function calcularReceptor(nodo) {
    if (!nodo || nodo.tipo !== "receptor") {
      return { instaladaW: 0, calculadaW: 0, aparenteVa: 0 };
    }
    const meta = nodo.meta || {};
    if (meta.activo === false) {
      return { instaladaW: 0, calculadaW: 0, aparenteVa: 0 };
    }
    const pW = Math.max(0, Number(meta.potenciaW) || 0);
    const cant = Math.max(0, Number(meta.cantidad) || 0);
    const ks = normalizarKs(meta.ks);
    const cosPhi = normalizarCosPhi(meta.cosPhi);
    const instaladaW = pW * cant;
    const calculadaW = instaladaW * ks;
    const aparenteVa = cosPhi > 0 ? calculadaW / cosPhi : calculadaW;
    return { instaladaW, calculadaW, aparenteVa };
  }

  function acumularSubarbol(nodo) {
    const base = calcularReceptor(nodo);
    let instaladaW = base.instaladaW;
    let calculadaW = base.calculadaW;
    let aparenteVa = base.aparenteVa;
    let tomasEthernet = nodo?.tipo === "ethernet" ? Math.max(1, Number(nodo?.meta?.tomas) || 1) : 0;
    let metrosEthernetRtr = nodo?.tipo === "ethernet" ? Math.max(0, Number(nodo?.meta?.metrosRtr) || 0) : 0;

    const hijos = Array.isArray(nodo?.hijos) ? nodo.hijos : [];
    const hijosResumidos = hijos.map((hijo) => {
      const res = acumularSubarbol(hijo);
      instaladaW += res.instaladaW;
      calculadaW += res.calculadaW;
      aparenteVa += res.aparenteVa;
      tomasEthernet += res.tomasEthernet;
      metrosEthernetRtr += res.metrosEthernetRtr;
      return { id: hijo.id, tipo: hijo.tipo, nombre: hijo.nombre, ...res };
    });

    return { instaladaW, calculadaW, aparenteVa, tomasEthernet, metrosEthernetRtr, hijos: hijosResumidos };
  }

  function calcularRepartoFases(nodo) {
    const fasesCalc = { L1: 0, L2: 0, L3: 0 };
    const fasesAparenteVa = { L1: 0, L2: 0, L3: 0 };

    function recorrer(n) {
      if (!n) return;
      if (n.tipo === "receptor") {
        const meta = n.meta || {};
        if (meta.activo !== false) {
          const pCalc = Math.max(0, Number(meta.potenciaW) || 0) * Math.max(0, Number(meta.cantidad) || 0) * normalizarKs(meta.ks);
          const cosPhi = normalizarCosPhi(meta.cosPhi);
          const vaCalc = cosPhi > 0 ? pCalc / cosPhi : pCalc;
          if (pCalc > 0) {
            const fasesLista = Array.isArray(meta.fases) ? meta.fases.map((f) => String(f).toUpperCase()) : [];
            const esTrifasico =
              meta.sistemaAlimentacion === "trifasico" ||
              ["L1", "L2", "L3"].every((f) => fasesLista.includes(f));
            if (esTrifasico) {
              fasesCalc.L1 += pCalc / 3;
              fasesCalc.L2 += pCalc / 3;
              fasesCalc.L3 += pCalc / 3;
              fasesAparenteVa.L1 += vaCalc / 3;
              fasesAparenteVa.L2 += vaCalc / 3;
              fasesAparenteVa.L3 += vaCalc / 3;
            } else {
              const dest = ["L1", "L2", "L3"].includes(fasesLista[0]) ? fasesLista[0] : "L1";
              fasesCalc[dest] += pCalc;
              fasesAparenteVa[dest] += vaCalc;
            }
          }
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach(recorrer);
    }

    recorrer(nodo);
    const valores = [fasesCalc.L1, fasesCalc.L2, fasesCalc.L3];
    const desequilibrioW = Math.max(...valores) - Math.min(...valores);
    return { fasesCalc, fasesAparenteVa, desequilibrioW };
  }

  function obtenerLimitesActivos(proy) {
    const lim = proy?.meta?.limitesCarga || {};
    const limitePotenciaKw = Number(lim.limitePotenciaKw) > 0 ? Number(lim.limitePotenciaKw) : null;
    const calibreAmperios = Number(lim.calibreAmperios) > 0 ? Number(lim.calibreAmperios) : null;
    const criterioFase = lim.criterioFase === "trifasica_400v" ? "trifasica_400v" : "fase_230v";
    const umbralPreventivoPct = Math.min(99, Math.max(50, Number(lim.umbralPreventivoPct) || 80));

    let limiteCalculadoKw = limitePotenciaKw;
    if (calibreAmperios) {
      const kwPorCalibre = criterioFase === "trifasica_400v"
        ? (Math.sqrt(3) * 400 * calibreAmperios) / 1000
        : (230 * calibreAmperios) / 1000;
      limiteCalculadoKw = limiteCalculadoKw !== null ? Math.min(limiteCalculadoKw, kwPorCalibre) : kwPorCalibre;
    }

    return {
      limitePotenciaKw,
      calibreAmperios,
      criterioFase,
      umbralPreventivoPct,
      limiteCalculadoKw
    };
  }

  function evaluarCargaSpl(nodo, limiteTotalW) {
    let potenciaSinSplW = 0;
    let splCalculadaW = 0;
    let splNominalW = 0;
    let cantidadEquiposSpl = 0;

    function recorrer(n) {
      if (!n) return;
      if (n.tipo === "receptor") {
        const meta = n.meta || {};
        if (meta.activo === false) return;
        const pNominal = Math.max(0, Number(meta.potenciaW) || 0) * Math.max(0, Number(meta.cantidad) || 0);
        const pCalc = pNominal * normalizarKs(meta.ks);
        if (meta.spl) {
          cantidadEquiposSpl += 1;
          splNominalW += pNominal;
          splCalculadaW += pCalc;
        } else {
          potenciaSinSplW += pCalc;
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach(recorrer);
    }

    recorrer(nodo);

    const tieneLimite = typeof limiteTotalW === "number" && Number.isFinite(limiteTotalW) && limiteTotalW > 0;
    const potenciaDisponibleParaSplW = tieneLimite ? Math.max(0, limiteTotalW - potenciaSinSplW) : null;
    const superaDisponible =
      potenciaDisponibleParaSplW !== null &&
      (splCalculadaW > potenciaDisponibleParaSplW || splNominalW > potenciaDisponibleParaSplW);
    const excesoCalculadoW =
      potenciaDisponibleParaSplW !== null && splCalculadaW > potenciaDisponibleParaSplW
        ? splCalculadaW - potenciaDisponibleParaSplW
        : 0;

    return {
      cantidadEquiposSpl,
      potenciaSinSplW,
      splNominalW,
      splCalculadaW,
      potenciaDisponibleParaSplW,
      superaDisponible,
      excesoCalculadoW
    };
  }

  function evaluarCumplimientoRebt(proy, totales, limActivos) {
    const meta = proy?.meta || {};
    const tipologia = meta.rebtTipologia || "vivienda_unifamiliar";
    const superficieM2 = Math.max(0, Number(meta.superficieM2) || 0);
    const numViviendas = Math.max(0, Math.floor(Number(meta.numViviendas) || 0));
    const potCalcKw = totales.calculadaW / 1000;
    const potInstKw = totales.instaladaW / 1000;
    const avisos = [];

    if (tipologia === "vivienda_unifamiliar") {
      const elevadaPorSup = superficieM2 > REBT_META.superficieElevadaM2;
      const elevadaPorPot = potCalcKw >= REBT_META.minElevadaW / 1000;
      const grado = elevadaPorSup || elevadaPorPot ? "Electrificación elevada (mín. 9,20 kW · ITC-BT-10)" : "Electrificación básica (mín. 5,75 kW · ITC-BT-10)";
      const minRequeridoKw = elevadaPorSup || elevadaPorPot ? 9.2 : 5.75;
      avisos.push({
        nivel: potCalcKw < minRequeridoKw ? "warn" : "ok",
        texto: `ITC-BT-10 Vivienda: ${grado}. Potencia calculada actual: ${potCalcKw.toFixed(2)} kW${potCalcKw > 50 ? " · Requiere PROYECTO (ITC-BT-04 f: > 50 kW)" : " · Trámite habitual con MTD si ≤ 50 kW (ITC-BT-04)"}.`
      });
    } else if (tipologia === "edificio_viviendas") {
      const nViv = numViviendas > 0 ? numViviendas : 1;
      const fs = coeficienteSimultaneidadViviendas(nViv);
      const refKw = (potCalcKw * fs) / Math.max(1, nViv);
      avisos.push({
        nivel: refKw > 100 ? "warn" : "ok",
        texto: `ITC-BT-10 / ITC-BT-04 e: ${nViv} vivienda(s), coeficiente simultaneidad orientativo = ${fs.toFixed(1)}. Potencia calculada nodos: ${potCalcKw.toFixed(2)} kW${refKw > 100 ? " · > 100 kW por CGP: requiere PROYECTO e INSPECCIÓN PERIÓDICA cada 10 años (ITC-BT-05 4.2)" : ""}.`
      });
    } else if (tipologia === "industria") {
      const reqProyecto = potInstKw > 20;
      const reqInsp = potInstKw > 100;
      avisos.push({
        nivel: reqInsp ? "warn" : "ok",
        texto: `ITC-BT-04 a / ITC-BT-05 a: Potencia instalada ${potInstKw.toFixed(2)} kW · ${reqProyecto ? "Requiere PROYECTO (> 20 kW)" : "MTD (≤ 20 kW)"} · ${reqInsp ? "Requiere INSPECCIÓN INICIAL y PERIÓDICA cada 5 años (> 100 kW)" : "Inspección inicial OC si > 100 kW"}.`
      });
    } else if (tipologia === "publica_concurrencia") {
      avisos.push({
        nivel: "warn",
        texto: `ITC-BT-04 i / ITC-BT-05 b: Local de pública concurrencia — requiere PROYECTO sin límite de potencia, INSPECCIÓN INICIAL por Organismo de Control e INSPECCIÓN PERIÓDICA cada 5 años.`
      });
    } else if (tipologia === "garaje_ve") {
      avisos.push({
        nivel: "warn",
        texto: `ITC-BT-04 g,h,n,z / ITC-BT-52: Verifica si requiere PROYECTO (recarga VE > 50 kW, exterior > 10 kW, modo 4 sin límite, garaje ventilación forzada o > 5 plazas ventilación natural) e INSPECCIÓN INICIAL + periódica cada 5 años (ITC-BT-05).`
      });
    } else {
      avisos.push({
        nivel: "ok",
        texto: `ITC-BT-10 / ITC-BT-04: Potencia calculada ${potCalcKw.toFixed(2)} kW (instalada ${potInstKw.toFixed(2)} kW). Revisa límites por grupo y normas UNE vigentes (Resolución 20/03/2025, ITC-BT-02).`
      });
    }

    if (limActivos.calibreAmperios && limActivos.calibreAmperios > 0) {
      avisos.push({
        nivel: "ok",
        texto: `ITC-BT-17: IGA configurado a ${limActivos.calibreAmperios} A · Poder de corte mínimo reglamentario ≥ ${REBT_META.poderCorteMinIgaA} A · Protección diferencial de alta sensibilidad ≤ ${REBT_META.sensibilidadAltaMa} mA.`
      });
    }

    return avisos;
  }

  function resumirPorCircuitos(nodo, tensionSimpleV = 230) {
    const mapa = new Map();
    function recorrer(n) {
      if (!n) return;
      if (n.tipo === "receptor") {
        const meta = n.meta || {};
        if (meta.activo !== false) {
          const circ = (meta.circuito || "Sin asignar").trim();
          const rec = calcularReceptor(n);
          const fasesTexto = Array.isArray(meta.fases) && meta.fases.length ? meta.fases.join("/") : "L1";
          if (!mapa.has(circ)) {
            mapa.set(circ, {
              circuito: circ,
              receptores: 0,
              instaladaW: 0,
              calculadaW: 0,
              aparenteVa: 0,
              fasesSet: new Set(),
              tieneSpl: false
            });
          }
          const item = mapa.get(circ);
          item.receptores += Math.max(1, Number(meta.cantidad) || 1);
          item.instaladaW += rec.instaladaW;
          item.calculadaW += rec.calculadaW;
          item.aparenteVa += rec.aparenteVa;
          item.fasesSet.add(fasesTexto);
          if (meta.spl) item.tieneSpl = true;
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach(recorrer);
    }
    recorrer(nodo);

    return Array.from(mapa.values()).map((c) => {
      const fasesStr = Array.from(c.fasesSet).join(", ");
      const esTri = fasesStr.includes("L1/L2/L3");
      const intRefA = esTri
        ? c.aparenteVa / (Math.sqrt(3) * 400)
        : c.aparenteVa / (tensionSimpleV || 230);
      return {
        circuito: c.circuito,
        fases: fasesStr,
        receptores: c.receptores,
        instaladaW: Math.round(c.instaladaW),
        calculadaW: Math.round(c.calculadaW),
        aparenteVa: Math.round(c.aparenteVa),
        intRefA: intRefA.toFixed(2),
        tieneSpl: c.tieneSpl
      };
    });
  }

  function resumirDomotica(nodo) {
    const items = [];
    const protocolos = new Set();
    let potenciaDomoticaW = 0;

    function recorrer(n, ruta = []) {
      if (!n) return;
      const rutaAct = n.nombre ? [...ruta, n.nombre] : ruta;
      if (n.tipo === "receptor") {
        const m = n.meta || {};
        if (m.activo !== false && (m.domotizado || m.categoria === "domotica_control")) {
          const pCalc = Math.round((Number(m.potenciaW) || 0) * (Number(m.cantidad) || 1) * normalizarKs(m.ks));
          potenciaDomoticaW += pCalc;
          const proto = m.domoticaProtocolo && m.domoticaProtocolo !== "ninguno" ? m.domoticaProtocolo : "Autónomo / Relé";
          protocolos.add(proto);
          items.push({
            nombre: n.nombre || n.id,
            ubicacion: rutaAct.slice(0, -1).join(" > ") || "Raíz",
            protocolo: proto,
            tipoMando: m.domoticaTipo && m.domoticaTipo !== "ninguno" ? m.domoticaTipo : "actuador",
            direccion: m.domoticaDireccion || "-",
            potenciaCalcText: `${pCalc} W`,
            circuito: m.circuito || "-"
          });
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach((h) => recorrer(h, rutaAct));
    }

    recorrer(nodo);
    return {
      items,
      totalDispositivos: items.length,
      protocolos: Array.from(protocolos),
      potenciaDomoticaW
    };
  }

  function resumirTelecomunicaciones(nodo) {
    const items = [];
    let totalTomasRj45 = 0;
    let totalTomasRtv = 0;
    let totalTomasFo = 0;
    let metrosCableRtr = 0;
    let equiposActivosPoE = 0;

    function recorrer(n, ruta = []) {
      if (!n) return;
      const rutaAct = n.nombre ? [...ruta, n.nombre] : ruta;
      if (n.tipo === "ethernet") {
        const m = n.meta || {};
        const tomas = Math.max(1, Number(m.tomas) || 1);
        const metros = Math.max(0, Number(m.metrosRtr) || 0);
        totalTomasRj45 += tomas;
        metrosCableRtr += metros;
        items.push({
          nombre: n.nombre || n.id,
          ubicacion: rutaAct.slice(0, -1).join(" > ") || "Raíz",
          servicio: "TBA / Red datos (RJ45)",
          toma: `${m.categoriaCable || "Cat 6"} (BAT RJ45)`,
          bocas: String(tomas),
          metrosRtr: `${metros} m`,
          alimentacion: "Pasivo"
        });
      } else if (n.tipo === "receptor") {
        const m = n.meta || {};
        const esTelecom =
          m.activo !== false &&
          (m.categoria === "telecomunicaciones_ict" ||
            m.categoria === "datos_red" ||
            (m.telecomServicio && m.telecomServicio !== "ninguno") ||
            m.enlaceEthernetRtr);
        if (esTelecom) {
          const tomas = Math.max(0, Number(m.telecomCantidadTomas) || 0);
          const metros = Math.max(0, Number(m.metrosRtr) || 0);
          metrosCableRtr += metros;
          if (m.telecomServicio === "rtv_coaxial" || m.telecomToma === "BAT_RTV") {
            totalTomasRtv += Math.max(1, tomas);
          } else if (m.telecomServicio === "fibra_optica_fo" || m.telecomToma === "BAT_FO") {
            totalTomasFo += Math.max(1, tomas);
          } else if (tomas > 0 || m.categoria === "datos_red" || m.telecomServicio === "tba_rj45") {
            totalTomasRj45 += Math.max(1, tomas);
          }
          if (m.modoAlimentacion === "poe") equiposActivosPoE += Math.max(1, Number(m.cantidad) || 1);
          items.push({
            nombre: n.nombre || n.id,
            ubicacion: rutaAct.slice(0, -1).join(" > ") || "Raíz",
            servicio: m.telecomServicio && m.telecomServicio !== "ninguno" ? m.telecomServicio : "Red / Datos",
            toma: m.telecomToma && m.telecomToma !== "ninguno" ? m.telecomToma : "RJ45 / Equipo",
            bocas: String(tomas || 1),
            metrosRtr: `${metros} m`,
            alimentacion: m.modoAlimentacion || "230v"
          });
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach((h) => recorrer(h, rutaAct));
    }

    recorrer(nodo);
    return {
      items,
      totalTomasRj45,
      totalTomasRtv,
      totalTomasFo,
      metrosCableRtr,
      equiposActivosPoE
    };
  }

  function listarElementosParaTabla(nodo, filtroCategoria = "todos") {
    const filas = [];
    function recorrer(n, ruta = []) {
      if (!n) return;
      const rutaAct = n.nombre ? [...ruta, n.nombre] : ruta;
      if (n.tipo === "receptor") {
        const m = n.meta || {};
        const cat = m.categoria || "enchufe_general";
        if (filtroCategoria === "todos" || filtroCategoria === cat) {
          const rec = calcularReceptor(n);
          const fases = Array.isArray(m.fases) && m.fases.length ? m.fases.join("/") : "L1";
          filas.push({
            id: n.id,
            nombre: n.nombre || n.id,
            categoria: cat,
            ubicacion: rutaAct.slice(0, -1).join(" > ") || "Raíz",
            circuito: m.circuito || "-",
            fases,
            cantidad: Number(m.cantidad) || 1,
            ks: normalizarKs(m.ks).toFixed(1),
            cosPhi: normalizarCosPhi(m.cosPhi).toFixed(2),
            instaladaW: Math.round(rec.instaladaW),
            calculadaW: Math.round(rec.calculadaW),
            aparenteVa: Math.round(rec.aparenteVa),
            estado: m.activo === false ? "Inactivo" : (m.spl ? "Activo (SPL)" : "Activo")
          });
        }
      }
      if (Array.isArray(n.hijos)) n.hijos.forEach((h) => recorrer(h, rutaAct));
    }
    recorrer(nodo);
    return filas;
  }

  function insertarHijoPorId(raiz, parentId, nuevoHijo) {
    if (!raiz) return raiz;
    if (raiz.id === parentId) {
      return { ...raiz, hijos: [...(raiz.hijos || []), nuevoHijo] };
    }
    return {
      ...raiz,
      hijos: (raiz.hijos || []).map((h) => insertarHijoPorId(h, parentId, nuevoHijo))
    };
  }

  function eliminarNodoPorId(raiz, targetId) {
    if (!raiz) return raiz;
    const hijosFiltrados = (raiz.hijos || [])
      .filter((h) => h.id !== targetId)
      .map((h) => eliminarNodoPorId(h, targetId));
    return { ...raiz, hijos: hijosFiltrados };
  }

  function actualizarNodoPorId(raiz, targetId, cambios) {
    if (!raiz) return raiz;
    if (raiz.id === targetId) {
      return {
        ...raiz,
        ...(cambios.nombre !== undefined ? { nombre: cambios.nombre } : {}),
        meta: { ...(raiz.meta || {}), ...(cambios.meta || {}) }
      };
    }
    return {
      ...raiz,
      hijos: (raiz.hijos || []).map((h) => actualizarNodoPorId(h, targetId, cambios))
    };
  }

  function clonarSubarbolConNuevosIds(nodo) {
    const nuevoId = generarIdUnico(nodo.tipo || "nodo");
    return {
      ...nodo,
      id: nuevoId,
      meta: { ...(nodo.meta || {}) },
      hijos: (nodo.hijos || []).map((h) => clonarSubarbolConNuevosIds(h))
    };
  }

  function clonarNodoEnRaiz(raiz, nodoId, nombreManual = "") {
    function buscarYClonar(n) {
      if (!n) return null;
      if (n.id === nodoId) {
        const clon = clonarSubarbolConNuevosIds(n);
        clon.nombre = nombreManual && nombreManual.trim()
          ? nombreManual.trim()
          : `${n.nombre || "Elemento"} (Copia)`;
        return clon;
      }
      for (const h of n.hijos || []) {
        const res = buscarYClonar(h);
        if (res) return res;
      }
      return null;
    }
    const clonado = buscarYClonar(raiz);
    if (!clonado) return raiz;
    return { ...raiz, hijos: [...(raiz.hijos || []), clonado] };
  }

  function generarDocumentacionCompleta(proy) {
    const totales = acumularSubarbol(proy);
    const reparto = calcularRepartoFases(proy);
    const lim = obtenerLimitesActivos(proy);
    const spl = evaluarCargaSpl(proy, lim.limiteCalculadoKw ? lim.limiteCalculadoKw * 1000 : null);
    const circuitos = resumirPorCircuitos(proy, Number(proy.meta?.tensionSimpleV) || 230);
    const dom = resumirDomotica(proy);
    const tel = resumirTelecomunicaciones(proy);
    const avisosRebt = evaluarCumplimientoRebt(proy, totales, lim);

    const md = [
      `# MEMORIA TÉCNICA ORIENTATIVA — ${proy.nombre}`,
      `- **Emplazamiento:** ${proy.meta?.emplazamiento || "No especificado"}`,
      `- **Marco normativo:** ${REBT_META.reglamento}`,
      `- **Normas UNE (ITC-BT-02):** ${REBT_META.itc02Resolucion}`,
      `- **Potencia instalada:** ${(totales.instaladaW / 1000).toFixed(2)} kW (${Math.round(totales.instaladaW)} W)`,
      `- **Potencia calculada (Ks):** ${(totales.calculadaW / 1000).toFixed(2)} kW (${Math.round(totales.calculadaW)} W)`,
      `- **Potencia aparente (cos φ):** ${(totales.aparenteVa / 1000).toFixed(2)} kVA`,
      `- **Reparto por fases (W calc.):** L1=${Math.round(reparto.fasesCalc.L1)} W | L2=${Math.round(reparto.fasesCalc.L2)} W | L3=${Math.round(reparto.fasesCalc.L3)} W (Desequilibrio: ${Math.round(reparto.desequilibrioW)} W)`,
      `- **SPL (ITC-BT-52):** ${spl.cantidadEquiposSpl} equipo(s) · Nominal ${Math.round(spl.splNominalW)} W · Calculada ${Math.round(spl.splCalculadaW)} W`,
      `- **Domótica:** ${dom.totalDispositivos} dispositivo(s) · Protocolos: ${dom.protocolos.join(", ") || "Ninguno"}`,
      `- **Telecomunicaciones / ICT:** RJ45=${tel.totalTomasRj45}, RTV=${tel.totalTomasRtv}, FO=${tel.totalTomasFo}, PoE=${tel.equiposActivosPoE}, RTR=${tel.metrosCableRtr} m`,
      ``,
      `## Comprobaciones REBT`,
      ...avisosRebt.map((a) => `- [${a.nivel.toUpperCase()}] ${a.texto}`),
      ``,
      `## Circuitos`,
      ...circuitos.map((c) => `- **${c.circuito}** (${c.fases}): ${c.receptores} ud. · Inst. ${c.instaladaW} W · Calc. ${c.calculadaW} W · Ref. ${c.intRefA} A${c.tieneSpl ? " · SPL" : ""}`)
    ].join("\n");

    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(proy.nombre)} — REBT</title><style>body{font-family:system-ui,sans-serif;max-width:920px;margin:2rem auto;padding:0 1rem;color:#111;}pre{white-space:pre-wrap;background:#f4f4f5;padding:1rem;border-radius:8px;}</style></head><body><pre>${escapeHtml(md)}</pre></body></html>`;

    return { md, html };
  }

  function descargarTexto(contenido, nombreArchivo, tipoMime = "text/plain;charset=utf-8") {
    const blob = new Blob([contenido], { type: tipoMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function cargarEstadoInicial() {
    let proyectos = PROYECTOS_INICIALES.map((p) => JSON.parse(JSON.stringify(p)));
    let activoId = proyectos[0].id;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.proyectos) && parsed.proyectos.length > 0) {
          proyectos = parsed.proyectos;
          activoId = parsed.activoId || proyectos[0].id;
        }
      }
    } catch (_) {}
    return {
      proyectos,
      activoId,
      colapsados: new Set(),
      filtro: "todos"
    };
  }

  const estadoApp = cargarEstadoInicial();

  function obtenerProyectoActivo() {
    return estadoApp.proyectos.find((p) => p.id === estadoApp.activoId) || estadoApp.proyectos[0];
  }

  function actualizarProyectoActivo(transformFn) {
    estadoApp.proyectos = estadoApp.proyectos.map((p) => {
      if (p.id !== obtenerProyectoActivo().id) return p;
      const actualizado = transformFn(p);
      return actualizado || p;
    });
  }

  function guardarEnStorage() {
    const elEstado = document.getElementById("estado-persistencia");
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ proyectos: estadoApp.proyectos, activoId: estadoApp.activoId })
      );
      if (elEstado) elEstado.textContent = "Guardado en localStorage";
    } catch (_) {
      if (elEstado) elEstado.textContent = "Sin almacenamiento local";
    }
  }

  function poblarSelectKs() {
    const sel = document.getElementById("edit-ks");
    if (!sel || sel.options.length > 0) return;
    KS_OPCIONES.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = String(v);
      opt.textContent = v.toFixed(1);
      sel.appendChild(opt);
    });
  }

  function abrirEditorNodo(nodo) {
    poblarSelectKs();
    nodoSeleccionadoId = nodo.id;
    const vacio = document.getElementById("editor-vacio");
    const form = document.getElementById("form-editar-nodo");
    vacio.hidden = true;
    form.hidden = false;

    const m = nodo.meta || {};
    document.getElementById("edit-nodo-id").value = nodo.id;
    document.getElementById("edit-nombre").value = nodo.nombre || "";
    document.getElementById("edit-campos-receptor").style.display = nodo.tipo === "receptor" ? "" : "none";
    document.getElementById("edit-categoria").value = m.categoria || "enchufe_general";
    document.getElementById("edit-potencia-w").value = m.potenciaW ?? 0;
    document.getElementById("edit-cantidad").value = m.cantidad ?? 1;
    document.getElementById("edit-ks").value = String(normalizarKs(m.ks));
    document.getElementById("edit-cosphi").value = String(normalizarCosPhi(m.cosPhi));
    const fases = Array.isArray(m.fases) && m.fases.length ? m.fases.join("/") : "L1";
    document.getElementById("edit-sistema-fase").value = fases;
    document.getElementById("edit-circuito").value = m.circuito || "";
    document.getElementById("edit-activo").checked = m.activo !== false;
    document.getElementById("edit-spl").checked = Boolean(m.spl);
    document.getElementById("edit-domotizado").checked = Boolean(m.domotizado);
    document.getElementById("edit-domotica-protocolo").value = m.domoticaProtocolo || "ninguno";
    document.getElementById("edit-domotica-tipo").value = m.domoticaTipo || "ninguno";
    document.getElementById("edit-domotica-direccion").value = m.domoticaDireccion || "";
    document.getElementById("edit-telecom-servicio").value = m.telecomServicio || "ninguno";
    document.getElementById("edit-telecom-toma").value = m.telecomToma || "ninguno";
    document.getElementById("edit-telecom-cantidad-tomas").value = m.telecomCantidadTomas ?? 0;
    document.getElementById("edit-usb-modo").value = m.usbModo || "ninguno";
    document.getElementById("edit-usb-potencia-w").value = m.usbPotenciaW ?? 0;
    document.getElementById("edit-modo-alimentacion").value = m.modoAlimentacion || "230v";
    document.getElementById("edit-enlace-ethernet-rtr").checked = Boolean(m.enlaceEthernetRtr);
    document.getElementById("edit-metros-rtr").value = m.metrosRtr ?? 0;
  }

  function crearNodoElement(nodo, handlers, colapsados, filtroCategoria) {
    const wrap = document.createElement("div");
    wrap.className = "arbol-nodo";

    const cab = document.createElement("div");
    cab.className = "nodo-cabecera";

    const info = document.createElement("div");
    const acc = acumularSubarbol(nodo);
    const detallePot = nodo.tipo === "receptor"
      ? ` · Inst: ${Math.round(acc.instaladaW)} W · Calc: ${Math.round(acc.calculadaW)} W`
      : ` · Subárbol calc: ${(acc.calculadaW / 1000).toFixed(2)} kW`;
    info.innerHTML = `<strong>${escapeHtml(nodo.nombre || nodo.id)}</strong> <span class="sub">[${escapeHtml(nodo.tipo)}]${escapeHtml(detallePot)}</span>`;

    const acciones = document.createElement("div");
    acciones.className = "nodo-acciones";

    const tieneHijos = Array.isArray(nodo.hijos) && nodo.hijos.length > 0;
    if (tieneHijos) {
      const btnCol = document.createElement("button");
      btnCol.type = "button";
      btnCol.className = "node-btn";
      btnCol.textContent = colapsados.has(nodo.id) ? "+" : "−";
      btnCol.addEventListener("click", () => {
        if (colapsados.has(nodo.id)) colapsados.delete(nodo.id);
        else colapsados.add(nodo.id);
        refrescarApp();
      });
      acciones.appendChild(btnCol);
    }

    if (TIPOS_CONTENEDOR.includes(nodo.tipo)) {
      const btnEst = document.createElement("button");
      btnEst.type = "button";
      btnEst.className = "node-btn";
      btnEst.textContent = "+ Estancia";
      btnEst.addEventListener("click", () => handlers.onAgregarEstancia(nodo.id));
      acciones.appendChild(btnEst);

      const btnInf = document.createElement("button");
      btnInf.type = "button";
      btnInf.className = "node-btn";
      btnInf.textContent = "+ Infra";
      btnInf.addEventListener("click", () => handlers.onAgregarInfra(nodo.id));
      acciones.appendChild(btnInf);

      const btnRec = document.createElement("button");
      btnRec.type = "button";
      btnRec.className = "node-btn";
      btnRec.textContent = "+ Receptor";
      btnRec.addEventListener("click", () => handlers.onAgregarReceptor(nodo.id));
      acciones.appendChild(btnRec);
    }

    if (nodo.id !== obtenerProyectoActivo().id) {
      const btnClon = document.createElement("button");
      btnClon.type = "button";
      btnClon.className = "node-btn btn-clone";
      btnClon.textContent = "Clonar";
      btnClon.addEventListener("click", () => handlers.onClonarNodo(nodo.id, nodo.nombre));
      acciones.appendChild(btnClon);
    }

    const btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "node-btn";
    btnEdit.textContent = "Editar";
    btnEdit.addEventListener("click", () => handlers.onEditarNodo(nodo));
    acciones.appendChild(btnEdit);

    if (nodo.id !== obtenerProyectoActivo().id) {
      const btnDel = document.createElement("button");
      btnDel.type = "button";
      btnDel.className = "node-btn btn-danger";
      btnDel.textContent = "Borrar";
      btnDel.addEventListener("click", () => handlers.onEliminarNodo(nodo.id, nodo.nombre));
      acciones.appendChild(btnDel);
    }

    cab.append(info, acciones);
    wrap.appendChild(cab);

    if (tieneHijos && !colapsados.has(nodo.id)) {
      nodo.hijos.forEach((h) => {
        wrap.appendChild(crearNodoElement(h, handlers, colapsados, filtroCategoria));
      });
    }
    return wrap;
  }

  function renderizarArbolHtml(contenedor, raiz, handlers, colapsados, filtroCategoria) {
    contenedor.replaceChildren();
    contenedor.appendChild(crearNodoElement(raiz, handlers, colapsados, filtroCategoria));
  }

  function renderizarTablaCircuitos(tbody, filas) {
    tbody.replaceChildren();
    filas.forEach((c) => {
      const tr = document.createElement("tr");
      [
        c.circuito,
        c.fases,
        String(c.receptores),
        `${c.instaladaW} W`,
        `${c.calculadaW} W`,
        `${c.aparenteVa} VA`,
        `${c.intRefA} A`,
        c.tieneSpl ? "Sí (SPL)" : "No"
      ].forEach((txt) => {
        const td = document.createElement("td");
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function renderizarTablaCargas(tbody, filas) {
    tbody.replaceChildren();
    filas.forEach((f) => {
      const tr = document.createElement("tr");
      [
        f.nombre,
        f.categoria,
        f.ubicacion,
        f.circuito,
        f.fases,
        String(f.cantidad),
        f.ks,
        f.cosPhi,
        `${f.instaladaW} W`,
        `${f.calculadaW} W`,
        `${f.aparenteVa} VA`,
        f.estado
      ].forEach((txt) => {
        const td = document.createElement("td");
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function sincronizarSelectorProyectos() {
    const sel = document.getElementById("select-proyecto");
    if (!sel) return;
    sel.replaceChildren();
    estadoApp.proyectos.forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.nombre;
      opt.selected = p.id === obtenerProyectoActivo().id;
      sel.appendChild(opt);
    });
  }

  function guardarLimitesEnProyecto() {
    const tipologia = document.getElementById("cfg-rebt-tipologia").value;
    const superficieM2 = Math.max(0, Number(document.getElementById("cfg-superficie-m2").value) || 0);
    const numViviendas = Math.max(0, Math.floor(Number(document.getElementById("cfg-num-viviendas").value) || 0));
    const limRaw = document.getElementById("cfg-limite-kw").value;
    const calRaw = document.getElementById("cfg-calibre-a").value;
    const criterioFase = document.getElementById("cfg-criterio-fase").value;
    const umbralPreventivoPct = Math.min(99, Math.max(50, Number(document.getElementById("cfg-umbral-pct").value) || 80));

    actualizarProyectoActivo((p) => ({
      ...p,
      meta: {
        ...(p.meta || {}),
        rebtTipologia: tipologia,
        superficieM2,
        numViviendas,
        limitesCarga: {
          limitePotenciaKw: limRaw !== "" && Number(limRaw) > 0 ? Number(limRaw) : null,
          calibreAmperios: calRaw !== "" && Number(calRaw) > 0 ? Number(calRaw) : null,
          criterioFase,
          umbralPreventivoPct
        }
      }
    }));
    refrescarApp();
  }

  function vincularEventosGlobales() {
    document.getElementById("select-proyecto").addEventListener("change", (e) => {
      estadoApp.activoId = e.target.value;
      nodoSeleccionadoId = null;
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      refrescarApp();
    });

    document.getElementById("btn-nuevo-proyecto").addEventListener("click", () => {
      const nombre = prompt("Nombre del nuevo proyecto REBT:", "Proyecto instalación BT");
      if (!nombre || !nombre.trim()) return;
      const nuevo = {
        id: generarIdUnico("proj"),
        tipo: "vivienda",
        nombre: nombre.trim(),
        meta: {
          emplazamiento: "",
          rebtTipologia: "vivienda_unifamiliar",
          superficieM2: 120,
          numViviendas: 1,
          sistemaAlimentacion: "monofasico",
          tensionCompuestaV: 400,
          tensionSimpleV: 230,
          limitesCarga: { limitePotenciaKw: null, calibreAmperios: null, criterioFase: "fase_230v", umbralPreventivoPct: 80 }
        },
        hijos: [crearNodoEstancia({ nombre: "Estancia principal", plantilla: "estancia_general" })]
      };
      estadoApp.proyectos.push(nuevo);
      estadoApp.activoId = nuevo.id;
      refrescarApp();
    });

    document.getElementById("btn-duplicar-proyecto").addEventListener("click", () => {
      const actual = obtenerProyectoActivo();
      const copia = JSON.parse(JSON.stringify(actual));
      copia.id = generarIdUnico("proj");
      copia.nombre = `${actual.nombre} (Copia)`;
      estadoApp.proyectos.push(copia);
      estadoApp.activoId = copia.id;
      refrescarApp();
    });

    document.getElementById("btn-renombrar-proyecto").addEventListener("click", () => {
      const actual = obtenerProyectoActivo();
      const nuevoNombre = prompt("Nuevo nombre del proyecto:", actual.nombre);
      if (!nuevoNombre || !nuevoNombre.trim()) return;
      actualizarProyectoActivo((p) => ({ ...p, nombre: nuevoNombre.trim() }));
      refrescarApp();
    });

    document.getElementById("btn-eliminar-proyecto").addEventListener("click", () => {
      if (estadoApp.proyectos.length <= 1) {
        alert("Debe existir al menos un proyecto.");
        return;
      }
      const actual = obtenerProyectoActivo();
      if (!confirm(`¿Eliminar el proyecto "${actual.nombre}"?`)) return;
      estadoApp.proyectos = estadoApp.proyectos.filter((p) => p.id !== actual.id);
      estadoApp.activoId = estadoApp.proyectos[0].id;
      refrescarApp();
    });

    document.getElementById("btn-generar-documentacion").addEventListener("click", () => {
      const proy = obtenerProyectoActivo();
      const doc = generarDocumentacionCompleta(proy);
      ultimaDocumentacionMd = doc.md;
      ultimaDocumentacionHtml = doc.html;
      ultimoSlugProyecto = slugify(proy.nombre);
      document.getElementById("doc-modal-titulo").textContent = `Documentación REBT — ${proy.nombre}`;
      document.getElementById("doc-modal-contenido").textContent = doc.md;
      document.getElementById("doc-modal").hidden = false;
    });

    document.getElementById("btn-cerrar-doc").addEventListener("click", () => {
      document.getElementById("doc-modal").hidden = true;
    });
    document.getElementById("btn-descargar-doc-md").addEventListener("click", () => {
      descargarTexto(ultimaDocumentacionMd, `${ultimoSlugProyecto}-rebt.md`, "text/markdown;charset=utf-8");
    });
    document.getElementById("btn-descargar-doc-html").addEventListener("click", () => {
      descargarTexto(ultimaDocumentacionHtml, `${ultimoSlugProyecto}-rebt.html`, "text/html;charset=utf-8");
    });
    document.getElementById("btn-imprimir-doc").addEventListener("click", () => {
      window.print();
    });

    document.getElementById("btn-exportar-json").addEventListener("click", () => {
      const proy = obtenerProyectoActivo();
      descargarTexto(JSON.stringify(proy, null, 2), `${slugify(proy.nombre)}.json`, "application/json;charset=utf-8");
    });

    document.getElementById("btn-exportar-todos").addEventListener("click", () => {
      descargarTexto(
        JSON.stringify({ proyectos: estadoApp.proyectos, activoId: estadoApp.activoId }, null, 2),
        "balelect-proyectos-rebt.json",
        "application/json;charset=utf-8"
      );
    });

    const inputJson = document.getElementById("input-cargar-json");
    document.getElementById("btn-cargar-json").addEventListener("click", () => inputJson.click());
    inputJson.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (Array.isArray(parsed.proyectos) && parsed.proyectos.length > 0) {
            estadoApp.proyectos = parsed.proyectos;
            estadoApp.activoId = parsed.activoId || parsed.proyectos[0].id;
          } else if (parsed && parsed.id && Array.isArray(parsed.hijos)) {
            const clon = { ...parsed, id: generarIdUnico("proj") };
            estadoApp.proyectos.push(clon);
            estadoApp.activoId = clon.id;
          } else {
            throw new Error("Formato JSON no reconocido");
          }
          document.getElementById("estado-json").textContent = `Cargado: ${file.name}`;
          refrescarApp();
        } catch (err) {
          document.getElementById("estado-json").textContent = `Error JSON: ${err.message}`;
        }
        inputJson.value = "";
      };
      reader.readAsText(file);
    });

    document.getElementById("btn-restaurar-ejemplo").addEventListener("click", () => {
      if (!confirm("¿Restaurar los proyectos iniciales REBT y borrar los cambios locales?")) return;
      localStorage.removeItem(STORAGE_KEY);
      estadoApp.proyectos = PROYECTOS_INICIALES.map((p) => JSON.parse(JSON.stringify(p)));
      estadoApp.activoId = estadoApp.proyectos[0].id;
      refrescarApp();
    });

    ["cfg-rebt-tipologia", "cfg-superficie-m2", "cfg-num-viviendas", "cfg-limite-kw", "cfg-calibre-a", "cfg-criterio-fase", "cfg-umbral-pct"].forEach((id) => {
      document.getElementById(id).addEventListener("change", guardarLimitesEnProyecto);
    });

    document.getElementById("btn-limpiar-limites").addEventListener("click", () => {
      document.getElementById("cfg-limite-kw").value = "";
      document.getElementById("cfg-calibre-a").value = "";
      guardarLimitesEnProyecto();
    });

    document.getElementById("filtro-categoria").addEventListener("change", (e) => {
      estadoApp.filtro = e.target.value;
      refrescarApp();
    });

    document.getElementById("btn-cancelar-edicion").addEventListener("click", () => {
      nodoSeleccionadoId = null;
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
    });

    document.getElementById("form-editar-nodo").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("edit-nodo-id").value;
      const nombre = document.getElementById("edit-nombre").value.trim();
      if (!id || !nombre) return;
      const faseSel = document.getElementById("edit-sistema-fase").value;
      const esTri = faseSel === "L1/L2/L3";

      const cambios = {
        nombre,
        meta: {
          categoria: document.getElementById("edit-categoria").value,
          potenciaW: Math.max(0, Number(document.getElementById("edit-potencia-w").value) || 0),
          cantidad: Math.max(1, Math.floor(Number(document.getElementById("edit-cantidad").value) || 1)),
          ks: normalizarKs(document.getElementById("edit-ks").value),
          cosPhi: normalizarCosPhi(document.getElementById("edit-cosphi").value),
          sistemaAlimentacion: esTri ? "trifasico" : "monofasico",
          fases: esTri ? ["L1", "L2", "L3"] : [faseSel],
          circuito: document.getElementById("edit-circuito").value.trim(),
          activo: document.getElementById("edit-activo").checked,
          spl: document.getElementById("edit-spl").checked,
          domotizado: document.getElementById("edit-domotizado").checked,
          domoticaProtocolo: document.getElementById("edit-domotica-protocolo").value,
          domoticaTipo: document.getElementById("edit-domotica-tipo").value,
          domoticaDireccion: document.getElementById("edit-domotica-direccion").value.trim(),
          telecomServicio: document.getElementById("edit-telecom-servicio").value,
          telecomToma: document.getElementById("edit-telecom-toma").value,
          telecomCantidadTomas: Math.max(0, Math.floor(Number(document.getElementById("edit-telecom-cantidad-tomas").value) || 0)),
          usbModo: document.getElementById("edit-usb-modo").value,
          usbPotenciaW: Math.max(0, Number(document.getElementById("edit-usb-potencia-w").value) || 0),
          modoAlimentacion: document.getElementById("edit-modo-alimentacion").value,
          enlaceEthernetRtr: document.getElementById("edit-enlace-ethernet-rtr").checked,
          metrosRtr: Math.max(0, Number(document.getElementById("edit-metros-rtr").value) || 0)
        }
      };

      actualizarProyectoActivo((p) => actualizarNodoPorId(p, id, cambios));
      refrescarApp();
    });
  }

  function refrescarApp() {
    sincronizarSelectorProyectos();
    const proy = obtenerProyectoActivo();
    const meta = proy.meta || {};
    const limActivos = obtenerLimitesActivos(proy);

    document.getElementById("titulo-proyecto").textContent = proy.nombre;
    document.getElementById("subtitulo-proyecto").textContent =
      `${meta.emplazamiento ? `${meta.emplazamiento} · ` : ""}${REBT_META.reglamento}`;

    document.getElementById("cfg-rebt-tipologia").value = meta.rebtTipologia || "vivienda_unifamiliar";
    document.getElementById("cfg-superficie-m2").value = meta.superficieM2 ?? 0;
    document.getElementById("cfg-num-viviendas").value = meta.numViviendas ?? 0;
    document.getElementById("cfg-limite-kw").value = limActivos.limitePotenciaKw ?? "";
    document.getElementById("cfg-calibre-a").value = limActivos.calibreAmperios ?? "";
    document.getElementById("cfg-criterio-fase").value = limActivos.criterioFase;
    document.getElementById("cfg-umbral-pct").value = limActivos.umbralPreventivoPct;

    const totales = acumularSubarbol(proy);
    const reparto = calcularRepartoFases(proy);
    const calcKw = totales.calculadaW / 1000;

    const kpiGrid = document.getElementById("kpi-resumen");
    kpiGrid.replaceChildren();
    [
      ["Potencia instalada", `${(totales.instaladaW / 1000).toFixed(2)} kW`],
      ["Potencia calculada (Ks)", `${calcKw.toFixed(2)} kW`],
      ["Potencia aparente", `${(totales.aparenteVa / 1000).toFixed(2)} kVA`],
      ["Desequilibrio fases", `${Math.round(reparto.desequilibrioW)} W`],
      ["Límite activo", limActivos.limiteCalculadoKw ? `${limActivos.limiteCalculadoKw.toFixed(2)} kW` : "Sin límite"]
    ].forEach(([lbl, val]) => {
      const div = document.createElement("div");
      div.className = "kpi";
      const s = document.createElement("span");
      s.textContent = lbl;
      const st = document.createElement("strong");
      st.textContent = val;
      div.append(s, st);
      kpiGrid.appendChild(div);
    });

    const fasesBar = document.getElementById("fases-resumen");
    fasesBar.textContent =
      `Fases (calc.): L1 = ${Math.round(reparto.fasesCalc.L1)} W · L2 = ${Math.round(reparto.fasesCalc.L2)} W · L3 = ${Math.round(reparto.fasesCalc.L3)} W · Desequilibrio = ${Math.round(reparto.desequilibrioW)} W`;

    const avisoLim = document.getElementById("aviso-limites");
    if (limActivos.limiteCalculadoKw) {
      const pct = (calcKw / limActivos.limiteCalculadoKw) * 100;
      avisoLim.hidden = false;
      if (pct >= 100) {
        avisoLim.className = "aviso-box aviso-danger";
        avisoLim.textContent = `⚠️ Límite superado: ${calcKw.toFixed(2)} kW calculados frente a ${limActivos.limiteCalculadoKw.toFixed(2)} kW (${pct.toFixed(1)}%).`;
      } else if (pct >= limActivos.umbralPreventivoPct) {
        avisoLim.className = "aviso-box aviso-warn";
        avisoLim.textContent = `⚠️ Aviso preventivo (${pct.toFixed(1)}% del límite de ${limActivos.limiteCalculadoKw.toFixed(2)} kW, umbral ${limActivos.umbralPreventivoPct}%).`;
      } else {
        avisoLim.className = "aviso-box aviso-ok";
        avisoLim.textContent = `✓ Dentro del límite configurado: ${calcKw.toFixed(2)} kW de ${limActivos.limiteCalculadoKw.toFixed(2)} kW (${pct.toFixed(1)}%).`;
      }
    } else {
      avisoLim.hidden = true;
    }

    const splEval = evaluarCargaSpl(proy, limActivos.limiteCalculadoKw ? limActivos.limiteCalculadoKw * 1000 : null);
    const avisoSpl = document.getElementById("aviso-spl");
    if (splEval.cantidadEquiposSpl > 0) {
      avisoSpl.hidden = false;
      if (splEval.superaDisponible) {
        avisoSpl.className = "aviso-box aviso-warn";
        avisoSpl.textContent =
          `SPL (ITC-BT-52): ${splEval.cantidadEquiposSpl} equipo(s) (${Math.round(splEval.splNominalW)} W nom. / ${Math.round(splEval.splCalculadaW)} W calc.) superan la potencia disponible sin SPL (${Math.round(splEval.potenciaDisponibleParaSplW)} W) → requiere limitación/gestión dinámica del SPL.`;
      } else {
        avisoSpl.className = "aviso-box aviso-ok";
        avisoSpl.textContent =
          `SPL (ITC-BT-52): ${splEval.cantidadEquiposSpl} equipo(s) · Carga base sin SPL: ${Math.round(splEval.potenciaSinSplW)} W · Carga SPL calculada: ${Math.round(splEval.splCalculadaW)} W.`;
      }
    } else {
      avisoSpl.hidden = true;
    }

    const avisosRebt = evaluarCumplimientoRebt(proy, totales, limActivos);
    const avisoRebt = document.getElementById("aviso-rebt");
    avisoRebt.hidden = false;
    avisoRebt.className = `aviso-box ${avisosRebt.some((a) => a.nivel === "warn") ? "aviso-warn" : "aviso-ok"}`;
    avisoRebt.textContent = avisosRebt.map((a) => a.texto).join("  |  ");

    renderizarArbolHtml(
      document.getElementById("arbol-contenedor"),
      proy,
      {
        onAgregarEstancia: (parentId) => {
          const nombre = prompt("Nombre de la estancia:", "Estancia nueva");
          if (!nombre || !nombre.trim()) return;
          actualizarProyectoActivo((p) =>
            insertarHijoPorId(p, parentId, crearNodoEstancia({ nombre: nombre.trim() }))
          );
          refrescarApp();
        },
        onAgregarInfra: (parentId) => {
          const tipoInfra = prompt(
            "Tipo de nodo (cuadro_electrico | rtr_ict | tierra_equipotencial | spl_gestor):",
            "cuadro_electrico"
          );
          if (!tipoInfra) return;
          actualizarProyectoActivo((p) =>
            insertarHijoPorId(p, parentId, crearNodoInfraestructura(tipoInfra.trim()))
          );
          refrescarApp();
        },
        onAgregarReceptor: (parentId) => {
          const nombre = prompt("Nombre del receptor:", "Enchufe general");
          if (!nombre || !nombre.trim()) return;
          const potenciaW = Number(prompt("Potencia nominal (W):", "250")) || 0;
          const ks = normalizarKs(prompt("Ks (0.1 a 1.0, paso 0.1):", "0.5"));
          const cosPhi = normalizarCosPhi(prompt("cos φ (0.50 a 1.00):", "0.95"));
          actualizarProyectoActivo((p) =>
            insertarHijoPorId(p, parentId, crearNodoReceptor({ nombre: nombre.trim(), potenciaW, ks, cosPhi }))
          );
          refrescarApp();
        },
        onClonarNodo: (nodoId, nombreOrig) => {
          const resp = prompt(`Nombre para la copia de "${nombreOrig}" (vacío = automático):`, "");
          if (resp === null) return;
          actualizarProyectoActivo((p) => clonarNodoEnRaiz(p, nodoId, resp));
          refrescarApp();
        },
        onEditarNodo: (nodo) => abrirEditorNodo(nodo),
        onEliminarNodo: (id, nombre) => {
          if (!confirm(`¿Eliminar "${nombre || id}"?`)) return;
          if (nodoSeleccionadoId === id) {
            nodoSeleccionadoId = null;
            document.getElementById("form-editar-nodo").hidden = true;
            document.getElementById("editor-vacio").hidden = false;
          }
          actualizarProyectoActivo((p) => eliminarNodoPorId(p, id));
          refrescarApp();
        }
      },
      estadoApp.colapsados,
      estadoApp.filtro
    );

    renderizarTablaCircuitos(
      document.getElementById("tbody-circuitos"),
      resumirPorCircuitos(proy, Number(proy.meta?.tensionSimpleV) || 230)
    );

    const domRes = resumirDomotica(proy);
    const kpiDom = document.getElementById("kpi-domotica");
    kpiDom.replaceChildren();
    [
      ["Dispositivos domotizados", String(domRes.totalDispositivos)],
      ["Protocolos / buses", domRes.protocolos.length ? domRes.protocolos.join(", ") : "Ninguno"],
      ["Potencia cargas domóticas", `${(domRes.potenciaDomoticaW / 1000).toFixed(2)} kW`]
    ].forEach(([lbl, val]) => {
      const div = document.createElement("div");
      div.className = "kpi";
      const s = document.createElement("span");
      s.textContent = lbl;
      const st = document.createElement("strong");
      st.textContent = val;
      div.append(s, st);
      kpiDom.appendChild(div);
    });

    const tbodyDom = document.getElementById("tbody-domotica");
    tbodyDom.replaceChildren();
    domRes.items.forEach((d) => {
      const tr = document.createElement("tr");
      [d.nombre, d.ubicacion, d.protocolo, d.tipoMando, d.direccion, d.potenciaCalcText, d.circuito].forEach((txt) => {
        const td = document.createElement("td");
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbodyDom.appendChild(tr);
    });

    const telRes = resumirTelecomunicaciones(proy);
    const kpiTel = document.getElementById("kpi-telecom");
    kpiTel.replaceChildren();
    [
      ["Tomas RJ45 Cat 6 / Datos", String(telRes.totalTomasRj45)],
      ["Tomas RTV (TDT/SAT)", String(telRes.totalTomasRtv)],
      ["Tomas Fibra Óptica (FO)", String(telRes.totalTomasFo)],
      ["Equipos PoE / Metros RTR", `${telRes.equiposActivosPoE} PoE · ${telRes.metrosCableRtr} m`]
    ].forEach(([lbl, val]) => {
      const div = document.createElement("div");
      div.className = "kpi";
      const s = document.createElement("span");
      s.textContent = lbl;
      const st = document.createElement("strong");
      st.textContent = val;
      div.append(s, st);
      kpiTel.appendChild(div);
    });

    const tbodyTel = document.getElementById("tbody-telecom");
    tbodyTel.replaceChildren();
    telRes.items.forEach((x) => {
      const tr = document.createElement("tr");
      [x.nombre, x.ubicacion, x.servicio, x.toma, x.bocas, x.metrosRtr, x.alimentacion].forEach((txt) => {
        const td = document.createElement("td");
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbodyTel.appendChild(tr);
    });

    renderizarTablaCargas(
      document.getElementById("tbody-cargas"),
      listarElementosParaTabla(proy, estadoApp.filtro)
    );

    guardarEnStorage();
  }

  vincularEventosGlobales();
  refrescarApp();
})();