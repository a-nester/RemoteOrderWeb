import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx-js-style';
import type { Realization } from '../types/realization';
import type { Organization } from '../types/organization';
import { numberToWordsUk, integerToWordsUk } from './numberToWords';
import {
    formatDateCapitalMonthUk,
    formatShortDateUk,
    generateTtnNumber,
    formatCommaNumber,
    formatTtnQuantity,
    getTemperatureRegime,
    DEFAULT_VAT_SUPPLIER,
} from './officialDocHelpers';

export type OfficialDocExportMode = 'both' | 'official' | 'ttn';

interface ComputedOfficialData {
    supplierName: string;
    supplierShortName: string;
    supplierEdrpou: string;
    supplierWithEdrpou: string;
    phone: string;
    accountNumber: string;
    bankName: string;
    tin: string;
    certificateNumber: string;
    address: string;
    loadingAddress: string;
    placeOfIssueInvoice: string;
    placeOfIssueTtn: string;
    directorInvoice: string;
    directorTtn: string;
    officialNumber: string;
    ttnNumber: string;
    dateCapitalUk: string;
    accompanyingDoc: string;
    officialCounterpartyName: string;
    counterpartySubdivision: string;
    counterpartyLine: string;
    counterpartyAddress: string;
    orderComment: string;
    vehicleInfo: string;
    transportType: string;
    driverName: string;
    driverWithPosition: string;
    vehicleLength: string;
    vehicleWidth: string;
    vehicleHeight: string;
    totalPlaces: number;
    totalWithVat: number;
    totalWithoutVat: number;
    vatAmount: number;
    totalWords: string;
    totalPlacesWords: string;
}

function computeOfficialData(realization: Realization, organization: Organization | null): ComputedOfficialData {
    const req = realization.organizationRequisites || organization?.requisites || {};
    const supplierName = realization.organizationName || organization?.name || DEFAULT_VAT_SUPPLIER.name;
    const supplierShortName =
        supplierName.toLowerCase().includes('приватне підприємство') &&
        supplierName.toLowerCase().includes('смакосир')
            ? DEFAULT_VAT_SUPPLIER.shortName
            : supplierName;
    const supplierEdrpou = req.edrpou || DEFAULT_VAT_SUPPLIER.edrpou;
    const supplierWithEdrpou = `${supplierShortName} ${supplierEdrpou}`.trim();

    const phone = req.phone || DEFAULT_VAT_SUPPLIER.phone;
    const accountNumber = req.accountNumber || DEFAULT_VAT_SUPPLIER.accountNumber;
    const bankName = req.bankName || DEFAULT_VAT_SUPPLIER.bankName;
    const tin = req.tin || DEFAULT_VAT_SUPPLIER.tin;
    const certificateNumber = req.certificateNumber || DEFAULT_VAT_SUPPLIER.certificateNumber;
    const address = req.address || DEFAULT_VAT_SUPPLIER.address;
    const loadingAddress = req.address
        ? req.address.replace(/^\d{5}\s+Рівненська\s+обл,?\s*/i, '').trim()
        : DEFAULT_VAT_SUPPLIER.shortAddress;
    const placeOfIssueTtn = req.placeOfIssue || DEFAULT_VAT_SUPPLIER.placeOfIssue;
    const placeOfIssueInvoice = placeOfIssueTtn.replace(/\s+/g, '');

    const rawDirector = (realization.organizationFullDetails || organization?.fullDetails || '').trim();
    const directorInvoice = rawDirector
        ? rawDirector.toLowerCase().includes('директор')
            ? rawDirector
            : `директор ${rawDirector}`
        : DEFAULT_VAT_SUPPLIER.directorInvoice;
    const directorTtn = rawDirector
        ? rawDirector.toLowerCase().includes('погребицький')
            ? DEFAULT_VAT_SUPPLIER.directorTtn
            : rawDirector.toLowerCase().includes('директор')
                ? rawDirector
                : `${rawDirector}, директор`
        : DEFAULT_VAT_SUPPLIER.directorTtn;

    const officialNumber = realization.accountingNumber?.trim() || realization.number;
    const ttnNumber = generateTtnNumber(realization.date, realization.accountingNumber, realization.number);
    const dateCapitalUk = formatDateCapitalMonthUk(realization.date);
    const accompanyingDoc = `Видаткова накладна № ${officialNumber} від ${formatShortDateUk(realization.date)}р.`;

    const officialCounterpartyName =
        realization.counterpartyOfficialName?.trim() || realization.counterpartyName || '';
    const counterpartySubdivision = realization.counterpartySubdivision?.trim() || '';
    const counterpartyLine = [
        officialCounterpartyName,
        realization.counterpartyEdrpou?.trim() || '',
    ]
        .filter(Boolean)
        .join(' ');
    const counterpartyAddress = realization.counterpartyAddress?.trim() || '';
    const orderComment = realization.comment?.trim() ? realization.comment.trim() : 'Без замовлення';

    const vehicleInfo = realization.vehicleInfo?.trim() || '';
    const transportType = realization.transportType?.trim() || 'міжміський';
    const driverName = realization.driverName?.trim() || '';
    const driverPosition = realization.driverPosition?.trim() || '';
    const driverWithPosition = [driverName, driverPosition].filter(Boolean).join(', ');

    const vehicleLength = realization.vehicleLength?.trim() || '6';
    const vehicleWidth = realization.vehicleWidth?.trim() || '1.97';
    const vehicleHeight = realization.vehicleHeight?.trim() || '2.35';

    const items = realization.items || [];
    const totalPlaces = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
    const totalWithVat = Number(realization.amount || 0);
    const totalWithoutVat = Math.round((totalWithVat / 1.2) * 100) / 100;
    const vatAmount = Math.round((totalWithVat - totalWithoutVat) * 100) / 100;

    return {
        supplierName,
        supplierShortName,
        supplierEdrpou,
        supplierWithEdrpou,
        phone,
        accountNumber,
        bankName,
        tin,
        certificateNumber,
        address,
        loadingAddress,
        placeOfIssueInvoice,
        placeOfIssueTtn,
        directorInvoice,
        directorTtn,
        officialNumber,
        ttnNumber,
        dateCapitalUk,
        accompanyingDoc,
        officialCounterpartyName,
        counterpartySubdivision,
        counterpartyLine,
        counterpartyAddress,
        orderComment,
        vehicleInfo,
        transportType,
        driverName,
        driverWithPosition,
        vehicleLength,
        vehicleWidth,
        vehicleHeight,
        totalPlaces,
        totalWithVat,
        totalWithoutVat,
        vatAmount,
        totalWords: numberToWordsUk(totalWithVat),
        totalPlacesWords: integerToWordsUk(totalPlaces),
    };
}

