import { db } from "./firebase-config.js";
import { collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";

let listaMedicos = [];
let listaClinicas = [];
let medicoPendienteDeGuardar = null;

window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
});

document.addEventListener('click', (e) => {
    if (e.target.closest('.btn-close-modal')) {
        e.target.closest('.modal-overlay')?.classList.remove('active');
    }
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
    }
});

const tabPendientes = document.getElementById('tab-pendientes');
const tabCompletadas = document.getElementById('tab-completadas');
const tabRechazadas = document.getElementById('tab-rechazadas');

const contPendientes = document.getElementById('contenedor-pendientes');
const contCompletadas = document.getElementById('contenedor-completadas');
const contRechazadas = document.getElementById('contenedor-rechazadas');

function resetTabs() {
    if(tabPendientes) tabPendientes.className = 'tab-btn';
    if(tabCompletadas) tabCompletadas.className = 'tab-btn';
    if(tabRechazadas) tabRechazadas.className = 'tab-btn';
    if(contPendientes) contPendientes.style.display = 'none';
    if(contCompletadas) contCompletadas.style.display = 'none';
    if(contRechazadas) contRechazadas.style.display = 'none';
}

if(tabPendientes && tabCompletadas && tabRechazadas) {
    tabPendientes.addEventListener('click', () => {
        resetTabs();
        tabPendientes.className = 'tab-btn active-tab';
        contPendientes.style.display = 'block';
    });
    tabCompletadas.addEventListener('click', () => {
        resetTabs();
        tabCompletadas.className = 'tab-btn active-tab';
        contCompletadas.style.display = 'block';
    });
    tabRechazadas.addEventListener('click', () => {
        resetTabs();
        tabRechazadas.className = 'tab-btn active-tab';
        contRechazadas.style.display = 'block';
    });
}

window.actualizarTablaClientes = function() {
    const cuerpoPendientes = document.getElementById('cuerpo-tabla-pendientes');
    const cuerpoCompletadas = document.getElementById('cuerpo-tabla-completadas');
    const cuerpoRechazadas = document.getElementById('cuerpo-tabla-rechazadas');
    
    if(!cuerpoPendientes || !cuerpoCompletadas || !cuerpoRechazadas) return;
    
    let stats = { v: 0, p: 0, c: 0, r: 0 };
    let todasLasVisitas = []; 

    const dlMedicos = document.getElementById('lista-nombres-medicos');
    if (dlMedicos) dlMedicos.innerHTML = listaMedicos.map(m => `<option value="${m.nombre}">${m.nombre}</option>`).join('');

    listaMedicos.forEach(m => {
        const visitas = m.visitas || [];
        visitas.forEach((v, index) => {
            stats.v++;
            if(v.estado === 'pendiente') stats.p++; 
            else if(v.estado === 'completado') stats.c++;
            else stats.r++; 

            todasLasVisitas.push({
                medicoId: m.id, medicoNombre: m.nombre, contacto: m.contacto, institucion: m.institucion,
                fecha: v.fecha, fechaDisplay: new Date(v.fecha + 'T00:00:00').toLocaleDateString('es-AR'), 
                pedido: v.pedido, estado: v.estado, entrega: v.entrega, idxReal: index,
                presupuestoLink: v.presupuestoLink,
                motivoRechazo: v.motivoRechazo 
            });
        });
    });

    todasLasVisitas.sort((a, b) => b.fecha.localeCompare(a.fecha));

    let htmlPendientes = ''; let htmlCompletadas = ''; let htmlRechazadas = '';

    todasLasVisitas.forEach(fila => {
        let selectEstadoHTML = `
            <select class="select-estado-inline estado-${fila.estado}" onchange="window.manejarCambioEstado('${fila.medicoId}', ${fila.idxReal}, this.value)">
                <option value="pendiente" ${fila.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                <option value="completado" ${fila.estado === 'completado' ? 'selected' : ''}>Completado</option>
                <option value="rechazado" ${fila.estado === 'rechazado' ? 'selected' : ''}>Rechazado</option>
            </select>
        `;

        const filaHTML = `<tr>
            <td data-label="Médico"><span class="medico-name">${fila.medicoNombre}</span><span class="contacto-sub">${fila.contacto}</span></td>
            <td data-label="Institución">${fila.institucion}</td>
            <td data-label="Fecha">${fila.fechaDisplay}</td>
            <td data-label="Detalle">${fila.pedido}</td>
            <td data-label="Estado">${selectEstadoHTML}</td>
            <td data-label="">
                <button class="btn-icon" onclick="window.borrarVisita('${fila.medicoId}', ${fila.idxReal})"><i class="fa-regular fa-trash-can"></i></button>
            </td>
        </tr>`;

        if (fila.estado === 'pendiente') htmlPendientes += filaHTML;
        else if (fila.estado === 'completado') htmlCompletadas += filaHTML;
        else htmlRechazadas += filaHTML;
    });

    cuerpoPendientes.innerHTML = htmlPendientes !== '' ? htmlPendientes : `<tr><td colspan="6" style="text-align:center; padding: 24px; color: var(--text-muted);">No hay visitas pendientes.</td></tr>`;
    cuerpoCompletadas.innerHTML = htmlCompletadas !== '' ? htmlCompletadas : `<tr><td colspan="6" style="text-align:center; padding: 24px; color: var(--text-muted);">No hay visitas completadas.</td></tr>`;
    cuerpoRechazadas.innerHTML = htmlRechazadas !== '' ? htmlRechazadas : `<tr><td colspan="6" style="text-align:center; padding: 24px; color: var(--text-muted);">No hay visitas rechazadas.</td></tr>`;

    const elContadorClientes = document.getElementById('contador-clientes'); if(elContadorClientes) elContadorClientes.innerText = listaMedicos.length;
    const elStatVisitas = document.getElementById('stat-visitas'); if(elStatVisitas) elStatVisitas.innerText = stats.v;
    const elStatPendientes = document.getElementById('stat-pendientes'); if(elStatPendientes) elStatPendientes.innerText = stats.p;
    const elStatCompletadas = document.getElementById('stat-completadas'); if(elStatCompletadas) elStatCompletadas.innerText = stats.c;
}

