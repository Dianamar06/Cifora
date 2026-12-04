import { Injectable } from '@angular/core';
import type { jsPDF as JsPdfType } from 'jspdf';
import { CotizacionCompleta } from '../models/cotizacion-completa.model';
import { ExportadorDocumento } from '../ports/exportador-documento.port';
import { calcularImporteEnCentavos } from './calculadora-fiscal.service';

const COLOR_CARBON: readonly [number, number, number] = [28, 25, 23]; // #1C1917
const COLOR_ALABASTRO: readonly [number, number, number] = [250, 249, 246]; // #FAF9F6
const COLOR_BLANCO: readonly [number, number, number] = [255, 255, 255];
const COLOR_BORDE: readonly [number, number, number] = [231, 229, 228]; // #E7E5E4
const COLOR_PIEDRA: readonly [number, number, number] = [120, 113, 108]; // #78716C
const COLOR_PIEDRA_CLARA: readonly [number, number, number] = [168, 162, 158]; // #A8A29E
const COLOR_AMBAR: readonly [number, number, number] = [217, 119, 6]; // #D97706
const COLOR_AMBAR_BRILLO: readonly [number, number, number] = [245, 158, 11]; // #F59E0B
const COLOR_TEAL: readonly [number, number, number] = [13, 148, 136]; // #0D9488

/**
 * Implementación concreta de ExportadorDocumento basada en jsPDF + jspdf-autotable.
 * Utiliza carga dinámica para mantener ligero el bundle inicial de Angular.
 */
@Injectable()
export class JspdfExportadorService extends ExportadorDocumento {
  private readonly formateadorMoneda = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  async exportar(cotizacion: CotizacionCompleta): Promise<void> {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'letter',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 16;
    const contentWidth = pageWidth - marginX * 2;

    this.dibujarFranjaSuperior(doc, pageWidth);
    this.dibujarEncabezadoPrincipal(doc, cotizacion, marginX, pageWidth);
    const cardsBottomY = this.dibujarTarjetasPartes(doc, cotizacion, marginX, contentWidth, 43);

    // Kicker superior de la tabla de conceptos
    const tablaKickerY = cardsBottomY + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_PIEDRA);
    doc.text('DETALLE DE CONCEPTOS', marginX, tablaKickerY);

    doc.setFont('helvetica', 'normal');
    const etiquetaPartidas =
      cotizacion.conceptos.length === 1
        ? '1 partida · Precios en MXN'
        : `${cotizacion.conceptos.length} partidas · Precios en MXN`;
    doc.text(etiquetaPartidas, pageWidth - marginX, tablaKickerY, { align: 'right' });

    const filas = cotizacion.conceptos.map((item, idx) => {
      const importe = calcularImporteEnCentavos(item.cantidad, item.precioUnitario) / 100;
      return [
        String(idx + 1).padStart(2, '0'),
        item.descripcion,
        String(item.cantidad),
        this.formateadorMoneda.format(item.precioUnitario),
        this.formateadorMoneda.format(importe),
      ];
    });