function sanitizeFilePart(value: string): string {
    return (value || 'документ').replace(/[\\/:*?"<>|]+/g, '_').trim();
}

function escapeHtml(text: string | number | null | undefined): string {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ============================================================================
// PDF EXPORT (Isolated pure-CSS iframe -> html2canvas -> jsPDF)
// Avoids Tailwind v4 oklch() incompatibilities and dark-mode bleed.
// ============================================================================

function buildOfficialInvoiceHtml(realization: Realization, data: ComputedOfficialData): string {
    const rowsHtml = (realization.items || [])
        .map((item, idx) => {
            const qty = Number(item.quantity || 0);
            const priceNoVat = Number(item.price || 0) / 1.2;
            const sumNoVat = Number(item.total || 0) / 1.2;
            const productOfficialName = item.officialName?.trim() || '';
            return `
                <tr>
                    <td class="cell right">${idx + 1}</td>
                    <td class="cell left">${escapeHtml(productOfficialName)}</td>
                    <td class="cell center">${escapeHtml(item.unit || 'шт')}</td>
                    <td class="cell right nowrap">${escapeHtml(formatCommaNumber(qty, 3))}</td>
                    <td class="cell right nowrap">${escapeHtml(formatCommaNumber(priceNoVat, 2))}</td>
                    <td class="cell right nowrap">${escapeHtml(formatCommaNumber(sumNoVat, 2))}</td>
                </tr>
            `;
        })
        .join('');

    return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
    line-height: 1.3;
    width: 794px;
  }
  .page {
    width: 794px;
    padding: 34px 42px;
    background: #ffffff;
    color: #000000;
  }
  table { border-collapse: collapse; width: 100%; }
  .req-table { font-size: 12.5px; margin-bottom: 16px; }
  .req-table td { vertical-align: top; padding: 1px 0; }
  .req-label { width: 135px; font-weight: 700; text-decoration: underline; padding-right: 12px; white-space: nowrap; }
  .title-block { text-align: center; margin: 16px 0; }
  .title-main { font-size: 16.5px; font-weight: 700; }
  .title-sub { font-size: 15px; font-weight: 700; margin-top: 2px; }
  .items-table { font-size: 12.5px; }
  .items-table th {
    background: #d9d9d9;
    border: 1px solid #000000;
    padding: 5px 6px;
    text-align: center;
    font-weight: 700;
  }
  .items-table .cell {
    border: 1px solid #000000;
    padding: 3px 6px;
    vertical-align: top;
  }
  .right { text-align: right; }
  .left { text-align: left; }
  .center { text-align: center; }
  .nowrap { white-space: nowrap; }
  .total-label {
    border: 0;
    padding: 3px 6px;
    text-align: right;
    font-weight: 700;
    white-space: nowrap;
  }
  .total-val {
    border: 1px solid #000000;
    padding: 3px 6px;
    text-align: right;
    font-weight: 700;
    white-space: nowrap;
  }
  .words-block { margin-top: 16px; font-size: 12.5px; }
  .words-block div { margin-bottom: 2px; }
  .bold { font-weight: 700; }
  .place-block { margin-top: 16px; padding-left: 24px; font-size: 12.5px; }
  .sig-grid {
    display: flex;
    gap: 40px;
    margin-top: 24px;
    padding-left: 24px;
    font-size: 12.5px;
  }
  .sig-col { flex: 1; }
  .sig-row { display: flex; align-items: flex-end; gap: 8px; }
  .sig-line { flex: 1; border-bottom: 1px solid #000000; height: 16px; }
  .sig-sub { text-align: center; margin-top: 3px; padding-left: 110px; }
  .dov-row {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    margin-top: 8px;
    padding-left: 75px;
  }
  .footnote { margin-top: 16px; padding-left: 24px; font-size: 10.5px; }
</style>
</head>
<body>
  <div class="page">
    <table class="req-table">
      <tbody>
        <tr>
          <td class="req-label">Постачальник</td>
          <td>${escapeHtml(data.supplierName)}</td>
        </tr>
        <tr>
          <td></td>
          <td>ЄДРПОУ ${escapeHtml(data.supplierEdrpou)}${data.phone ? `, тел. ${escapeHtml(data.phone)}` : ''}</td>
        </tr>
        <tr>
          <td></td>
          <td>Р/р ${escapeHtml(data.accountNumber)}${data.bankName ? ` в ${escapeHtml(data.bankName)}` : ''}</td>
        </tr>
        <tr>
          <td></td>
          <td>ІПН ${escapeHtml(data.tin)}${data.certificateNumber ? `, номер свідоцтва ${escapeHtml(data.certificateNumber)}` : ''}</td>
        </tr>
        <tr><td style="height:6px;"></td><td></td></tr>
        <tr>
          <td></td>
          <td style="padding-bottom:8px;">Адреса ${escapeHtml(data.address)}</td>
        </tr>
        <tr>
          <td class="req-label">Одержувач</td>
          <td>${escapeHtml(data.officialCounterpartyName)}</td>
        </tr>
        <tr>
          <td></td>
          <td style="padding-bottom:2px;">${data.counterpartySubdivision ? escapeHtml(data.counterpartySubdivision) : '&nbsp;'}</td>
        </tr>
        <tr>
          <td class="req-label">Платник</td>
          <td>той самий</td>
        </tr>
        <tr>
          <td class="req-label">Замовлення</td>
          <td>${escapeHtml(data.orderComment)}</td>
        </tr>
        <tr>
          <td class="req-label">Умова продажу:</td>
          <td>Безготівковий розрахунок</td>
        </tr>
      </tbody>
    </table>

    <div class="title-block">
      <div class="title-main">Видаткова накладна № ${escapeHtml(data.officialNumber)}</div>
      <div class="title-sub">від ${escapeHtml(data.dateCapitalUk)}</div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th style="width:32px;">№</th>
          <th>Товар</th>
          <th style="width:40px;">Од.</th>
          <th style="width:82px;" class="nowrap">Кількість</th>
          <th style="width:94px;" class="nowrap">Ціна без ПДВ</th>
          <th style="width:98px;" class="nowrap">Сума без ПДВ</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr>
          <td colspan="4"></td>
          <td class="total-label">Разом без ПДВ:</td>
          <td class="total-val">${escapeHtml(formatCommaNumber(data.totalWithoutVat, 2))}</td>
        </tr>
        <tr>
          <td colspan="4"></td>
          <td class="total-label">ПДВ:</td>
          <td class="total-val">${escapeHtml(formatCommaNumber(data.vatAmount, 2))}</td>
        </tr>
        <tr>
          <td colspan="4"></td>
          <td class="total-label">Всього з ПДВ:</td>
          <td class="total-val">${escapeHtml(formatCommaNumber(data.totalWithVat, 2))}</td>
        </tr>
      </tbody>
    </table>

    <div class="words-block">
      <div>Всього на суму:</div>
      <div class="bold">${escapeHtml(data.totalWords)}</div>
      <div class="bold">ПДВ:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${escapeHtml(data.vatAmount.toFixed(2))} грн.</div>
    </div>

    <div class="place-block">
      <span class="bold">Місце складання:</span>&nbsp;&nbsp;&nbsp;<span>${escapeHtml(data.placeOfIssueInvoice)}</span>
    </div>

    <div class="sig-grid">
      <div class="sig-col">
        <div class="sig-row">
          <span class="bold nowrap">Від постачальника*</span>
          <span class="sig-line"></span>
        </div>
        <div class="sig-sub">${escapeHtml(data.directorInvoice)}</div>
      </div>
      <div class="sig-col">
        <div class="sig-row">
          <span class="bold nowrap">Отримав(ла)</span>
          <span class="sig-line"></span>
        </div>
        <div class="dov-row">
          <span>за дов.</span>
          <span>№ ____________</span>
          <span>від &nbsp;&nbsp;.&nbsp;&nbsp;.&nbsp;&nbsp;&nbsp;&nbsp;</span>
        </div>
      </div>
    </div>

    <div class="footnote">
      * Відповідальний за здійснення господарської операції і правильність її оформлення
    </div>
  </div>
</body>
</html>`;
}

function buildTtnPage1Html(data: ComputedOfficialData): string {
    const entityHint =
        "(повне найменування (прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), код платника податків згідно з Єдиним державним реєстром підприємств та організацій України (ЄДРПОУ) або податковий номер / серія та номер паспорта)";

    return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12.5px;
    line-height: 1.28;
    width: 1123px;
  }
  .page {
    width: 1123px;
    padding: 28px 34px;
    background: #ffffff;
    color: #000000;
  }
  .appendix-wrap { display: flex; justify-content: flex-end; margin-bottom: 6px; }
  .appendix { width: 38%; font-size: 11px; line-height: 1.22; text-align: left; }
  .title-wrap { position: relative; text-align: center; margin-bottom: 12px; }
  .title-main { font-size: 16px; font-weight: 700; text-transform: uppercase; }
  .title-sub { font-size: 14px; font-weight: 700; margin-top: 2px; }
  .form-no { position: absolute; right: 0; bottom: 0; font-size: 11.5px; }
  .row { margin-bottom: 10px; }
  .flex-row { display: flex; align-items: flex-start; gap: 6px; }
  .flex-baseline { display: flex; align-items: baseline; gap: 8px; }
  .grid12 { display: grid; grid-template-columns: repeat(12, 1fr); gap: 10px; align-items: start; }
  .grid12-end { display: grid; grid-template-columns: repeat(12, 1fr); gap: 10px; align-items: end; }
  .col-2 { grid-column: span 2; }
  .col-3 { grid-column: span 3; }
  .col-4 { grid-column: span 4; }
  .col-5 { grid-column: span 5; }
  .col-6 { grid-column: span 6; }
  .col-8 { grid-column: span 8; }
  .col-9 { grid-column: span 9; }
  .flex-1 { flex: 1; min-width: 0; }
  .nowrap { white-space: nowrap; }
  .bold { font-weight: 700; }
  .center { text-align: center; }
  .left { text-align: left; }
  .right { text-align: right; }
  .pt { padding-top: 2px; }
  .line-val {
    border-bottom: 1px solid #000000;
    font-weight: 700;
    padding: 0 4px 2px 4px;
    min-height: 19px;
  }
  .line-val-normal {
    border-bottom: 1px solid #000000;
    padding: 0 4px 2px 4px;
    min-height: 19px;
  }
  .hint { font-size: 9.2px; color: #222222; text-align: center; margin-top: 2px; }
  .hint-xs { font-size: 8.5px; color: #222222; text-align: left; line-height: 1.15; margin-top: 2px; }
</style>
</head>
<body>
  <div class="page">
    <div class="appendix-wrap">
      <div class="appendix">
        <div>Додаток 7</div>
        <div>до Правил перевезень вантажів</div>
        <div>автомобільним транспортом в Україні пункт 11.1 глави 11</div>
      </div>
    </div>

    <div class="title-wrap">
      <div class="title-main">ТОВАРНО-ТРАНСПОРТНА НАКЛАДНА</div>
      <div class="title-sub">№&nbsp;&nbsp;&nbsp;${escapeHtml(data.ttnNumber)}&nbsp;&nbsp;&nbsp;${escapeHtml(data.dateCapitalUk)}</div>
      <div class="form-no">Форма № 1-ТН</div>
    </div>

    <div class="row flex-baseline">
      <span class="nowrap">Місце складання</span>
      <span class="line-val" style="min-width:190px; padding:0 8px;">${escapeHtml(data.placeOfIssueTtn)}</span>
    </div>

    <div class="row grid12">
      <div class="col-5 flex-row">
        <span class="nowrap pt">Автомобіль</span>
        <div class="flex-1">
          <div class="line-val">${data.vehicleInfo ? escapeHtml(data.vehicleInfo) : '&nbsp;'}</div>
          <div class="hint">(марка, модель, тип, реєстраційний номер)</div>
        </div>
      </div>
      <div class="col-4 flex-row">
        <span class="nowrap pt">Причіп/напівпричіп</span>
        <div class="flex-1">
          <div class="line-val">&nbsp;</div>
          <div class="hint">(марка, модель, тип, реєстраційний номер)</div>
        </div>
      </div>
      <div class="col-3 flex-row">
        <span class="nowrap pt">Вид перевезень</span>
        <div class="flex-1">
          <div class="line-val center">${escapeHtml(data.transportType)}</div>
        </div>
      </div>
    </div>

    <div class="row flex-row">
      <span class="nowrap pt">Місце, де зберігається автомобіль</span>
      <div class="flex-1">
        <div class="line-val">${escapeHtml(data.loadingAddress)}</div>
        <div class="hint left">(адреса місцезнаходження автомобільного перевізника, його структурного підрозділу або філії, де зберігається транспортний засіб)</div>
      </div>
    </div>

    <div class="row grid12">
      <div class="col-8 flex-row">
        <span class="nowrap pt">Автомобільний перевізник</span>
        <div class="flex-1">
          <div class="line-val">${escapeHtml(data.supplierWithEdrpou)}</div>
          <div class="hint-xs">${escapeHtml(entityHint)}</div>
        </div>
      </div>
      <div class="col-4 flex-row">
        <span class="nowrap pt">Водій</span>
        <div class="flex-1">
          <div class="line-val">${data.driverName ? escapeHtml(`${data.driverName},`) : '&nbsp;'}</div>
          <div class="hint-xs">(прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), номер посвідчення водія)</div>
        </div>
      </div>
    </div>

    <div class="row flex-row">
      <span class="nowrap pt">Вантажовідправник</span>
      <div class="flex-1">
        <div class="line-val">${escapeHtml(data.supplierWithEdrpou)}</div>
        <div class="hint-xs">${escapeHtml(entityHint)}</div>
      </div>
    </div>

    <div class="row flex-row">
      <span class="nowrap pt">Вантажоодержувач</span>
      <div class="flex-1">
        <div class="line-val">${data.counterpartyLine ? escapeHtml(data.counterpartyLine) : '&nbsp;'}</div>
        <div class="hint-xs">${escapeHtml(entityHint)}</div>
      </div>
    </div>

    <div class="row grid12">
      <div class="col-6 flex-row">
        <span class="nowrap pt">Пункт навантаження</span>
        <div class="flex-1">
          <div class="line-val">${escapeHtml(data.loadingAddress)}</div>
          <div class="hint">(місцезнаходження)</div>
        </div>
      </div>
      <div class="col-6 flex-row">
        <span class="nowrap pt">Пункт розвантаження</span>
        <div class="flex-1">
          <div class="line-val">${data.counterpartyAddress ? escapeHtml(data.counterpartyAddress) : '&nbsp;'}</div>
          <div class="hint">(місцезнаходження)</div>
        </div>
      </div>
    </div>

    <div class="row grid12">
      <div class="col-3 flex-row">
        <span class="nowrap pt">кількість місць</span>
        <div class="flex-1">
          <div class="line-val center">${escapeHtml(data.totalPlacesWords)}</div>
          <div class="hint">(словами)</div>
        </div>
      </div>
      <div class="col-3 flex-row">
        <span class="nowrap pt">, масою брутто, т</span>
        <div class="flex-1">
          <div class="line-val center">&nbsp;</div>
          <div class="hint">(словами)</div>
        </div>
      </div>
      <div class="col-6 flex-row">
        <span class="nowrap pt">, отримав водій/експедитор</span>
        <div class="flex-1">
          <div class="line-val">${data.driverWithPosition ? escapeHtml(data.driverWithPosition) : '&nbsp;'}</div>
          <div class="hint-xs">(прізвище (за наявності), власне ім'я та по батькові (за наявності), унікальний номер запису в Єдиному державному демографічному реєстрі (за наявності), посада, підпис)</div>
        </div>
      </div>
    </div>

    <div class="row grid12-end">
      <div class="col-4" style="font-size:11px; line-height:1.18;">
        <div>Відомості про транспортний засіб</div>
        <div>(автомобіль/автопоїзд/комбінований транспортний засіб)</div>
      </div>
      <div class="col-2 center">
        <div class="line-val-normal">${escapeHtml(data.vehicleLength)}</div>
        <div class="hint">(довжина, м)</div>
      </div>
      <div class="col-2 center">
        <div class="line-val-normal">${escapeHtml(data.vehicleWidth)}</div>
        <div class="hint">(ширина, м)</div>
      </div>
      <div class="col-2 center">
        <div class="line-val-normal">${escapeHtml(data.vehicleHeight)}</div>
        <div class="hint">(висота, м)</div>
      </div>
      <div class="col-2 center">
        <div class="line-val-normal">&nbsp;</div>
        <div class="hint-xs center">(загальна вага/маса з вантажем та маса брутто, т)</div>
      </div>
    </div>

    <div class="row grid12">
      <div class="col-9 flex-row">
        <span class="nowrap pt">Усього відпущено на загальну суму</span>
        <div class="flex-1">
          <div class="line-val">${escapeHtml(data.totalWords)}</div>
          <div class="hint">(словами, з урахуванням ПДВ)</div>
        </div>
      </div>
      <div class="col-3 flex-row">
        <span class="nowrap pt">, у т.ч. ПДВ</span>
        <div class="flex-1">
          <div class="line-val center nowrap">${escapeHtml(data.vatAmount.toFixed(2))} грн.</div>
        </div>
      </div>
    </div>

    <div class="row flex-baseline" style="padding-top:4px;">
      <span class="nowrap">Супровідні документи на вантаж</span>
      <span class="flex-1 line-val">${escapeHtml(data.accompanyingDoc)}</span>
    </div>
  </div>
</body>
</html>`;
}

function buildTtnPage2Html(realization: Realization, data: ComputedOfficialData): string {
    const cargoRowsHtml = (realization.items || [])
        .map((item, idx) => {
            const priceNoVat = Number(item.price || 0) / 1.2;
            const totalItemWithVat = Number(item.total || 0);
            const productOfficialName = item.officialName?.trim() || '';
            return `
                <tr>
                    <td class="cell center">${idx + 1}</td>
                    <td class="cell left">${escapeHtml(productOfficialName)}</td>
                    <td class="cell center"></td>
                    <td class="cell center"></td>
                    <td class="cell center nowrap">${escapeHtml(getTemperatureRegime(item))}</td>
                    <td class="cell center">${escapeHtml(item.unit || 'шт')}</td>
                    <td class="cell right nowrap">${escapeHtml(formatTtnQuantity(item.quantity))}</td>
                    <td class="cell right nowrap">${escapeHtml(formatCommaNumber(priceNoVat, 2))}</td>
                    <td class="cell right nowrap">${escapeHtml(formatCommaNumber(totalItemWithVat, 2))}</td>
                    <td class="cell left">ящ.</td>
                    <td class="cell left">${escapeHtml(data.accompanyingDoc)}</td>
                    <td class="cell right">0</td>
                </tr>
            `;
        })
        .join('');

    return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #000000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11.5px;
    line-height: 1.24;
    width: 1123px;
  }
  .page {
    width: 1123px;
    padding: 28px 34px;
    background: #ffffff;
    color: #000000;
  }
  .section-title {
    text-align: center;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 14px;
    margin: 0 0 8px 0;
  }
  .section-title-sm {
    text-align: center;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 12.5px;
    margin: 22px 0 8px 0;
  }
  table { width: 100%; border-collapse: collapse; }
  .cargo-table { font-size: 11px; }
  .cargo-table th, .cargo-table td {
    border: 1px solid #000000;
    padding: 4px 5px;
    vertical-align: middle;
  }
  .cargo-table th { font-weight: 400; text-align: center; }
  .ops-table { font-size: 11px; }
  .ops-table th, .ops-table td {
    border: 1px solid #000000;
    padding: 5px 6px;
    vertical-align: middle;
  }
  .ops-table th { font-weight: 400; text-align: center; }
  .ops-table tbody td { padding: 8px 6px; }
  .nowrap { white-space: nowrap; }
  .bold { font-weight: 700; }
  .center { text-align: center; }
  .left { text-align: left; }
  .right { text-align: right; }
  .handover { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 20px; font-size: 11.5px; }
  .line-val {
    border-bottom: 1px solid #000000;
    font-weight: 700;
    padding: 0 4px 2px 4px;
    min-height: 19px;
  }
  .hint { font-size: 9px; color: #222222; text-align: center; margin-top: 2px; }
  .w80 { width: 80%; }
  .ml-auto { margin-left: auto; }
  .footnotes { margin-top: 12px; font-size: 9.8px; color: #222222; }
  .footnotes div { margin-bottom: 2px; }
</style>
</head>
<body>
  <div class="page">
    <div class="section-title">ВІДОМОСТІ ПРО ВАНТАЖ</div>

    <table class="cargo-table">
      <thead>
        <tr>
          <th style="width:28px;">№ з/п</th>
          <th style="width:24%;">Найменування вантажу (туші, напівтуші, четвертини, відруби, шматки м'яса)* / номер контейнера; клас небезпечних речовин, до якого віднесено вантаж, у разі перевезення небезпечних вантажів</th>
          <th style="width:6%;">Ідентифікаційний номер тварини від якої отримано сировину</th>
          <th style="width:5%;">Вид тварини*</th>
          <th style="width:7.5%;">Температурний режим транспортування**</th>
          <th style="width:5.5%;">Одиниця вимірювання</th>
          <th style="width:5.5%;">Кількість місць</th>
          <th style="width:7%;">Ціна без ПДВ за одиницю, грн</th>
          <th style="width:7.5%;">Загальна сума з ПДВ, грн</th>
          <th style="width:5%;">Вид пакування</th>
          <th style="width:16%;">Документи з вантажем</th>
          <th style="width:5%;">Маса брутто, т</th>
        </tr>
        <tr>
          <td class="center">1</td>
          <td class="center">2</td>
          <td class="center">3</td>
          <td class="center">4</td>
          <td class="center"></td>
          <td class="center">5</td>
          <td class="center">6</td>
          <td class="center">7</td>
          <td class="center">8</td>
          <td class="center">9</td>
          <td class="center">10</td>
          <td class="center">11</td>
        </tr>
      </thead>
      <tbody>
        ${cargoRowsHtml}
        <tr>
          <td colspan="2" class="left bold">Всього:</td>
          <td></td><td></td><td></td><td></td><td></td><td></td>
          <td class="right bold nowrap">${escapeHtml(data.totalWithVat.toFixed(2))}</td>
          <td></td><td></td><td></td>
        </tr>
      </tbody>
    </table>

    <div class="handover">
      <div>
        <div style="margin-bottom:12px;">Здав (відповідальна особа вантажовідправника)</div>
        <div class="line-val w80">${escapeHtml(data.directorTtn)}</div>
        <div class="hint w80">(прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)</div>
      </div>
      <div>
        <div class="right" style="margin-bottom:12px;">Прийняв (відповідальна особа вантажоодержувача)</div>
        <div class="line-val w80 ml-auto">${data.officialCounterpartyName ? escapeHtml(data.officialCounterpartyName) : '&nbsp;'}</div>
        <div class="hint w80 ml-auto">(прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)</div>
      </div>
    </div>

    <div class="section-title-sm">ВАНТАЖНО-РОЗВАНТАЖУВАЛЬНІ ОПЕРАЦІЇ</div>
    <table class="ops-table">
      <thead>
        <tr>
          <th rowspan="2" style="width:18%;">Операція</th>
          <th rowspan="2" style="width:18%;">Маса брутто, т</th>
          <th colspan="3" style="width:46%;">Час (год., хв.)</th>
          <th rowspan="2" style="width:18%;">Підпис відповідальної особи</th>
        </tr>
        <tr>
          <th>прибуття</th>
          <th>вибуття</th>
          <th>простою</th>
        </tr>
        <tr>
          <td class="center">1</td>
          <td class="center">2</td>
          <td class="center">3</td>
          <td class="center">4</td>
          <td class="center">5</td>
          <td class="center">6</td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Навантаження</td><td></td><td></td><td></td><td></td><td></td>
        </tr>
        <tr>
          <td>Розвантаження</td><td></td><td></td><td></td><td></td><td></td>
        </tr>
      </tbody>
    </table>

    <div class="footnotes">
      <div>* відомості заповнюються у разі перевезення туш, напівтуш, четвертин, відрубів, шматків м'яса.</div>
      <div>** відомості заповнюються у разі перевезення харчових продуктів, які потребують дотримання температурного режиму.</div>
    </div>
  </div>
</body>
</html>`;
}

async function renderHtmlToCanvas(html: string, widthPx: number): Promise<HTMLCanvasElement> {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-99999px';
    iframe.style.top = '0';
    iframe.style.width = `${widthPx}px`;
    iframe.style.height = '2000px';
    iframe.style.border = '0';
    iframe.style.background = '#ffffff';
    document.body.appendChild(iframe);

    try {
        const doc = iframe.contentDocument;
        if (!doc) throw new Error('Unable to access iframe document');
        doc.open();
        doc.write(html);
        doc.close();

        // Wait a frame for layout/fonts to settle
        await new Promise((resolve) => setTimeout(resolve, 120));

        const target = (doc.querySelector('.page') as HTMLElement) || doc.body;
        const measuredHeight = Math.max(target.scrollHeight, doc.body.scrollHeight);
        iframe.style.height = `${measuredHeight + 40}px`;

        const canvas = await html2canvas(target, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true,
            logging: false,
            width: widthPx,
            windowWidth: widthPx,
        });
        return canvas;
    } finally {
        document.body.removeChild(iframe);
    }
}

function addCanvasToPdf(
    pdf: jsPDF,
    canvas: HTMLCanvasElement,
    orientation: 'portrait' | 'landscape',
    isFirstPage: boolean
) {
    if (!isFirstPage) {
        pdf.addPage('a4', orientation);
    }
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Fit onto single page if it fits or only slightly overflows (< 12%)
    if (imgHeight <= pageHeight * 1.12) {
        if (imgHeight <= pageHeight) {
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, imgWidth, imgHeight);
        } else {
            const scale = pageHeight / imgHeight;
            const scaledW = imgWidth * scale;
            const offsetX = (pageWidth - scaledW) / 2;
            pdf.addImage(canvas.toDataURL('image/png'), 'PNG', offsetX, 0, scaledW, pageHeight);
        }
        return;
    }

    // Multi-page vertical slicing for very long item lists
    const pxPerMm = canvas.width / pageWidth;
    const pageHeightPx = Math.floor(pageHeight * pxPerMm);
    let offsetY = 0;
    let firstSlice = true;

    while (offsetY < canvas.height) {
        if (!firstSlice) {
            pdf.addPage('a4', orientation);
        }
        const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetY);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceHeightPx;
        const ctx = sliceCanvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
                canvas,
                0,
                offsetY,
                canvas.width,
                sliceHeightPx,
                0,
                0,
                canvas.width,
                sliceHeightPx
            );
        }
        const sliceHeightMm = sliceHeightPx / pxPerMm;
        pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', 0, 0, pageWidth, sliceHeightMm);
        offsetY += sliceHeightPx;
        firstSlice = false;
    }
}

export async function exportOfficialDocsPdf(
    realization: Realization,
    organization: Organization | null,
    mode: OfficialDocExportMode = 'both'
): Promise<void> {
    const data = computeOfficialData(realization, organization);
    const safeNum = sanitizeFilePart(data.officialNumber);

    const initialOrientation: 'portrait' | 'landscape' = mode === 'ttn' ? 'landscape' : 'portrait';
    const pdf = new jsPDF({
        orientation: initialOrientation,
        unit: 'mm',
        format: 'a4',
    });

    let isFirst = true;

    if (mode === 'both' || mode === 'official') {
        const invoiceHtml = buildOfficialInvoiceHtml(realization, data);
        const invoiceCanvas = await renderHtmlToCanvas(invoiceHtml, 794);
        addCanvasToPdf(pdf, invoiceCanvas, 'portrait', isFirst);
        isFirst = false;
    }

    if (mode === 'both' || mode === 'ttn') {
        const ttnPage1Html = buildTtnPage1Html(data);
        const ttnPage1Canvas = await renderHtmlToCanvas(ttnPage1Html, 1123);
        addCanvasToPdf(pdf, ttnPage1Canvas, 'landscape', isFirst);
        isFirst = false;

        const ttnPage2Html = buildTtnPage2Html(realization, data);
        const ttnPage2Canvas = await renderHtmlToCanvas(ttnPage2Html, 1123);
        addCanvasToPdf(pdf, ttnPage2Canvas, 'landscape', false);
    }

    const filename =
        mode === 'both'
            ? `Оф_документи_${safeNum}.pdf`
            : mode === 'official'
                ? `Видаткова_накладна_${safeNum}.pdf`
                : `ТТН_${sanitizeFilePart(data.ttnNumber)}.pdf`;

    pdf.save(filename);
}

// ============================================================================
// EXCEL EXPORT (Styled worksheets via xlsx-js-style matching 1834.xls & 1834 ттн.xls)
// ============================================================================

const THIN_BORDER = {
    top: { style: 'thin', color: { rgb: '000000' } },
    bottom: { style: 'thin', color: { rgb: '000000' } },
    left: { style: 'thin', color: { rgb: '000000' } },
    right: { style: 'thin', color: { rgb: '000000' } },
};

const BOTTOM_BORDER = {
    bottom: { style: 'thin', color: { rgb: '000000' } },
};

function styleRange(
    ws: XLSX.WorkSheet,
    r1: number,
    c1: number,
    r2: number,
    c2: number,
    style: Record<string, any>
) {
    for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
            const addr = XLSX.utils.encode_cell({ r, c });
            if (!ws[addr]) {
                ws[addr] = { t: 's', v: '' };
            }
            ws[addr].s = { ...(ws[addr].s || {}), ...style };
        }
    }
}

function buildOfficialInvoiceSheet(realization: Realization, data: ComputedOfficialData): XLSX.WorkSheet {
    const rows: any[][] = [];
    const merges: XLSX.Range[] = [];
    const rowHeights: Array<{ hpt?: number }> = [];

    const addMergeRow = (colA: string, colB: string, hpt = 16) => {
        const r = rows.length;
        rows.push([colA, colB, '', '', '', '']);
        merges.push({ s: { r, c: 1 }, e: { r, c: 5 } });
        rowHeights.push({ hpt });
        return r;
    };

    const rSup = addMergeRow('Постачальник', data.supplierName, 17);
    addMergeRow('', `ЄДРПОУ ${data.supplierEdrpou}${data.phone ? `, тел. ${data.phone}` : ''}`);
    addMergeRow('', `Р/р ${data.accountNumber}${data.bankName ? ` в ${data.bankName}` : ''}`);
    addMergeRow('', `ІПН ${data.tin}${data.certificateNumber ? `, номер свідоцтва ${data.certificateNumber}` : ''}`);
    addMergeRow('', `Адреса ${data.address}`, 18);

    const rRec = addMergeRow('Одержувач', data.officialCounterpartyName, 17);
    addMergeRow('', data.counterpartySubdivision);
    const rPayer = addMergeRow('Платник', 'той самий');
    const rOrder = addMergeRow('Замовлення', data.orderComment);
    const rCond = addMergeRow('Умова продажу:', 'Безготівковий розрахунок');

    // Blank spacer
    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 10 });

    // Title
    const rTitle1 = rows.length;
    rows.push([`Видаткова накладна № ${data.officialNumber}`, '', '', '', '', '']);
    merges.push({ s: { r: rTitle1, c: 0 }, e: { r: rTitle1, c: 5 } });
    rowHeights.push({ hpt: 20 });

    const rTitle2 = rows.length;
    rows.push([`від ${data.dateCapitalUk}`, '', '', '', '', '']);
    merges.push({ s: { r: rTitle2, c: 0 }, e: { r: rTitle2, c: 5 } });
    rowHeights.push({ hpt: 18 });

    // Blank spacer
    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 8 });

    // Table header
    const rHeader = rows.length;
    rows.push(['№', 'Товар', 'Од.', 'Кількість', 'Ціна без ПДВ', 'Сума без ПДВ']);
    rowHeights.push({ hpt: 22 });

    // Items
    const items = realization.items || [];
    const rItemsStart = rows.length;
    items.forEach((item, idx) => {
        const qty = Number(item.quantity || 0);
        const priceNoVat = Number(item.price || 0) / 1.2;
        const sumNoVat = Number(item.total || 0) / 1.2;
        const productOfficialName = item.officialName?.trim() || '';
        rows.push([
            idx + 1,
            productOfficialName,
            item.unit || 'шт',
            formatCommaNumber(qty, 3),
            formatCommaNumber(priceNoVat, 2),
            formatCommaNumber(sumNoVat, 2),
        ]);
        const estimatedLines = Math.max(1, Math.ceil(productOfficialName.length / 44));
        rowHeights.push({ hpt: Math.max(17, estimatedLines * 14) });
    });
    const rItemsEnd = rows.length - 1;

    // Totals
    const rTotNoVat = rows.length;
    rows.push(['', '', '', '', 'Разом без ПДВ:', formatCommaNumber(data.totalWithoutVat, 2)]);
    rowHeights.push({ hpt: 17 });

    const rTotVat = rows.length;
    rows.push(['', '', '', '', 'ПДВ:', formatCommaNumber(data.vatAmount, 2)]);
    rowHeights.push({ hpt: 17 });

    const rTotWithVat = rows.length;
    rows.push(['', '', '', '', 'Всього з ПДВ:', formatCommaNumber(data.totalWithVat, 2)]);
    rowHeights.push({ hpt: 17 });

    // Spacer
    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 10 });

    // Words
    const rWords1 = rows.length;
    rows.push(['Всього на суму:', '', '', '', '', '']);
    merges.push({ s: { r: rWords1, c: 0 }, e: { r: rWords1, c: 5 } });
    rowHeights.push({ hpt: 16 });

    const rWords2 = rows.length;
    rows.push([data.totalWords, '', '', '', '', '']);
    merges.push({ s: { r: rWords2, c: 0 }, e: { r: rWords2, c: 5 } });
    rowHeights.push({ hpt: 18 });

    const rWords3 = rows.length;
    rows.push([`ПДВ:      ${data.vatAmount.toFixed(2)} грн.`, '', '', '', '', '']);
    merges.push({ s: { r: rWords3, c: 0 }, e: { r: rWords3, c: 5 } });
    rowHeights.push({ hpt: 17 });

    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 10 });

    // Place of issue
    const rPlace = rows.length;
    rows.push(['Місце складання:', data.placeOfIssueInvoice, '', '', '', '']);
    merges.push({ s: { r: rPlace, c: 1 }, e: { r: rPlace, c: 5 } });
    rowHeights.push({ hpt: 17 });

    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 12 });

    // Signatures
    const rSig1 = rows.length;
    rows.push(['Від постачальника*', '', '', 'Отримав(ла)', '', '']);
    merges.push({ s: { r: rSig1, c: 0 }, e: { r: rSig1, c: 1 } });
    merges.push({ s: { r: rSig1, c: 3 }, e: { r: rSig1, c: 4 } });
    rowHeights.push({ hpt: 18 });

    const rSig2 = rows.length;
    rows.push(['', data.directorInvoice, '', 'за дов.   № ____________   від   .  .    ', '', '']);
    merges.push({ s: { r: rSig2, c: 1 }, e: { r: rSig2, c: 2 } });
    merges.push({ s: { r: rSig2, c: 3 }, e: { r: rSig2, c: 5 } });
    rowHeights.push({ hpt: 16 });

    rows.push(['', '', '', '', '', '']);
    rowHeights.push({ hpt: 8 });

    const rFoot = rows.length;
    rows.push(['* Відповідальний за здійснення господарської операції і правильність її оформлення', '', '', '', '', '']);
    merges.push({ s: { r: rFoot, c: 0 }, e: { r: rFoot, c: 5 } });
    rowHeights.push({ hpt: 15 });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!merges'] = merges;
    ws['!rows'] = rowHeights;
    ws['!cols'] = [
        { wch: 18 },
        { wch: 46 },
        { wch: 7 },
        { wch: 13 },
        { wch: 16 },
        { wch: 16 },
    ];

    // Base font
    styleRange(ws, 0, 0, rows.length - 1, 5, {
        font: { name: 'Arial', sz: 10 },
        alignment: { vertical: 'top', wrapText: true },
    });

    // Underlined bold labels
    [rSup, rRec, rPayer, rOrder, rCond].forEach((r) => {
        styleRange(ws, r, 0, r, 0, {
            font: { name: 'Arial', sz: 10, bold: true, underline: true },
            alignment: { vertical: 'top', horizontal: 'left' },
        });
    });

    // Titles
    styleRange(ws, rTitle1, 0, rTitle1, 5, {
        font: { name: 'Arial', sz: 13, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });
    styleRange(ws, rTitle2, 0, rTitle2, 5, {
        font: { name: 'Arial', sz: 12, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });

    // Table header
    styleRange(ws, rHeader, 0, rHeader, 5, {
        font: { name: 'Arial', sz: 10, bold: true },
        fill: { fgColor: { rgb: 'D9D9D9' } },
        border: THIN_BORDER,
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    });

    // Item rows
    if (items.length > 0) {
        for (let r = rItemsStart; r <= rItemsEnd; r++) {
            styleRange(ws, r, 0, r, 0, { font: { name: 'Arial', sz: 10 }, border: THIN_BORDER, alignment: { horizontal: 'right', vertical: 'top' } });
            styleRange(ws, r, 1, r, 1, { font: { name: 'Arial', sz: 10 }, border: THIN_BORDER, alignment: { horizontal: 'left', vertical: 'top', wrapText: true } });
            styleRange(ws, r, 2, r, 2, { font: { name: 'Arial', sz: 10 }, border: THIN_BORDER, alignment: { horizontal: 'center', vertical: 'top' } });
            styleRange(ws, r, 3, r, 5, { font: { name: 'Arial', sz: 10 }, border: THIN_BORDER, alignment: { horizontal: 'right', vertical: 'top' } });
        }
    }

    // Totals rows
    [rTotNoVat, rTotVat, rTotWithVat].forEach((r) => {
        styleRange(ws, r, 4, r, 4, {
            font: { name: 'Arial', sz: 10, bold: true },
            alignment: { horizontal: 'right', vertical: 'center' },
        });
        styleRange(ws, r, 5, r, 5, {
            font: { name: 'Arial', sz: 10, bold: true },
            border: THIN_BORDER,
            alignment: { horizontal: 'right', vertical: 'center' },
        });
    });

    // Sum in words
    styleRange(ws, rWords2, 0, rWords3, 5, {
        font: { name: 'Arial', sz: 10, bold: true },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
    });

    // Place & signatures
    styleRange(ws, rPlace, 0, rPlace, 0, {
        font: { name: 'Arial', sz: 10, bold: true },
        alignment: { horizontal: 'left', vertical: 'center' },
    });
    styleRange(ws, rSig1, 0, rSig1, 1, {
        font: { name: 'Arial', sz: 10, bold: true },
        alignment: { horizontal: 'left', vertical: 'bottom' },
    });
    styleRange(ws, rSig1, 2, rSig1, 2, { border: BOTTOM_BORDER });
    styleRange(ws, rSig1, 3, rSig1, 4, {
        font: { name: 'Arial', sz: 10, bold: true },
        alignment: { horizontal: 'left', vertical: 'bottom' },
    });
    styleRange(ws, rSig1, 5, rSig1, 5, { border: BOTTOM_BORDER });

    styleRange(ws, rSig2, 1, rSig2, 2, {
        font: { name: 'Arial', sz: 10 },
        alignment: { horizontal: 'center', vertical: 'top' },
    });
    styleRange(ws, rSig2, 3, rSig2, 5, {
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'left', vertical: 'top' },
    });
    styleRange(ws, rFoot, 0, rFoot, 5, {
        font: { name: 'Arial', sz: 8 },
        alignment: { horizontal: 'left', vertical: 'center' },
    });

    return ws;
}

function buildTtnPage1Sheet(data: ComputedOfficialData): XLSX.WorkSheet {
    const rows: any[][] = [];
    const merges: XLSX.Range[] = [];
    const rowHeights: Array<{ hpt?: number }> = [];

    const entityHint =
        "(повне найменування, код платника податків згідно з ЄДРПОУ або податковий номер / серія та номер паспорта)";

    const pushRow = (values: any[], hpt = 18) => {
        const r = rows.length;
        const padded = values.slice(0, 12);
        while (padded.length < 12) padded.push('');
        rows.push(padded);
        rowHeights.push({ hpt });
        return r;
    };

    const pushHintRow = (values: any[], hpt = 13) => pushRow(values, hpt);

    // Appendix note (cols 7..11)
    const rApp1 = pushRow(['', '', '', '', '', '', '', 'Додаток 7'], 13);
    merges.push({ s: { r: rApp1, c: 7 }, e: { r: rApp1, c: 11 } });
    const rApp2 = pushRow(['', '', '', '', '', '', '', 'до Правил перевезень вантажів'], 13);
    merges.push({ s: { r: rApp2, c: 7 }, e: { r: rApp2, c: 11 } });
    const rApp3 = pushRow(['', '', '', '', '', '', '', 'автомобільним транспортом в Україні пункт 11.1 глави 11'], 13);
    merges.push({ s: { r: rApp3, c: 7 }, e: { r: rApp3, c: 11 } });

    // Title
    const rTitle1 = pushRow(['ТОВАРНО-ТРАНСПОРТНА НАКЛАДНА'], 22);
    merges.push({ s: { r: rTitle1, c: 0 }, e: { r: rTitle1, c: 11 } });
    const rTitle2 = pushRow([`№   ${data.ttnNumber}   ${data.dateCapitalUk}`, '', '', '', '', '', '', '', '', '', 'Форма № 1-ТН'], 19);
    merges.push({ s: { r: rTitle2, c: 0 }, e: { r: rTitle2, c: 9 } });
    merges.push({ s: { r: rTitle2, c: 10 }, e: { r: rTitle2, c: 11 } });

    // Place of issue
    const rPlace = pushRow(['Місце складання', '', data.placeOfIssueTtn], 20);
    merges.push({ s: { r: rPlace, c: 0 }, e: { r: rPlace, c: 1 } });
    merges.push({ s: { r: rPlace, c: 2 }, e: { r: rPlace, c: 4 } });

    // Vehicle / Trailer / Transport Type
    const rVeh = pushRow(['Автомобіль', data.vehicleInfo, '', '', '', 'Причіп/напівпричіп', '', '', '', 'Вид перевезень', data.transportType], 20);
    merges.push({ s: { r: rVeh, c: 1 }, e: { r: rVeh, c: 4 } });
    merges.push({ s: { r: rVeh, c: 6 }, e: { r: rVeh, c: 8 } });
    merges.push({ s: { r: rVeh, c: 10 }, e: { r: rVeh, c: 11 } });

    const rVehHint = pushHintRow(['', '(марка, модель, тип, реєстраційний номер)', '', '', '', '', '(марка, модель, тип, реєстраційний номер)'], 13);
    merges.push({ s: { r: rVehHint, c: 1 }, e: { r: rVehHint, c: 4 } });
    merges.push({ s: { r: rVehHint, c: 6 }, e: { r: rVehHint, c: 8 } });

    // Vehicle storage address
    const rStorage = pushRow(['Місце, де зберігається автомобіль', '', data.loadingAddress], 20);
    merges.push({ s: { r: rStorage, c: 0 }, e: { r: rStorage, c: 1 } });
    merges.push({ s: { r: rStorage, c: 2 }, e: { r: rStorage, c: 11 } });

    const rStorageHint = pushHintRow(['', '', '(адреса місцезнаходження автомобільного перевізника, його структурного підрозділу або філії, де зберігається транспортний засіб)'], 13);
    merges.push({ s: { r: rStorageHint, c: 2 }, e: { r: rStorageHint, c: 11 } });

    // Carrier & Driver
    const rCarrier = pushRow(['Автомобільний перевізник', '', data.supplierWithEdrpou, '', '', '', '', '', 'Водій', data.driverName ? `${data.driverName},` : ''], 20);
    merges.push({ s: { r: rCarrier, c: 0 }, e: { r: rCarrier, c: 1 } });
    merges.push({ s: { r: rCarrier, c: 2 }, e: { r: rCarrier, c: 7 } });
    merges.push({ s: { r: rCarrier, c: 9 }, e: { r: rCarrier, c: 11 } });

    const rCarrierHint = pushHintRow(['', '', entityHint, '', '', '', '', '', '', '(прізвище, власне ім’я, по батькові, номер посвідчення водія)'], 14);
    merges.push({ s: { r: rCarrierHint, c: 2 }, e: { r: rCarrierHint, c: 7 } });
    merges.push({ s: { r: rCarrierHint, c: 9 }, e: { r: rCarrierHint, c: 11 } });

    // Shipper
    const rShipper = pushRow(['Вантажовідправник', '', data.supplierWithEdrpou], 20);
    merges.push({ s: { r: rShipper, c: 0 }, e: { r: rShipper, c: 1 } });
    merges.push({ s: { r: rShipper, c: 2 }, e: { r: rShipper, c: 11 } });
    const rShipperHint = pushHintRow(['', '', entityHint], 13);
    merges.push({ s: { r: rShipperHint, c: 2 }, e: { r: rShipperHint, c: 11 } });

    // Consignee
    const rConsignee = pushRow(['Вантажоодержувач', '', data.counterpartyLine], 20);
    merges.push({ s: { r: rConsignee, c: 0 }, e: { r: rConsignee, c: 1 } });
    merges.push({ s: { r: rConsignee, c: 2 }, e: { r: rConsignee, c: 11 } });
    const rConsigneeHint = pushHintRow(['', '', entityHint], 13);
    merges.push({ s: { r: rConsigneeHint, c: 2 }, e: { r: rConsigneeHint, c: 11 } });

    // Loading & Unloading points
    const rPoints = pushRow(['Пункт навантаження', '', data.loadingAddress, '', '', '', 'Пункт розвантаження', '', data.counterpartyAddress], 20);
    merges.push({ s: { r: rPoints, c: 0 }, e: { r: rPoints, c: 1 } });
    merges.push({ s: { r: rPoints, c: 2 }, e: { r: rPoints, c: 5 } });
    merges.push({ s: { r: rPoints, c: 6 }, e: { r: rPoints, c: 7 } });
    merges.push({ s: { r: rPoints, c: 8 }, e: { r: rPoints, c: 11 } });

    const rPointsHint = pushHintRow(['', '', '(місцезнаходження)', '', '', '', '', '', '(місцезнаходження)'], 13);
    merges.push({ s: { r: rPointsHint, c: 2 }, e: { r: rPointsHint, c: 5 } });
    merges.push({ s: { r: rPointsHint, c: 8 }, e: { r: rPointsHint, c: 11 } });

    // Places count & driver received
    const rPlaces = pushRow(['кількість місць', data.totalPlacesWords, '', ', масою брутто, т', '', '', ', отримав водій/експедитор', '', data.driverWithPosition], 20);
    merges.push({ s: { r: rPlaces, c: 1 }, e: { r: rPlaces, c: 2 } });
    merges.push({ s: { r: rPlaces, c: 4 }, e: { r: rPlaces, c: 5 } });
    merges.push({ s: { r: rPlaces, c: 6 }, e: { r: rPlaces, c: 7 } });
    merges.push({ s: { r: rPlaces, c: 8 }, e: { r: rPlaces, c: 11 } });

    const rPlacesHint = pushHintRow(['', '(словами)', '', '', '(словами)', '', '', '', '(прізвище, власне ім’я, по батькові, посада, підпис)'], 13);
    merges.push({ s: { r: rPlacesHint, c: 1 }, e: { r: rPlacesHint, c: 2 } });
    merges.push({ s: { r: rPlacesHint, c: 4 }, e: { r: rPlacesHint, c: 5 } });
    merges.push({ s: { r: rPlacesHint, c: 8 }, e: { r: rPlacesHint, c: 11 } });

    // Vehicle dimensions
    const rDim = pushRow([
        'Відомості про транспортний засіб (автомобіль/автопоїзд/комбінований транспортний засіб)',
        '',
        '',
        '',
        data.vehicleLength,
        '',
        data.vehicleWidth,
        '',
        data.vehicleHeight,
        '',
        '',
        '',
    ], 22);
    merges.push({ s: { r: rDim, c: 0 }, e: { r: rDim, c: 3 } });
    merges.push({ s: { r: rDim, c: 4 }, e: { r: rDim, c: 5 } });
    merges.push({ s: { r: rDim, c: 6 }, e: { r: rDim, c: 7 } });
    merges.push({ s: { r: rDim, c: 8 }, e: { r: rDim, c: 9 } });
    merges.push({ s: { r: rDim, c: 10 }, e: { r: rDim, c: 11 } });

    const rDimHint = pushHintRow(['', '', '', '', '(довжина, м)', '', '(ширина, м)', '', '(висота, м)', '', '(маса з вантажем, т)', ''], 13);
    merges.push({ s: { r: rDimHint, c: 4 }, e: { r: rDimHint, c: 5 } });
    merges.push({ s: { r: rDimHint, c: 6 }, e: { r: rDimHint, c: 7 } });
    merges.push({ s: { r: rDimHint, c: 8 }, e: { r: rDimHint, c: 9 } });
    merges.push({ s: { r: rDimHint, c: 10 }, e: { r: rDimHint, c: 11 } });

    // Total sum in words & VAT
    const rSumWords = pushRow(['Усього відпущено на загальну суму', '', data.totalWords, '', '', '', '', '', '', ', у т.ч. ПДВ', `${data.vatAmount.toFixed(2)} грн.`], 22);
    merges.push({ s: { r: rSumWords, c: 0 }, e: { r: rSumWords, c: 1 } });
    merges.push({ s: { r: rSumWords, c: 2 }, e: { r: rSumWords, c: 8 } });
    merges.push({ s: { r: rSumWords, c: 10 }, e: { r: rSumWords, c: 11 } });

    const rSumHint = pushHintRow(['', '', '(словами, з урахуванням ПДВ)'], 13);
    merges.push({ s: { r: rSumHint, c: 2 }, e: { r: rSumHint, c: 8 } });

    // Accompanying doc
    const rAccDoc = pushRow(['Супровідні документи на вантаж', '', data.accompanyingDoc], 20);
    merges.push({ s: { r: rAccDoc, c: 0 }, e: { r: rAccDoc, c: 1 } });
    merges.push({ s: { r: rAccDoc, c: 2 }, e: { r: rAccDoc, c: 11 } });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!merges'] = merges;
    ws['!rows'] = rowHeights;
    ws['!cols'] = [
        { wch: 15 },
        { wch: 20 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 16 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 },
    ];

    styleRange(ws, 0, 0, rows.length - 1, 11, {
        font: { name: 'Arial', sz: 9.5 },
        alignment: { vertical: 'center', wrapText: true },
    });

    styleRange(ws, rApp1, 7, rApp3, 11, {
        font: { name: 'Arial', sz: 8 },
        alignment: { horizontal: 'left', vertical: 'center' },
    });

    styleRange(ws, rTitle1, 0, rTitle1, 11, {
        font: { name: 'Arial', sz: 12, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });
    styleRange(ws, rTitle2, 0, rTitle2, 9, {
        font: { name: 'Arial', sz: 10.5, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });
    styleRange(ws, rTitle2, 10, rTitle2, 11, {
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'right', vertical: 'center' },
    });

    const boldUnderline = (r: number, c1: number, c2: number, align: 'left' | 'center' = 'left') => {
        styleRange(ws, r, c1, r, c2, {
            font: { name: 'Arial', sz: 9.5, bold: true },
            border: BOTTOM_BORDER,
            alignment: { horizontal: align, vertical: 'center', wrapText: true },
        });
    };

    boldUnderline(rPlace, 2, 4);
    boldUnderline(rVeh, 1, 4);
    boldUnderline(rVeh, 6, 8);
    boldUnderline(rVeh, 10, 11, 'center');
    boldUnderline(rStorage, 2, 11);
    boldUnderline(rCarrier, 2, 7);
    boldUnderline(rCarrier, 9, 11);
    boldUnderline(rShipper, 2, 11);
    boldUnderline(rConsignee, 2, 11);
    boldUnderline(rPoints, 2, 5);
    boldUnderline(rPoints, 8, 11);
    boldUnderline(rPlaces, 1, 2, 'center');
    boldUnderline(rPlaces, 4, 5, 'center');
    boldUnderline(rPlaces, 8, 11);
    boldUnderline(rDim, 4, 5, 'center');
    boldUnderline(rDim, 6, 7, 'center');
    boldUnderline(rDim, 8, 9, 'center');
    boldUnderline(rDim, 10, 11, 'center');
    boldUnderline(rSumWords, 2, 8);
    boldUnderline(rSumWords, 10, 11, 'center');
    boldUnderline(rAccDoc, 2, 11);

    [rVehHint, rStorageHint, rCarrierHint, rShipperHint, rConsigneeHint, rPointsHint, rPlacesHint, rDimHint, rSumHint].forEach((r) => {
        styleRange(ws, r, 0, r, 11, {
            font: { name: 'Arial', sz: 7.5 },
            alignment: { horizontal: 'center', vertical: 'top', wrapText: true },
        });
    });

    return ws;
}

function buildTtnPage2Sheet(realization: Realization, data: ComputedOfficialData): XLSX.WorkSheet {
    const rows: any[][] = [];
    const merges: XLSX.Range[] = [];
    const rowHeights: Array<{ hpt?: number }> = [];
    const emptyRow = () => Array(12).fill('');

    const pushRow = (values: any[], hpt = 16) => {
        const r = rows.length;
        const padded = values.slice(0, 12);
        while (padded.length < 12) padded.push('');
        rows.push(padded);
        rowHeights.push({ hpt });
        return r;
    };

    // Cargo section heading (starts at top of Page 2)
    const rCargoHeading = pushRow(['ВІДОМОСТІ ПРО ВАНТАЖ'], 22);
    merges.push({ s: { r: rCargoHeading, c: 0 }, e: { r: rCargoHeading, c: 11 } });

    // Cargo table header
    const rCargoHeader = pushRow([
        '№ з/п',
        "Найменування вантажу (туші, напівтуші, четвертини, відруби, шматки м'яса)* / номер контейнера; клас небезпечних речовин",
        'Ідентифікаційний номер тварини',
        'Вид тварини*',
        'Температурний режим транспортування**',
        'Одиниця вимірювання',
        'Кількість місць',
        'Ціна без ПДВ за одиницю, грн',
        'Загальна сума з ПДВ, грн',
        'Вид пакування',
        'Документи з вантажем',
        'Маса брутто, т',
    ], 52);

    const rCargoNums = pushRow(['1', '2', '3', '4', '', '5', '6', '7', '8', '9', '10', '11'], 15);

    // Cargo items
    const items = realization.items || [];
    const rCargoStart = rows.length;
    items.forEach((item, idx) => {
        const priceNoVat = Number(item.price || 0) / 1.2;
        const totalItemWithVat = Number(item.total || 0);
        const productOfficialName = item.officialName?.trim() || '';
        const estLines = Math.max(1, Math.ceil(productOfficialName.length / 32));
        pushRow([
            idx + 1,
            productOfficialName,
            '',
            '',
            getTemperatureRegime(item),
            item.unit || 'шт',
            formatTtnQuantity(item.quantity),
            formatCommaNumber(priceNoVat, 2),
            formatCommaNumber(totalItemWithVat, 2),
            'ящ.',
            data.accompanyingDoc,
            '0',
        ], Math.max(19, estLines * 14));
    });
    const rCargoEnd = rows.length - 1;

    // Cargo totals row
    const rCargoTotal = pushRow(['Всього:', '', '', '', '', '', '', '', data.totalWithVat.toFixed(2), '', '', ''], 19);
    merges.push({ s: { r: rCargoTotal, c: 0 }, e: { r: rCargoTotal, c: 1 } });

    pushRow(emptyRow(), 12);

    // Handover signatures
    const rHand1 = pushRow(['Здав (відповідальна особа вантажовідправника)', '', '', '', '', '', 'Прийняв (відповідальна особа вантажоодержувача)'], 17);
    merges.push({ s: { r: rHand1, c: 0 }, e: { r: rHand1, c: 5 } });
    merges.push({ s: { r: rHand1, c: 6 }, e: { r: rHand1, c: 11 } });

    const rHand2 = pushRow([data.directorTtn, '', '', '', '', '', '', data.officialCounterpartyName], 18);
    merges.push({ s: { r: rHand2, c: 0 }, e: { r: rHand2, c: 4 } });
    merges.push({ s: { r: rHand2, c: 7 }, e: { r: rHand2, c: 11 } });

    const rHandHint = pushRow([
        "(прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)",
        '',
        '',
        '',
        '',
        '',
        '',
        "(прізвище (за наявності), власне ім'я та по батькові (за наявності), посада, підпис)",
    ], 13);
    merges.push({ s: { r: rHandHint, c: 0 }, e: { r: rHandHint, c: 4 } });
    merges.push({ s: { r: rHandHint, c: 7 }, e: { r: rHandHint, c: 11 } });

    pushRow(emptyRow(), 12);

    // Loading / Unloading operations
    const rOpsHeading = pushRow(['ВАНТАЖНО-РОЗВАНТАЖУВАЛЬНІ ОПЕРАЦІЇ'], 20);
    merges.push({ s: { r: rOpsHeading, c: 0 }, e: { r: rOpsHeading, c: 11 } });

    const rOpsH1 = pushRow(['Операція', '', 'Маса брутто, т', '', 'Час (год., хв.)', '', '', '', '', '', 'Підпис відповідальної особи', ''], 18);
    const rOpsH2 = pushRow(['', '', '', '', 'прибуття', '', 'вибуття', '', 'простою', '', '', ''], 16);
    merges.push({ s: { r: rOpsH1, c: 0 }, e: { r: rOpsH2, c: 1 } });
    merges.push({ s: { r: rOpsH1, c: 2 }, e: { r: rOpsH2, c: 3 } });
    merges.push({ s: { r: rOpsH1, c: 4 }, e: { r: rOpsH1, c: 9 } });
    merges.push({ s: { r: rOpsH2, c: 4 }, e: { r: rOpsH2, c: 5 } });
    merges.push({ s: { r: rOpsH2, c: 6 }, e: { r: rOpsH2, c: 7 } });
    merges.push({ s: { r: rOpsH2, c: 8 }, e: { r: rOpsH2, c: 9 } });
    merges.push({ s: { r: rOpsH1, c: 10 }, e: { r: rOpsH2, c: 11 } });

    const rOpsNums = pushRow(['1', '', '2', '', '3', '', '4', '', '5', '', '6', ''], 15);
    const rOpsLoad = pushRow(['Навантаження', '', '', '', '', '', '', '', '', '', '', ''], 22);
    const rOpsUnload = pushRow(['Розвантаження', '', '', '', '', '', '', '', '', '', '', ''], 22);
    [rOpsNums, rOpsLoad, rOpsUnload].forEach((r) => {
        for (let c = 0; c < 12; c += 2) {
            merges.push({ s: { r, c }, e: { r, c: c + 1 } });
        }
    });

    pushRow(emptyRow(), 6);

    // Footnotes
    const rFoot1 = pushRow(["* відомості заповнюються у разі перевезення туш, напівтуш, четвертин, відрубів, шматків м'яса."], 14);
    merges.push({ s: { r: rFoot1, c: 0 }, e: { r: rFoot1, c: 11 } });
    const rFoot2 = pushRow(['** відомості заповнюються у разі перевезення харчових продуктів, які потребують дотримання температурного режиму.'], 14);
    merges.push({ s: { r: rFoot2, c: 0 }, e: { r: rFoot2, c: 11 } });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!merges'] = merges;
    ws['!rows'] = rowHeights;
    ws['!cols'] = [
        { wch: 6 },
        { wch: 36 },
        { wch: 9 },
        { wch: 8 },
        { wch: 13 },
        { wch: 9 },
        { wch: 10 },
        { wch: 12 },
        { wch: 13 },
        { wch: 9 },
        { wch: 25 },
        { wch: 9 },
    ];

    styleRange(ws, 0, 0, rows.length - 1, 11, {
        font: { name: 'Arial', sz: 8.5 },
        alignment: { vertical: 'center', wrapText: true },
    });

    // Cargo section heading
    styleRange(ws, rCargoHeading, 0, rCargoHeading, 11, {
        font: { name: 'Arial', sz: 10.5, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });

    // Cargo table header + numbers
    styleRange(ws, rCargoHeader, 0, rCargoNums, 11, {
        font: { name: 'Arial', sz: 8.5 },
        border: THIN_BORDER,
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    });

    // Cargo items
    if (items.length > 0) {
        for (let r = rCargoStart; r <= rCargoEnd; r++) {
            styleRange(ws, r, 0, r, 11, {
                font: { name: 'Arial', sz: 8.5 },
                border: THIN_BORDER,
                alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
            });
            styleRange(ws, r, 1, r, 1, { font: { name: 'Arial', sz: 8.5 }, border: THIN_BORDER, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } });
            styleRange(ws, r, 6, r, 8, { font: { name: 'Arial', sz: 8.5 }, border: THIN_BORDER, alignment: { horizontal: 'right', vertical: 'center' } });
            styleRange(ws, r, 9, r, 10, { font: { name: 'Arial', sz: 8.5 }, border: THIN_BORDER, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } });
            styleRange(ws, r, 11, r, 11, { font: { name: 'Arial', sz: 8.5 }, border: THIN_BORDER, alignment: { horizontal: 'right', vertical: 'center' } });
        }
    }

    // Cargo total
    styleRange(ws, rCargoTotal, 0, rCargoTotal, 11, {
        font: { name: 'Arial', sz: 9, bold: true },
        border: THIN_BORDER,
        alignment: { horizontal: 'left', vertical: 'center' },
    });
    styleRange(ws, rCargoTotal, 8, rCargoTotal, 8, {
        font: { name: 'Arial', sz: 9, bold: true },
        border: THIN_BORDER,
        alignment: { horizontal: 'right', vertical: 'center' },
    });

    // Handover signatures
    styleRange(ws, rHand1, 6, rHand1, 11, {
        font: { name: 'Arial', sz: 9 },
        alignment: { horizontal: 'right', vertical: 'center' },
    });
    styleRange(ws, rHand2, 0, rHand2, 4, {
        font: { name: 'Arial', sz: 9, bold: true },
        border: BOTTOM_BORDER,
        alignment: { horizontal: 'left', vertical: 'center' },
    });
    styleRange(ws, rHand2, 7, rHand2, 11, {
        font: { name: 'Arial', sz: 9, bold: true },
        border: BOTTOM_BORDER,
        alignment: { horizontal: 'left', vertical: 'center' },
    });
    styleRange(ws, rHandHint, 0, rHandHint, 11, {
        font: { name: 'Arial', sz: 7.5 },
        alignment: { horizontal: 'center', vertical: 'top' },
    });

    // Loading / Unloading section
    styleRange(ws, rOpsHeading, 0, rOpsHeading, 11, {
        font: { name: 'Arial', sz: 9.5, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' },
    });
    styleRange(ws, rOpsH1, 0, rOpsNums, 11, {
        font: { name: 'Arial', sz: 8.5 },
        border: THIN_BORDER,
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    });
    styleRange(ws, rOpsLoad, 0, rOpsUnload, 11, {
        font: { name: 'Arial', sz: 8.5 },
        border: THIN_BORDER,
        alignment: { horizontal: 'left', vertical: 'center' },
    });

    // Footnotes
    styleRange(ws, rFoot1, 0, rFoot2, 11, {
        font: { name: 'Arial', sz: 7.5 },
        alignment: { horizontal: 'left', vertical: 'center' },
    });

    return ws;
}

export function exportOfficialDocsExcel(
    realization: Realization,
    organization: Organization | null,
    mode: OfficialDocExportMode = 'both'
): void {
    const data = computeOfficialData(realization, organization);
    const safeNum = sanitizeFilePart(data.officialNumber);
    const wb = XLSX.utils.book_new();

    if (mode === 'both' || mode === 'official') {
        const wsInvoice = buildOfficialInvoiceSheet(realization, data);
        XLSX.utils.book_append_sheet(wb, wsInvoice, 'Видаткова накладна');
    }

    if (mode === 'both' || mode === 'ttn') {
        const wsTtnPage1 = buildTtnPage1Sheet(data);
        const wsTtnPage2 = buildTtnPage2Sheet(realization, data);
        XLSX.utils.book_append_sheet(wb, wsTtnPage1, 'ТТН (стор. 1)');
        XLSX.utils.book_append_sheet(wb, wsTtnPage2, 'ТТН (стор. 2)');
    }

    const filename =
        mode === 'both'
            ? `Оф_документи_${safeNum}.xlsx`
            : mode === 'official'
                ? `Видаткова_накладна_${safeNum}.xlsx`
                : `ТТН_${sanitizeFilePart(data.ttnNumber)}.xlsx`;

    XLSX.writeFile(wb, filename);
}
