// ==UserScript==
// @name         Amazon ODM-Estilo Total+Píldora en Vivo+Iconos Copiar
// @namespace    http://tampermonkey.net/
// @version      18.0
// @updateURL    https://github.com/mojohnan/Amazon-odm-dise-o-/raw/refs/heads/main/Amazon%20ODM-Estilo%20Total+P%C3%ADldora%20en%20Vivo+Iconos%20Copiar-18.0.user.js
// @downloadURL  https://github.com/mojohnan/Amazon-odm-dise-o-/raw/refs/heads/main/Amazon%20ODM-Estilo%20Total+P%C3%ADldora%20en%20Vivo+Iconos%20Copiar-18.0.user.js
// @description  Estilos visuales, botones de copiar en rutas/seals y panel de píldora en vivo unificados.
// @author       John (Mojohnan)
// @match        https://trans-logistics-eu.amazon.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // --- 1. ESTILOS (Del Script 2) ---
    const style = document.createElement('style');
    style.innerHTML = `
        /* Pastillas */
        .goodLane, span[class*="laneZAZ"] { background-color: #7395ae !important; color: #fff !important; padding: 1px 8px !important; border-radius: 12px !important; font-size: 11px !important; font-weight: 600 !important; display: inline-block !important; }
        .locLabel { background-color: #7395ae !important; color: #fff !important; padding: 4px 12px !important; border-radius: 14px !important; font-size: 13px !important; font-weight: 700 !important; display: inline-block !important; }

        /* Botón estilo icono Amazon */
        .btn-amazon-copiar {
            display: inline-block !important;
            cursor: pointer !important;
            margin-left: 8px !important;
            vertical-align: middle !important;
            width: 20px !important;
            height: 20px !important;
            background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>') !important;
            background-size: contain !important;
            opacity: 0.6 !important;
        }
        .btn-amazon-copiar:hover { opacity: 1 !important; }
    `;
    document.head.appendChild(style);

    // --- 2. LÓGICA DE LA PÍLDORA EN VIVO (Del Script 1) ---
    function crearPanelCompacto() {
        // Solo ejecutamos esto si estamos en la URL de la pildora / ob*
        if (!window.location.href.includes('/ssp/dock/hrz/ob')) {
            const panelExistenteFuera = document.querySelector('.cmr-pill');
            if (panelExistenteFuera) panelExistenteFuera.remove();
            return;
        }

        const modal = document.querySelector('div[role="dialog"]');
        let panel = document.querySelector('.cmr-pill');

        // Si no hay modal abierto, borramos la píldora
        if (!modal) {
            if (panel) panel.remove();
            return;
        }

        let destino = "";
        let ps = "";

        // 1. Intentar leer de la fila seleccionada con el check azul
        const filaSeleccionada = document.querySelector('tr.selected, tr.a-selected, tr[class*="selected"]');
        if (filaSeleccionada) {
            const elDestino = filaSeleccionada.querySelector('.goodLane');
            const elPs = filaSeleccionada.querySelector('.locLabel');
            if (elDestino) destino = elDestino.innerText.trim();
            if (elPs) ps = elPs.innerText.trim();
        }

        // 2. Si la fila no muestra los datos claros, leemos del panel lateral derecho activo
        if (!destino || !ps) {
            const panelLateral = document.querySelector('div[class*="sidebar"], div[class*="right"]');
            if (panelLateral) {
                const textoPanel = panelLateral.innerText;
                let matchRuta = textoPanel.match(/ZAZ1->[A-Z0-9]+/);
                if (matchRuta && !destino) destino = matchRuta[0];
                let matchPs = textoPanel.match(/PS-\d+/);
                if (matchPs && !ps) ps = matchPs[0];
            }
        }

        let textoFinal = (destino && ps) ? `${destino} ${ps}` : "⚠️ Selecciona carga";

        // Si el panel ya existe, solo actualizamos su texto en tiempo real
        if (panel) {
            const txtVal = panel.querySelector('#txt-val');
            if (txtVal && txtVal.innerText !== textoFinal) {
                txtVal.innerText = textoFinal;
            }
            return;
        }

        // Si no existe, lo creamos dentro del modal
        panel = document.createElement('div');
        panel.className = "cmr-pill";
        panel.style.cssText = "position:absolute; top:6px; left:80px; z-index:10000; background:#6b8eb2; color:white; padding:3px 10px; border-radius:12px; font-family:Arial, sans-serif; font-size:12px; font-weight:bold; display:flex; align-items:center; gap:6px; cursor:pointer; box-shadow: 0 1px 2px rgba(0,0,0,0.2);";

        panel.innerHTML = `
            <span id="txt-val" style="user-select:all; letter-spacing:0.5px;">${textoFinal}</span>
            <span id="btn-cp" style="background:rgba(0,0,0,0.2); padding:1px 5px; border-radius:8px; font-size:10px;">Copiar</span>
        `;

        modal.appendChild(panel);

        panel.onclick = () => {
            const texto = document.getElementById('txt-val').innerText;
            navigator.clipboard.writeText(texto).then(() => {
                const b = document.getElementById('btn-cp');
                b.innerText = "✓";
                setTimeout(() => b.innerText = "Copiar", 1000);
            });
        };
    }

    // --- 3. LÓGICA DE ICONOS COPIAR (Del Script 2) ---
    function crearBoton(textoACopiar) {
        const btn = document.createElement('span');
        btn.className = 'btn-amazon-copiar';
        btn.title = 'Copiar';
        btn.onclick = (e) => {
            e.preventDefault();
            navigator.clipboard.writeText(textoACopiar);
            btn.style.opacity = '1';
            setTimeout(() => btn.style.opacity = '0.6', 1000);
        };
        return btn;
    }

    function inyectarBotones() {
        // A) Botón Ruta (en el H4)
        const titulos = document.querySelectorAll('h4');
        titulos.forEach(h4 => {
            if (h4.innerText.includes('Route') && !h4.querySelector('.btn-ruta')) {
                let match = h4.innerText.match(/Route\s*[:\-]?\s*(.*)/i);
                let texto = match ? match[1].trim() : h4.innerText.replace('Details for Route', '').trim();

                const btn = crearBoton(texto);
                btn.className += ' btn-ruta';
                h4.appendChild(btn);
            }
        });

        // B) Botón Seal (en el div class sealNA)
        const sealDivs = document.querySelectorAll('.sealNA');
        sealDivs.forEach(div => {
            if (!div.querySelector('.btn-seal')) {
                const sealNum = div.getAttribute('title');
                if (sealNum) {
                    const btn = crearBoton(sealNum);
                    btn.className += ' btn-seal';
                    div.appendChild(btn);
                }
            }
        });
    }

    // --- 4. EJECUCIÓN GENERAL ---
    // Ejecutamos ambas tareas de forma fluida cada segundo
    setInterval(() => {
        crearPanelCompacto();
        inyectarBotones();
    }, 1000);

})();