window.borrarVisita = async (id, idx) => {
    if(confirm("¿Estás seguro de borrar esta visita?")) {
        try {
            const m = listaMedicos.find(x => x.id === id);
            const nuevas = [...m.visitas]; nuevas.splice(idx, 1);
            await updateDoc(doc(db, "clientes", id), { visitas: nuevas });
        } catch (error) { alert("Error al borrar."); }
    }
};

window.manejarCambioEstado = async (id, idx, nuevoEstado) => {
    let motivo = "";
    if (nuevoEstado === "rechazado") {
        motivo = prompt("Motivo del rechazo:");
        if (motivo === null) { window.actualizarTablaClientes(); return; }
    }
    try {
        const m = listaMedicos.find(x => x.id === id);
        const vis = [...m.visitas];
        vis[idx].estado = nuevoEstado;
        if (nuevoEstado === "rechazado") vis[idx].motivoRechazo = motivo;
        else delete vis[idx].motivoRechazo;
        await updateDoc(doc(db, "clientes", id), { visitas: vis });
    } catch (error) { alert("Error al cambiar estado."); }
};

window.borrarClinica = async (id) => { 
    if(confirm("¿Borrar clínica?")) await deleteDoc(doc(db, "instituciones", id)); 
};

window.borrarMedicoPorCompleto = async (id) => { 
    if(confirm("¿Borrar médico y su historial?")) await deleteDoc(doc(db, "clientes", id)); 
};

window.dibujarListaMedicosGestion = function() {
    const contenedor = document.getElementById('lista-medicos-gestion');
    if(!contenedor) return;
    contenedor.innerHTML = listaMedicos.map(m => `
        <div class="modern-list-item">
            <div><span class="medico-name">${m.nombre}</span><span class="contacto-sub">${m.institucion}</span></div>
            <div>
                <button class="btn-icon" onclick="window.prepararEdicionMedico('${m.id}')"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-icon" onclick="window.borrarMedicoPorCompleto('${m.id}')"><i class="fa-regular fa-trash-can"></i></button>
            </div>
        </div>
    `).join('');
};

window.prepararEdicionMedico = (id) => {
    const m = listaMedicos.find(x => x.id === id);
    document.getElementById('edit-medico-id').value = m.id;
    document.getElementById('edit-medico-nombre').value = m.nombre;
    document.getElementById('edit-medico-institucion').value = m.institucion;
    document.getElementById('edit-medico-contacto').value = m.contacto || '';
    document.getElementById('edit-medico-direccion').value = m.direccion || '';
    document.getElementById('form-editar-medico').style.display = 'block';
};

