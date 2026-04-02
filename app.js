/**
 * ================================================================
 * SUAVESAURIO – app.js
 * Lógica frontend sin dependencias externas (Vanilla JS puro).
 * Patrón: Módulo IIFE para encapsular el estado y evitar
 *         contaminar el scope global.
 * ================================================================
 */

'use strict';

// ----------------------------------------------------------------
// ⚙️  CONFIGURACIÓN GLOBAL – Cambia estos valores antes de
//     poner el sitio en producción.
// ----------------------------------------------------------------

/**
 * URL del webhook de Google Apps Script.
 * Pasos para obtenerla:
 *  1. Crea un nuevo proyecto en https://script.google.com
 *  2. Pega el código de tu Web App que recibe POST y escribe en Sheets
 *  3. Despliega → "Implementar como aplicación web"
 *     - Ejecutar como: Yo (tu cuenta)
 *     - Quién tiene acceso: Cualquier usuario
 *  4. Copia la URL generada y pégala aquí.
 * @type {string}
 */
const WEBHOOK_URL = 'https://script.google.com/macros/s/REEMPLAZA_CON_TU_ID_DE_WEB_APP/exec';

/**
 * Número de WhatsApp del negocio en formato internacional
 * SIN el símbolo +  (código de país + número).
 * Ejemplo para Perú: '51987654321'
 * @type {string}
 */
const WHATSAPP_NUMBER = '51XXXXXXXXX'; // 👈 Reemplaza con tu número real


