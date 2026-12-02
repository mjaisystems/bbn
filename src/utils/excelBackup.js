import * as XLSX from 'xlsx';
import { buildSearchCorpus } from '../services/searchEngine.js';

const EXCEL_CELL_SAFE_LIMIT = 30000;

function joinList(arr) {
  if (!Array.isArray(arr)) return String(arr || '');
  return arr.join(' | ');
}

function splitList(val) {
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  const str = String(val || '').trim();
  if (!str) return [];
  const sep = str.includes('|') ? '|' : ',';
  return str
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);
}

function toBool(val) {
  if (typeof val === 'boolean') return val;
  const s = String(val || '').trim().toLowerCase();
  return s === 'true' || s === 'yes' || s === '1';
}

function packMediaField(value, businessId, fieldName, overflowRows) {
  const str = String(value || '');
  if (!str || str.length <= EXCEL_CELL_SAFE_LIMIT) {
    return str;
  }
  const chunkCount = Math.ceil(str.length / EXCEL_CELL_SAFE_LIMIT);
  for (let i = 0; i < chunkCount; i++) {
    overflowRows.push({
      businessId,
      field: fieldName,
      partIndex: i,
      chunk: str.slice(i * EXCEL_CELL_SAFE_LIMIT, (i + 1) * EXCEL_CELL_SAFE_LIMIT),
    });
  }
  return `__CHUNKED__:${fieldName}`;
}

/**
 * Converts businesses array into a clean Excel workbook (.xlsx) where
 * 1 business = 1 row and every field is a separate column, ready for re-upload.
 */
