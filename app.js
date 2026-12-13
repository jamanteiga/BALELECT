    const KS_OPCIONES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
    const STORAGE_KEY = "balelect_multiproject_v4";
    const TIPOS_CONTENEDOR = [
      "edificio", "servicios_comunes", "vivienda", "unidad", "planta", "estancia",
      "cuadro_electrico", "rtr_ict", "tierra_equipotencial", "spl_gestor"
    ];

    let ultimaDocumentacionMd = "";
    let ultimaDocumentacionHtml = "";
    let ultimoSlugProyecto = "balelect-proyecto";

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

    const PROYECTOS_INICIALES = [
      {
        id: "proj-vivienda-abegondo",
        tipo: "vivienda",
        nombre: "Vivienda Unifamiliar Abegondo (220 m²)",
        meta: {
          emplazamiento: "Abegondo (A Coruña)",
          sistemaAlimentacion: "trifasico",
          tensionCompuestaV: 400,
          tensionSimpleV: 230,
          splActivo: true,
          limitesCarga: { limitePotenciaKw: 17.32, calibreAmperios: 25, criterioFase: "fase_230v", umbralPreventivoPct: 80 }
        },
        hijos: [
          {
            id: "infra-tierra-viv",
            tipo: "tierra_equipotencial",
            nombre: "Puesta a tierra (pica cobre y equipotencial)",
            meta: { electrodo: "pica_cobre_anillo", enlaceEquipotencial: true },
            hijos: [
              {
                id: "rec-tierra-base",
                tipo: "receptor",
                nombre: "Toma tierra / enlace equipotencial general",
                meta: { categoria: "tierra_seguridad", conexion: "conexion_fija_bornero", fases: ["L1"], potenciaW: 0, cantidad: 1, ks: 1.0, cosPhi: 1.0, activo: true, circuito: "PE / Tierra" },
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
                nombre: "Cuadro General (CGMP / Diferenciales 30 mA)",
                meta: { ubicacionCuadro: "Entrada / Planta Baja" },
                hijos: []
              },
              {
                id: "rtr-ict-viv",
                tipo: "rtr_ict",
                nombre: "Armario RTR / PAU (Fibra Óptica, RTV, Switch PoE y Pasarela Domótica)",
                meta: { categoriaCable: "Cat 6", canalizacionSeparada: true },
                hijos: [
                  {
                    id: "rec-pau-fibra-viv",
                    tipo: "receptor",
                    nombre: "ONT Fibra Óptica + Router operador (PAU)",
                    meta: { categoria: "telecomunicaciones_ict", telecomServicio: "fibra_optica_fo", telecomToma: "PAU_RTR", telecomCantidadTomas: 1, modoAlimentacion: "230v", enlaceEthernetRtr: true, metrosRtr: 0, fases: ["L1"], potenciaW: 24, cantidad: 1, ks: 1.0, cosPhi: 0.95, activo: true, circuito: "RTR / Telecomunicaciones" },
                    hijos: []
                  },
                  {
                    id: "rec-switch-poe-viv",
                    tipo: "receptor",
                    nombre: "Switch PoE 8 puertos + Repartidor RTV",
                    meta: { categoria: "telecomunicaciones_ict", telecomServicio: "tba_rj45", telecomToma: "PAU_RTR", telecomCantidadTomas: 8, modoAlimentacion: "230v", enlaceEthernetRtr: true, metrosRtr: 0, fases: ["L1"], potenciaW: 45, cantidad: 1, ks: 0.8, cosPhi: 0.95, activo: true, circuito: "RTR / Switch PoE" },
                    hijos: []
                  },
                  {
                    id: "rec-pasarela-domotica-viv",
                    tipo: "receptor",
                    nombre: "Fuente bus KNX + Pasarela IP Domótica",
                    meta: { categoria: "domotica_control", domotizado: true, domoticaProtocolo: "KNX", domoticaTipo: "pasarela_central", domoticaDireccion: "1.1.0", fases: ["L1"], potenciaW: 20, cantidad: 1, ks: 1.0, cosPhi: 0.95, activo: true, circuito: "CGMP / Bus Domótico" },
                    hijos: []
                  },
                  {
                    id: "rec-videoportero-viv",
                    tipo: "receptor",
                    nombre: "Monitor Videoportero IP PoE (Entrada)",
                    meta: { categoria: "telecomunicaciones_ict", telecomServicio: "videoportero_ip", telecomToma: "BAT_RJ45", telecomCantidadTomas: 1, modoAlimentacion: "poe", enlaceEthernetRtr: true, metrosRtr: 6, fases: ["L1"], potenciaW: 12, cantidad: 1, ks: 0.5, cosPhi: 0.95, domotizado: true, domoticaProtocolo: "WiFi_MQTT", domoticaTipo: "pasarela_central", activo: true, circuito: "RTR / Videoportero" },
                    hijos: []
                  }
                ]
              },
              {
                id: "est-cocina-salon-viv",
                tipo: "estancia",
                nombre: "Cocina-salon",
                meta: { plantilla: "cocina_salon" },
                hijos: [
                  {
                    id: "rec-induccion-viv",
                    tipo: "receptor",
                    nombre: "Placa de inducción",
                    meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "monofasico", fases: ["L1"], potenciaW: 7400, cantidad: 1, ks: 0.8, cosPhi: 0.98, activo: true, circuito: "C3 / Inducción" },
                    hijos: []
                  },
                  {
                    id: "rec-ap-wifi-salon",
                    tipo: "receptor",
                    nombre: "Punto de acceso Wi-Fi PoE — Salón",
                    meta: { categoria: "datos_red", modoAlimentacion: "poe", enlaceEthernetRtr: true, categoriaCable: "Cat 6", metrosRtr: 12, potenciaW: 15, cantidad: 1, ks: 1.0, cosPhi: 0.95, activo: true, circuito: "RTR / Red" },
                    hijos: []
                  },
                  {
                    id: "eth-cocina-salon",
                    tipo: "ethernet",
                    nombre: "Toma RJ45 Cat 6 - Cocina-salon",
                    meta: { tomas: 2, categoriaCable: "Cat 6", metrosRtr: 12, canalizacionSeparada: true },
                    hijos: []
                  }
                ]
              },
              {
                id: "est-hab01-viv",
                tipo: "estancia",
                nombre: "Habitacion 01",
                meta: { plantilla: "habitacion" },
                hijos: [
                  {
                    id: "rec-hab01-cama-usb",
                    tipo: "receptor",
                    nombre: "Enchufe nivel cama + USB-C (junto interruptor)",
                    meta: { categoria: "enchufe_general", ubicacion: "nivel_cama", conexion: "enchufe", sistemaAlimentacion: "monofasico", fases: ["L2"], usbModo: "USB-C", usbPuertos: ["USB-C"], usbPotenciaW: 30, potenciaW: 250, cantidad: 2, ks: 0.2, cosPhi: 0.95, domotizado: true, domoticaProtocolo: "KNX", domoticaTipo: "modulo_empotrado", domoticaDireccion: "1.1.4", activo: true, circuito: "C2 / Dormitorios" },
                    hijos: []
                  },
                  {
                    id: "rec-hab01-persiana",
                    tipo: "receptor",
                    nombre: "Persiana motorizada + Actuador KNX",
                    meta: { categoria: "domotica_control", fases: ["L2"], potenciaW: 140, cantidad: 1, ks: 0.3, cosPhi: 0.9, domotizado: true, domoticaProtocolo: "KNX", domoticaTipo: "persiana_motor", domoticaDireccion: "1.1.5", activo: true, circuito: "Domótica / Persianas" },
                    hijos: []
                  },
                  {
                    id: "rec-hab01-toma-rtv",
                    tipo: "receptor",
                    nombre: "Toma RTV Coaxial + Fibra/Datos Habitación 01",
                    meta: { categoria: "telecomunicaciones_ict", telecomServicio: "rtv_coaxial", telecomToma: "BAT_RTV", telecomCantidadTomas: 1, enlaceEthernetRtr: true, metrosRtr: 14, fases: ["L2"], potenciaW: 0, cantidad: 1, ks: 1.0, cosPhi: 1.0, activo: true, circuito: "ICT / RTV" },
                    hijos: []
                  },
                  {
                    id: "eth-hab01-viv",
                    tipo: "ethernet",
                    nombre: "Toma RJ45 Cat 6 - Habitacion 01",
                    meta: { tomas: 1, categoriaCable: "Cat 6", metrosRtr: 14, canalizacionSeparada: true },
                    hijos: []
                  }
                ]
              }
            ]
          },
          {
            id: "planta-sotano-garaje-viv",
            tipo: "planta",
            nombre: "Sótano / Garaje",
            meta: { cota: "-2.60 m" },
            hijos: [
              {
                id: "spl-garaje-viv",
                tipo: "spl_gestor",
                nombre: "Gestor dinámico SPL — Recarga VE",
                meta: { sistemaAlimentacion: "trifasico", activoSpl: true },
                hijos: []
              },
              {
                id: "est-garaje-viv",
                tipo: "estancia",
                nombre: "Garaje trifásico (3 coches, agrícola y compresor)",
                meta: { plantilla: "garaje_ve", sistemaAlimentacion: "trifasico" },
                hijos: [
                  {
                    id: "rec-viv-coche01-ve",
                    tipo: "receptor",
                    nombre: "Coche 01 — Cargador VE (SPL)",
                    meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], potenciaW: 7400, cantidad: 1, ks: 0.7, cosPhi: 0.99, spl: true, activo: true, circuito: "Garaje / -U01 VE" },
                    hijos: []
                  },
                  {
                    id: "rec-viv-coche02-ve",
                    tipo: "receptor",
                    nombre: "Coche 02 — Cargador VE (SPL)",
                    meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], potenciaW: 7400, cantidad: 1, ks: 0.5, cosPhi: 0.99, spl: true, activo: true, circuito: "Garaje / -U02 VE" },
                    hijos: []
                  },
                  {
                    id: "rec-viv-coche03-aux",
                    tipo: "receptor",
                    nombre: "Coche 03 — Plaza y toma auxiliar",
                    meta: { categoria: "enchufe_general", conexion: "enchufe", sistemaAlimentacion: "monofasico", fases: ["L3"], potenciaW: 500, cantidad: 1, ks: 0.2, cosPhi: 0.95, domotizado: true, domoticaTipo: "toma_inteligente", activo: true, circuito: "Garaje / Tomas L3" },
                    hijos: []
                  },
                  {
                    id: "rec-viv-agricola-apero",
                    tipo: "receptor",
                    nombre: "Apero agrícola motorizado trifásico",
                    meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], potenciaW: 4500, cantidad: 1, ks: 0.4, cosPhi: 0.85, activo: true, circuito: "Garaje / Aperos" },
                    hijos: []
                  },
                  {
                    id: "rec-viv-compresor",
                    tipo: "receptor",
                    nombre: "Compresor de aire trifásico",
                    meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], potenciaW: 3000, cantidad: 1, ks: 0.4, cosPhi: 0.82, activo: true, circuito: "Garaje / Compresor" },
                    hijos: []
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        id: "proj-edificio-abegondo",
        tipo: "edificio",
        nombre: "Edificio Residencial Abegondo — Bloque 01",
        meta: {
          emplazamiento: "Abegondo (A Coruña)",
          sistemaAlimentacion: "trifasico",
          tensionCompuestaV: 400,
          tensionSimpleV: 230,
          simultaneidadEdificio: {
            modoCalculo: "personalizado",
            ksViviendas: 0.7,
            ksServiciosComunes: 0.6
          },
          limitesCarga: { limitePotenciaKw: 43.65, calibreAmperios: 63, criterioFase: "fase_230v", umbralPreventivoPct: 80 }
        },
        hijos: [
          {
            id: "srv-comunes-edf",
            tipo: "servicios_comunes",
            nombre: "Servicios comunes y garaje trifásico",
            meta: { sistemaAlimentacion: "trifasico" },
            hijos: [
              {
                id: "planta-comunes-edf",
                tipo: "planta",
                nombre: "Portal y cuartos técnicos",
                meta: { cota: "0.00 m" },
                hijos: [
                  {
                    id: "est-portal-edf",
                    tipo: "estancia",
                    nombre: "Portal, ascensor y RTR común",
                    meta: { plantilla: "cuarto_tecnico" },
                    hijos: [
                      {
                        id: "rec-ascensor-edf",
                        tipo: "receptor",
                        nombre: "Ascensor comunitario trifásico",
                        meta: { categoria: "toma_dedicada_fuerza", conexion: "conexion_fija_bornero", sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], potenciaW: 5500, cantidad: 1, ks: 0.4, cosPhi: 0.85, activo: true, circuito: "Comunes / Ascensor" },
                        hijos: []
                      }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: "viv-01-edf",
            tipo: "vivienda",
            nombre: "Vivienda 01 — Planta Baja",
            meta: { superficieM2: 120 },
            hijos: [
              {
                id: "planta-viv01-edf",
                tipo: "planta",
                nombre: "Planta Baja",
                meta: {},
                hijos: [
                  {
                    id: "est-hab01-viv01-edf",
                    tipo: "estancia",
                    nombre: "Habitacion 01",
                    meta: { plantilla: "habitacion" },
                    hijos: [
                      {
                        id: "rec-hab01-usb-edf",
                        tipo: "receptor",
                        nombre: "Enchufe cama + USB-A+C",
                        meta: { potenciaW: 250, cantidad: 2, ks: 0.2, cosPhi: 0.95, categoria: "enchufe_general", conexion: "enchufe", ubicacion: "nivel_cama", fases: ["L1"], usbModo: "USB-A+C", usbPuertos: ["USB-A", "USB-C"], usbPotenciaW: 45, activo: true, circuito: "C2 / Dormitorio" },
                        hijos: []
                      },
                      {
                        id: "eth-hab01-viv01-edf",
                        tipo: "ethernet",
                        nombre: "Toma RJ45 Cat 6 - Habitacion 01",
                        meta: { tomas: 1, categoriaCable: "Cat 6", metrosRtr: 12 },
                        hijos: []
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ];

    function crearNodoEstancia({ nombre, plantilla = "estancia_general", metrosRtr = 12 }) {
      const hijos = [];
      if (plantilla === "habitacion") {
        hijos.push(
          crearNodoReceptor({ nombre: "Punto de luz techo + mando", potenciaW: 120, cantidad: 1, ks: 0.5, cosPhi: 0.95, categoria: "iluminacion", circuito: "C1 / Alumbrado" }),
          crearNodoReceptor({ nombre: "Enchufe nivel cama + USB-C", potenciaW: 250, cantidad: 2, ks: 0.2, cosPhi: 0.95, categoria: "enchufe_general", circuito: "C2 / Dormitorios", extraMeta: { ubicacion: "nivel_cama", usbModo: "USB-C", usbPuertos: ["USB-C"], usbPotenciaW: 30 } }),
          {
            id: generarIdUnico("eth"),
            tipo: "ethernet",
            nombre: `Toma RJ45 Cat 6 - ${nombre}`,
            meta: { tomas: 1, categoriaCable: "Cat 6", ubicacion: "pared", metrosRtr, canalizacionSeparada: true },
            hijos: []
          }
        );
      } else if (plantilla === "cocina_salon") {
        hijos.push(
          crearNodoReceptor({ nombre: "Placa de inducción", potenciaW: 7400, cantidad: 1, ks: 0.8, cosPhi: 0.98, categoria: "toma_dedicada_fuerza", circuito: "C3 / Inducción", extraMeta: { conexion: "conexion_fija_bornero" } }),
          crearNodoReceptor({ nombre: "Frigorífico", potenciaW: 350, cantidad: 1, ks: 0.9, cosPhi: 0.9, categoria: "enchufe_general", circuito: "C4 / Frigorífico" }),
          {
            id: generarIdUnico("eth"),
            tipo: "ethernet",
            nombre: `Toma RJ45 Cat 6 - ${nombre}`,
            meta: { tomas: 2, categoriaCable: "Cat 6", ubicacion: "pared", metrosRtr, canalizacionSeparada: true },
            hijos: []
          }
        );
      } else if (plantilla === "bano_aseo") {
        hijos.push(
          crearNodoReceptor({ nombre: "Alumbrado / espejo baño", potenciaW: 100, cantidad: 1, ks: 0.5, cosPhi: 0.95, categoria: "iluminacion", circuito: "C1 / Alumbrado" }),
          crearNodoReceptor({ nombre: "Toallero eléctrico", potenciaW: 750, cantidad: 1, ks: 0.5, cosPhi: 0.99, categoria: "climatizacion_acs", circuito: "C9 / Baños" })
        );
      } else if (plantilla === "cuarto_tecnico") {
        hijos.push(
          crearNodoReceptor({ nombre: "Bomba de calor / ACS", potenciaW: 2400, cantidad: 1, ks: 0.6, cosPhi: 0.9, categoria: "climatizacion_acs", circuito: "C10 / Climatización-ACS", extraMeta: { conexion: "conexion_fija_bornero" } }),
          crearNodoReceptor({ nombre: "Grupo de presión / pozo", potenciaW: 1200, cantidad: 1, ks: 0.4, cosPhi: 0.85, categoria: "climatizacion_acs", circuito: "Cuarto Técnico / Agua" })
        );
      } else if (plantilla === "garaje_ve") {
        hijos.push(
          crearNodoReceptor({ nombre: "Cargador VE (SPL)", potenciaW: 7400, cantidad: 1, ks: 0.6, cosPhi: 0.99, categoria: "toma_dedicada_fuerza", circuito: "Garaje / VE SPL", extraMeta: { sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], conexion: "conexion_fija_bornero", spl: true } }),
          crearNodoReceptor({ nombre: "Compresor de aire trifásico", potenciaW: 3000, cantidad: 1, ks: 0.4, cosPhi: 0.82, categoria: "toma_dedicada_fuerza", circuito: "Garaje / Compresor", extraMeta: { sistemaAlimentacion: "trifasico", fases: ["L1", "L2", "L3"], conexion: "conexion_fija_bornero" } })
        );
      }
      return { id: generarIdUnico("est"), tipo: "estancia", nombre, meta: { plantilla }, hijos };
    }

    function crearNodoReceptor({ nombre, potenciaW = 250, cantidad = 1, ks = 0.5, cosPhi = 0.95, categoria = "enchufe_general", circuito = "C2 / tomas", extraMeta = {} }) {
      return {
        id: generarIdUnico("rec"),
        tipo: "receptor",
        nombre,
        meta: {
          categoria,
          ubicacion: "pared",
          conexion: "enchufe",
          sistemaAlimentacion: "monofasico",
          fases: ["L1"],
          potenciaW: Math.max(0, Number(potenciaW) || 0),
          cantidad: Math.max(1, Math.floor(Number(cantidad) || 1)),
          ks: normalizarKs(ks),
          cosPhi: normalizarCosPhi(cosPhi),
          circuito,
          domotizado: false,
          spl: false,
          activo: true,
          ...extraMeta
        },
        hijos: []
      };
    }

    function crearNodoInfraestructura(tipoInfra) {
      const mapa = {
        cuadro_electrico: { nombre: "Cuadro eléctrico / CGMP", meta: { tipoCuadro: "CGMP" } },
        rtr_ict: { nombre: "Registro de Terminación de Red (RTR)", meta: { categoriaCable: "Cat 6" } },
        tierra_equipotencial: { nombre: "Toma de tierra / equipotencial", meta: { electrodo: "pica_cobre" } },
        spl_gestor: { nombre: "Gestor dinámico SPL", meta: { activoSpl: true } }
      };
      const cfg = mapa[tipoInfra] || { nombre: tipoInfra, meta: {} };
      return { id: generarIdUnico(tipoInfra), tipo: tipoInfra, nombre: cfg.nombre, meta: cfg.meta, hijos: [] };
    }

    function calcularReceptor(nodo) {
      if (!nodo || nodo.tipo !== "receptor") return { instaladaW: 0, calculadaW: 0, aparenteVa: 0 };
      const meta = nodo.meta || {};
      if (meta.activo === false) return { instaladaW: 0, calculadaW: 0, aparenteVa: 0 };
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

    function calcularPotenciaEdificio(raiz) {
      const meta = raiz.meta || {};
      const tensionSimpleV = Number(meta.tensionSimpleV || meta.tensionV) || 230;
      const tensionCompuestaV = Number(meta.tensionCompuestaV) || 400;
      const esTrifasico = meta.sistemaAlimentacion === "trifasico" || tensionCompuestaV === 400;
      const simCfg = meta.simultaneidadEdificio || {};
      const esMaximos = simCfg.modoCalculo === "maximos_1_0";
      const ksViviendas = esMaximos ? 1.0 : normalizarKs(simCfg.ksViviendas ?? 1.0);
      const ksServiciosComunes = esMaximos ? 1.0 : normalizarKs(simCfg.ksServiciosComunes ?? 1.0);

      const hijosRaiz = Array.isArray(raiz.hijos) ? raiz.hijos : [];
      const ramasViv = hijosRaiz.filter((h) => h.tipo === "vivienda" || h.tipo === "unidad");
      const ramasCom = hijosRaiz.filter((h) => h.tipo === "servicios_comunes" || h.tipo === "servicio_comun");

      let viviendasDetalle = [];
      let comunesDetalle = [];

      if (ramasViv.length > 0 || ramasCom.length > 0) {
        viviendasDetalle = ramasViv.map((v) => ({ id: v.id, nombre: v.nombre, ...acumularSubarbol(v) }));
        comunesDetalle = ramasCom.map((c) => ({ id: c.id, nombre: c.nombre, ...acumularSubarbol(c) }));
      } else {
        const uni = acumularSubarbol(raiz);
        viviendasDetalle = [{ id: raiz.id, nombre: raiz.nombre, ...uni }];
      }

      const viviendasInstaladaW = viviendasDetalle.reduce((a, b) => a + b.instaladaW, 0);
      const viviendasCalculadaBrutaW = viviendasDetalle.reduce((a, b) => a + b.calculadaW, 0);
      const viviendasAparenteBrutaVa = viviendasDetalle.reduce((a, b) => a + b.aparenteVa, 0);
      const viviendasPonderadaW = viviendasCalculadaBrutaW * ksViviendas;
      const viviendasAparentePonderadaVa = viviendasAparenteBrutaVa * ksViviendas;

      const comunesInstaladaW = comunesDetalle.reduce((a, b) => a + b.instaladaW, 0);
      const comunesCalculadaBrutaW = comunesDetalle.reduce((a, b) => a + b.calculadaW, 0);
      const comunesAparenteBrutaVa = comunesDetalle.reduce((a, b) => a + b.aparenteVa, 0);
      const comunesPonderadaW = comunesCalculadaBrutaW * ksServiciosComunes;
      const comunesAparentePonderadaVa = comunesAparenteBrutaVa * ksServiciosComunes;

      const totalInstaladaW = viviendasInstaladaW + comunesInstaladaW;
      const totalEdificioW = viviendasPonderadaW + comunesPonderadaW;
      const totalAparenteVa = viviendasAparentePonderadaVa + comunesAparentePonderadaVa;
      const cosPhiMedio = totalEdificioW > 0 ? Math.min(1.0, totalEdificioW / totalAparenteVa) : 1.0;

      const intensidadLineaA = esTrifasico
        ? (tensionCompuestaV > 0 ? totalAparenteVa / (Math.sqrt(3) * tensionCompuestaV) : 0)
        : (tensionSimpleV > 0 ? totalAparenteVa / tensionSimpleV : 0);

      const totalTomasEthernet =
        viviendasDetalle.reduce((a, b) => a + b.tomasEthernet, 0) +
        comunesDetalle.reduce((a, b) => a + b.tomasEthernet, 0);
      const totalMetrosEthernetRtr =
        viviendasDetalle.reduce((a, b) => a + b.metrosEthernetRtr, 0) +
        comunesDetalle.reduce((a, b) => a + b.metrosEthernetRtr, 0);

      return {
        viviendas: { count: viviendasDetalle.length, detalle: viviendasDetalle },
        serviciosComunes: { count: comunesDetalle.length, detalle: comunesDetalle },
        totales: {
          instaladaW: totalInstaladaW,
          potenciaEdificioW: totalEdificioW,
          potenciaAparenteVa: totalAparenteVa,
          cosPhiMedio,
          intensidadLineaA,
          esTrifasico,
          totalTomasEthernet,
          totalMetrosEthernetRtr
        }
      };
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
      const desequilibrioW = Math.max(fasesCalc.L1, fasesCalc.L2, fasesCalc.L3) - Math.min(fasesCalc.L1, fasesCalc.L2, fasesCalc.L3);
      return { ...fasesCalc, fasesAparenteVa, desequilibrioW };
    }

    function obtenerLimitesActivos(proy) {
      const cfg = proy.meta?.limitesCarga || {};
      const tensionSimpleV = Number(proy.meta?.tensionSimpleV) || 230;
      const esTrifasico =
        proy.meta?.sistemaAlimentacion === "trifasico" ||
        Number(proy.meta?.tensionCompuestaV) === 400;

      const limiteKwManual =
        Number.isFinite(Number(cfg.limitePotenciaKw)) && Number(cfg.limitePotenciaKw) > 0
          ? Number(cfg.limitePotenciaKw)
          : null;

      const calibreA =
        Number.isFinite(Number(cfg.calibreAmperios)) && Number(cfg.calibreAmperios) > 0
          ? Number(cfg.calibreAmperios)
          : null;

      const umbralPreventivoPct = Math.min(99, Math.max(50, Number(cfg.umbralPreventivoPct) || 80));

      let limiteCalibreTotalW = null;
      let limiteCalibreFaseW = null;

      if (calibreA !== null) {
        limiteCalibreFaseW = tensionSimpleV * calibreA;
        limiteCalibreTotalW = esTrifasico ? Math.sqrt(3) * 400 * calibreA : tensionSimpleV * calibreA;
      }

      const limiteTotalW =
        limiteKwManual !== null && limiteCalibreTotalW !== null
          ? Math.min(limiteKwManual * 1000, limiteCalibreTotalW)
          : limiteKwManual !== null
            ? limiteKwManual * 1000
            : limiteCalibreTotalW;

      const criterioFase = cfg.criterioFase || "fase_230v";
      let limiteFaseW = null;
      if (criterioFase === "fase_230v" && limiteCalibreFaseW !== null) {
        limiteFaseW = limiteCalibreFaseW;
      } else if (criterioFase === "total_div_3" && limiteTotalW !== null) {
        limiteFaseW = limiteTotalW / 3;
      } else if (limiteCalibreFaseW !== null) {
        limiteFaseW = limiteCalibreFaseW;
      } else if (limiteTotalW !== null && !esTrifasico) {
        limiteFaseW = limiteTotalW;
      }

      return { limiteTotalW, limiteFaseW, umbralPreventivoPct };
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

    function coincideFiltro(nodo, filtro) {
      if (!filtro || filtro === "todas") return true;
      if (filtro === "ethernet") return nodo.tipo === "ethernet";
      if (filtro === "domotica_control") {
        return nodo.meta?.categoria === "domotica_control" || Boolean(nodo.meta?.domotizado);
      }
      if (filtro === "telecomunicaciones_ict") {
        return (
          nodo.meta?.categoria === "telecomunicaciones_ict" ||
          nodo.tipo === "rtr_ict" ||
          nodo.tipo === "ethernet" ||
          (nodo.meta?.telecomServicio && nodo.meta.telecomServicio !== "ninguno") ||
          Boolean(nodo.meta?.enlaceEthernetRtr)
        );
      }
      if (filtro === "tierra_seguridad") {
        return (
          nodo.meta?.categoria === "tierra_seguridad" ||
          nodo.meta?.spl === true ||
          nodo.tipo === "tierra_equipotencial" ||
          nodo.tipo === "spl_gestor"
        );
      }
      return nodo.meta?.categoria === filtro;
    }

    function listarElementosParaTabla(nodo, filtro = "todas", ruta = []) {
      const filas = [];
      if (!nodo) return filas;
      const rutaActual = nodo.nombre ? [...ruta, nodo.nombre] : ruta;

      if ((nodo.tipo === "receptor" || nodo.tipo === "ethernet") && coincideFiltro(nodo, filtro)) {
        const meta = nodo.meta || {};
        if (nodo.tipo === "receptor") {
          const pW = Math.max(0, Number(meta.potenciaW) || 0);
          const cant = Math.max(0, Number(meta.cantidad) || 0);
          const ks = normalizarKs(meta.ks);
          const cosPhi = normalizarCosPhi(meta.cosPhi);
          const activo = meta.activo !== false;
          const extras = [];
          if (meta.usbModo && meta.usbModo !== "ninguno") extras.push(`USB: ${meta.usbModo}`);
          if (meta.modoAlimentacion === "poe") extras.push("PoE");
          if (meta.domotizado) {
            const proto = meta.domoticaProtocolo && meta.domoticaProtocolo !== "ninguno" ? ` (${meta.domoticaProtocolo})` : "";
            extras.push(`Domótica${proto}`);
          }
          if (meta.telecomServicio && meta.telecomServicio !== "ninguno") {
            extras.push(`ICT: ${meta.telecomServicio}`);
          }
          if (meta.spl) extras.push("SPL");

          filas.push({
            nombre: nodo.nombre || nodo.id,
            ubicacion: rutaActual.slice(0, -1).join(" > ") || "Raíz",
            categoria: meta.categoria || "receptor",
            potenciaText: `${pW} W`,
            cantidadText: String(cant),
            ksText: ks.toFixed(1),
            cosPhiText: cosPhi.toFixed(2),
            calcText: `${Math.round(activo ? pW * cant * ks : 0)} W`,
            fases: Array.isArray(meta.fases) && meta.fases.length ? meta.fases.join("/") : "L1",
            circuito: meta.circuito || "-",
            activo,
            extras: extras.join(" · ") || "-"
          });
        } else {
          filas.push({
            nombre: nodo.nombre || nodo.id,
            ubicacion: rutaActual.slice(0, -1).join(" > ") || "Raíz",
            categoria: "ethernet (RJ45)",
            potenciaText: "-",
            cantidadText: String(meta.tomas || 1),
            ksText: "-",
            cosPhiText: "-",
            calcText: "-",
            fases: "ICT",
            circuito: `RTR (${meta.metrosRtr || 0} m)`,
            activo: true,
            extras: meta.categoriaCable || "Cat 6"
          });
        }
      }

      if (Array.isArray(nodo.hijos)) {
        nodo.hijos.forEach((h) => filas.push(...listarElementosParaTabla(h, filtro, rutaActual)));
      }
      return filas;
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
          receptores: c.receptores,
          instaladaKw: (c.instaladaW / 1000).toFixed(2),
          calculadaKw: (c.calculadaW / 1000).toFixed(2),
          aparenteKva: (c.aparenteVa / 1000).toFixed(2),
          intensidadRefA: intRefA.toFixed(1),
          fasesYSpl: `${fasesStr}${c.tieneSpl ? " · [SPL]" : ""}`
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
          if (m.activo !== false && (m.categoria === "telecomunicaciones_ict" || m.categoria === "datos_red" || (m.telecomServicio && m.telecomServicio !== "ninguno") || m.enlaceEthernetRtr)) {
            const tomas = Math.max(0, Number(m.telecomCantidadTomas) || 0);
            const metros = Math.max(0, Number(m.metrosRtr) || 0);
            metrosCableRtr += metros;
            if (m.telecomServicio === "rtv_coaxial" || m.telecomToma === "BAT_RTV") totalTomasRtv += Math.max(1, tomas);
            if (m.telecomServicio === "fibra_optica_fo" || m.telecomToma === "RO_FO") totalTomasFo += Math.max(1, tomas);
            if (m.telecomServicio === "tba_rj45" || m.telecomToma === "BAT_RJ45") totalTomasRj45 += tomas;
            if (m.modoAlimentacion === "poe") equiposActivosPoE += Math.max(1, Number(m.cantidad) || 1);

            items.push({
              nombre: n.nombre || n.id,
              ubicacion: rutaAct.slice(0, -1).join(" > ") || "Raíz",
              servicio: m.telecomServicio && m.telecomServicio !== "ninguno" ? m.telecomServicio : (m.categoria || "telecomunicaciones_ict"),
              toma: m.telecomToma && m.telecomToma !== "ninguna" ? m.telecomToma : "Equipo activo",
              bocas: String(tomas || Number(m.cantidad) || 1),
              metrosRtr: `${metros} m`,
              alimentacion: m.modoAlimentacion === "poe" ? "PoE (RTR)" : `${Number(m.potenciaW) || 0} W (230V)`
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

    function generarDocumentacionCompleta(proy) {
      const resumen = calcularPotenciaEdificio(proy);
      const fases = calcularRepartoFases(proy);
      const limites = obtenerLimitesActivos(proy);
      const splInfo = evaluarCargaSpl(proy, limites.limiteTotalW);
      const circuitos = resumirPorCircuitos(proy, Number(proy.meta?.tensionSimpleV) || 230);
      const domResumen = resumirDomotica(proy);
      const telResumen = resumirTelecomunicaciones(proy);
      const cargas = listarElementosParaTabla(proy, "todas");
      const t = resumen.totales;
      const fechaStr = new Date().toLocaleString("es-ES");

      const mdLines = [
        `# Memoria técnica y cuadro de cargas — ${proy.nombre || "BALELECT"}`,
        ``,
        `- **Fecha de generación:** ${fechaStr}`,
        `- **Tipo de proyecto:** ${proy.tipo || "vivienda"}`,
        `- **Emplazamiento:** ${proy.meta?.emplazamiento || "No especificado"}`,
        `- **Sistema de alimentación:** ${proy.meta?.sistemaAlimentacion || "trifasico"} (${proy.meta?.tensionCompuestaV || 400} V / ${proy.meta?.tensionSimpleV || 230} V)`,
        ``,
        `## 1. Resumen global de potencias y corrientes`,
        ``,
        `- **Potencia instalada total:** ${(t.instaladaW / 1000).toFixed(2)} kW`,
        `- **Potencia calculada total (Ks):** ${(t.potenciaEdificioW / 1000).toFixed(2)} kW`,
        `- **Potencia aparente total:** ${(t.potenciaAparenteVa / 1000).toFixed(2)} kVA (cos φ medio ponderado: ${t.cosPhiMedio.toFixed(2)})`,
        `- **Intensidad de referencia (${t.esTrifasico ? "línea 400 V" : "fase 230 V"}):** ${t.intensidadLineaA.toFixed(1)} A`,
        `- **Infraestructura ICT / Ethernet:** ${t.totalTomasEthernet} tomas RJ45 Cat 6 (${t.totalMetrosEthernetRtr} m estimados a RTR)`,
        ``,
        `## 2. Reparto por fases (L1 / L2 / L3) y límites`,
        ``,
        `- **Fase L1:** ${(fases.L1 / 1000).toFixed(2)} kW (${(fases.fasesAparenteVa.L1 / 1000).toFixed(2)} kVA)`,
        `- **Fase L2:** ${(fases.L2 / 1000).toFixed(2)} kW (${(fases.fasesAparenteVa.L2 / 1000).toFixed(2)} kVA)`,
        `- **Fase L3:** ${(fases.L3 / 1000).toFixed(2)} kW (${(fases.fasesAparenteVa.L3 / 1000).toFixed(2)} kVA)`,
        `- **Desequilibrio máximo entre fases:** ${Math.round(fases.desequilibrioW)} W`,
        `- **Límite total configurado:** ${limites.limiteTotalW !== null ? (limites.limiteTotalW / 1000).toFixed(2) + " kW" : "Sin límite"}`,
        `- **Límite por fase configurado:** ${limites.limiteFaseW !== null ? (limites.limiteFaseW / 1000).toFixed(2) + " kW" : "Sin límite"}`,
        `- **Umbral preventivo:** ${limites.umbralPreventivoPct}%`,
        ``,
        `## 3. Gestión dinámica SPL para cargadores VE`,
        ``,
        `- **Equipos VE con SPL activos:** ${splInfo.cantidadEquiposSpl}`,
        `- **Demanda calculada SPL:** ${(splInfo.splCalculadaW / 1000).toFixed(2)} kW (pico nominal: ${(splInfo.splNominalW / 1000).toFixed(2)} kW)`,
        `- **Potencia de otras cargas (sin SPL):** ${(splInfo.potenciaSinSplW / 1000).toFixed(2)} kW`,
        `- **Potencia disponible para SPL:** ${splInfo.potenciaDisponibleParaSplW !== null ? (splInfo.potenciaDisponibleParaSplW / 1000).toFixed(2) + " kW" : "Sin límite configurado"}`,
        `- **Estado SPL:** ${splInfo.superaDisponible ? "EXCESO — requiere recorte/modulación dinámica SPL (" + (splInfo.excesoCalculadoW / 1000).toFixed(2) + " kW)" : "DENTRO DEL MARGEN / SIN LÍMITE"}`,
        ``,
        `## 4. Resumen por circuitos`,
        ``,
        `| Circuito | Receptores | P. instalada | P. calculada | P. aparente | Int. ref. | Fases / SPL |`,
        `| :--- | ---: | ---: | ---: | ---: | ---: | :--- |`,
        ...circuitos.map(
          (c) => `| ${c.circuito} | ${c.receptores} | ${c.instaladaKw} kW | ${c.calculadaKw} kW | ${c.aparenteKva} kVA | ${c.intensidadRefA} A | ${c.fasesYSpl} |`
        ),
        ``,
        `## 5. Domótica y automatización`,
        ``,
        `- **Dispositivos / actuadores domotizados:** ${domResumen.totalDispositivos}`,
        `- **Protocolos / buses empleados:** ${domResumen.protocolos.length ? domResumen.protocolos.join(", ") : "Ninguno"}`,
        `- **Potencia calculada asociada a cargas domóticas:** ${(domResumen.potenciaDomoticaW / 1000).toFixed(2)} kW`,
        ``,
        `| Dispositivo | Ubicación | Protocolo | Tipo mando | Dirección | P. calc | Circuito |`,
        `| :--- | :--- | :--- | :--- | :--- | ---: | :--- |`,
        ...(domResumen.items.length
          ? domResumen.items.map((d) => `| ${d.nombre} | ${d.ubicacion} | ${d.protocolo} | ${d.tipoMando} | ${d.direccion} | ${d.potenciaCalcText} | ${d.circuito} |`)
          : [`| Sin dispositivos domóticos | - | - | - | - | 0 W | - |`]),
        ``,
        `## 6. Telecomunicaciones e ICT (RTR / PAU / RTV / Fibra Óptica / RJ45)`,
        ``,
        `- **Tomas RJ45 Cat 6 / datos:** ${telResumen.totalTomasRj45} · **Tomas RTV coaxial:** ${telResumen.totalTomasRtv} · **Tomas / rosetas Fibra Óptica:** ${telResumen.totalTomasFo}`,
        `- **Equipos alimentados por PoE:** ${telResumen.equiposActivosPoE} · **Longitud total estimada al RTR:** ${telResumen.metrosCableRtr} m`,
        ``,
        `| Elemento / Toma ICT | Ubicación | Servicio ICT | Toma | Bocas | Metros RTR | Alimentación |`,
        `| :--- | :--- | :--- | :--- | ---: | ---: | :--- |`,
        ...(telResumen.items.length
          ? telResumen.items.map((x) => `| ${x.nombre} | ${x.ubicacion} | ${x.servicio} | ${x.toma} | ${x.bocas} | ${x.metrosRtr} | ${x.alimentacion} |`)
          : [`| Sin elementos ICT | - | - | - | 0 | 0 m | - |`]),
        ``,
        `## 7. Inventario completo de cargas, tomas y enlaces`,
        ``,
        `| Elemento | Ubicación | Categoría | Pn | Cant. | Ks | cos φ | P. calc | Fases | Circuito | Detalles |`,
        `| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |`,
        ...cargas.map(
          (r) => `| ${r.nombre} | ${r.ubicacion} | ${r.categoria} | ${r.potenciaText} | ${r.cantidadText} | ${r.ksText} | ${r.cosPhiText} | ${r.calcText} | ${r.fases} | ${r.circuito} | ${r.extras} |`
        ),
        ``,
        `## 8. Aviso de seguridad y normativa`,
        ``,
        `Corta y bloquea la alimentación general antes de intervenir en cuadros, derivaciones, centralizaciones, puesta a tierra, tomas o maquinaria, verifica ausencia de tensión con instrumento homologado y contrasta siempre potencias, simultaneidad, equilibrado de fases (L1/L2/L3), calibres, diferenciales de 30 mA, selectividad, secciones, caídas de tensión, balanceo SPL, recarga de vehículo eléctrico, seguridad de máquinas/aperos, separación de Ethernet Cat 6 y pruebas en obra con el REBT, ICT, las normas de UFD y las fichas técnicas de cada equipo.`
      ];

      const md = mdLines.join("\n");

      const filasCircuitosHtml = circuitos.map(
        (c) => `<tr><td>${escapeHtml(c.circuito)}</td><td>${escapeHtml(c.receptores)}</td><td>${escapeHtml(c.instaladaKw)} kW</td><td>${escapeHtml(c.calculadaKw)} kW</td><td>${escapeHtml(c.aparenteKva)} kVA</td><td>${escapeHtml(c.intensidadRefA)} A</td><td>${escapeHtml(c.fasesYSpl)}</td></tr>`
      ).join("");

      const filasCargasHtml = cargas.map(
        (r) => `<tr><td>${escapeHtml(r.nombre)}</td><td>${escapeHtml(r.ubicacion)}</td><td>${escapeHtml(r.categoria)}</td><td>${escapeHtml(r.potenciaText)}</td><td>${escapeHtml(r.cantidadText)}</td><td>${escapeHtml(r.ksText)}</td><td>${escapeHtml(r.cosPhiText)}</td><td>${escapeHtml(r.calcText)}</td><td>${escapeHtml(r.fases)}</td><td>${escapeHtml(r.circuito)}</td><td>${escapeHtml(r.extras)}</td></tr>`
      ).join("");

      const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
  <title>Memoria BALELECT — ${escapeHtml(proy.nombre || "Proyecto")}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 2rem; color: #1f2937; line-height: 1.45; }
    h1, h2 { color: #0f4c81; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.85rem; }
    th, td { border: 1px solid #d7dee8; padding: 0.45rem 0.6rem; text-align: left; }
    th { background: #f1f5f9; color: #0f4c81; }
    .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 0.9rem 1.1rem; margin: 1rem 0; }
    .warn { background: #fffbeb; border: 1px solid #fcd34d; color: #92400e; border-radius: 8px; padding: 0.9rem 1.1rem; margin-top: 1.5rem; }
  </style>
</head>
<body>
  <h1>Memoria técnica y cuadro de cargas — ${escapeHtml(proy.nombre || "BALELECT")}</h1>
  <p><strong>Generado:</strong> ${escapeHtml(fechaStr)} · <strong>Sistema:</strong> ${escapeHtml(proy.meta?.sistemaAlimentacion || "trifasico")} (${escapeHtml(proy.meta?.tensionCompuestaV || 400)} V / ${escapeHtml(proy.meta?.tensionSimpleV || 230)} V)</p>
  <div class="box">
    <strong>Resumen global:</strong> Instalada ${(t.instaladaW / 1000).toFixed(2)} kW · Calculada (Ks) ${(t.potenciaEdificioW / 1000).toFixed(2)} kW · Aparente ${(t.potenciaAparenteVa / 1000).toFixed(2)} kVA (cos φ ${t.cosPhiMedio.toFixed(2)}) · Int. ref.: ${t.intensidadLineaA.toFixed(1)} A · ICT: ${t.totalTomasEthernet} RJ45 (${t.totalMetrosEthernetRtr} m RTR).<br/>
    <strong>Fases:</strong> L1 ${(fases.L1 / 1000).toFixed(2)} kW · L2 ${(fases.L2 / 1000).toFixed(2)} kW · L3 ${(fases.L3 / 1000).toFixed(2)} kW · Desequilibrio: ${Math.round(fases.desequilibrioW)} W.<br/>
    <strong>SPL:</strong> ${splInfo.cantidadEquiposSpl} equipos VE · Calc. ${(splInfo.splCalculadaW / 1000).toFixed(2)} kW / Nom. ${(splInfo.splNominalW / 1000).toFixed(2)} kW · Disponible: ${splInfo.potenciaDisponibleParaSplW !== null ? (splInfo.potenciaDisponibleParaSplW / 1000).toFixed(2) + " kW" : "Sin límite"}.
  </div>
  <h2>Resumen por circuitos</h2>
  <table><thead><tr><th>Circuito</th><th>Receptores</th><th>P. instalada</th><th>P. calculada</th><th>P. aparente</th><th>Int. ref.</th><th>Fases / SPL</th></tr></thead><tbody>${filasCircuitosHtml}</tbody></table>
  <h2>Inventario de cargas y enlaces ICT</h2>
  <table><thead><tr><th>Elemento</th><th>Ubicación</th><th>Categoría</th><th>Pn</th><th>Cant.</th><th>Ks</th><th>cos φ</th><th>P. calc</th><th>Fases</th><th>Circuito</th><th>Detalles</th></tr></thead><tbody>${filasCargasHtml}</tbody></table>
  <div class="warn"><strong>⚠️ Aviso de seguridad y normativa:</strong> Corta y bloquea la alimentación general antes de intervenir en cuadros, derivaciones, centralizaciones, puesta a tierra, tomas o maquinaria, verifica ausencia de tensión con instrumento homologado y contrasta siempre potencias, simultaneidad, equilibrado de fases (L1/L2/L3), calibres, diferenciales de 30 mA, selectividad, secciones, caídas de tensión, balanceo SPL, recarga de vehículo eléctrico, seguridad de máquinas/aperos, separación de Ethernet Cat 6 y pruebas en obra con el REBT, ICT, las normas de UFD y las fichas técnicas de cada equipo.</div>
</body>
</html>`;

      return { md, html };
    }

    function descargarTexto(contenido, nombreArchivo, mimeType) {
      const blob = new Blob([contenido], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombreArchivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    document.getElementById("btn-generar-documentacion").addEventListener("click", () => {
      const modal = document.getElementById("modal-documentacion");
      const preview = document.getElementById("doc-preview-texto");
      const titulo = document.getElementById("doc-modal-titulo");
      try {
        const proy = obtenerProyectoActivo();
        ultimoSlugProyecto = slugify(proy.nombre);
        const doc = generarDocumentacionCompleta(proy);
        ultimaDocumentacionMd = doc.md;
        ultimaDocumentacionHtml = doc.html;
        titulo.textContent = `Documentación técnica — ${proy.nombre || "BALELECT"}`;
        preview.textContent = doc.md;
      } catch (_) {
        titulo.textContent = "Documentación técnica";
        preview.textContent = "No se ha podido generar la vista previa completa. Puedes cerrar esta ventana y reintentar.";
      }
      modal.hidden = false;
    });

    document.getElementById("modal-documentacion").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) {
        e.currentTarget.hidden = true;
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const modal = document.getElementById("modal-documentacion");
        if (modal && !modal.hidden) modal.hidden = true;
      }
    });

    document.getElementById("btn-descargar-doc-md").addEventListener("click", () => {
      if (!ultimaDocumentacionMd) return;
      descargarTexto(ultimaDocumentacionMd, `${ultimoSlugProyecto}-memoria-tecnica.md`, "text/markdown;charset=utf-8");
    });

    document.getElementById("btn-descargar-doc-html").addEventListener("click", () => {
      if (!ultimaDocumentacionHtml) return;
      descargarTexto(ultimaDocumentacionHtml, `${ultimoSlugProyecto}-memoria-tecnica.html`, "text/html;charset=utf-8");
    });

    document.getElementById("btn-imprimir-doc").addEventListener("click", () => {
      if (!ultimaDocumentacionHtml) return;
      const win = window.open("", "_blank", "noopener,noreferrer");
      if (win) {
        win.document.open();
        win.document.write(ultimaDocumentacionHtml);
        win.document.close();
        win.focus();
        win.print();
      }
    });

    document.getElementById("btn-cerrar-doc").addEventListener("click", () => {
      document.getElementById("modal-documentacion").hidden = true;
    });

    function insertarHijoPorId(nodo, parentId, nuevoHijo) {
      if (!nodo) return nodo;
      const hijosActuales = Array.isArray(nodo.hijos) ? nodo.hijos : [];
      if (nodo.id === parentId) return { ...nodo, hijos: [...hijosActuales, nuevoHijo] };
      return { ...nodo, hijos: hijosActuales.map((h) => insertarHijoPorId(h, parentId, nuevoHijo)) };
    }

    function eliminarNodoPorId(nodo, targetId) {
      if (!nodo || nodo.id === targetId) return nodo;
      const hijosActuales = Array.isArray(nodo.hijos) ? nodo.hijos : [];
      return {
        ...nodo,
        hijos: hijosActuales.filter((h) => h.id !== targetId).map((h) => eliminarNodoPorId(h, targetId))
      };
    }

    function actualizarNodoPorId(nodo, targetId, parche = {}) {
      if (!nodo) return nodo;
      if (nodo.id === targetId) {
        const metaFusionada = { ...(nodo.meta || {}), ...(parche.meta || {}) };
        if ("potenciaW" in (parche.meta || {})) metaFusionada.potenciaW = Math.max(0, Number(metaFusionada.potenciaW) || 0);
        if ("cantidad" in (parche.meta || {})) metaFusionada.cantidad = Math.max(1, Math.floor(Number(metaFusionada.cantidad) || 1));
        if ("ks" in (parche.meta || {})) metaFusionada.ks = normalizarKs(metaFusionada.ks);
        if ("cosPhi" in (parche.meta || {})) metaFusionada.cosPhi = normalizarCosPhi(metaFusionada.cosPhi);
        if ("metrosRtr" in (parche.meta || {})) metaFusionada.metrosRtr = Math.max(0, Number(metaFusionada.metrosRtr) || 0);
        return {
          ...nodo,
          nombre: typeof parche.nombre === "string" && parche.nombre.trim() ? parche.nombre.trim() : nodo.nombre,
          meta: metaFusionada
        };
      }
      const hijosActuales = Array.isArray(nodo.hijos) ? nodo.hijos : [];
      return { ...nodo, hijos: hijosActuales.map((h) => actualizarNodoPorId(h, targetId, parche)) };
    }

    function clonarSubarbolConNuevosIds(nodo) {
      return {
        ...nodo,
        id: generarIdUnico(nodo.tipo || "nodo"),
        meta: nodo.meta ? structuredClone(nodo.meta) : {},
        hijos: Array.isArray(nodo.hijos) ? nodo.hijos.map(clonarSubarbolConNuevosIds) : []
      };
    }

    function clonarViviendaEnEdificio(raizEdificio, viviendaId, nuevoNombreOpcional = "") {
      if (!raizEdificio || !viviendaId) return raizEdificio;
      const hijos = Array.isArray(raizEdificio.hijos) ? raizEdificio.hijos : [];
      const idx = hijos.findIndex((h) => h.id === viviendaId && (h.tipo === "vivienda" || h.tipo === "unidad"));
      if (idx === -1) return raizEdificio;

      const origen = hijos[idx];
      const totalViv = hijos.filter((h) => h.tipo === "vivienda" || h.tipo === "unidad").length;
      const siguiente = String(totalViv + 1).padStart(2, "0");
      const nombreAuto = /^vivienda\s*\d+/i.test((origen.nombre || "").trim())
        ? origen.nombre.trim().replace(/^vivienda\s*\d+/i, `Vivienda ${siguiente}`)
        : `${origen.nombre || "Vivienda"} (Copia ${siguiente})`;

      const clon = {
        ...clonarSubarbolConNuevosIds(origen),
        nombre: nuevoNombreOpcional && nuevoNombreOpcional.trim() ? nuevoNombreOpcional.trim() : nombreAuto
      };

      return { ...raizEdificio, hijos: [...hijos.slice(0, idx + 1), clon, ...hijos.slice(idx + 1)] };
    }

    function crearSelectKs(valorActual, onChange) {
      const select = document.createElement("select");
      const actualNorm = normalizarKs(valorActual);
      KS_OPCIONES.forEach((op) => {
        const option = document.createElement("option");
        option.value = op.toFixed(1);
        option.textContent = op.toFixed(1);
        if (Math.abs(op - actualNorm) < 1e-6) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener("change", (e) => {
        const nuevoKs = normalizarKs(e.target.value);
        e.target.value = nuevoKs.toFixed(1);
        onChange?.(nuevoKs);
      });
      return select;
    }

    function renderizarArbolHtml(contenedor, raiz, resumenCalculo, callbacks, colapsados, filtro = "todas") {
      contenedor.replaceChildren();
      const metricasPorId = new Map();
      const indexar = (lista) => {
        if (!Array.isArray(lista)) return;
        for (const item of lista) {
          if (item?.id) metricasPorId.set(item.id, { instaladaW: item.instaladaW || 0, calculadaW: item.calculadaW || 0 });
          if (Array.isArray(item?.hijos)) indexar(item.hijos);
        }
      };
      indexar(resumenCalculo?.viviendas?.detalle);
      indexar(resumenCalculo?.serviciosComunes?.detalle);

      const simCfg = raiz.meta?.simultaneidadEdificio || {};
      const tieneRamasEdificio = Array.isArray(raiz.hijos) &&
        raiz.hijos.some((h) => ["vivienda", "unidad", "servicios_comunes", "servicio_comun"].includes(h.tipo));

      if (tieneRamasEdificio) {
        const barra = document.createElement("div");
        barra.className = "edificio-ks-bar";
        const lblViv = document.createElement("label");
        lblViv.textContent = "Ks Viviendas (0.1–1.0): ";
        lblViv.appendChild(crearSelectKs(simCfg.ksViviendas ?? 1.0, (v) => callbacks.onCambiarKsEdificio?.("ksViviendas", v)));
        const lblCom = document.createElement("label");
        lblCom.textContent = "Ks Servicios comunes (0.1–1.0): ";
        lblCom.appendChild(crearSelectKs(simCfg.ksServiciosComunes ?? 1.0, (v) => callbacks.onCambiarKsEdificio?.("ksServiciosComunes", v)));
        barra.append(lblViv, lblCom);
        contenedor.appendChild(barra);
      }

      function crearNodoElement(nodo) {
        const li = document.createElement("li");
        const fila = document.createElement("div");
        fila.className = "node-row";
        if (filtro !== "todas" && !coincideFiltro(nodo, filtro)) {
          fila.style.opacity = "0.45";
        }

        const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : [];
        const colapsado = colapsados.has(nodo.id);

        if (hijos.length > 0) {
          const btnToggle = document.createElement("button");
          btnToggle.type = "button";
          btnToggle.className = "toggle-btn";
          btnToggle.textContent = colapsado ? "▸" : "▾";
          btnToggle.addEventListener("click", () => {
            colapsado ? colapsados.delete(nodo.id) : colapsados.add(nodo.id);
            renderizarArbolHtml(contenedor, raiz, resumenCalculo, callbacks, colapsados, filtro);
          });
          fila.appendChild(btnToggle);
        } else {
          const sp = document.createElement("span");
          sp.className = "toggle-spacer";
          fila.appendChild(sp);
        }

        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = nodo.tipo;

        const titulo = document.createElement("strong");
        titulo.textContent = nodo.nombre || nodo.id;
        fila.append(badge, titulo);

        if (nodo.tipo === "receptor") {
          const meta = nodo.meta || {};
          const pW = Math.max(0, Number(meta.potenciaW) || 0);
          const cant = Math.max(0, Number(meta.cantidad) || 0);
          const ksAct = normalizarKs(meta.ks);
          const cosPhi = normalizarCosPhi(meta.cosPhi);
          const activo = meta.activo !== false;

          const chk = document.createElement("input");
          chk.type = "checkbox";
          chk.checked = activo;
          chk.addEventListener("change", (e) => callbacks.onToggleActivo?.(nodo.id, e.target.checked));

          const info = document.createElement("span");
          info.className = "node-meta";
          info.textContent = ` ${pW} W × ${cant} · Pcalc: ${Math.round(activo ? pW * cant * ksAct : 0)} W · cosφ ${cosPhi.toFixed(2)}${meta.spl ? " [SPL]" : ""} · Ks: `;

          fila.append(chk, info, crearSelectKs(ksAct, (v) => callbacks.onCambiarKsReceptor?.(nodo.id, v)));
        } else if (nodo.tipo === "ethernet") {
          const meta = nodo.meta || {};
          const ethInfo = document.createElement("span");
          ethInfo.className = "eth-meta";
          ethInfo.textContent = ` · ${meta.tomas || 1} RJ45 (${meta.categoriaCable || "Cat 6"}) · ${meta.metrosRtr || 0} m al RTR`;
          fila.appendChild(ethInfo);
        } else {
          const m = metricasPorId.get(nodo.id);
          if (m) {
            const subInfo = document.createElement("span");
            subInfo.className = "sub-meta";
            subInfo.textContent = ` · Inst: ${Math.round(m.instaladaW)} W | Calc: ${Math.round(m.calculadaW)} W`;
            fila.appendChild(subInfo);
          }
        }

        if (["planta", "vivienda", "servicios_comunes"].includes(nodo.tipo)) {
          const btnAddEst = document.createElement("button");
          btnAddEst.type = "button";
          btnAddEst.className = "node-btn btn-primary";
          btnAddEst.textContent = "+ Estancia";
          btnAddEst.addEventListener("click", () => callbacks.onAgregarEstancia?.(nodo.id));
          fila.appendChild(btnAddEst);
        }

        if (["planta", "vivienda", "servicios_comunes", "estancia"].includes(nodo.tipo)) {
          const btnAddInfra = document.createElement("button");
          btnAddInfra.type = "button";
          btnAddInfra.className = "node-btn";
          btnAddInfra.textContent = "+ Cuadro/RTR/Tierra";
          btnAddInfra.addEventListener("click", () => callbacks.onAgregarInfra?.(nodo.id));
          fila.appendChild(btnAddInfra);
        }

        if (TIPOS_CONTENEDOR.includes(nodo.tipo) && nodo.tipo !== "edificio") {
          const btnAddRec = document.createElement("button");
          btnAddRec.type = "button";
          btnAddRec.className = "node-btn btn-primary";
          btnAddRec.textContent = "+ Receptor";
          btnAddRec.addEventListener("click", () => callbacks.onAgregarReceptor?.(nodo.id));
          fila.appendChild(btnAddRec);
        }

        if (nodo.tipo === "vivienda" || nodo.tipo === "unidad") {
          const btnClone = document.createElement("button");
          btnClone.type = "button";
          btnClone.className = "node-btn btn-clone";
          btnClone.textContent = "Clonar";
          btnClone.addEventListener("click", () => callbacks.onClonarVivienda?.(nodo.id, nodo.nombre));
          fila.appendChild(btnClone);
        }

        const btnEdit = document.createElement("button");
        btnEdit.type = "button";
        btnEdit.className = "node-btn";
        btnEdit.textContent = "Editar";
        btnEdit.addEventListener("click", () => callbacks.onEditarNodo?.(nodo));
        fila.appendChild(btnEdit);

        if (nodo.id !== raiz.id) {
          const btnDel = document.createElement("button");
          btnDel.type = "button";
          btnDel.className = "node-btn btn-danger";
          btnDel.textContent = "Eliminar";
          btnDel.addEventListener("click", () => callbacks.onEliminarNodo?.(nodo.id, nodo.nombre));
          fila.appendChild(btnDel);
        }

        li.appendChild(fila);
        if (hijos.length > 0 && !colapsado) {
          const ul = document.createElement("ul");
          ul.className = "tree-list";
          hijos.forEach((h) => ul.appendChild(crearNodoElement(h)));
          li.appendChild(ul);
        }
        return li;
      }

      const ulRaiz = document.createElement("ul");
      ulRaiz.className = "tree-root";
      ulRaiz.appendChild(crearNodoElement(raiz));
      contenedor.appendChild(ulRaiz);
    }

    function renderizarTablaCircuitos(tbody, filas) {
      tbody.replaceChildren();
      filas.forEach((c) => {
        const tr = document.createElement("tr");
        [
          c.circuito,
          String(c.receptores),
          `${c.instaladaKw} kW`,
          `${c.calculadaKw} kW`,
          `${c.aparenteKva} kVA`,
          `${c.intensidadRefA} A`,
          c.fasesYSpl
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
        if (!f.activo) tr.style.opacity = "0.55";
        [
          f.nombre,
          f.ubicacion,
          f.categoria,
          f.potenciaText,
          f.cantidadText,
          f.ksText,
          f.cosPhiText,
          f.calcText,
          f.fases,
          f.circuito,
          f.extras
        ].forEach((txt) => {
          const td = document.createElement("td");
          td.textContent = txt;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }

    function cargarEstadoInicial() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.proyectos) && parsed.proyectos.length > 0) {
            const act = parsed.proyectos.some((p) => p.id === parsed.proyectoActivoId)
              ? parsed.proyectoActivoId
              : parsed.proyectos[0].id;
            return { proyectos: parsed.proyectos, proyectoActivoId: act, colapsados: new Set(), filtro: "todas" };
          }
        }
      } catch (_) {}
      return {
        proyectos: structuredClone(PROYECTOS_INICIALES),
        proyectoActivoId: PROYECTOS_INICIALES[0].id,
        colapsados: new Set(),
        filtro: "todas"
      };
    }

    const estadoApp = cargarEstadoInicial();
    document.getElementById("filtro-categoria").value = estadoApp.filtro;

    function obtenerProyectoActivo() {
      return estadoApp.proyectos.find((p) => p.id === estadoApp.proyectoActivoId) || estadoApp.proyectos[0];
    }

    function actualizarProyectoActivo(transformadorFn) {
      estadoApp.proyectos = estadoApp.proyectos.map((p) =>
        p.id === estadoApp.proyectoActivoId ? transformadorFn(p) : p
      );
    }

    function guardarEnStorage() {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ proyectos: estadoApp.proyectos, proyectoActivoId: estadoApp.proyectoActivoId })
        );
        document.getElementById("estado-persistencia").textContent = "Guardado en localStorage";
      } catch (_) {
        document.getElementById("estado-persistencia").textContent = "";
      }
    }

    const selectEditKs = document.getElementById("edit-ks");
    KS_OPCIONES.forEach((op) => {
      const opt = document.createElement("option");
      opt.value = op.toFixed(1);
      opt.textContent = op.toFixed(1);
      selectEditKs.appendChild(opt);
    });

    function abrirEditorNodo(nodo) {
      const form = document.getElementById("form-editar-nodo");
      document.getElementById("editor-vacio").hidden = true;
      document.getElementById("edit-nodo-id").value = nodo.id;
      document.getElementById("edit-nombre").value = nodo.nombre || "";

      const esReceptor = nodo.tipo === "receptor";
      document.getElementById("edit-campos-receptor").hidden = !esReceptor;

      if (esReceptor) {
        const meta = nodo.meta || {};
        document.getElementById("edit-categoria").value = meta.categoria || "enchufe_general";
        document.getElementById("edit-potencia-w").value = Number(meta.potenciaW) || 0;
        document.getElementById("edit-cantidad").value = Math.max(1, Number(meta.cantidad) || 1);
        selectEditKs.value = normalizarKs(meta.ks).toFixed(1);
        document.getElementById("edit-cosphi").value = normalizarCosPhi(meta.cosPhi).toFixed(2);

        const fasesLista = Array.isArray(meta.fases) ? meta.fases.map((f) => String(f).toUpperCase()) : [];
        const esTri = meta.sistemaAlimentacion === "trifasico" || ["L1", "L2", "L3"].every((f) => fasesLista.includes(f));
        document.getElementById("edit-sistema-fase").value = esTri ? "TRIFASICO" : (fasesLista[0] || "L1");

        document.getElementById("edit-circuito").value = meta.circuito || "";
        document.getElementById("edit-activo").checked = meta.activo !== false;
        document.getElementById("edit-spl").checked = Boolean(meta.spl);

        const domotizado = Boolean(meta.domotizado);
        document.getElementById("edit-domotizado").checked = domotizado;
        document.getElementById("edit-domotica-protocolo").value = meta.domoticaProtocolo || "ninguno";
        document.getElementById("edit-domotica-tipo").value = meta.domoticaTipo || "ninguno";
        document.getElementById("edit-domotica-direccion").value = meta.domoticaDireccion || "";

        document.getElementById("edit-telecom-servicio").value = meta.telecomServicio || "ninguno";
        document.getElementById("edit-telecom-toma").value = meta.telecomToma || "ninguna";
        document.getElementById("edit-telecom-cantidad-tomas").value = Number(meta.telecomCantidadTomas) || 0;

        const usbModo = meta.usbModo || (Array.isArray(meta.usbPuertos) && meta.usbPuertos.length ? meta.usbPuertos.join("+") : "ninguno");
        document.getElementById("edit-usb-modo").value = usbModo;
        document.getElementById("edit-usb-potencia-w").value = Number(meta.usbPotenciaW) || 0;

        const modoAlim = meta.modoAlimentacion || (meta.conexion === "conexion_fija_bornero" ? "conexion_fija" : "230v");
        document.getElementById("edit-modo-alimentacion").value = modoAlim;
        document.getElementById("edit-enlace-ethernet-rtr").checked = Boolean(meta.enlaceEthernetRtr);
        document.getElementById("edit-metros-rtr").value = Number(meta.metrosRtr) || 0;
      }

      form.hidden = false;
    }

    document.getElementById("btn-cancelar-edicion").addEventListener("click", () => {
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
    });

    document.getElementById("form-editar-nodo").addEventListener("submit", (e) => {
      e.preventDefault();
      const nodoId = document.getElementById("edit-nodo-id").value;
      const nombre = document.getElementById("edit-nombre").value;
      const recVisible = !document.getElementById("edit-campos-receptor").hidden;
      const parche = { nombre };

      if (recVisible) {
        const selFase = document.getElementById("edit-sistema-fase").value;
        const esTri = selFase === "TRIFASICO";
        const usbModo = document.getElementById("edit-usb-modo").value;
        const modoAlimentacion = document.getElementById("edit-modo-alimentacion").value;
        const domotizado = document.getElementById("edit-domotizado").checked;

        parche.meta = {
          categoria: document.getElementById("edit-categoria").value,
          potenciaW: Number(document.getElementById("edit-potencia-w").value),
          cantidad: Number(document.getElementById("edit-cantidad").value),
          ks: normalizarKs(selectEditKs.value),
          cosPhi: normalizarCosPhi(document.getElementById("edit-cosphi").value),
          sistemaAlimentacion: esTri ? "trifasico" : "monofasico",
          fases: esTri ? ["L1", "L2", "L3"] : [selFase],
          circuito: document.getElementById("edit-circuito").value.trim(),
          activo: document.getElementById("edit-activo").checked,
          spl: document.getElementById("edit-spl").checked,
          domotizado,
          domoticaProtocolo: domotizado ? document.getElementById("edit-domotica-protocolo").value : "ninguno",
          domoticaTipo: domotizado ? document.getElementById("edit-domotica-tipo").value : "ninguno",
          domoticaDireccion: domotizado ? document.getElementById("edit-domotica-direccion").value.trim() : "",
          telecomServicio: document.getElementById("edit-telecom-servicio").value,
          telecomToma: document.getElementById("edit-telecom-toma").value,
          telecomCantidadTomas: Math.max(0, Number(document.getElementById("edit-telecom-cantidad-tomas").value) || 0),
          usbModo,
          usbPuertos: usbModo === "ninguno" ? [] : usbModo.split("+"),
          usbPotenciaW: usbModo === "ninguno" ? 0 : Number(document.getElementById("edit-usb-potencia-w").value) || 0,
          modoAlimentacion,
          alimentacionLocal230V: modoAlimentacion === "230v",
          enlaceEthernetRtr: document.getElementById("edit-enlace-ethernet-rtr").checked,
          metrosRtr: Number(document.getElementById("edit-metros-rtr").value) || 0
        };
      }

      actualizarProyectoActivo((proy) => actualizarNodoPorId(proy, nodoId, parche));
      e.target.hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      refrescarApp();
    });

    const selectProyecto = document.getElementById("select-proyecto");

    function sincronizarSelectorProyectos() {
      selectProyecto.replaceChildren();
      estadoApp.proyectos.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.nombre || p.id;
        if (p.id === estadoApp.proyectoActivoId) opt.selected = true;
        selectProyecto.appendChild(opt);
      });
    }

    function guardarLimitesEnProyecto() {
      const kwVal = document.getElementById("cfg-limite-kw").value.trim();
      const ampVal = document.getElementById("cfg-calibre-a").value.trim();
      const critVal = document.getElementById("cfg-criterio-fase").value;
      const pctVal = Math.min(99, Math.max(50, Number(document.getElementById("cfg-umbral-pct").value) || 80));

      actualizarProyectoActivo((p) => ({
        ...p,
        meta: {
          ...(p.meta || {}),
          limitesCarga: {
            limitePotenciaKw: kwVal === "" ? null : Math.max(0, Number(kwVal) || 0),
            calibreAmperios: ampVal === "" ? null : Math.max(0, Number(ampVal) || 0),
            criterioFase: critVal,
            umbralPreventivoPct: pctVal
          }
        }
      }));
      refrescarApp();
    }

    ["cfg-limite-kw", "cfg-calibre-a", "cfg-criterio-fase", "cfg-umbral-pct"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", guardarLimitesEnProyecto);
    });

    document.getElementById("btn-limpiar-limites")?.addEventListener("click", () => {
      actualizarProyectoActivo((p) => ({
        ...p,
        meta: {
          ...(p.meta || {}),
          limitesCarga: { limitePotenciaKw: null, calibreAmperios: null, criterioFase: "fase_230v", umbralPreventivoPct: 80 }
        }
      }));
      refrescarApp();
    });

    document.getElementById("filtro-categoria").addEventListener("change", (e) => {
      estadoApp.filtro = e.target.value;
      refrescarApp();
    });

    selectProyecto.addEventListener("change", (e) => {
      estadoApp.proyectoActivoId = e.target.value;
      estadoApp.colapsados.clear();
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      refrescarApp();
    });

    document.getElementById("btn-nuevo-proyecto").addEventListener("click", () => {
      const nombre = prompt("Nombre del nuevo proyecto:", "Nuevo Proyecto Eléctrico");
      if (!nombre || !nombre.trim()) return;
      const tipo = confirm("¿Es un edificio residencial? (Aceptar = Edificio, Cancelar = Vivienda)") ? "edificio" : "vivienda";
      const nuevoId = generarIdUnico("proj");
      const nuevoProyecto = {
        id: nuevoId,
        tipo,
        nombre: nombre.trim(),
        meta: {
          sistemaAlimentacion: "trifasico",
          tensionCompuestaV: 400,
          tensionSimpleV: 230,
          simultaneidadEdificio: { modoCalculo: "personalizado", ksViviendas: 0.7, ksServiciosComunes: 0.6 },
          limitesCarga: { limitePotenciaKw: null, calibreAmperios: null, criterioFase: "fase_230v", umbralPreventivoPct: 80 }
        },
        hijos: tipo === "edificio"
          ? [
              { id: generarIdUnico("srv"), tipo: "servicios_comunes", nombre: "Servicios comunes", meta: {}, hijos: [] },
              { id: generarIdUnico("viv"), tipo: "vivienda", nombre: "Vivienda 01", meta: {}, hijos: [] }
            ]
          : [crearNodoEstancia({ nombre: "Planta Baja", plantilla: "estancia_general" })]
      };
      estadoApp.proyectos = [...estadoApp.proyectos, nuevoProyecto];
      estadoApp.proyectoActivoId = nuevoId;
      estadoApp.colapsados.clear();
      refrescarApp();
    });

    document.getElementById("btn-duplicar-proyecto").addEventListener("click", () => {
      const actual = obtenerProyectoActivo();
      if (!actual) return;
      const sugerido = `${actual.nombre || "Proyecto"} (Copia)`;
      const nombreCopia = prompt("Nombre para el proyecto duplicado:", sugerido);
      if (nombreCopia === null) return;
      const clonado = {
        ...clonarSubarbolConNuevosIds(actual),
        id: generarIdUnico("proj"),
        nombre: nombreCopia.trim() || sugerido
      };
      estadoApp.proyectos = [...estadoApp.proyectos, clonado];
      estadoApp.proyectoActivoId = clonado.id;
      estadoApp.colapsados.clear();
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      document.getElementById("estado-json").textContent = `Proyecto duplicado: ${clonado.nombre}`;
      refrescarApp();
    });

    document.getElementById("btn-renombrar-proyecto").addEventListener("click", () => {
      const actual = obtenerProyectoActivo();
      if (!actual) return;
      const nuevoNombre = prompt("Nuevo nombre del proyecto:", actual.nombre || "");
      if (!nuevoNombre || !nuevoNombre.trim()) return;
      actualizarProyectoActivo((p) => ({ ...p, nombre: nuevoNombre.trim() }));
      document.getElementById("estado-json").textContent = `Proyecto renombrado a: ${nuevoNombre.trim()}`;
      refrescarApp();
    });

    document.getElementById("btn-eliminar-proyecto").addEventListener("click", () => {
      if (estadoApp.proyectos.length <= 1) {
        alert("Debe existir al menos un proyecto activo. Crea o duplica otro antes de eliminar este.");
        return;
      }
      const actual = obtenerProyectoActivo();
      if (!actual) return;
      if (!confirm(`¿Eliminar definitivamente el proyecto "${actual.nombre || actual.id}"?`)) return;
      estadoApp.proyectos = estadoApp.proyectos.filter((p) => p.id !== actual.id);
      estadoApp.proyectoActivoId = estadoApp.proyectos[0].id;
      estadoApp.colapsados.clear();
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      document.getElementById("estado-json").textContent = `Proyecto eliminado: ${actual.nombre}`;
      refrescarApp();
    });

    document.getElementById("btn-exportar-todos").addEventListener("click", () => {
      try {
        const paquete = {
          aplicacion: "BALELECT",
          exportadoEn: new Date().toISOString(),
          proyectoActivoId: estadoApp.proyectoActivoId,
          proyectos: estadoApp.proyectos
        };
        const fecha = new Date().toISOString().slice(0, 10);
        const nombreArchivo = `balelect-todos-los-proyectos-${fecha}.json`;
        descargarTexto(JSON.stringify(paquete, null, 2), nombreArchivo, "application/json;charset=utf-8");
        document.getElementById("estado-json").textContent = `Exportados ${estadoApp.proyectos.length} proyectos: ${nombreArchivo}`;
      } catch (err) {
        document.getElementById("estado-json").textContent = `Error: ${err.message}`;
      }
    });

    document.getElementById("btn-exportar-json").addEventListener("click", () => {
      try {
        const proy = obtenerProyectoActivo();
        const nombreArchivo = `${slugify(proy.nombre)}.json`;
        descargarTexto(JSON.stringify(proy, null, 2), nombreArchivo, "application/json;charset=utf-8");
        document.getElementById("estado-json").textContent = `Exportado: ${nombreArchivo}`;
      } catch (err) {
        document.getElementById("estado-json").textContent = `Error: ${err.message}`;
      }
    });

    document.getElementById("btn-cargar-json").addEventListener("click", () => {
      document.getElementById("input-cargar-json").click();
    });

    document.getElementById("input-cargar-json").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const textoJson = await file.text();
        if (textoJson.length > 5 * 1024 * 1024) {
          document.getElementById("estado-json").textContent = "El archivo JSON supera el límite permitido (5 MB).";
          return;
        }
        const datos = JSON.parse(textoJson);
        const normalizarArbol = (n, profundidad = 0) => {
          if (!n || typeof n !== "object" || profundidad > 25) return null;
          const hijosSanos = Array.isArray(n.hijos)
            ? n.hijos.map((h) => normalizarArbol(h, profundidad + 1)).filter(Boolean)
            : [];
          const nombreLimpio = typeof n.nombre === "string" && n.nombre.trim()
            ? n.nombre.trim().slice(0, 180)
            : "Elemento sin nombre";
          return {
            ...n,
            id: typeof n.id === "string" && n.id.trim() ? n.id.trim().slice(0, 80) : generarIdUnico(n.tipo || "nodo"),
            nombre: nombreLimpio,
            meta: n.tipo === "receptor"
              ? { ...(n.meta || {}), ks: normalizarKs(n.meta?.ks ?? 1.0), cosPhi: normalizarCosPhi(n.meta?.cosPhi ?? 0.95) }
              : { ...(n.meta || {}) },
            hijos: hijosSanos
          };
        };

        if (datos && Array.isArray(datos.proyectos) && datos.proyectos.length > 0) {
          const validos = datos.proyectos.filter((p) => p && p.tipo && Array.isArray(p.hijos)).map(normalizarArbol);
          if (validos.length === 0) {
            document.getElementById("estado-json").textContent = "JSON múltiple sin proyectos válidos.";
            return;
          }
          validos.forEach((imp) => {
            const idx = estadoApp.proyectos.findIndex((p) => p.id === imp.id);
            if (idx >= 0) estadoApp.proyectos[idx] = imp;
            else estadoApp.proyectos = [...estadoApp.proyectos, imp];
          });
          estadoApp.proyectoActivoId = validos.some((p) => p.id === datos.proyectoActivoId)
            ? datos.proyectoActivoId
            : validos[0].id;
          estadoApp.colapsados.clear();
          refrescarApp();
          document.getElementById("estado-json").textContent = `Cargados ${validos.length} proyectos desde ${file.name}`;
          return;
        }

        if (!datos || typeof datos !== "object" || !datos.tipo || !Array.isArray(datos.hijos)) {
          document.getElementById("estado-json").textContent = "JSON inválido: falta 'tipo' o 'hijos'.";
          return;
        }
        const importado = normalizarArbol(datos);
        const idxExistente = estadoApp.proyectos.findIndex((p) => p.id === importado.id);
        if (idxExistente >= 0) {
          estadoApp.proyectos[idxExistente] = importado;
        } else {
          estadoApp.proyectos = [...estadoApp.proyectos, importado];
        }
        estadoApp.proyectoActivoId = importado.id;
        estadoApp.colapsados.clear();
        refrescarApp();
        document.getElementById("estado-json").textContent = `Cargado: ${file.name}`;
      } catch (err) {
        document.getElementById("estado-json").textContent = `Error al leer JSON: ${err.message}`;
      }
    });

    document.getElementById("btn-restaurar-ejemplo").addEventListener("click", () => {
      if (!confirm("¿Restaurar los proyectos iniciales y borrar los cambios guardados en localStorage?")) return;
      localStorage.removeItem(STORAGE_KEY);
      estadoApp.proyectos = structuredClone(PROYECTOS_INICIALES);
      estadoApp.proyectoActivoId = PROYECTOS_INICIALES[0].id;
      estadoApp.colapsados.clear();
      document.getElementById("form-editar-nodo").hidden = true;
      document.getElementById("editor-vacio").hidden = false;
      document.getElementById("estado-json").textContent = "Ejemplos restaurados.";
      refrescarApp();
    });

    function refrescarApp() {
      sincronizarSelectorProyectos();
      const proy = obtenerProyectoActivo();
      document.getElementById("titulo-proyecto").textContent = proy.nombre || "BALELECT";
      document.getElementById("subtitulo-proyecto").textContent =
        `Tipo: ${proy.tipo} · Sistema: ${proy.meta?.sistemaAlimentacion || "trifasico"}`;

      const resumen = calcularPotenciaEdificio(proy);
      const fases = calcularRepartoFases(proy);
      const limites = obtenerLimitesActivos(proy);
      const splInfo = evaluarCargaSpl(proy, limites.limiteTotalW);
      const t = resumen.totales;

      const factorPreventivo = limites.umbralPreventivoPct / 100;
      const superaTotal = limites.limiteTotalW !== null && t.potenciaEdificioW > limites.limiteTotalW;
      const preventivoTotal =
        !superaTotal &&
        limites.limiteTotalW !== null &&
        t.potenciaEdificioW >= limites.limiteTotalW * factorPreventivo;

      const fasesExcedidas = ["L1", "L2", "L3"].filter(
        (f) => limites.limiteFaseW !== null && fases[f] > limites.limiteFaseW
      );
      const fasesPreventivas = ["L1", "L2", "L3"].filter(
        (f) =>
          !fasesExcedidas.includes(f) &&
          limites.limiteFaseW !== null &&
          fases[f] >= limites.limiteFaseW * factorPreventivo
      );

      const kpiGrid = document.getElementById("kpi-resumen");
      kpiGrid.replaceChildren();
      [
        ["Potencia instalada", `${(t.instaladaW / 1000).toFixed(2)} kW`, "normal"],
        ["Potencia calculada (Ks)", `${(t.potenciaEdificioW / 1000).toFixed(2)} kW`, superaTotal ? "exceso" : (preventivoTotal ? "preventivo" : "normal")],
        ["Potencia aparente / cos φ", `${(t.potenciaAparenteVa / 1000).toFixed(2)} kVA · ${t.cosPhiMedio.toFixed(2)}`, "normal"],
        [`Intensidad ref. (${t.esTrifasico ? "400V" : "230V"})`, `${t.intensidadLineaA.toFixed(1)} A`, superaTotal ? "exceso" : (preventivoTotal ? "preventivo" : "normal")],
        ["Tomas RJ45 Cat 6", `${t.totalTomasEthernet} (${t.totalMetrosEthernetRtr} m RTR)`, "normal"]
      ].forEach(([lbl, val, estado]) => {
        const div = document.createElement("div");
        div.className = estado === "exceso" ? "kpi kpi--exceso" : (estado === "preventivo" ? "kpi kpi--preventivo" : "kpi");
        const s = document.createElement("span");
        s.textContent = lbl;
        const st = document.createElement("strong");
        st.textContent = val;
        div.append(s, st);
        kpiGrid.appendChild(div);
      });

      const fasesBar = document.getElementById("fases-resumen");
      fasesBar.replaceChildren();
      [
        ["L1", "Fase L1", `${(fases.L1 / 1000).toFixed(2)} kW`],
        ["L2", "Fase L2", `${(fases.L2 / 1000).toFixed(2)} kW`],
        ["L3", "Fase L3", `${(fases.L3 / 1000).toFixed(2)} kW`],
        [null, "Desequilibrio máx.", `${Math.round(fases.desequilibrioW)} W`]
      ].forEach(([codFase, lbl, val]) => {
        const div = document.createElement("div");
        const excedida = codFase && fasesExcedidas.includes(codFase);
        const preventiva = codFase && fasesPreventivas.includes(codFase);
        div.className = excedida ? "fase-card fase-card--exceso" : (preventiva ? "fase-card fase-card--preventivo" : "fase-card");
        div.textContent = `${lbl}: ${val}`;
        fasesBar.appendChild(div);
      });

      const cfgLim = proy.meta?.limitesCarga || {};
      document.getElementById("cfg-limite-kw").value = cfgLim.limitePotenciaKw ?? "";
      document.getElementById("cfg-calibre-a").value = cfgLim.calibreAmperios ?? "";
      document.getElementById("cfg-criterio-fase").value = cfgLim.criterioFase || "fase_230v";
      document.getElementById("cfg-umbral-pct").value = limites.umbralPreventivoPct;

      const banner = document.getElementById("aviso-limites");
      const mensajesExceso = [];
      const mensajesPreventivo = [];

      if (superaTotal) {
        mensajesExceso.push(
          `Potencia calculada (${(t.potenciaEdificioW / 1000).toFixed(2)} kW) supera el límite total (${(limites.limiteTotalW / 1000).toFixed(2)} kW).`
        );
      } else if (preventivoTotal) {
        mensajesPreventivo.push(
          `Potencia calculada (${(t.potenciaEdificioW / 1000).toFixed(2)} kW) supera el ${limites.umbralPreventivoPct}% del límite total (${(limites.limiteTotalW / 1000).toFixed(2)} kW).`
        );
      }

      if (fasesExcedidas.length > 0) {
        mensajesExceso.push(
          `Superado límite por fase (${(limites.limiteFaseW / 1000).toFixed(2)} kW) en: ${fasesExcedidas.join(", ")}.`
        );
      }
      if (fasesPreventivas.length > 0) {
        mensajesPreventivo.push(
          `Superado el ${limites.umbralPreventivoPct}% del límite por fase en: ${fasesPreventivas.join(", ")}.`
        );
      }

      if (mensajesExceso.length > 0) {
        banner.className = "alerta-banner";
        banner.textContent = `⚠️ EXCESO DE CARGA — ${mensajesExceso.join(" ")}`;
      } else if (mensajesPreventivo.length > 0) {
        banner.className = "alerta-banner alerta-banner--preventivo";
        banner.textContent = `🟡 AVISO PREVENTIVO (${limites.umbralPreventivoPct}%) — ${mensajesPreventivo.join(" ")}`;
      } else {
        banner.className = "alerta-banner alerta-banner--ok";
        banner.textContent =
          limites.limiteTotalW !== null || limites.limiteFaseW !== null
            ? "Dentro de los límites configurados de potencia / calibre."
            : "Sin límites de potencia o calibre configurados.";
      }

      const avisoSpl = document.getElementById("aviso-spl");
      if (splInfo.cantidadEquiposSpl === 0) {
        avisoSpl.hidden = true;
      } else if (limites.limiteTotalW === null) {
        avisoSpl.hidden = false;
        avisoSpl.className = "alerta-banner alerta-banner--info";
        avisoSpl.textContent =
          `ℹ️ SPL (${splInfo.cantidadEquiposSpl} eq.): demanda calculada ${(splInfo.splCalculadaW / 1000).toFixed(2)} kW ` +
          `(pico nominal ${(splInfo.splNominalW / 1000).toFixed(2)} kW). Configura un límite en kW o calibre (A) para comprobar la potencia disponible.`;
      } else if (splInfo.superaDisponible) {
        avisoSpl.hidden = false;
        avisoSpl.className = "alerta-banner";
        avisoSpl.textContent =
          `⚡ AVISO SPL — Los cargadores VE con SPL (${(splInfo.splCalculadaW / 1000).toFixed(2)} kW calc. / ` +
          `${(splInfo.splNominalW / 1000).toFixed(2)} kW nominal) superan la potencia disponible para SPL ` +
          `(${(splInfo.potenciaDisponibleParaSplW / 1000).toFixed(2)} kW libres tras restar ${(splInfo.potenciaSinSplW / 1000).toFixed(2)} kW de otras cargas). ` +
          `Exceso calculado: ${(splInfo.excesoCalculadoW / 1000).toFixed(2)} kW (requiere modulación/recorte dinámico SPL).`;
      } else {
        avisoSpl.hidden = false;
        avisoSpl.className = "alerta-banner alerta-banner--ok";
        avisoSpl.textContent =
          `✅ SPL OK — Demanda calculada ${(splInfo.splCalculadaW / 1000).toFixed(2)} kW dentro del margen disponible ` +
          `(${(splInfo.potenciaDisponibleParaSplW / 1000).toFixed(2)} kW libres).`;
      }

      renderizarArbolHtml(
        document.getElementById("arbol-contenedor"),
        proy,
        resumen,
        {
          onCambiarKsReceptor: (id, ks) => {
            actualizarProyectoActivo((p) => actualizarNodoPorId(p, id, { meta: { ks } }));
            refrescarApp();
          },
          onCambiarKsEdificio: (campo, ks) => {
            actualizarProyectoActivo((p) => ({
              ...p,
              meta: {
                ...(p.meta || {}),
                simultaneidadEdificio: {
                  ...((p.meta && p.meta.simultaneidadEdificio) || {}),
                  [campo]: normalizarKs(ks)
                }
              }
            }));
            refrescarApp();
          },
          onToggleActivo: (id, activo) => {
            actualizarProyectoActivo((p) => actualizarNodoPorId(p, id, { meta: { activo } }));
            refrescarApp();
          },
          onAgregarEstancia: (parentId) => {
            const nombre = prompt("Nombre de la estancia:", "Estancia nueva");
            if (!nombre || !nombre.trim()) return;
            const plantilla = prompt(
              "Plantilla (estancia_general | habitacion | cocina_salon | bano_aseo | cuarto_tecnico | garaje_ve):",
              "estancia_general"
            ) || "estancia_general";
            actualizarProyectoActivo((p) =>
              insertarHijoPorId(p, parentId, crearNodoEstancia({ nombre: nombre.trim(), plantilla: plantilla.trim() }))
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
          onClonarVivienda: (vivId, nombreOrig) => {
            const resp = prompt(`Nombre para la copia de "${nombreOrig}" (vacío = automático):`, "");
            if (resp === null) return;
            actualizarProyectoActivo((p) => clonarViviendaEnEdificio(p, vivId, resp));
            refrescarApp();
          },
          onEditarNodo: (nodo) => abrirEditorNodo(nodo),
          onEliminarNodo: (id, nombre) => {
            if (!confirm(`¿Eliminar "${nombre || id}"?`)) return;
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

    refrescarApp();


    // === TEMA VISUAL (Claro / Del sistema / Gris oscuro / Oscuro) & REBT (RD 842/2002) ===
    const TEMAS_COLOR = ["sistema", "claro", "gris_oscuro", "oscuro"];
    const REBT_REF = {
      reglamento: "RD 842/2002 (act. 03/09/2025, BOE-A-2002-18099)",
      itc02: "Resolución de 20 de marzo de 2025 (coexistencia general hasta 01/10/2025; plazos en tabla)",
      minBasicaW: 5750,
      minElevadaW: 9200,
      supElevadaM2: 160,
      poderCorteMinA: 4500,
      sensDifAltaMa: 30,
      seguroIbtbEur: 600000,
      seguroIbteEur: 900000
    };

    function normalizarTemaColor(t) {
      return TEMAS_COLOR.includes(t) ? t : "sistema";
    }

    function aplicarTemaColor(tema) {
      const val = normalizarTemaColor(tema);
      document.documentElement.setAttribute("data-theme", val);
      const sel = document.getElementById("cfg-tema-color");
      if (sel && sel.value !== val) sel.value = val;
    }

    function simViviendasItc10(n) {
      const k = Math.max(0, Math.floor(Number(n) || 0));
      if (k === 0) return 0;
      const map = {
        1: 1, 2: 2, 3: 3, 4: 3.8, 5: 4.6, 6: 5.4, 7: 6.2, 8: 7, 9: 7.8, 10: 8.5,
        11: 9.2, 12: 9.9, 13: 10.6, 14: 11.3, 15: 11.9, 16: 12.5, 17: 13.1, 18: 13.7,
        19: 14.3, 20: 14.8, 21: 15.3
      };
      return map[k] !== undefined ? map[k] : 15.3 + (k - 21) * 0.5;
    }

    function resumirEstadoRebt(proy, resumen, limites) {
      const m = proy?.meta || {};
      const tip = m.rebtTipologia || "vivienda_unifamiliar";
      const sup = Math.max(0, Number(m.superficieM2) || 0);
      const nViv = Math.max(0, Math.floor(Number(m.numViviendas) || 0));
      const pCalcKw = (resumen?.calculadaW || 0) / 1000;
      const pInstKw = (resumen?.instaladaW || 0) / 1000;
      const notas = [];

      if (tip === "vivienda_unifamiliar") {
        const elevada = sup > REBT_REF.supElevadaM2 || pCalcKw >= REBT_REF.minElevadaW / 1000;
        const minKw = elevada ? 9.2 : 5.75;
        notas.push(
          `ITC-BT-10: ${elevada ? "Electrificación elevada (mín. 9,20 kW)" : "Electrificación básica (mín. 5,75 kW)"} · Calc: ${pCalcKw.toFixed(2)} kW${pCalcKw < minKw ? " (bajo mínimo ref.)" : ""} · Proyecto si > 50 kW (ITC-BT-04 f).`
        );
      } else if (tip === "edificio_viviendas") {
        const fs = simViviendasItc10(nViv || 1);
        notas.push(
          `ITC-BT-10 / BT-04 e: ${nViv || 1} viv. · Coef. simultaneidad ref. = ${fs.toFixed(1)} · Calc: ${pCalcKw.toFixed(2)} kW · Proyecto e insp. periódica cada 10 años si > 100 kW por CGP (ITC-BT-05).`
        );
      } else if (tip === "industria") {
        notas.push(
          `ITC-BT-04 a / BT-05 a: Inst. ${pInstKw.toFixed(2)} kW · ${pInstKw > 20 ? "Proyecto (> 20 kW)" : "MTD (≤ 20 kW)"} · Insp. inicial OC y periódica cada 5 años si > 100 kW.`
        );
      } else if (tip === "publica_concurrencia") {
        notas.push(
          `ITC-BT-04 i / BT-05 b: Pública concurrencia — Proyecto sin límite, inspección inicial OC e inspección periódica cada 5 años.`
        );
      } else if (tip === "garaje_ve") {
        notas.push(
          `ITC-BT-04 g,h,n,z / BT-52: Verifica proyecto (VE > 50 kW, exterior > 10 kW, modo 4, garaje ventilación forzada o > 5 plazas ventilación natural) e insp. periódica cada 5 años (ITC-BT-05).`
        );
      } else {
        notas.push(
          `ITC-BT-10 / BT-04: Inst. ${pInstKw.toFixed(2)} kW · Calc. ${pCalcKw.toFixed(2)} kW · Normas UNE: ${REBT_REF.itc02}.`
        );
      }

      if (limites?.calibreAmperios) {
        notas.push(
          `ITC-BT-17: IGA ${limites.calibreAmperios} A · Poder de corte mín. ≥ ${REBT_REF.poderCorteMinA} A · Diferencial alta sensibilidad ≤ ${REBT_REF.sensDifAltaMa} mA.`
        );
      }

      return notas.join("  |  ");
    }

    (function initTemaYRebt() {
      const selTema = document.getElementById("cfg-tema-color");
      if (selTema) {
        selTema.addEventListener("change", (e) => {
          const elegido = normalizarTemaColor(e.target.value);
          actualizarProyectoActivo((p) => ({
            ...p,
            meta: { ...(p.meta || {}), temaColor: elegido }
          }));
          aplicarTemaColor(elegido);
          guardarEnStorage();
        });
      }

      const selTip = document.getElementById("cfg-rebt-tipologia");
      if (selTip) {
        selTip.addEventListener("change", (e) => {
          actualizarProyectoActivo((p) => ({
            ...p,
            meta: { ...(p.meta || {}), rebtTipologia: e.target.value }
          }));
          refrescarApp();
        });
      }

      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        const proy = typeof obtenerProyectoActivo === "function" ? obtenerProyectoActivo() : null;
        if (normalizarTemaColor(proy?.meta?.temaColor) === "sistema") {
          aplicarTemaColor("sistema");
        }
      });

      const origRefrescar = refrescarApp;
      refrescarApp = function refrescarAppConTemaYRebt() {
        origRefrescar();
        const proy = obtenerProyectoActivo();
        const m = proy?.meta || {};
        aplicarTemaColor(m.temaColor || "sistema");
        if (selTip) selTip.value = m.rebtTipologia || "vivienda_unifamiliar";
        const avisoRebt = document.getElementById("aviso-rebt");
        if (avisoRebt) {
          const res = calcularPotenciaEdificio(proy);
          const lim = obtenerLimitesActivos(proy);
          avisoRebt.hidden = false;
          avisoRebt.textContent = resumirEstadoRebt(proy, res, lim);
        }
      };

      refrescarApp();
    })();
