const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyZgGr2mV-2xRUst74piAOkhLvBNP96DCGmMaDuXVf6MIOt_WStk2jouK170Vsr7J59/exec";
var myChartInstance = null;

async function actualizarTodo() {
    console.log("Sincronizando con Google Sheets...");
    try {
        const response = await fetch(WEB_APP_URL + "?t=" + new Date().getTime());
        if (!response.ok) throw new Error("Error en la respuesta");
        const data = await response.json();

        // 1. Datos de Meta
        const meta = parseInt(data.metaObjetivo) || 105;
        const hecho = parseInt(data.totalProducido) || 0;
        const faltante = Math.max(0, meta - hecho);
        const porc = Math.min(Math.round((hecho / meta) * 100), 100);

        document.getElementById('realHecho').innerText = hecho;
        document.getElementById('txtPorcentaje').innerText = porc + "%";
        document.getElementById('barraMeta').style.width = porc + "%";
        document.getElementById('inputMeta').value = meta; 
        
        const numGrande = document.getElementById('txtFaltante');
        numGrande.innerText = faltante;
        numGrande.classList.add('pulso');
        setTimeout(() => numGrande.classList.remove('pulso'), 300);

        // 2. Gráfico (Ahora muestra PUNTOS)
        const ctx = document.getElementById('myChart');
        if(ctx && data.operarios) {
            if(myChartInstance) myChartInstance.destroy();
            myChartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: Object.keys(data.operarios),
                    datasets: [{
                        label: 'Puntos Acumulados',
                        data: Object.values(data.operarios),
                        backgroundColor: '#00a8ff',
                        borderRadius: 5
                    }]
                },
                options: { 
                    indexAxis: 'y', 
                    plugins: { legend: { display: false } },
                    scales: { x: { beginAtZero: true } }
                }
            });
        }

        // 3. Control Horario
        const lista = document.getElementById('listaHorarios');
        if(lista) {
            if(data.horarios && data.horarios.length > 0) {
                lista.innerHTML = "";
                data.horarios.slice().reverse().forEach(h => {
                    if(h.hora && h.hora !== "null" && h.hora.trim() !== "") {
                        const textoEstado = h.estado ? h.estado.toString().toUpperCase() : "";
                        const esAlerta = textoEstado.includes("APURAR") || textoEstado.includes("LENTO");
                        const badgeClass = esAlerta ? 'lento' : 'ok';
                        
                        lista.innerHTML += `
                            <div class="hora-item">
                                <span><strong>${h.hora}</strong></span>
                                <span class="badge ${badgeClass}">${h.estado || '---'}</span>
                            </div>`;
                    }
                });
            } else {
                lista.innerHTML = "<p style='text-align:center; opacity:0.5;'>Sin registros hoy</p>";
            }
        }
    } catch (e) {
        console.error("Fallo de conexión:", e);
    }
}

async function cambiarMeta(nuevaMeta) {
    if(!nuevaMeta) return;
    document.getElementById('inputMeta').style.background = "#fff3cd";
    try {
        await fetch(WEB_APP_URL, { 
            method: 'POST', 
            mode: 'no-cors', 
            body: JSON.stringify({ action: "updateMeta", valor: nuevaMeta }) 
        });
        setTimeout(() => {
            document.getElementById('inputMeta').style.background = "white";
            actualizarTodo();
        }, 1000);
    } catch (e) { console.error("Error al actualizar meta", e); }
}

setInterval(() => {
    const r = document.getElementById('reloj');
    if(r) r.innerText = new Date().toLocaleTimeString('es-AR', { hour12: false });
}, 1000);

document.getElementById('kpiForm').onsubmit = async function(e) {
    e.preventDefault();
    const btn = document.getElementById('btnEnviar');
    btn.disabled = true;
    btn.innerText = "ENVIANDO...";

    const payload = {
        operario: document.getElementById('operario').value,
        dificultad: document.getElementById('dificultad').value, // Envía "Fácil", etc.
        paquetes: document.getElementById('paquetes').value
    };

    try {
        await fetch(WEB_APP_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify(payload) });
        this.reset();
        btn.innerText = "✅ ENVIADO";
        setTimeout(() => { 
            btn.disabled = false; 
            btn.innerText = "ENVIAR PRODUCCIÓN 🚀"; 
            actualizarTodo(); 
        }, 2000);
    } catch (error) { 
        btn.innerText = "ERROR";
        btn.disabled = false;
    }
};

actualizarTodo();
setInterval(actualizarTodo, 30000);