    autoTable(doc, {
      startY: tablaKickerY + 3,
      margin: { top: 24, left: marginX, right: marginX, bottom: 22 },
      head: [['#', 'Descripción', 'Cant.', 'Precio Unitario', 'Importe']],
      body: filas,
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 9.2,
        textColor: [...COLOR_CARBON],
        cellPadding: { top: 4, right: 3.5, bottom: 4, left: 3.5 },
        lineWidth: 0,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [...COLOR_CARBON],
        textColor: [...COLOR_BLANCO],
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: { top: 3.8, right: 3.5, bottom: 3.8, left: 3.5 },
      },
      alternateRowStyles: {
        fillColor: [...COLOR_ALABASTRO],
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center', textColor: [...COLOR_PIEDRA], fontStyle: 'bold' },
        1: { cellWidth: 'auto', halign: 'left' },
        2: { cellWidth: 20, halign: 'right' },
        3: { cellWidth: 34, halign: 'right' },
        4: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
      },
      didDrawCell: (data) => {
        const { cell, section, row } = data;
        if (section === 'head' && data.column.index === 0) {
          // Acento ámbar inferior bajo toda la cabecera de la tabla
          doc.setFillColor(...COLOR_AMBAR);
          doc.rect(marginX, cell.y + cell.height - 0.6, contentWidth, 0.6, 'F');
        } else if (section === 'body' && data.column.index === 0) {
          // Divisor horizontal limpio sin cuadrícula vertical
          const isLast = row.index === filas.length - 1;
          doc.setDrawColor(...(isLast ? COLOR_PIEDRA_CLARA : COLOR_BORDE));
          doc.setLineWidth(isLast ? 0.35 : 0.2);
          doc.line(marginX, cell.y + cell.height, marginX + contentWidth, cell.y + cell.height);
        }
      },
    });

    const docConTabla = doc as unknown as { lastAutoTable?: { finalY: number } };
    const tablaFinalY = docConTabla.lastAutoTable?.finalY ?? tablaKickerY + 35;
    let resumenY = tablaFinalY + 9;

    const bloqueResumenAlto = 40;
    if (resumenY + bloqueResumenAlto > pageHeight - 22) {
      doc.addPage();
      resumenY = 26;
    }

    this.dibujarBloqueInferior(doc, cotizacion, marginX, pageWidth, contentWidth, resumenY);
    this.dibujarEncabezadoYPiePaginas(doc, cotizacion, marginX, pageWidth, pageHeight, contentWidth);

    const nombreArchivo = this.construirNombreArchivo(cotizacion.folio, cotizacion.cliente.razonSocial);
    doc.save(nombreArchivo);
  }

  private dibujarFranjaSuperior(doc: JsPdfType, pageWidth: number): void {
    const anchoCarbon = pageWidth * 0.72;
    doc.setFillColor(...COLOR_CARBON);
    doc.rect(0, 0, anchoCarbon, 3.2, 'F');
    doc.setFillColor(...COLOR_AMBAR);
    doc.rect(anchoCarbon, 0, pageWidth - anchoCarbon, 3.2, 'F');
  }

  private dibujarEncabezadoPrincipal(
    doc: JsPdfType,
    cotizacion: CotizacionCompleta,
    marginX: number,
    pageWidth: number,
  ): void {
    // Isotipo vectorial Cifora (12 x 12 mm)
    this.dibujarLogoCifora(doc, marginX, 11, 12);

    const textoX = marginX + 15;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_AMBAR);
    doc.text('COTIZACIÓN COMERCIAL', textoX, 13.5);

    const nombreEmisor = cotizacion.negocioEmisor?.nombreComercial?.trim() || 'Cifora';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLOR_CARBON);
    const tituloCortado = doc.splitTextToSize(nombreEmisor, 88) as string[];
    doc.text(tituloCortado[0] ?? 'Cifora', textoX, 20.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_PIEDRA);
    const subtitulo = cotizacion.negocioEmisor?.nombreComercial?.trim()
      ? 'Emitido con Cifora · Cotizador Ejecutivo'
      : 'Propuesta económica formal · Moneda Nacional';
    doc.text(subtitulo, textoX, 26);

    // Tarjeta oscura ejecutiva para Folio, Emisión y Vigencia
    const badgeW = 68;
    const badgeH = 24;
    const badgeX = pageWidth - marginX - badgeW;
    const badgeY = 10;

    doc.setFillColor(...COLOR_CARBON);
    doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 2.5, 2.5, 'F');
    doc.setFillColor(...COLOR_AMBAR);
    doc.rect(badgeX, badgeY + 3.5, 1.4, badgeH - 7, 'F');

    const padIzq = badgeX + 5;
    const padDer = badgeX + badgeW - 4.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLOR_PIEDRA_CLARA);
    doc.text('FOLIO', padIzq, badgeY + 6.5);

    doc.setFontSize(10);
    doc.setTextColor(...COLOR_BLANCO);
    doc.text(cotizacion.folio, padDer, badgeY + 6.5, { align: 'right' });

    doc.setDrawColor(58, 52, 48);
    doc.setLineWidth(0.2);
    doc.line(padIzq, badgeY + 9.2, padDer, badgeY + 9.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLOR_PIEDRA_CLARA);
    doc.text('Emisión:', padIzq, badgeY + 14.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR_ALABASTRO);
    doc.text(cotizacion.cliente.fechaEmision, padDer, badgeY + 14.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLOR_PIEDRA_CLARA);
    doc.text('Vigencia:', padIzq, badgeY + 20);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR_AMBAR_BRILLO);
    doc.text('15 días naturales', padDer, badgeY + 20, { align: 'right' });
  }

  private dibujarTarjetasPartes(
    doc: JsPdfType,
    cotizacion: CotizacionCompleta,
    marginX: number,
    contentWidth: number,
    startY: number,
  ): number {
    const gap = 6;
    const colW = (contentWidth - gap) / 2;
    const textMaxW = colW - 10;

    // Preparar líneas adaptables para evitar solapamientos con textos largos
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const clienteNombreLines = (doc.splitTextToSize(cotizacion.cliente.razonSocial, textMaxW) as string[]).slice(0, 2);

    const emisorTitulo =
      cotizacion.negocioEmisor?.nombreComercial?.trim() ||
      cotizacion.emitidoPor?.nombre ||
      'Cifora · Cotizador Ejecutivo';
    const emisorNombreLines = (doc.splitTextToSize(emisorTitulo, textMaxW) as string[]).slice(0, 2);

    const nombreAlto = Math.max(clienteNombreLines.length, emisorNombreLines.length) * 4.6;
    const cardH = Math.max(30, 20 + nombreAlto);

    // Tarjeta Izquierda: PARA / CLIENTE
    doc.setFillColor(...COLOR_ALABASTRO);
    doc.setDrawColor(...COLOR_BORDE);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, startY, colW, cardH, 2.5, 2.5, 'FD');

    doc.setFillColor(...COLOR_TEAL);
    doc.circle(marginX + 6.2, startY + 5.7, 1.1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_TEAL);
    doc.text('PARA · CLIENTE', marginX + 9, startY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLOR_CARBON);
    doc.text(clienteNombreLines, marginX + 5, startY + 12.5);

    const clienteMetaY = startY + 12.5 + clienteNombreLines.length * 4.5 + 1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...COLOR_PIEDRA);
    doc.text(`RFC / Tax ID: ${cotizacion.cliente.rfc.toUpperCase()}`, marginX + 5, clienteMetaY);
    const correoCliente = doc.splitTextToSize(`Correo: ${cotizacion.cliente.correo}`, textMaxW) as string[];
    doc.text(correoCliente[0] ?? '', marginX + 5, clienteMetaY + 4.8);

    // Tarjeta Derecha: DE / EMISOR
    const rightX = marginX + colW + gap;
    doc.setFillColor(...COLOR_BLANCO);
    doc.setDrawColor(...COLOR_BORDE);
    doc.roundedRect(rightX, startY, colW, cardH, 2.5, 2.5, 'FD');

    doc.setFillColor(...COLOR_AMBAR);
    doc.circle(rightX + 6.2, startY + 5.7, 1.1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_AMBAR);
    doc.text('DE · EMISOR', rightX + 9, startY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLOR_CARBON);
    doc.text(emisorNombreLines, rightX + 5, startY + 12.5);

    const emisorMetaY = startY + 12.5 + emisorNombreLines.length * 4.5 + 1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...COLOR_PIEDRA);

    const datosFiscalEmisor = [
      cotizacion.negocioEmisor?.rfc ? `RFC: ${cotizacion.negocioEmisor.rfc.toUpperCase()}` : '',
      cotizacion.negocioEmisor?.telefono ? `Tel: ${cotizacion.negocioEmisor.telefono}` : '',
    ].filter(Boolean);

    if (datosFiscalEmisor.length > 0) {
      doc.text(datosFiscalEmisor.join('  ·  '), rightX + 5, emisorMetaY);
    } else {
      doc.text('Documento comercial generado con Cifora', rightX + 5, emisorMetaY);
    }

    const correoEmisor =
      cotizacion.negocioEmisor?.correoContacto?.trim() || cotizacion.emitidoPor?.correo || '';
    const asesor = cotizacion.emitidoPor?.nombre
      ? `${cotizacion.emitidoPor.nombre}${correoEmisor ? ` · ${correoEmisor}` : ''}`
      : correoEmisor;

    if (asesor) {
      const lineaAsesor = doc.splitTextToSize(`Elaboró: ${asesor}`, textMaxW) as string[];
      doc.text(lineaAsesor[0] ?? '', rightX + 5, emisorMetaY + 4.8);
    }

    return startY + cardH;
  }

  private dibujarBloqueInferior(
    doc: JsPdfType,
    cotizacion: CotizacionCompleta,
    marginX: number,
    pageWidth: number,
    contentWidth: number,
    resumenY: number,
  ): void {
    const gap = 6;
    const boxTotalsW = 80;
    const boxCondW = contentWidth - boxTotalsW - gap;
    const boxH = 40;

    // Bloque izquierdo: Condiciones comerciales y firma de aceptación
    doc.setFillColor(...COLOR_ALABASTRO);
    doc.setDrawColor(...COLOR_BORDE);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, resumenY, boxCondW, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_TEAL);
    doc.text('CONDICIONES COMERCIALES', marginX + 5, resumenY + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_PIEDRA);
    doc.text('• Valores expresados en Moneda Nacional (MXN).', marginX + 5, resumenY + 12.5);
    doc.text('• Vigencia informativa de 15 días naturales desde emisión.', marginX + 5, resumenY + 17.2);
    doc.text('• Tiempos de entrega sujetos a confirmación de orden.', marginX + 5, resumenY + 21.9);

    doc.setDrawColor(...COLOR_PIEDRA_CLARA);
    doc.setLineWidth(0.2);
    doc.line(marginX + 5, resumenY + 32.5, marginX + boxCondW - 5, resumenY + 32.5);
    doc.setFontSize(7.2);
    doc.text('Firma de aceptación / Autorización del cliente', marginX + 5, resumenY + 36.5);

    // Bloque derecho: Desglose fiscal con banda sólida de cierre
    const boxX = pageWidth - marginX - boxTotalsW;
    doc.setFillColor(...COLOR_BLANCO);
    doc.setDrawColor(...COLOR_BORDE);
    doc.setLineWidth(0.25);
    doc.roundedRect(boxX, resumenY, boxTotalsW, boxH, 2.5, 2.5, 'FD');

    const labelX = boxX + 5;
    const valueX = boxX + boxTotalsW - 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLOR_PIEDRA);
    doc.text('Subtotal', labelX, resumenY + 9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR_CARBON);
    doc.text(this.formateadorMoneda.format(cotizacion.totales.subtotal), valueX, resumenY + 9.5, {
      align: 'right',
    });

    const etiquetaIva = cotizacion.tasaIva === 0.16 ? 'IVA (16%)' : 'IVA (0% Exento)';
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLOR_PIEDRA);
    doc.text(etiquetaIva, labelX, resumenY + 17.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR_TEAL);
    doc.text(this.formateadorMoneda.format(cotizacion.totales.iva), valueX, resumenY + 17.5, {
      align: 'right',
    });

    // Barra oscura de Total Neto con acento ámbar
    const totalBarY = resumenY + 24;
    const totalBarH = 14;
    doc.setFillColor(...COLOR_CARBON);
    doc.roundedRect(boxX + 2, totalBarY, boxTotalsW - 4, totalBarH, 2, 2, 'F');
    doc.setFillColor(...COLOR_AMBAR);
    doc.rect(boxX + 2, totalBarY + 2.5, 1.4, totalBarH - 5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR_BLANCO);
    doc.text('TOTAL NETO', boxX + 6.5, totalBarY + 8.6);

    doc.setFontSize(12);
    doc.setTextColor(...COLOR_AMBAR_BRILLO);
    doc.text(this.formateadorMoneda.format(cotizacion.totales.total), boxX + boxTotalsW - 5, totalBarY + 9, {
      align: 'right',
    });
  }

  private dibujarEncabezadoYPiePaginas(
    doc: JsPdfType,
    cotizacion: CotizacionCompleta,
    marginX: number,
    pageWidth: number,
    pageHeight: number,
    contentWidth: number,
  ): void {
    const totalPaginas = doc.getNumberOfPages();
    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
      doc.setPage(pagina);

      if (pagina > 1) {
        this.dibujarFranjaSuperior(doc, pageWidth);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLOR_CARBON);
        doc.text(`Cifora · Cotización ${cotizacion.folio}`, marginX, 13);

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...COLOR_PIEDRA);
        doc.text(cotizacion.cliente.razonSocial, pageWidth - marginX, 13, { align: 'right' });

        doc.setDrawColor(...COLOR_BORDE);
        doc.setLineWidth(0.25);
        doc.line(marginX, 16.5, marginX + contentWidth, 16.5);
      }

      const footerY = pageHeight - 12;
      doc.setDrawColor(...COLOR_BORDE);
      doc.setLineWidth(0.25);
      doc.line(marginX, footerY - 4.5, marginX + contentWidth, footerY - 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...COLOR_PIEDRA);
      doc.text('Generado con Cifora · Cotizador Ejecutivo', marginX, footerY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLOR_CARBON);
      doc.text(`Página ${pagina} de ${totalPaginas}`, pageWidth - marginX, footerY, {
        align: 'right',
      });
    }
  }

  /**
   * Dibuja vectorialmente el isotipo minimalista de Cifora (hoja abierta, líneas y símbolo $)
   * directamente con primitivas de jsPDF para nitidez perfecta sin depender de imágenes externas.
   */
  private dibujarLogoCifora(doc: JsPdfType, x: number, y: number, sizeMm: number): void {
    const s = sizeMm / 64;
    const px = (vx: number): number => x + vx * s;
    const py = (vy: number): number => y + vy * s;

    doc.setLineCap('round');
    doc.setLineJoin('round');

    // Hoja abierta en Carbón Cálido (#1C1917)
    doc.setDrawColor(...COLOR_CARBON);
    doc.setLineWidth(3 * s);
    doc.lines(
      [
        [0, -7 * s],
        [-9 * s, -9 * s],
        [-19 * s, 0],
        [-3.314 * s, 0, -6 * s, 2.686 * s, -6 * s, 6 * s],
        [0, 36 * s],
        [0, 3.314 * s, 2.686 * s, 6 * s, 6 * s, 6 * s],
        [12 * s, 0],
      ],
      px(44),
      py(24),
    );

    // Esquina doblada y línea superior destacada en Ámbar (#D97706)
    doc.setDrawColor(...COLOR_AMBAR);
    doc.setLineWidth(2.75 * s);
    doc.lines(
      [
        [0, 7 * s],
        [0, 1.657 * s, 1.343 * s, 3 * s, 3 * s, 3 * s],
        [6 * s, 0],
      ],
      px(35),
      py(8),
    );
    doc.setLineWidth(3 * s);
    doc.line(px(18), py(25), px(34), py(25));

    // Líneas de conceptos
    doc.setDrawColor(...COLOR_CARBON);
    doc.line(px(18), py(33), px(37), py(33));
    doc.setDrawColor(...COLOR_PIEDRA);
    doc.line(px(18), py(41), px(29), py(41));

    // Símbolo de moneda ($) en Ámbar (#D97706)
    doc.setDrawColor(...COLOR_AMBAR);
    doc.setLineWidth(2.75 * s);
    doc.line(px(46), py(32), px(46), py(56));
    doc.setLineWidth(3 * s);
    doc.lines(
      [
        [0, -2.5 * s, -2.6 * s, -4 * s, -6 * s, -4 * s],
        [-3.4 * s, 0, -6 * s, 1.6 * s, -6 * s, 4.1 * s],
        [0, 2.8 * s, 2.8 * s, 4 * s, 6 * s, 5 * s],
        [3.2 * s, 1 * s, 6 * s, 2.2 * s, 6 * s, 5.2 * s],
        [0, 2.7 * s, -2.6 * s, 4.4 * s, -6 * s, 4.4 * s],
        [-3.4 * s, 0, -6 * s, -1.6 * s, -6 * s, -4.2 * s],
      ],
      px(52),
      py(38.5),
    );
  }

  private construirNombreArchivo(folio: string, razonSocial: string): string {
    const slug = razonSocial
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);

    return `${folio.toLowerCase()}-${slug || 'cliente'}.pdf`;
  }
}
