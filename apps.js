import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// =========================
// SUPABASE
// =========================
const supabaseClient = createClient(
    "https://htfdnisdbpcubsllfyxa.supabase.co",
    "sb_publishable_DXDgp0rhvyYw_gF8mdcIVg_QW1dJ9Jo"
);

// =========================
// MODO SOLO LECTURA (FIJO)
// =========================
const params = new URLSearchParams(window.location.search);
const soloLectura = params.get("view") === "readonly";

// =========================
// DOM
// =========================
const lista = document.getElementById("lista");
const alerta = document.getElementById("alerta");
const buscador = document.getElementById("buscador");

let productos = [];

// =========================
// INICIO
// =========================
document.addEventListener("DOMContentLoaded", () => {

    console.log("JS OK");

    const btn = document.getElementById("agregarBtn");

    if (soloLectura && btn) {
        btn.style.display = "none";
    }

    if (btn) btn.onclick = agregarProducto;
    if (buscador) buscador.oninput = render;

    cargarProductos();
    realtime();
});

// =========================
// CARGAR
// =========================
async function cargarProductos() {

    const { data, error } = await supabaseClient
        .from("stock")
        .select("*")
        .order("id");

    if (error) {
        console.error(error);
        return;
    }

    productos = data || [];
    render();
}

// =========================
// AGREGAR
// =========================
async function agregarProducto() {

    if (soloLectura) return;

    const nombre = document.getElementById("nombre").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const cantidad = Number(document.getElementById("cantidad").value);

    if (!nombre || !categoria || isNaN(cantidad)) {
        alert("Completa todos los campos");
        return;
    }

    await supabaseClient
        .from("stock")
        .insert([{ nombre, categoria, cantidad }]);

    cargarProductos();
}

// =========================
// ELIMINAR
// =========================
async function eliminar(id) {

    if (soloLectura) return;

    await supabaseClient
        .from("stock")
        .delete()
        .eq("id", id);

    cargarProductos();
}

// =========================
// MODIFICAR
// =========================
async function modificar(id, cantidad) {

    if (soloLectura) return;

    await supabaseClient
        .from("stock")
        .update({ cantidad })
        .eq("id", id);

    cargarProductos();
}

// =========================
// RENDER
// =========================
function render() {

    const filtro = (buscador?.value || "").toLowerCase();

    lista.innerHTML = "";

    let bajos = [];

    productos
        .filter(p =>
            p.nombre.toLowerCase().includes(filtro) ||
            p.categoria.toLowerCase().includes(filtro)
        )
        .forEach(p => {

            if (p.cantidad <= 5) bajos.push(p.nombre);

            lista.innerHTML += `
            <div class="producto">
                <div>
                    <b>${p.nombre}</b><br>
                    ${p.categoria} - ${p.cantidad}
                </div>

                <div>
                    ${!soloLectura ? `
                        <button onclick="sumar(${p.id},${p.cantidad})">➕</button>
                        <button onclick="restar(${p.id},${p.cantidad})">➖</button>
                        <button onclick="eliminar(${p.id})">❌</button>
                    ` : ``}
                </div>
            </div>
            `;
        });

    alerta.innerHTML = bajos.length
        ? "⚠ Stock bajo: " + bajos.join(", ")
        : "";

    alerta.classList.toggle("oculto", bajos.length === 0);
}

// =========================
// GLOBALES
// =========================
window.sumar = (id, c) => modificar(id, c + 1);
window.restar = (id, c) => modificar(id, Math.max(0, c - 1));
window.eliminar = eliminar;

// =========================
// REALTIME
// =========================
function realtime() {

    supabaseClient
        .channel("stock")
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "stock"
        }, () => cargarProductos())
        .subscribe();
}

// =========================
// WHATSAPP
// =========================
window.compartirWhatsApp = function () {

    const url = window.location.origin + window.location.pathname + "?view=readonly";

    const msg = encodeURIComponent(
        "📦 Te paso el stock en modo solo lectura:\n" + url
    );

    window.open(`https://wa.me/?text=${msg}`, "_blank");
};

// =========================
// COPIAR LINK
// =========================
window.copiarLink = function () {

    const url = window.location.origin + window.location.pathname + "?view=readonly";

    navigator.clipboard.writeText(url);

    alert("✔ Link copiado");
};