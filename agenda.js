// Agenda y tarifario de Nomad Sky, leídos desde Google Sheets.
//
// En la planilla: Archivo > Compartir > Publicar en la web > elegir la pestaña
// y el formato "Valores separados por comas (.csv)". Pegar cada enlace acá.
// Mientras estén vacíos, la web muestra datos de ejemplo.
const CONFIG = {
    fechasCsv: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSETjSYQRuyIBKVELD93Am5pzvZEDKo8yaFTbZQbP0lKyOul4au9fLFjVYweztiLcbWSLVTCQ6ok1Ow/pub?gid=741589064&single=true&output=csv',
    tarifasCsv: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSETjSYQRuyIBKVELD93Am5pzvZEDKo8yaFTbZQbP0lKyOul4au9fLFjVYweztiLcbWSLVTCQ6ok1Ow/pub?gid=371565043&single=true&output=csv',
    whatsapp: '5492921470886'
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const ESTADOS = { disponible: 'Disponible', reservado: 'Reservado', suspendido: 'Suspendido' };

// Convierte un CSV (con comillas, comas y saltos de línea) en una lista de objetos.
function leerCsv(texto) {
    const filas = [];
    let fila = [], celda = '', comillas = false;
    for (let i = 0; i < texto.length; i++) {
        const c = texto[i];
        if (comillas) {
            if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; }
            else if (c === '"') comillas = false;
            else celda += c;
        } else if (c === '"') comillas = true;
        else if (c === ',') { fila.push(celda); celda = ''; }
        else if (c === '\n') { fila.push(celda); filas.push(fila); fila = []; celda = ''; }
        else if (c !== '\r') celda += c;
    }
    fila.push(celda);
    filas.push(fila);

    const titulos = filas.shift().map(t => t.replace('﻿', '').trim().toLowerCase());
    return filas
        .filter(f => f.some(v => v.trim()))
        .map(f => Object.fromEntries(titulos.map((t, i) => [t, (f[i] || '').trim()])));
}