export function buildBusinessesWorkbook(businesses) {
  const overflowRows = [];

  const rows = businesses.map((biz) => {
    const gallery = Array.isArray(biz.galleryUrls) ? biz.galleryUrls : [];
    const av = biz.aadhaarVerification || {};

    return {
      id: biz.id || '',
      businessName: biz.businessName || '',
      ownerName: biz.ownerName || '',
      ownerUid: biz.ownerUid || '',
      ownerEmail: biz.ownerEmail || '',
      category: biz.category || '',
      tagline: biz.tagline || '',
      services: joinList(biz.services),
      keywords: joinList(biz.keywords),
      description: String(biz.description || '').slice(0, EXCEL_CELL_SAFE_LIMIT),
      city: biz.city || '',
      area: biz.area || '',
      state: biz.state || '',
      pincode: biz.pincode || '',
      address: biz.address || '',
      whatsapp: biz.whatsapp || '',
      phone: biz.phone || '',
      email: biz.email || '',
      website: biz.website || '',
      establishedYear: biz.establishedYear || '',
      samajChapter: biz.samajChapter || '',
      status: biz.status || 'approved',
      featured: Boolean(biz.featured),
      sponsored: Boolean(biz.sponsored),
      vacanciesEnabled: Boolean(biz.vacanciesEnabled),
      vacanciesDurationDays: Number(biz.vacanciesDurationDays) || 0,
      vacanciesExpiresAt: biz.vacanciesExpiresAt || '',
      aadhaarVerified: Boolean(biz.aadhaarVerified),
      aadhaarMatchedName: av.matchedName || '',
      aadhaarConfidence: Number(av.confidence) || 0,
      aadhaarLast4Digits: av.last4Digits || '',
      aadhaarMethod: av.method || 'client-ocr',
      aadhaarVerifiedAt: av.verifiedAt || '',
      adminFeedback: biz.adminFeedback || '',
      createdAt: biz.createdAt || '',
      updatedAt: biz.updatedAt || '',
      approvedAt: biz.approvedAt || '',
      logoUrl: packMediaField(
        biz.logoUrl || '/images/brand-emblem.jpg',
        biz.id,
        'logoUrl',
        overflowRows
      ),
      galleryUrl1: packMediaField(gallery[0] || '', biz.id, 'galleryUrl1', overflowRows),
      galleryUrl2: packMediaField(gallery[1] || '', biz.id, 'galleryUrl2', overflowRows),
      galleryUrl3: packMediaField(gallery[2] || '', biz.id, 'galleryUrl3', overflowRows),
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 24 }, // id
    { wch: 28 }, // businessName
    { wch: 22 }, // ownerName
    { wch: 28 }, // ownerUid
    { wch: 24 }, // ownerEmail
    { wch: 26 }, // category
    { wch: 36 }, // tagline
    { wch: 40 }, // services
    { wch: 36 }, // keywords
    { wch: 50 }, // description
    { wch: 16 }, // city
    { wch: 16 }, // area
    { wch: 16 }, // state
    { wch: 10 }, // pincode
    { wch: 36 }, // address
    { wch: 16 }, // whatsapp
    { wch: 16 }, // phone
    { wch: 24 }, // email
    { wch: 28 }, // website
    { wch: 12 }, // establishedYear
    { wch: 20 }, // samajChapter
    { wch: 12 }, // status
    { wch: 10 }, // featured
    { wch: 10 }, // sponsored
    { wch: 15 }, // vacanciesEnabled
    { wch: 12 }, // vacanciesDurationDays
    { wch: 24 }, // vacanciesExpiresAt
    { wch: 14 }, // aadhaarVerified
    { wch: 20 }, // aadhaarMatchedName
    { wch: 12 }, // aadhaarConfidence
    { wch: 14 }, // aadhaarLast4Digits
    { wch: 14 }, // aadhaarMethod
    { wch: 24 }, // aadhaarVerifiedAt
    { wch: 24 }, // adminFeedback
    { wch: 24 }, // createdAt
    { wch: 24 }, // updatedAt
    { wch: 24 }, // approvedAt
    { wch: 28 }, // logoUrl
    { wch: 22 }, // galleryUrl1
    { wch: 22 }, // galleryUrl2
    { wch: 22 }, // galleryUrl3
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Businesses');

  if (overflowRows.length > 0) {
    const overflowWs = XLSX.utils.json_to_sheet(overflowRows);
    XLSX.utils.book_append_sheet(wb, overflowWs, 'Media_Overflow');
  }

  return wb;
}

export function exportBusinessesToExcel(businesses) {
  const wb = buildBusinessesWorkbook(businesses);
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `bhudev-businesses-backup-${dateStr}.xlsx`);
}

function resolveMediaField(rawVal, businessId, fieldName, mediaMap) {
  const val = String(rawVal || '').trim();
  if (val === `__CHUNKED__:${fieldName}`) {
    return mediaMap.get(`${businessId}::${fieldName}`) || '';
  }
  return val;
}

/**
 * Parses a previously downloaded .xlsx (or .csv) backup file back into
 * normalized business records ready to restore into Firestore.
 */
export function parseBusinessesFromWorkbookBuffer(arrayBuffer, fallbackOwnerUid = 'restored-admin') {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const mainSheetName = wb.SheetNames.includes('Businesses')
    ? 'Businesses'
    : wb.SheetNames[0];

  if (!mainSheetName) {
    throw new Error('No sheets found in the uploaded Excel file.');
  }

  const rawRows = XLSX.utils.sheet_to_json(wb.Sheets[mainSheetName], { defval: '' });
  if (!rawRows.length) {
    throw new Error('The uploaded backup sheet has no business rows.');
  }

  // Reassemble any chunked base64 images from Media_Overflow
  const mediaMap = new Map();
  if (wb.SheetNames.includes('Media_Overflow')) {
    const chunks = XLSX.utils.sheet_to_json(wb.Sheets['Media_Overflow'], { defval: '' });
    const grouped = new Map();
    for (const c of chunks) {
      const key = `${c.businessId}::${c.field}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push({ idx: Number(c.partIndex) || 0, text: String(c.chunk || '') });
    }
    for (const [key, parts] of grouped.entries()) {
      parts.sort((a, b) => a.idx - b.idx);
      mediaMap.set(key, parts.map((p) => p.text).join(''));
    }
  }

  const now = new Date().toISOString();

  return rawRows
    .filter((row) => String(row.businessName || '').trim() && String(row.ownerName || '').trim())
    .map((row, idx) => {
      const id =
        String(row.id || '').trim() ||
        `biz-restored-${Date.now().toString(36)}-${idx}`;

      const services = splitList(row.services).slice(0, 20);
      const keywords = splitList(row.keywords).slice(0, 25);

      const logoUrl =
        resolveMediaField(row.logoUrl, id, 'logoUrl', mediaMap) ||
        '/images/brand-emblem.jpg';

      const galleryUrls = [
        resolveMediaField(row.galleryUrl1, id, 'galleryUrl1', mediaMap),
        resolveMediaField(row.galleryUrl2, id, 'galleryUrl2', mediaMap),
        resolveMediaField(row.galleryUrl3, id, 'galleryUrl3', mediaMap),
      ]
        .filter(Boolean)
        .slice(0, 3);

      const status = ['approved', 'pending', 'changes_requested', 'rejected'].includes(
        String(row.status || '').trim()
      )
        ? String(row.status).trim()
        : 'approved';

      const aadhaarVerified =
        row.aadhaarVerified === '' ? true : toBool(row.aadhaarVerified);

      const createdAt = String(row.createdAt || '').trim() || now;
      const updatedAt = String(row.updatedAt || '').trim() || now;
      const approvedAt =
        String(row.approvedAt || '').trim() || (status === 'approved' ? createdAt : null);

      const baseFields = {
        id,
        ownerUid: String(row.ownerUid || '').trim() || fallbackOwnerUid,
        ownerEmail: String(row.ownerEmail || '').trim().slice(0, 200),
        ownerName: String(row.ownerName || '').trim().slice(0, 120),
        businessName: String(row.businessName || '').trim().slice(0, 150),
        tagline: String(row.tagline || '').trim().slice(0, 250),
        category: String(row.category || 'Other Services').trim().slice(0, 100),
        services,
        keywords,
        description: String(row.description || '').trim().slice(0, 5000),
        city: String(row.city || '').trim().slice(0, 100),
        area: String(row.area || '').trim().slice(0, 100),
        state: String(row.state || '').trim().slice(0, 100),
        pincode: String(row.pincode || '').trim().slice(0, 20),
        address: String(row.address || '').trim().slice(0, 500),
        whatsapp: String(row.whatsapp || '').replace(/[^\d]/g, '').slice(0, 30),
        phone: String(row.phone || '').trim().slice(0, 30),
        email: String(row.email || '').trim().slice(0, 200),
        website: String(row.website || '').trim().slice(0, 300),
        establishedYear: String(row.establishedYear || '').trim().slice(0, 20),
        samajChapter: String(row.samajChapter || '').trim().slice(0, 120),
        logoUrl,
        galleryUrls,
        status,
        featured: toBool(row.featured),
        sponsored: toBool(row.sponsored),
        vacanciesEnabled: toBool(row.vacanciesEnabled),
        vacanciesDurationDays: Math.min(
          3650,
          Math.max(0, Number(row.vacanciesDurationDays) || 0)
        ),
        vacanciesExpiresAt: String(row.vacanciesExpiresAt || '').trim() || null,
        hasPendingEdit: false,
        pendingDraft: null,
        adminFeedback: String(row.adminFeedback || '').trim().slice(0, 1000),
        aadhaarVerified,
        aadhaarVerification: {
          verified: aadhaarVerified,
          matchedName:
            String(row.aadhaarMatchedName || '').trim() ||
            String(row.ownerName || '').trim(),
          confidence: Math.min(100, Math.max(0, Number(row.aadhaarConfidence) || 95)),
          last4Digits: String(row.aadhaarLast4Digits || '').trim().slice(0, 4),
          reason: 'Restored from admin backup',
          method:
            String(row.aadhaarMethod || '').trim() === 'manual-review'
              ? 'manual-review'
              : 'client-ocr',
          verifiedAt:
            String(row.aadhaarVerifiedAt || '').trim() || (aadhaarVerified ? createdAt : null),
        },
        createdAt,
        updatedAt,
        approvedAt,
      };

      return {
        ...baseFields,
        searchCorpus: buildSearchCorpus(baseFields).slice(0, 10000),
      };
    });
}

export async function parseBusinessesFromExcelFile(file, fallbackOwnerUid) {
  const buf = await file.arrayBuffer();
  return parseBusinessesFromWorkbookBuffer(buf, fallbackOwnerUid);
}