window.dibujarCalendario = () => {
    const g = document.getElementById('cuadricula-calendario');
    if (!g) return;
    g.innerHTML = ['D','L','M','X','J','V','S'].map(d => `<div style="text-align:center;font-size:12px;color:var(--text-muted);padding-bottom:8px;">${d}</div>`).join('');
    const hoy = new Date(), mes = hoy.getMonth(), anio = hoy.getFullYear();
    const pDia = new Date(anio, mes, 1).getDay(), dMes = new Date(anio, mes+1, 0).getDate();
    for(let i=0; i<pDia; i++) g.innerHTML += '<div class="cal-day"></div>';
    for(let d=1; d<=dMes; d++){
        const fStr = `${anio}-${String(mes+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        let vts = '';
        listaMedicos.forEach(m => (m.visitas||[]).forEach(v => {
            if(v.fecha === fStr) vts += `<div class="cal-visit-badge">${m.nombre}</div>`;
        }));
        g.innerHTML += `<div class="cal-day"><div class="cal-date-num">${d}</div>${vts}</div>`;
    }
};

const btnClinicas = document.getElementById('btn-clinicas');
if (btnClinicas) btnClinicas.onclick = () => document.getElementById('modal-clinicas')?.classList.add('active');

const btnCargarClinicas = document.getElementById('btn-cargar-clinicas-mdp');
if (btnCargarClinicas) {
    btnCargarClinicas.onclick = async () => {
        if(confirm("¿Cargar clínicas de MDP?")) {
            const clinicasMdp = [
                { nombre: "HPC", direccion: "Córdoba 4545" },
                { nombre: "Clínica Colón", direccion: "Av. Colón 3629" },
                { nombre: "Clínica 25 de Mayo", direccion: "25 de Mayo 3542" },
                { nombre: "Clínica Pueyrredon", direccion: "Jujuy 2176" },
                { nombre: "Hospital Materno Infantil", direccion: "Castelli 2450" },
                { nombre: "Clínica del Niño y la Madre", direccion: "Av. Colón 2749" }
            ];
            for (const c of clinicasMdp) {
                if (!listaClinicas.find(ex => ex.nombre.toLowerCase() === c.nombre.toLowerCase())) {
                    await addDoc(collection(db, "instituciones"), c);
                }
            }
        }
    };
}

const inputInstitucion = document.getElementById('institucion');
if (inputInstitucion) {
    inputInstitucion.oninput = (e) => {
        const found = listaClinicas.find(c => c.nombre.toLowerCase() === e.target.value.toLowerCase());
        const inputDir = document.getElementById('direccion');
        if(found && inputDir) inputDir.value = found.direccion;
    };
}

const btnNuevaVisitaModal = document.getElementById('btn-nueva-visita-modal');
if (btnNuevaVisitaModal) {
    btnNuevaVisitaModal.onclick = () => {
        document.getElementById('form-nueva-visita')?.reset();
        document.getElementById('nv-fecha-visita').value = new Date().toISOString().split('T')[0];
        medicoPendienteDeGuardar = null; 
        document.getElementById('modal-nueva-visita')?.classList.add('active');
    };
}

const formNuevaVisita = document.getElementById('form-nueva-visita');
if (formNuevaVisita) {
    formNuevaVisita.onsubmit = async (e) => {
        e.preventDefault();
        const btnSubmit = e.target.querySelector('button[type="submit"]');
        btnSubmit.disabled = true; 

        const nombreMedico = document.getElementById('input-select-medico').value.trim();
        const nuevaV = {
            fecha: document.getElementById('nv-fecha-visita').value,
            entrega: document.getElementById('nv-fecha-entrega').value || null,
            estado: document.getElementById('nv-estado-visita').value,
            pedido: document.getElementById('nv-pedido-visita').value.trim()
        };
        
        try {
            const med = listaMedicos.find(m => m.nombre.toLowerCase() === nombreMedico.toLowerCase());
            if (med) {
                await updateDoc(doc(db, "clientes", med.id), { visitas: [...(med.visitas || []), nuevaV] });
            } else if (medicoPendienteDeGuardar && medicoPendienteDeGuardar.nombre.toLowerCase() === nombreMedico.toLowerCase()) {
                medicoPendienteDeGuardar.visitas = [nuevaV];
                await addDoc(collection(db, "clientes"), medicoPendienteDeGuardar);
                medicoPendienteDeGuardar = null;
            } else {
                alert("El médico no existe. Usá el '+' para agregarlo.");
            }
            document.getElementById('modal-nueva-visita')?.classList.remove('active');
        } finally { btnSubmit.disabled = false; }
    };
}

const btnCrearMedicoRapido = document.getElementById('btn-crear-medico-rapido');
if (btnCrearMedicoRapido) {
    btnCrearMedicoRapido.onclick = () => {
        document.getElementById('form-cliente')?.reset();
        document.getElementById('modal-nueva-visita')?.classList.remove('active');
        document.getElementById('modal-nuevo-cliente')?.classList.add('active');
    };
}

const formCliente = document.getElementById('form-cliente');
if (formCliente) {
    formCliente.onsubmit = (e) => {
        e.preventDefault();
        medicoPendienteDeGuardar = {
            nombre: document.getElementById('nombre').value.trim(),
            institucion: document.getElementById('institucion').value.trim(),
            contacto: document.getElementById('contacto').value.trim(),
            direccion: document.getElementById('direccion').value.trim(),
            visitas: []
        };
        document.getElementById('modal-nuevo-cliente')?.classList.remove('active');
        document.getElementById('modal-nueva-visita')?.classList.add('active');
        document.getElementById('input-select-medico').value = medicoPendienteDeGuardar.nombre;
    };
}

const btnGestionMedicos = document.getElementById('btn-gestion-medicos');
if (btnGestionMedicos) btnGestionMedicos.onclick = () => document.getElementById('modal-gestion-medicos')?.classList.add('active');

const formEditarMedico = document.getElementById('form-editar-medico');
if (formEditarMedico) {
    formEditarMedico.onsubmit = async (e) => {
        e.preventDefault();
        await updateDoc(doc(db, "clientes", document.getElementById('edit-medico-id').value), {
            nombre: document.getElementById('edit-medico-nombre').value.trim(),
            institucion: document.getElementById('edit-medico-institucion').value.trim(),
            contacto: document.getElementById('edit-medico-contacto').value.trim(),
            direccion: document.getElementById('edit-medico-direccion').value.trim()
        });
        document.getElementById('form-editar-medico').style.display = 'none';
    };
}

document.getElementById('btn-cancelar-edicion-medico').onclick = () => document.getElementById('form-editar-medico').style.display = 'none';

const btnBorrarTodo = document.getElementById('btn-borrar-todo');
if (btnBorrarTodo) {
    btnBorrarTodo.onclick = async () => {
        if(prompt("Escribí BORRAR:") === 'BORRAR') {
            for (const m of listaMedicos) await deleteDoc(doc(db, "clientes", m.id));
        }
    };
}

const btnCalendario = document.getElementById('btn-calendario');
if (btnCalendario) {
    btnCalendario.onclick = () => { window.dibujarCalendario(); document.getElementById('modal-calendario')?.classList.add('active'); };
}

const buscador = document.getElementById('buscador');
if (buscador) {
    buscador.addEventListener('input', (e) => {
        const textoBuscado = e.target.value.toLowerCase().trim();
        document.querySelectorAll('.minimal-table tbody tr').forEach(fila => {
            fila.style.display = fila.textContent.toLowerCase().includes(textoBuscado) ? '' : 'none';
        });
    });
}

onSnapshot(collection(db, "instituciones"), (snap) => {
    listaClinicas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    document.getElementById('lista-instituciones').innerHTML = listaClinicas.map(c => `<option value="${c.nombre}">${c.nombre}</option>`).join('');
    
    const gestor = document.getElementById('lista-clinicas-gestion');
    if(gestor) {
        gestor.innerHTML = listaClinicas.map(c => `
            <div class="modern-list-item">
                <div><span class="medico-name">${c.nombre}</span></div>
                <button class="btn-icon" onclick="window.borrarClinica('${c.id}')"><i class="fa-regular fa-trash-can"></i></button>
            </div>
        `).join('');
    }
});

onSnapshot(collection(db, "clientes"), (snap) => {
    listaMedicos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (typeof window.actualizarTablaClientes === 'function') window.actualizarTablaClientes();
    if (typeof window.dibujarListaMedicosGestion === 'function') window.dibujarListaMedicosGestion(); 
});