// ----------------------------------------------------------------
// 🚀  MÓDULO PRINCIPAL
// ----------------------------------------------------------------
const SuavesaurioApp = (() => {

  /**
   * Estado del pedido actual. Se actualiza cada vez que el usuario
   * hace clic en "Agregar al pedido" en alguna tarjeta.
   * @type {{ productName: string, price: number, frequency: number }}
   */
  let currentOrder = {
    productName: '',
    price:       0,
    frequency:   1,
  };


  // ==============================================================
  // 1. INICIALIZACIÓN
  // ==============================================================

  /**
   * Punto de entrada del módulo. Se llama al cargar el DOM.
   * Registra todos los event listeners.
   */
  function init() {
    _setupFrequencyButtons();
    _setupAddToOrderButtons();
    _setupFormSubmit();
    _setupNavToggle();
    _setupSmoothNavLinks();
    _setupCurrentYear();
  }


  // ==============================================================
  // INTERACTIVIDAD 1A – Selección de frecuencia en tarjetas
  // ==============================================================

  /**
   * Delega el evento 'click' sobre todos los botones de frecuencia.
   * Usa delegación en lugar de listeners individuales para ser
   * más eficiente y compatible con cambios dinámicos del DOM.
   */
  function _setupFrequencyButtons() {
    // Buscamos todos los grupos de frecuencia (uno por tarjeta)
    document.querySelectorAll('.freq-selector__options').forEach(group => {
      group.addEventListener('click', event => {
        const btn = event.target.closest('.freq-btn');
        if (!btn) return; // clic fuera de un botón → ignorar

        // Desactiva todos los botones del mismo grupo
        group.querySelectorAll('.freq-btn').forEach(b => {
          b.classList.remove('freq-btn--active');
          b.setAttribute('aria-pressed', 'false');
        });

        // Activa el botón clicado
        btn.classList.add('freq-btn--active');
        btn.setAttribute('aria-pressed', 'true');
      });
    });
  }


  // ==============================================================
  // INTERACTIVIDAD 2B – Captura de pedido y revelación del checkout
  // ==============================================================

  /**
   * Escucha el botón "Agregar al pedido" en cada tarjeta (.card).
   * Al hacer clic:
   *  1. Lee los datos del producto desde los data-* de la tarjeta
   *  2. Lee la frecuencia seleccionada del botón activo de esa tarjeta
   *  3. Actualiza el resumen en la sección #checkout
   *  4. Revela la sección con una transición suave
   *  5. Hace scroll hasta ella
   */
  function _setupAddToOrderButtons() {
    document.querySelectorAll('.add-to-order-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.card');
        if (!card) return;

        // 1. Capturar datos del producto (atributos data-* del article.card)
        const productName = card.dataset.productName || 'Producto Suavesaurio';
        const price       = parseFloat(card.dataset.price) || 0;

        // 2. Leer la frecuencia seleccionada en ESTA tarjeta específica
        const activeFreqBtn = card.querySelector('.freq-btn--active');
        const frequency     = activeFreqBtn ? parseInt(activeFreqBtn.dataset.freq, 10) : 1;

        // 3. Guardar en el estado del módulo
        currentOrder = { productName, price, frequency };

        // 4. Actualizar el DOM del resumen de pedido
        _updateOrderSummary(currentOrder);

        // 5. Revelar la sección checkout
        _revealCheckout();
      });
    });
  }

  /**
   * Genera y actualiza el HTML del resumen de pedido en #orderSummary.
   * @param {{ productName: string, price: number, frequency: number }} order
   */
  function _updateOrderSummary(order) {
    const summaryEl = document.getElementById('orderSummary');
    if (!summaryEl) return;

    const freqLabel = order.frequency === 1
      ? 'Entrega cada 1 mes'
      : `Entrega cada ${order.frequency} meses`;

    // Construimos el HTML del resumen con datos dinámicos
    summaryEl.innerHTML = `
      <div class="order-summary__line">
        <span>Producto</span>
        <span><strong>${_escapeHTML(order.productName)}</strong></span>
      </div>
      <div class="order-summary__line">
        <span>Frecuencia</span>
        <span>${freqLabel}</span>
      </div>
      <div class="order-summary__line">
        <span>Envío</span>
        <span style="color: var(--color-success)">Gratis 🎉</span>
      </div>
      <div class="order-summary__line order-summary__line--total">
        <span>Total por entrega</span>
        <span>S/ ${order.price.toFixed(2)}</span>
      </div>
    `;
  }

  /**
   * Revela la sección #checkout:
   *  - Elimina la clase .hidden (que tiene display:none)
   *  - Fuerza un reflow para que la transición CSS se dispare
   *  - Agrega la clase .visible (que tiene opacity:1, transform:none)
   *  - Hace scrollIntoView con comportamiento suave
   */
  function _revealCheckout() {
    const section = document.getElementById('checkout');
    if (!section) return;

    // Si ya está visible, solo hacer scroll
    if (!section.classList.contains('hidden')) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    // Paso 1: Quitar display:none
    section.classList.remove('hidden');

    // Paso 2: Forzar reflow (el navegador recalcula layout)
    //         Necesario para que la transición CSS se dispare correctamente
    //         ya que de lo contrario el browser podría omitir el estado inicial.
    void section.offsetHeight;

    // Paso 3: Agregar clase que activa la transición
    section.classList.add('visible');

    // Paso 4: Scroll suave hasta el formulario
    // Damos un pequeño retardo para que la transición ya haya comenzado
    setTimeout(() => {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }


  // ==============================================================
  // INTERACTIVIDAD 3A + 3B – Envío dual: Webhook + WhatsApp
  // ==============================================================

  /**
   * Maneja el evento 'submit' del formulario #orderForm.
   * Valida los campos, luego:
   *  3A. Llama a enviarDatosASheet() → fetch POST al webhook
   *  3B. Abre WhatsApp con el resumen del pedido formateado
   */
  function _setupFormSubmit() {
    const form = document.getElementById('orderForm');
    if (!form) return;

    form.addEventListener('submit', async event => {
      event.preventDefault(); // 🔑 Evita recarga de página

      // Limpiar errores previos
      _clearFormErrors(form);

      // Validar campos del formulario
      const isValid = _validateForm(form);
      if (!isValid) return;

      // Recopilar todos los datos del formulario + datos del pedido
      const formData = _collectFormData(form);
      const fullData = { ...formData, ...currentOrder };

      // Deshabilitar el botón y mostrar estado de carga
      const submitBtn = document.getElementById('submitBtn');
      _setSubmitLoading(submitBtn, true);

      try {
        // ── 3A. Backend: enviar datos al webhook de Google Sheets ──
        await enviarDatosASheet(fullData);

        // ── 3B. WhatsApp: abrir con el texto formateado ──
        _abrirWhatsApp(fullData);

        // Feedback visual de éxito
        _showToast('¡Pedido enviado! Te contactamos pronto 🎉', 'success');

        // Opcional: resetear formulario tras éxito
        form.reset();

      } catch (error) {
        // Si el webhook falla, igual abrimos WhatsApp (el pedido no se pierde)
        console.error('[Suavesaurio] Error al enviar al webhook:', error);
        _abrirWhatsApp(fullData);
        _showToast('Pedido enviado por WhatsApp ✅', 'success');
      } finally {
        _setSubmitLoading(submitBtn, false);
      }
    });
  }

  /**
   * 3A. Envía los datos del pedido al webhook de Google Apps Script.
   *
   * Para conectar con Google Sheets:
   *  - Ve a script.google.com → Nuevo proyecto
   *  - Crea una función doPost(e) que parsee e.postData.contents
   *    y lo escriba en tu hoja con SpreadsheetApp
   *  - Despliega como Web App y copia la URL en WEBHOOK_URL (arriba)
   *
   * @param {Object} data - Objeto con todos los datos del pedido y formulario
   * @returns {Promise<void>}
   */
  async function enviarDatosASheet(data) {
    // Agregar timestamp del pedido
    const payload = {
      ...data,
      timestamp: new Date().toISOString(),
      fuente: 'landing-suavesaurio',
    };

    const response = await fetch(WEBHOOK_URL, {
      method:  'POST',
      // Google Apps Script con doPost() lee el body como texto;
      // usamos 'text/plain' para evitar problemas de CORS en el preflight.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body:    JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook respondió con status ${response.status}`);
    }

    return response;
  }

  /**
   * 3B. Construye el mensaje de WhatsApp y abre la app.
   * Usa %0A para saltos de línea en la URL.
   * @param {Object} data - Datos completos del pedido
   */
  function _abrirWhatsApp(data) {
    const freqLabel = data.frequency === 1
      ? 'cada 1 mes'
      : `cada ${data.frequency} meses`;

    // Construcción del texto: cada línea es un %0A en la URL
    const lineas = [
      `¡Hola Suavesaurio! 🦕 Quiero hacer un pedido:`,
      ``,
      `🛒 *PEDIDO:*`,
      `• Producto: ${data.productName}`,
      `• Frecuencia: ${freqLabel}`,
      `• Total por entrega: S/ ${parseFloat(data.price).toFixed(2)}`,
      `• Envío: GRATIS`,
      ``,
      `👤 *MIS DATOS:*`,
      `• Nombre: ${data.customerName}`,
      `• WhatsApp: ${data.whatsapp}`,
      `• Distrito: ${data.district}`,
      `• Dirección: ${data.address}`,
      data.reference ? `• Referencia: ${data.reference}` : null,
      `• Día preferido de entrega: ${data.deliveryDay}`,
      ``,
      `¡Gracias! 😊`,
    ]
    .filter(linea => linea !== null) // eliminar líneas nulas (referencia vacía)
    .join('%0A');                    // salto de línea codificado para URL

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${lineas}`;

    // Abrimos en nueva pestaña para no cerrar la landing
    window.open(url, '_blank', 'noopener,noreferrer');
  }


  // ==============================================================
  // VALIDACIÓN DEL FORMULARIO
  // ==============================================================

  /**
   * Valida todos los campos requeridos del formulario.
   * Muestra mensajes de error debajo de cada campo inválido.
   * @param {HTMLFormElement} form
   * @returns {boolean} true si todos los campos son válidos
   */
  function _validateForm(form) {
    let isValid = true;

    // Definición de reglas de validación
    const rules = [
      {
        id:      'customerName',
        message: 'Por favor ingresa tu nombre completo.',
        test:    val => val.trim().length >= 3,
      },
      {
        id:      'whatsapp',
        message: 'Ingresa un número de WhatsApp válido (9 dígitos).',
        test:    val => /^[0-9]{9}$/.test(val.trim()),
      },
      {
        id:      'district',
        message: 'Selecciona tu distrito.',
        test:    val => val !== '',
      },
      {
        id:      'address',
        message: 'Por favor ingresa tu dirección.',
        test:    val => val.trim().length >= 5,
      },
      {
        id:      'deliveryDay',
        message: 'Selecciona tu día de entrega preferido.',
        test:    val => val !== '',
      },
    ];

    rules.forEach(rule => {
      const field = form.querySelector(`#${rule.id}`);
      if (!field) return;

      const value   = field.value;
      const isFieldValid = rule.test(value);

      if (!isFieldValid) {
        isValid = false;
        _showFieldError(field, rule.message);
      }
    });

    return isValid;
  }

  /**
   * Muestra un mensaje de error debajo de un campo del formulario.
   * @param {HTMLElement} field - El input o select inválido
   * @param {string} message   - El mensaje de error a mostrar
   */
  function _showFieldError(field, message) {
    field.classList.add('form-input--error');
    // El span.form-error es el siguiente hermano del input en el DOM
    const errorSpan = field.closest('.form-group')?.querySelector('.form-error');
    if (errorSpan) {
      errorSpan.textContent = message;
    }
    // Enfocar el primer campo inválido para accesibilidad
    if (!document.querySelector('.form-input--error:focus')) {
      field.focus();
    }
  }

  /**
   * Limpia todos los mensajes y estilos de error del formulario.
   * @param {HTMLFormElement} form
   */
  function _clearFormErrors(form) {
    form.querySelectorAll('.form-input--error, .form-select--error').forEach(el => {
      el.classList.remove('form-input--error', 'form-select--error');
    });
    form.querySelectorAll('.form-error').forEach(span => {
      span.textContent = '';
    });
  }

  /**
   * Recoge todos los valores del formulario en un objeto plano.
   * @param {HTMLFormElement} form
   * @returns {Object}
   */
  function _collectFormData(form) {
    const fd = new FormData(form);
    const data = {};
    fd.forEach((value, key) => { data[key] = value; });
    return data;
  }


  // ==============================================================
  // UI HELPERS
  // ==============================================================

  /**
   * Activa o desactiva el estado de carga del botón submit.
   * @param {HTMLButtonElement} btn
   * @param {boolean} loading
   */
  function _setSubmitLoading(btn, loading) {
    if (!btn) return;
    const textEl    = btn.querySelector('.submit-btn__text');
    const loadingEl = btn.querySelector('.submit-btn__loading');

    btn.disabled = loading;
    if (textEl)    textEl.hidden    = loading;
    if (loadingEl) loadingEl.hidden = !loading;
  }

  /**
   * Muestra un toast de notificación en la parte inferior de la pantalla.
   * @param {string} message  - Texto del toast
   * @param {'success'|'error'|''} type - Tipo de toast (afecta el color)
   * @param {number} duration - Tiempo en ms antes de ocultarse (default: 4000)
   */
  function _showToast(message, type = '', duration = 4000) {
    // Remover toast anterior si existe
    document.querySelector('.toast')?.remove();

    const toast = document.createElement('div');
    toast.className = `toast${type ? ` toast--${type}` : ''}`;
    toast.textContent = message;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    document.body.appendChild(toast);

    // Forzar reflow para activar la transición de entrada
    void toast.offsetHeight;
    toast.classList.add('toast--visible');

    // Auto-ocultar después de `duration` ms
    setTimeout(() => {
      toast.classList.remove('toast--visible');
      // Remover del DOM tras la transición de salida
      toast.addEventListener('transitionend', () => toast.remove(), { once: true });
    }, duration);
  }

  /**
   * Previene XSS al insertar texto generado por el usuario en el DOM.
   * Escapa caracteres HTML especiales.
   * @param {string} str
   * @returns {string}
   */
  function _escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }


  // ==============================================================
  // NAVEGACIÓN MÓVIL – Hamburguesa
  // ==============================================================

  /**
   * Gestiona la apertura/cierre del menú móvil con el botón hamburguesa.
   * También cierra el menú si el usuario hace clic fuera de él.
   */
  function _setupNavToggle() {
    const toggle = document.querySelector('.nav-toggle');
    const nav    = document.getElementById('mainNav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      nav.classList.toggle('main-nav--open', !isOpen);
    });

    // Cerrar menú al hacer clic en un enlace de la nav
    nav.querySelectorAll('.nav__link').forEach(link => {
      link.addEventListener('click', () => {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('main-nav--open');
      });
    });

    // Cerrar menú al hacer clic fuera (en el overlay)
    document.addEventListener('click', event => {
      if (
        nav.classList.contains('main-nav--open') &&
        !nav.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('main-nav--open');
      }
    });
  }

  /**
   * Maneja el clic en el enlace "Suscripción" de la nav.
   * Si el checkout está oculto, lo revela antes de hacer scroll.
   */
  function _setupSmoothNavLinks() {
    // El enlace de "Suscripción" en el header apunta a #checkout
    // Si la sección está hidden, necesitamos revelarla primero
    document.querySelectorAll('a[href="#checkout"]').forEach(link => {
      link.addEventListener('click', event => {
        const section = document.getElementById('checkout');
        if (!section) return;

        if (section.classList.contains('hidden')) {
          event.preventDefault();
          // Si aún no hay pedido, redirigir a pricing
          if (!currentOrder.productName) {
            document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
            _showToast('Primero selecciona una caja 👆', '');
          }
        }
      });
    });
  }

  /**
   * Actualiza el año en el footer automáticamente.
   */
  function _setupCurrentYear() {
    const el = document.getElementById('currentYear');
    if (el) el.textContent = new Date().getFullYear();
  }


  // ==============================================================
  // API PÚBLICA DEL MÓDULO
  // ==============================================================
  return {
    init,
    // Exponemos enviarDatosASheet para facilitar pruebas en consola
    enviarDatosASheet,
  };

})(); // Fin del IIFE


// ----------------------------------------------------------------
// 🎬  ARRANQUE – Esperamos a que el DOM esté completamente cargado
// ----------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  SuavesaurioApp.init();
});