const clave = (anio, mes, dia) => `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
const claveDeFecha = f => clave(f.getFullYear(), f.getMonth(), f.getDate());

// Acepta 2026-12-12, 12/12/2026 o 12/12/26. Devuelve null si la fecha no es válida.
function normalizarFecha(texto) {
    let m = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    let partes = m && [+m[1], +m[2], +m[3]];
    if (!partes) {
        m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/);
        partes = m && [m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]];
    }
    if (!partes) return null;
    const [a, mes, d] = partes;
    const fecha = new Date(a, mes - 1, d);
    return fecha.getMonth() === mes - 1 && fecha.getDate() === d ? clave(a, mes - 1, d) : null;
}

// Crea un elemento. El texto de la planilla siempre entra como texto, nunca como HTML.
function crear(etiqueta, clases, texto) {
    const el = document.createElement(etiqueta);
    if (clases) el.className = clases;
    if (texto) el.textContent = texto;
    return el;
}

function enlaceWhatsapp(mensaje, texto) {
    const a = crear('a', 'inline-block border border-gold text-gold py-3 px-5 uppercase tracking-[0.3em] text-[10px] font-bold hover:bg-gold hover:text-black transition-all duration-500', texto);
    a.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensaje)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

async function cargar(url, ejemplo) {
    if (!url) return ejemplo;
    const respuesta = await fetch(url, { cache: 'no-store' });
    if (!respuesta.ok) throw new Error(`No se pudo leer la planilla (${respuesta.status})`);
    return leerCsv(await respuesta.text());
}

// ---------- Datos de ejemplo ----------

function fechasDeEjemplo() {
    const en = dias => { const f = new Date(); f.setDate(f.getDate() + dias); return claveDeFecha(f); };
    return [
        { fecha: en(3), experiencia: 'El Sol Revelado', horario: '17:00', estado: 'disponible', cupos: '10' },
        { fecha: en(5), experiencia: 'Viaje al Cielo Profundo', horario: '21:30', estado: 'disponible', cupos: '8' },
        { fecha: en(11), experiencia: 'Viaje al Cielo Profundo', horario: '21:30', estado: 'reservado', cupos: '' },
        { fecha: en(12), experiencia: 'El Sol Revelado', horario: '17:00', estado: 'suspendido', cupos: '' },
        { fecha: en(19), experiencia: 'Viaje al Cielo Profundo', horario: '21:30', estado: 'disponible', cupos: '12' },
        { fecha: en(33), experiencia: 'Viaje al Cielo Profundo', horario: '21:30', estado: 'disponible', cupos: '12' }
    ];
}

const TARIFAS_DE_EJEMPLO = [
    { experiencia: 'El Sol Revelado', precio: '10000', unidad: 'por persona', duracion: '1 hora', incluye: 'Telescopio solar; Guía especializado', visible: 'si' },
    { experiencia: 'Viaje al Cielo Profundo', precio: '20000', unidad: 'por persona', duracion: '3 horas', incluye: 'Telescopios de gran apertura; Binoculares astronómicos; Guía especializado', visible: 'si' },
    { experiencia: 'Astronomía en tu Evento', precio: 'A convenir', unidad: '', duracion: 'A medida', incluye: 'Equipos en tu lugar; Puntero láser; Guías', visible: 'si' }
];

// ---------- Fase lunar ----------

// Íconos tal como se ve la Luna desde el hemisferio sur: crece iluminada desde la izquierda.
const FASES = [
    ['🌑', 'Luna nueva'], ['🌘', 'Luna creciente'], ['🌗', 'Cuarto creciente'], ['🌖', 'Gibosa creciente'],
    ['🌕', 'Luna llena'], ['🌔', 'Gibosa menguante'], ['🌓', 'Cuarto menguante'], ['🌒', 'Luna menguante']
];

// Ángulo entre la Luna y el Sol en grados (0 = nueva, 180 = llena).
// Fórmula abreviada de J. Meeus, "Astronomical Algorithms", cap. 48.
function elongacion(instante) {
    const T = (instante / 86400000 + 2440587.5 - 2451545) / 36525;
    const rad = g => g * Math.PI / 180;
    const D = rad(297.8501921 + 445267.1114034 * T);
    const M = rad(357.5291092 + 35999.0502909 * T);
    const L = rad(134.9633964 + 477198.8675055 * T);
    const angulo = D * 180 / Math.PI
        + 6.289 * Math.sin(L) - 2.100 * Math.sin(M) + 1.274 * Math.sin(2 * D - L)
        + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * L) + 0.110 * Math.sin(D);
    return ((angulo % 360) + 360) % 360;
}

// Fase de un día en hora argentina (UTC-3). La nueva, la llena y los cuartos se
// marcan solo el día en que ocurren; la iluminación se calcula a las 21 h.
function faseLunar(anio, mes, dia) {
    const inicio = elongacion(Date.UTC(anio, mes, dia, 3));
    const fin = elongacion(Date.UTC(anio, mes, dia + 1, 3));
    const cuarto = Math.floor(inicio / 90);
    const indice = Math.floor(fin / 90) !== cuarto ? ((cuarto + 1) % 4) * 2 : cuarto * 2 + 1;
    const [icono, nombre] = FASES[indice];
    const luz = Math.round((1 - Math.cos(elongacion(Date.UTC(anio, mes, dia + 1, 0)) * Math.PI / 180)) * 50);
    return { icono, nombre, luz };
}

// ---------- Calendario ----------

async function iniciarCalendario() {
    const grilla = document.getElementById('cal-grilla');
    const titulo = document.getElementById('cal-titulo');
    const detalle = document.getElementById('cal-detalle');
    const anterior = document.getElementById('cal-anterior');
    const siguiente = document.getElementById('cal-siguiente');

    let filas;
    try {
        filas = await cargar(CONFIG.fechasCsv, fechasDeEjemplo());
    } catch (error) {
        console.error(error);
        document.getElementById('cal-contenido').replaceChildren(
            crear('p', 'md:col-span-2 text-center text-slate-400 mb-6', 'No pudimos cargar la agenda. Consultanos las fechas por WhatsApp.'),
        );
        return;
    }

    const hoy = claveDeFecha(new Date());
    const porDia = {};
    filas.forEach(fila => {
        const fecha = normalizarFecha(fila.fecha || '');
        const estado = (fila.estado || '').toLowerCase();
        if (!fecha || fecha < hoy || !ESTADOS[estado]) return;
        (porDia[fecha] ||= []).push({ ...fila, estado });
    });

    const ahora = new Date();
    const primerMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const ultimaClave = Object.keys(porDia).sort().pop() || hoy;
    const ultimoMes = new Date(+ultimaClave.slice(0, 4), +ultimaClave.slice(5, 7) - 1, 1);
    let mesVisible = primerMes;

    function mostrarDia(fecha, boton) {
        grilla.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === boton)));
        const [a, m, d] = fecha.split('-').map(Number);
        const nombre = `${DIAS[new Date(a, m - 1, d).getDay()]} ${d}/${m}`;

        detalle.replaceChildren(crear('h3', 'text-3xl text-white italic mb-6 first-letter:uppercase', nombre));
        const luna = faseLunar(a, m - 1, d);
        detalle.append(crear('p', 'text-slate-400 text-sm mb-6', `${luna.icono} ${luna.nombre} · ${luna.luz}% iluminada`));
        if (!porDia[fecha]) {
            const bloque = crear('div', 'border-t border-white/10 py-5');
            bloque.append(
                crear('p', 'text-white', 'No hay eventos programados para este día.'),
                crear('p', 'text-slate-400 text-sm mt-1', 'Escribinos y vemos si podemos coordinar una salida para esa fecha.')
            );
            const enlace = enlaceWhatsapp(`Hola, vi que no hay eventos programados el ${nombre}/${a}. ¿Podemos coordinar una salida para esa fecha?`, 'Consultar disponibilidad');
            enlace.classList.add('mt-4');
            bloque.append(enlace);
            detalle.append(bloque);
            return;
        }
        porDia[fecha].forEach(salida => {
            const bloque = crear('div', 'border-t border-white/10 py-5');
            bloque.append(
                crear('p', 'text-white', salida.experiencia),
                crear('p', 'text-slate-400 text-sm mt-1', [
                    salida.horario && `${salida.horario} h`,
                    ESTADOS[salida.estado],
                    salida.estado === 'disponible' && salida.cupos && `Cupos: ${salida.cupos}`
                ].filter(Boolean).join(' · '))
            );
            if (salida.estado === 'disponible') {
                const mensaje = `Hola, quiero reservar "${salida.experiencia}" el ${nombre}/${a}${salida.horario ? ` a las ${salida.horario}` : ''}.`;
                const enlace = enlaceWhatsapp(mensaje, 'Reservar');
                enlace.classList.add('mt-4');
                bloque.append(enlace);
            }
            detalle.append(bloque);
        });
    }

    function dibujar() {
        const anio = mesVisible.getFullYear();
        const mes = mesVisible.getMonth();
        titulo.textContent = `${MESES[mes]} ${anio}`;
        anterior.disabled = mesVisible <= primerMes;
        siguiente.disabled = mesVisible >= ultimoMes;
        grilla.replaceChildren();
        detalle.replaceChildren(crear('p', 'text-slate-500 italic', 'Elegí una fecha para ver el detalle. Si no hay evento programado ese día, consultanos y coordinamos.'));

        // La semana empieza en lunes.
        const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;
        for (let i = 0; i < huecos; i++) grilla.append(crear('span'));

        const diasDelMes = new Date(anio, mes + 1, 0).getDate();
        for (let dia = 1; dia <= diasDelMes; dia++) {
            const fecha = clave(anio, mes, dia);
            const salidas = porDia[fecha];
            const luna = faseLunar(anio, mes, dia);
            const icono = crear('span', 'text-xs leading-none mt-1', luna.icono);
            icono.title = luna.nombre;
            icono.setAttribute('aria-hidden', 'true');
            if (!salidas && fecha < hoy) {
                const celda = crear('span', 'aspect-square flex flex-col items-center justify-center text-sm text-slate-700', String(dia));
                celda.append(icono);
                grilla.append(celda);
                continue;
            }
            const estado = salidas ? ['disponible', 'reservado', 'suspendido'].find(e => salidas.some(s => s.estado === e)) : 'libre';
            const boton = crear('button', `dia dia-${estado} aspect-square flex flex-col items-center justify-center text-sm${salidas ? '' : ' text-slate-400'}`, String(dia));
            boton.append(icono);
            boton.type = 'button';
            boton.setAttribute('aria-label', `${dia} de ${MESES[mes]}: ${salidas ? ESTADOS[estado] : 'sin evento programado, consultanos'}, ${luna.nombre}`);
            boton.setAttribute('aria-pressed', 'false');
            boton.addEventListener('click', () => mostrarDia(fecha, boton));
            grilla.append(boton);
        }

        if (!Object.keys(porDia).some(f => f.startsWith(clave(anio, mes, 1).slice(0, 7)))) {
            detalle.replaceChildren(crear('p', 'text-slate-500 italic', 'No hay fechas publicadas este mes. Consultanos por WhatsApp.'));
        }
    }

    const mover = pasos => { mesVisible = new Date(mesVisible.getFullYear(), mesVisible.getMonth() + pasos, 1); dibujar(); };
    anterior.addEventListener('click', () => mover(-1));
    siguiente.addEventListener('click', () => mover(1));
    dibujar();
}

// ---------- Tarifario ----------

async function iniciarTarifas() {
    const lista = document.getElementById('tarifas-lista');
    let filas;
    try {
        filas = await cargar(CONFIG.tarifasCsv, TARIFAS_DE_EJEMPLO);
    } catch (error) {
        console.error(error);
        lista.replaceChildren(crear('p', 'md:col-span-3 text-center text-slate-400', 'No pudimos cargar las tarifas. Consultanos por WhatsApp.'));
        return;
    }

    lista.replaceChildren(...filas
        .filter(f => f.experiencia && (f.visible || '').toLowerCase() !== 'no')
        .map(tarifa => {
            const tarjeta = crear('article', 'border border-white/10 p-8 flex flex-col items-start');
            // Un precio solo numérico se muestra como pesos; cualquier otro texto, tal cual.
            const precio = /^\d+$/.test(tarifa.precio) ? `$${Number(tarifa.precio).toLocaleString('es-AR')}` : tarifa.precio || 'Consultar';
            const incluye = crear('ul', 'text-slate-400 text-sm space-y-2 my-8 flex-1');
            (tarifa.incluye || '').split(';').map(t => t.trim()).filter(Boolean)
                .forEach(item => incluye.append(crear('li', '', item)));
            tarjeta.append(
                crear('h3', 'text-3xl text-white italic mb-6', tarifa.experiencia),
                crear('p', 'text-4xl text-gold font-light', precio),
                crear('p', 'text-slate-500 text-[10px] uppercase tracking-[0.3em] mt-2', [tarifa.unidad, tarifa.duracion].filter(Boolean).join(' · ')),
                incluye,
                enlaceWhatsapp(`Hola, quiero consultar por "${tarifa.experiencia}".`, 'Consultar')
            );
            return tarjeta;
        }));
}

document.getElementById('aviso-fechas').hidden = Boolean(CONFIG.fechasCsv);
document.getElementById('aviso-tarifas').hidden = Boolean(CONFIG.tarifasCsv);
iniciarCalendario();
iniciarTarifas();
