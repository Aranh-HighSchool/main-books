/**
 * ប្រព័ន្ធខ្ចី-សងសៀវភៅពុម្ព (Main Books) - វិទ្យាល័យអរញ្ញរង្សី
 * Google Apps Script Backend (Deploy as Web App)
 *
 * ការកំណត់សំខាន់ៗ:
 * - Timezone: Asia/Phnom_Penh (Project Settings -> Time zone)
 * - Execute as: Me
 * - Who has access: Anyone
 *
 * ទម្រង់ Google Sheet តាមរូបភាពគំរូផ្លូវការ:
 *   Row 1-3 (M:R): ព្រះរាជាណាចក្រកម្ពុជា / ជាតិ សាសនា ព្រះមហាក្សត្រ
 *   Row 4-6 (A:D): វិទ្យាល័យ អរញ្ញរង្សី / កម្មវិធីសាលារៀនជំនាន់ថ្មី / ថ្នាក់ទី១០ (ឃ) 33/20
 *   Row 5-6 (E:L): បញ្ជីរាយនាមសិស្សខ្ចីសៀវភៅតាមថ្នាក់ / ឆ្នាំសិក្សា ២០២៦-២០២៧
 *   Row 7:  ល.រ | គោត្តនាម.នាម | សៀវភៅដែលបានខ្ចីដើមឆ្នាំ (C7:J7) | សៀវភៅដែលបានសងវិញចុងឆ្នាំ (K7:R7)
 *   Row 8:  (merged)           | ភាសាខ្មែរ, គណិតវិទ្យា, រូបវិទ្យា, គីមីវិទ្យា, ជីវវិទ្យា, ផែនដីវិទ្យា, សិក្សាសង្គម, ហត្ថលេខា (x2)
 *   Row 9+: ជួរដេកសិស្ស (កូដសៀវភៅត្រូវកត់ចូលជាអក្សរ plain text ដើម្បីរក្សាលេខ 0 ខាងមុខ)
 */

const CONFIG = {
  TIMEZONE: 'Asia/Phnom_Penh',
  SCHOOL_NAME: 'វិទ្យាល័យ អរញ្ញរង្សី',
  PROGRAM_NAME: 'កម្មវិធីសាលារៀនជំនាន់ថ្មី',
  REPORT_TITLE: 'បញ្ជីរាយនាមសិស្សខ្ចីសៀវភៅតាមថ្នាក់',
  BORROW_GROUP_TITLE: 'សៀវភៅដែលបានខ្ចីដើមឆ្នាំ',
  RETURN_GROUP_TITLE: 'សៀវភៅដែលបានសងវិញចុងឆ្នាំ',
  SIGNATURE_LABEL: 'ហត្ថលេខា',
  // បើចង់ឱ្យដាក់ឡូហ្គោសាលាស្វ័យប្រវត្តិលើ Tab ថ្មី សូមដាក់ Direct Image URL (PNG/JPG) នៅទីនេះ
  // ឬបង្កើត Tab ឈ្មោះ "Template" ដែលមានឡូហ្គោរួចជាស្រេច!
  SCHOOL_LOGO_URL: '',
  TEMPLATE_SHEET_NAME: 'Template',
  BOOKS_SHEET_NAME: 'Books',
  YEARS_SHEET_NAME: 'AcademicYears',
  LOGS_SHEET_NAME: 'Logs',
  EXCLUDED_SHEETS: ['Books', 'AcademicYears', 'Logs', 'Template', 'Config', 'Settings', 'Summary', 'Dashboard'],
  // មុខវិជ្ជាតាមកម្រិតថ្នាក់ (7-9 និង 10-12)
  SUBJECTS_GRADE_7_9: [
    'ភាសាខ្មែរ',
    'សិក្សាសង្គម',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'អង់គ្លេស'
  ],
  SUBJECTS_GRADE_10_12: [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'ផែនដីវិទ្យា',
    'សិក្សាសង្គម',
    'អង់គ្លេស'
  ],
  DEFAULT_YEARS: ['២០២៥-២០២៦', '២០២៦-២០២៧', '២០២៧-២០២៨'],
  DEFAULT_CLASSES: [
    '7ក', '7ខ', '7គ', '7ឃ', '7ង', '7ច',
    '8ក', '8ខ', '8គ', '8ឃ', '8ង',
    '9ក', '9ខ', '9គ', '9ឃ', '9ង',
    '10ក', '10ខ', '10គ', '10ឃ'
  ],
  HEADER_GROUP_ROW: 7,
  HEADER_SUB_ROW: 8,
  FIRST_STUDENT_ROW: 9,
  MIN_DISPLAY_ROWS: 20, // Row 9 - 28
  FIRST_SUBJECT_COL: 3, // Column C
  COLORS: {
    GROUP_HEADER_BG: '#b4dce6',  // ខៀវស្រាល (ដូចរូបភាពគំរូ)
    BORROW_SUB_BG: '#f3e0e2',    // ផ្កាឈូកស្រាល (ខ្ចីដើមឆ្នាំ)
    RETURN_SUB_BG: '#fce6d6',    // ទឹកក្រូចស្រាល (សងវិញចុងឆ្នាំ)
    SIGNATURE_BG: '#ffffff',     // ស
    ROW_ALT_BORROW: '#eef5fb',   // ខៀវស្រាលឆ្លាស់ជួរ
    ROW_WHITE: '#ffffff',
    RETURNED_CELL_BG: '#e6f7ed'  // បៃតងស្រាលពេលសងរួច
  },
  KHMER_DIGITS: ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩']
};

// ===================== Optional Sheet Menu =====================

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('📚 សៀវភៅពុម្ព')
      .addItem('រៀបចំតារាងជំនួយ (Books, Years, Logs)', 'menuSetupSupportSheets')
      .addItem('រៀបចំទម្រង់ថ្នាក់បច្ចុប្បន្ន', 'menuApplyTemplateCurrentSheet')
      .addItem('រៀបចំទម្រង់គ្រប់ Tab ថ្នាក់', 'menuApplyTemplateAllClasses')
      .addToUi();
  } catch (ignore) {}
}

function menuSetupSupportSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateBooksSheet_(ss);
  getOrCreateYearsSheet_(ss);
  getOrCreateLogsSheet_(ss);
  SpreadsheetApp.getUi().alert(
    'បានរៀបចំតារាងជំនួយទាំង ៣ (Books, AcademicYears, Logs) រួចរាល់!'
  );
}

function menuApplyTemplateCurrentSheet() {
  const sheet = SpreadsheetApp.getActiveSheet();
  if (isExcludedSheet_(sheet.getName())) {
    SpreadsheetApp.getUi().alert('សូមជ្រើស Tab ថ្នាក់រៀន (មិនមែន ' + sheet.getName() + ')។');
    return;
  }
  const parsed = parseTabName_(sheet.getName());
  const defaultYear = getCurrentAcademicYearKhmer_();
  applyMainBookTemplate_(sheet, parsed.className, parsed.academicYear || defaultYear);
  SpreadsheetApp.getUi().alert('បានរៀបចំទម្រង់ថ្នាក់ "' + sheet.getName() + '" រួចរាល់!');
}

function menuApplyTemplateAllClasses() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = getClassSheets_(ss);
  const defaultYear = getCurrentAcademicYearKhmer_();
  sheets.forEach(function (sheet) {
    const parsed = parseTabName_(sheet.getName());
    applyMainBookTemplate_(sheet, parsed.className, parsed.academicYear || defaultYear);
  });
  SpreadsheetApp.getUi().alert('បានរៀបចំទម្រង់គ្រប់ថ្នាក់ (' + sheets.length + ' Tab) រួចរាល់!');
}

// ===================== HTTP Entry Points =====================

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || 'init').trim().toLowerCase();

    if (action === 'health') {
      return jsonResponse({ ok: true, message: 'Main Books Apps Script is running', timestamp: formatDateTimeNow_() });
    }

    if (action === 'init') {
      return jsonResponse(getInitData_());
    }

    if (action === 'borrowed') {
      const academicYear = cleanText_(params.academicYear || params.year);
      const className = cleanText_(params.className || params.class);
      const studentName = cleanText_(params.studentName || params.name);
      return jsonResponse(getBorrowedBooks_(academicYear, className, studentName));
    }

    return jsonResponse({ ok: false, error: 'មិនស្គាល់សកម្មភាព (Unknown action): ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'មិនមានទិន្នន័យផ្ញើមកទេ។' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = String(payload.action || '').trim().toLowerCase();

    if (action === 'borrow') {
      return jsonResponse(handleBorrow_(payload));
    }

    if (action === 'return') {
      return jsonResponse(handleReturn_(payload));
    }

    if (action === 'borrowed') {
      return jsonResponse(getBorrowedBooks_(payload.academicYear, payload.className, payload.studentName));
    }

    return jsonResponse({ ok: false, error: 'មិនស្គាល់សកម្មភាព (Unknown action): ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===================== Read / Init Endpoints =====================

function getInitData_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const booksSheet = getOrCreateBooksSheet_(ss);
  const yearsSheet = getOrCreateYearsSheet_(ss);
  getOrCreateLogsSheet_(ss);

  const subjectsByGrade = readSubjectsByGrade_(booksSheet);
  const books = getUniqueSubjectsList_(subjectsByGrade['7-9'].concat(subjectsByGrade['10-12']));
  const academicYears = readSimpleList_(yearsSheet);

  const classMap = {};
  const classes = [];

  (CONFIG.DEFAULT_CLASSES || []).forEach(function (rawName) {
    const khName = toKhmerClassName_(rawName);
    const key = normalizeClassKey_(khName);
    if (!classMap[key]) {
      classMap[key] = true;
      classes.push({ name: khName });
    }
  });

  const classSheets = getClassSheets_(ss);
  const studentsBySheetKey = {};
  const sheetKeys = [];

  classSheets.forEach(function (sheet) {
    const parsed = parseTabName_(sheet.getName());
    const headerYear = readYearFromHeader_(sheet);
    const effectiveYear = parsed.academicYear || headerYear || getCurrentAcademicYearKhmer_();
    const sheetKey = makeSheetKey_(parsed.className, effectiveYear);
    if (sheetKey && sheetKeys.indexOf(sheetKey) === -1) {
      sheetKeys.push(sheetKey);
    }
    if (sheetKey) {
      studentsBySheetKey[sheetKey] = readStudentsFromSheet_(sheet);
    }

    // Add custom class tab names into dropdown if not yet listed
    const clsNorm = normalizeClassKey_(parsed.className);
    if (parsed.className && !classMap[clsNorm]) {
      classMap[clsNorm] = true;
      classes.push({
        name: toKhmerClassName_(parsed.className)
      });
    }
  });

  return {
    ok: true,
    academicYears: academicYears,
    defaultYear: getCurrentAcademicYearKhmer_(),
    classes: classes,
    sheetKeys: sheetKeys,
    studentsBySheetKey: studentsBySheetKey,
    subjectsByGrade: subjectsByGrade,
    books: books
  };
}

function getBorrowedBooks_(academicYear, className, studentName) {
  if (!academicYear || !className || !studentName) {
    return { ok: true, sheetFound: false, studentFound: false, items: [] };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = findClassYearSheet_(ss, className, academicYear);
  if (!sheet) {
    return { ok: true, sheetFound: false, studentFound: false, items: [] };
  }

  const studentRow = findStudentRow_(sheet, studentName);
  if (studentRow === -1) {
    return { ok: true, sheetFound: true, studentFound: false, sheetName: sheet.getName(), items: [] };
  }

  const layout = getSheetSubjectLayout_(sheet);
  if (!layout.ok) {
    return { ok: true, sheetFound: true, studentFound: true, sheetName: sheet.getName(), items: [] };
  }

  const lastCol = layout.returnSigCol;
  const rowDisplays = sheet.getRange(studentRow, 1, 1, lastCol).getDisplayValues()[0];
  const items = [];

  layout.borrowSubjects.forEach(function (subj) {
    const borrowCode = cleanText_(rowDisplays[subj.col - 1]);
    const retCol = layout.returnColByNorm[subj.normName];
    const returnCode = retCol ? cleanText_(rowDisplays[retCol - 1]) : '';
    if (borrowCode && !returnCode) {
      items.push({
        bookName: subj.name,
        bookCode: borrowCode,
        borrowCol: subj.col,
        returnCol: retCol || 0
      });
    }
  });

  return {
    ok: true,
    sheetFound: true,
    studentFound: true,
    sheetName: sheet.getName(),
    studentRow: studentRow,
    items: items
  };
}

// ===================== Borrow Handler =====================

function handleBorrow_(payload) {
  const rawYear = cleanText_(payload.academicYear);
  const rawClass = cleanText_(payload.className);
  const studentName = cleanText_(payload.studentName);

  const yearAscii = normalizeYearAscii_(rawYear);
  const yearKhmer = toKhmerDigits_(yearAscii);
  const className = sanitizeSheetName_(toKhmerClassName_(rawClass));

  const rawItems = Array.isArray(payload.items)
    ? payload.items
    : (payload.bookName ? [{ bookName: payload.bookName, bookCode: payload.bookCode }] : []);

  const items = [];
  const seenBooks = {};
  for (let i = 0; i < rawItems.length; i++) {
    const bookName = cleanText_(rawItems[i].bookName);
    const bookCode = cleanText_(rawItems[i].bookCode);
    if (!bookName || !bookCode) {
      return { ok: false, error: 'សូមបញ្ចូលទាំងឈ្មោះសៀវភៅ និងកូដសៀវភៅឱ្យបានគ្រប់គ្រាន់។' };
    }
    const norm = normalizeKhmer_(bookName);
    if (seenBooks[norm]) {
      return { ok: false, error: 'ឈ្មោះសៀវភៅ "' + bookName + '" មានស្ទួននៅក្នុងបញ្ជី។' };
    }
    seenBooks[norm] = true;
    items.push({ bookName: bookName, bookCode: bookCode });
  }

  if (!yearAscii) return { ok: false, error: 'សូមជ្រើសរើស ឬវាយឆ្នាំសិក្សា។' };
  if (!className) return { ok: false, error: 'សូមជ្រើសរើស ឬវាយឈ្មោះថ្នាក់។' };
  if (isExcludedSheet_(className)) return { ok: false, error: 'មិនអាចប្រើឈ្មោះ "' + className + '" ជាឈ្មោះថ្នាក់បានទេ។' };
  if (!studentName) return { ok: false, error: 'សូមជ្រើសរើស ឬវាយឈ្មោះសិស្ស។' };
  if (items.length === 0) return { ok: false, error: 'សូមបញ្ចូលសៀវភៅយ៉ាងតិច ១ ក្បាល។' };

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const booksSheet = getOrCreateBooksSheet_(ss);
    const yearsSheet = getOrCreateYearsSheet_(ss);
    const logsSheet = getOrCreateLogsSheet_(ss);

    // Validate subjects match the class grade (7-9 vs 10-12)
    const gradeGroup = getGradeGroup_(className);
    if (gradeGroup) {
      const allowedSubjects = getSubjectsForClass_(ss, className);
      for (let i = 0; i < items.length; i++) {
        const bn = items[i].bookName;
        const okSubj = allowedSubjects.some(function (s) { return normalizeKhmer_(s) === normalizeKhmer_(bn); });
        if (!okSubj) {
          return {
            ok: false,
            error: 'មុខវិជ្ជា "' + bn + '" មិនមានសម្រាប់ថ្នាក់ ' + className +
              ' ទេ។ មុខវិជ្ជាសម្រាប់ថ្នាក់ទី ' + (gradeGroup === '7-9' ? '7–9' : '10–12') +
              ' គឺ៖ ' + allowedSubjects.join(', ') + '។'
          };
        }
      }
    }

    // 1. Find or create sheet tab for Class + Academic Year
    let sheet = findClassYearSheet_(ss, className, yearKhmer);
    let createdNewSheet = false;
    if (!sheet) {
      sheet = createClassYearSheet_(ss, className, yearKhmer, yearAscii);
      createdNewSheet = true;
    } else if (!hasMainBookTemplate_(sheet)) {
      applyMainBookTemplate_(sheet, className, yearKhmer);
    }

    // 2. Ensure academic year exists in AcademicYears list
    const addedNewYear = ensureSimpleListItem_(yearsSheet, yearKhmer, function (a, b) {
      return normalizeYearAscii_(a) === normalizeYearAscii_(b);
    });

    // 3. Ensure all subjects exist as columns on BOTH Borrow and Return sections
    let newSubjectsCount = 0;
    items.forEach(function (it) {
      ensureSubjectColumns_(sheet, it.bookName);
    });

    // 4. Find or add student row
    let studentRow = findStudentRow_(sheet, studentName);
    let createdNewStudent = false;
    if (studentRow === -1) {
      studentRow = appendNewStudent_(sheet, studentName);
      createdNewStudent = true;
    }

    // 5. Read layout & validate NO duplicate unreturned borrow BEFORE writing any cell
    const layout = getSheetSubjectLayout_(sheet);
    const lastCol = layout.returnSigCol;
    const currentRowVals = sheet.getRange(studentRow, 1, 1, lastCol).getDisplayValues()[0];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const norm = normalizeKhmer_(it.bookName);
      const borrowCol = layout.borrowColByNorm[norm];
      const returnCol = layout.returnColByNorm[norm];
      if (!borrowCol || !returnCol) {
        return { ok: false, error: 'មិនអាចរកឃើញជួរឈរមុខវិជ្ជា "' + it.bookName + '" បានទេ។' };
      }
      const existingBorrow = cleanText_(currentRowVals[borrowCol - 1]);
      const existingReturn = cleanText_(currentRowVals[returnCol - 1]);
      if (existingBorrow && !existingReturn) {
        return {
          ok: false,
          error: 'សិស្ស "' + studentName + '" បានខ្ចីសៀវភៅ "' + it.bookName + '" (កូដ ' + existingBorrow + ') រួចហើយ និងមិនទាន់សងទេ!'
        };
      }
    }

    // 6. Write all book codes to "សៀវភៅដែលបានខ្ចីដើមឆ្នាំ"
    const records = [];
    const nowText = formatDateTimeNow_();
    const sheetName = sheet.getName();

    items.forEach(function (it) {
      const norm = normalizeKhmer_(it.bookName);
      const borrowCol = layout.borrowColByNorm[norm];
      const returnCol = layout.returnColByNorm[norm];

      const borrowCell = sheet.getRange(studentRow, borrowCol);
      borrowCell
        .setNumberFormat('@')
        .setValue(String(it.bookCode))
        .setFontFamily('Kantumruy Pro')
        .setFontSize(10)
        .setFontColor('#000000')
        .setHorizontalAlignment('center')
        .setVerticalAlignment('middle');

      // If student had a previous completed borrow+return cycle, clear old return cell for the new cycle
      const prevReturn = cleanText_(currentRowVals[returnCol - 1]);
      if (prevReturn) {
        sheet.getRange(studentRow, returnCol).clearContent().setBackground(CONFIG.COLORS.ROW_WHITE);
      }

      logsSheet.appendRow([
        nowText,
        'ខ្ចីដើមឆ្នាំ',
        yearKhmer,
        className,
        studentName,
        it.bookName,
        "'" + String(it.bookCode),
        sheetName
      ]);

      records.push({
        bookName: it.bookName,
        bookCode: String(it.bookCode)
      });
    });

    SpreadsheetApp.flush();

    const sheetKey = makeSheetKey_(className, yearKhmer);
    return {
      ok: true,
      mode: 'borrow',
      message: 'បានកត់ត្រាការខ្ចីសៀវភៅ ' + records.length + ' ក្បាលដោយជោគជ័យ!',
      summary: {
        academicYear: yearKhmer,
        className: className,
        studentName: studentName,
        sheetName: sheetName,
        createdNewSheet: createdNewSheet,
        createdNewStudent: createdNewStudent,
        addedNewYear: addedNewYear,
        newSubjectsCount: newSubjectsCount
      },
      records: records,
      sheetKey: sheetKey,
      academicYears: addedNewYear ? readSimpleList_(yearsSheet) : undefined,
      books: newSubjectsCount > 0 ? readSimpleList_(booksSheet) : undefined,
      students: (createdNewStudent || createdNewSheet) ? readStudentsFromSheet_(sheet) : undefined
    };
  } catch (err) {
    return { ok: false, error: 'មានបញ្ហាពេលរក្សាទុក៖ ' + (err.message || String(err)) };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// ===================== Return Handler =====================

function handleReturn_(payload) {
  const rawYear = cleanText_(payload.academicYear);
  const rawClass = cleanText_(payload.className);
  const studentName = cleanText_(payload.studentName);

  const yearAscii = normalizeYearAscii_(rawYear);
  const yearKhmer = toKhmerDigits_(yearAscii);
  const className = sanitizeSheetName_(toKhmerClassName_(rawClass));

  const rawItems = Array.isArray(payload.items)
    ? payload.items
    : (payload.bookName ? [{ bookName: payload.bookName, bookCode: payload.bookCode }] : []);

  const items = [];
  const seenBooks = {};
  for (let i = 0; i < rawItems.length; i++) {
    const bookName = cleanText_(rawItems[i].bookName);
    const bookCode = cleanText_(rawItems[i].bookCode);
    if (!bookName) continue;
    const norm = normalizeKhmer_(bookName);
    if (seenBooks[norm]) continue;
    seenBooks[norm] = true;
    items.push({ bookName: bookName, bookCode: bookCode });
  }

  if (!yearAscii) return { ok: false, error: 'សូមជ្រើសរើសឆ្នាំសិក្សា។' };
  if (!className) return { ok: false, error: 'សូមជ្រើសរើស ឬវាយឈ្មោះថ្នាក់។' };
  if (!studentName) return { ok: false, error: 'សូមជ្រើសរើស ឬវាយឈ្មោះសិស្ស។' };
  if (items.length === 0) return { ok: false, error: 'សូមជ្រើសរើសសៀវភៅត្រូវសងយ៉ាងតិច ១ ក្បាល។' };

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = findClassYearSheet_(ss, className, yearKhmer);
    if (!sheet) {
      return { ok: false, error: 'រកមិនឃើញបញ្ជីថ្នាក់ "' + className + '" (' + yearKhmer + ') ទេ។' };
    }

    const studentRow = findStudentRow_(sheet, studentName);
    if (studentRow === -1) {
      return { ok: false, error: 'រកមិនឃើញឈ្មោះសិស្ស "' + studentName + '" នៅក្នុងថ្នាក់ ' + className + ' ទេ។' };
    }

    const layout = getSheetSubjectLayout_(sheet);
    if (!layout.ok) {
      return { ok: false, error: 'ទម្រង់ក្បាលតារាងក្នុង Tab "' + sheet.getName() + '" មិនត្រឹមត្រូវទេ។' };
    }

    const lastCol = layout.returnSigCol;
    const rowVals = sheet.getRange(studentRow, 1, 1, lastCol).getDisplayValues()[0];

    // Validate ALL items BEFORE writing ANY cell
    const validated = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const norm = normalizeKhmer_(it.bookName);
      const borrowCol = layout.borrowColByNorm[norm];
      const returnCol = layout.returnColByNorm[norm];

      if (!borrowCol || !returnCol) {
        return { ok: false, error: 'រកមិនឃើញមុខវិជ្ជា "' + it.bookName + '" នៅក្នុងតារាងទេ។' };
      }

      const borrowedCode = cleanText_(rowVals[borrowCol - 1]);
      const returnedCode = cleanText_(rowVals[returnCol - 1]);

      if (!borrowedCode) {
        return { ok: false, error: 'សិស្ស "' + studentName + '" មិនមានកំណត់ត្រាខ្ចីសៀវភៅ "' + it.bookName + '" ទេ។' };
      }
      if (returnedCode) {
        return { ok: false, error: 'សៀវភៅ "' + it.bookName + '" (កូដ ' + returnedCode + ') ត្រូវបានសងរួចហើយ!' };
      }
      if (it.bookCode && toAsciiDigits_(it.bookCode) !== toAsciiDigits_(borrowedCode)) {
        return {
          ok: false,
          error: 'កូដសៀវភៅ "' + it.bookName + '" មិនត្រូវគ្នាទេ! កូដដែលបានខ្ចីគឺ "' + borrowedCode + '" ប៉ុន្តែអ្នកបានបញ្ចូល "' + it.bookCode + '"។'
        };
      }

      validated.push({
        bookName: it.bookName,
        bookCode: borrowedCode,
        returnCol: returnCol
      });
    }

    const logsSheet = getOrCreateLogsSheet_(ss);
    const nowText = formatDateTimeNow_();
    const sheetName = sheet.getName();
    const records = [];

    validated.forEach(function (v) {
      sheet.getRange(studentRow, v.returnCol)
        .setNumberFormat('@')
        .setValue(String(v.bookCode))
        .setBackground(CONFIG.COLORS.RETURNED_CELL_BG)
        .setFontFamily('Kantumruy Pro')
        .setFontSize(10)
        .setFontColor('#000000')
        .setHorizontalAlignment('center')
        .setVerticalAlignment('middle');

      logsSheet.appendRow([
        nowText,
        'សងចុងឆ្នាំ',
        yearKhmer,
        className,
        studentName,
        v.bookName,
        "'" + String(v.bookCode),
        sheetName
      ]);

      records.push({
        bookName: v.bookName,
        bookCode: String(v.bookCode)
      });
    });

    SpreadsheetApp.flush();

    return {
      ok: true,
      mode: 'return',
      message: 'បានកត់ត្រាការសងសៀវភៅ ' + records.length + ' ក្បាលដោយជោគជ័យ!',
      summary: {
        academicYear: yearKhmer,
        className: className,
        studentName: studentName,
        sheetName: sheetName
      },
      records: records
    };
  } catch (err) {
    return { ok: false, error: 'មានបញ្ហាពេលរក្សាទុក៖ ' + (err.message || String(err)) };
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// ===================== Auto Template Builder (Matches Uploaded Image) =====================

function createClassYearSheet_(ss, className, yearKhmer, yearAscii) {
  const tabName = sanitizeSheetName_(className + '_' + yearAscii);
  const templateSheet = ss.getSheetByName(CONFIG.TEMPLATE_SHEET_NAME);

  if (templateSheet && doesTemplateMatchClassGrade_(ss, templateSheet, className)) {
    const newSheet = templateSheet.copyTo(ss);
    newSheet.setName(tabName);
    ss.setActiveSheet(newSheet);
    ss.moveActiveSheet(getClassSheets_(ss).length);

    // Clear old sample student rows while keeping logo/formatting
    const maxRows = Math.max(newSheet.getLastRow(), CONFIG.FIRST_STUDENT_ROW);
    const maxCols = Math.max(newSheet.getLastColumn(), 14);
    if (maxRows >= CONFIG.FIRST_STUDENT_ROW) {
      newSheet.getRange(CONFIG.FIRST_STUDENT_ROW, 1, maxRows - CONFIG.FIRST_STUDENT_ROW + 1, maxCols).clearContent();
    }

    updateTemplateHeaderLabels_(newSheet, className, yearKhmer);
    return newSheet;
  }

  const newSheet = ss.insertSheet(tabName);
  applyMainBookTemplate_(newSheet, className, yearKhmer);
  return newSheet;
}

function doesTemplateMatchClassGrade_(ss, templateSheet, className) {
  const layout = getSheetSubjectLayout_(templateSheet);
  if (!layout.ok) return false;
  const expected = getSubjectsForClass_(ss, className);
  if (layout.borrowSubjects.length !== expected.length) return false;
  return expected.every(function (subj) {
    return Boolean(layout.borrowColByNorm[normalizeKhmer_(subj)] && layout.returnColByNorm[normalizeKhmer_(subj)]);
  });
}

function hasMainBookTemplate_(sheet) {
  try {
    const r7 = sheet.getRange(CONFIG.HEADER_GROUP_ROW, 1, 1, Math.max(sheet.getLastColumn(), 14)).getDisplayValues()[0].join(' ');
    return r7.indexOf(CONFIG.BORROW_GROUP_TITLE) !== -1 && r7.indexOf(CONFIG.RETURN_GROUP_TITLE) !== -1;
  } catch (err) {
    return false;
  }
}

function applyMainBookTemplate_(sheet, className, yearKhmer) {
  const ss = sheet.getParent();
  const subjList = getSubjectsForClass_(ss, className);
  const numSubj = subjList.length;

  const borrowStartCol = CONFIG.FIRST_SUBJECT_COL; // Col C (3)
  const borrowEndCol = borrowStartCol + numSubj - 1;
  const borrowSigCol = borrowEndCol + 1;
  const returnStartCol = borrowSigCol + 1;
  const returnEndCol = returnStartCol + numSubj - 1;
  const returnSigCol = returnEndCol + 1;
  const totalCols = returnSigCol;

  if (sheet.getMaxColumns() < totalCols) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), totalCols - sheet.getMaxColumns());
  }

  // Column widths matching the clean printed layout
  sheet.setColumnWidth(1, 44);  // ល.រ
  sheet.setColumnWidth(2, 175); // គោត្តនាម.នាម
  for (let i = 0; i < numSubj; i++) {
    sheet.setColumnWidth(borrowStartCol + i, 58);
    sheet.setColumnWidth(returnStartCol + i, 58);
  }
  sheet.setColumnWidth(borrowSigCol, 64);
  sheet.setColumnWidth(returnSigCol, 64);

  // Header row heights
  sheet.setRowHeight(1, 24);
  sheet.setRowHeight(2, 22);
  sheet.setRowHeight(3, 18);
  sheet.setRowHeight(4, 24);
  sheet.setRowHeight(5, 24);
  sheet.setRowHeight(6, 24);
  sheet.setRowHeight(7, 30);
  sheet.setRowHeight(8, 98); // tall enough for rotated Khmer subject names

  // Break old merges in header rows 1-8
  sheet.getRange(1, 1, 8, Math.max(sheet.getLastColumn(), totalCols)).breakApart();

  // ---- Optional School Logo (Top-Left) ----
  if (CONFIG.SCHOOL_LOGO_URL && !sheetHasOverGridImages_(sheet)) {
    try {
      const img = sheet.insertImage(CONFIG.SCHOOL_LOGO_URL, 1, 1, 48, 2);
      img.setWidth(70).setHeight(70);
    } catch (ignore) {}
  }

  // ---- Top Right: National Motto (Rows 1-3) ----
  const mottoWidth = totalCols <= 15 ? 5 : 6;
  const mottoStartCol = Math.max(totalCols - mottoWidth + 1, 10);

  sheet.getRange(1, mottoStartCol, 1, totalCols - mottoStartCol + 1).merge()
    .setValue('ព្រះរាជាណាចក្រកម្ពុជា')
    .setFontFamily('Moul')
    .setFontSize(11)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(2, mottoStartCol, 1, totalCols - mottoStartCol + 1).merge()
    .setValue('ជាតិ សាសនា ព្រះមហាក្សត្រ')
    .setFontFamily('Moul')
    .setFontSize(10)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(3, mottoStartCol, 1, totalCols - mottoStartCol + 1).merge()
    .setValue('•••❖•••')
    .setFontSize(8)
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  // ---- School Name & Title & Class/Year (Rows 4-6) ----
  updateTemplateHeaderLabels_(sheet, className, yearKhmer, totalCols);

  // ---- Row 7-8: Main Table Header ----
  // A7:A8 & B7:B8
  sheet.getRange(7, 1, 2, 1).merge()
    .setValue('ល.រ')
    .setBackground(CONFIG.COLORS.BORROW_SUB_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  sheet.getRange(7, 2, 2, 1).merge()
    .setValue('គោត្តនាម.នាម')
    .setBackground(CONFIG.COLORS.BORROW_SUB_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // C7:J7 Borrow Group Banner
  sheet.getRange(7, borrowStartCol, 1, numSubj + 1).merge()
    .setValue(CONFIG.BORROW_GROUP_TITLE)
    .setBackground(CONFIG.COLORS.GROUP_HEADER_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // K7:R7 Return Group Banner
  sheet.getRange(7, returnStartCol, 1, numSubj + 1).merge()
    .setValue(CONFIG.RETURN_GROUP_TITLE)
    .setBackground(CONFIG.COLORS.GROUP_HEADER_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // Row 8: Borrowed Subjects (rotated 90° CCW, soft pink)
  sheet.getRange(8, borrowStartCol, 1, numSubj)
    .setValues([subjList])
    .setBackground(CONFIG.COLORS.BORROW_SUB_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setTextRotation(90)
    .setWrap(true)
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // Borrowed Signature
  sheet.getRange(8, borrowSigCol)
    .setValue(CONFIG.SIGNATURE_LABEL)
    .setBackground(CONFIG.COLORS.SIGNATURE_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setTextRotation(90)
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // Row 8: Returned Subjects (rotated 90° CCW, soft peach)
  sheet.getRange(8, returnStartCol, 1, numSubj)
    .setValues([subjList])
    .setBackground(CONFIG.COLORS.RETURN_SUB_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setTextRotation(90)
    .setWrap(true)
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // Returned Signature
  sheet.getRange(8, returnSigCol)
    .setValue(CONFIG.SIGNATURE_LABEL)
    .setBackground(CONFIG.COLORS.SIGNATURE_BG)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setTextRotation(90)
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  // ---- Student Rows (Row 9+) ----
  const lastStudentRow = getLastStudentRow_(sheet);
  const bodyEndRow = Math.max(lastStudentRow, CONFIG.FIRST_STUDENT_ROW + CONFIG.MIN_DISPLAY_ROWS - 1);
  if (bodyEndRow > sheet.getMaxRows()) {
    sheet.insertRowsAfter(sheet.getMaxRows(), bodyEndRow - sheet.getMaxRows());
  }

  const numRows = bodyEndRow - CONFIG.FIRST_STUDENT_ROW + 1;
  sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 1, numRows, totalCols)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 1, numRows, 1).setHorizontalAlignment('center');
  sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 2, numRows, 1).setHorizontalAlignment('left');
  sheet.getRange(CONFIG.FIRST_STUDENT_ROW, borrowStartCol, numRows, numSubj).setHorizontalAlignment('center').setNumberFormat('@');
  sheet.getRange(CONFIG.FIRST_STUDENT_ROW, returnStartCol, numRows, numSubj).setHorizontalAlignment('center').setNumberFormat('@');

  // Subtle alternating row colors on borrowed side (A:I) matching the printed image readability
  for (let r = CONFIG.FIRST_STUDENT_ROW; r <= bodyEndRow; r++) {
    sheet.setRowHeight(r, 26);
    const bg = ((r - CONFIG.FIRST_STUDENT_ROW) % 2 === 1) ? CONFIG.COLORS.ROW_ALT_BORROW : CONFIG.COLORS.ROW_WHITE;
    sheet.getRange(r, 1, 1, borrowEndCol).setBackground(bg);
  }
}

function updateTemplateHeaderLabels_(sheet, className, yearKhmer, totalColsOpt) {
  const totalCols = totalColsOpt || Math.max(sheet.getLastColumn(), 14);
  const classDisplay = formatClassHeaderText_(className);

  sheet.getRange(4, 1, 1, 4).breakApart().merge()
    .setValue(CONFIG.SCHOOL_NAME)
    .setFontFamily('Moul')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(5, 1, 1, 4).breakApart().merge()
    .setValue(CONFIG.PROGRAM_NAME)
    .setFontFamily('Moul')
    .setFontSize(9)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(6, 1, 1, 4).breakApart().merge()
    .setValue(classDisplay)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(9.5)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  const mottoWidth = totalCols <= 15 ? 5 : 6;
  const mottoStartCol = Math.max(totalCols - mottoWidth + 1, 10);
  const titleEndCol = mottoStartCol - 1;
  const titleWidth = Math.max(titleEndCol - 5 + 1, 4);

  sheet.getRange(5, 5, 1, titleWidth).breakApart().merge()
    .setValue(CONFIG.REPORT_TITLE)
    .setFontFamily('Moul')
    .setFontSize(11)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');

  sheet.getRange(6, 5, 1, titleWidth).breakApart().merge()
    .setValue('ឆ្នាំសិក្សា ' + yearKhmer)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
}

function getSheetSubjectLayout_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), 14);
  const subRow = sheet.getRange(CONFIG.HEADER_SUB_ROW, 1, 1, lastCol).getDisplayValues()[0];

  const sigCols = [];
  for (let c = CONFIG.FIRST_SUBJECT_COL; c <= lastCol; c++) {
    const label = normalizeKhmer_(subRow[c - 1]);
    if (label === normalizeKhmer_(CONFIG.SIGNATURE_LABEL)) {
      sigCols.push(c);
    }
  }

  if (sigCols.length < 2) {
    return { ok: false };
  }

  const borrowSigCol = sigCols[0];
  const returnSigCol = sigCols[1];
  const borrowSubjects = [];
  const borrowColByNorm = {};
  const returnColByNorm = {};

  for (let c = CONFIG.FIRST_SUBJECT_COL; c < borrowSigCol; c++) {
    const name = cleanText_(subRow[c - 1]);
    if (!name) continue;
    const norm = normalizeKhmer_(name);
    borrowSubjects.push({ name: name, normName: norm, col: c });
    borrowColByNorm[norm] = c;
  }

  for (let c = borrowSigCol + 1; c < returnSigCol; c++) {
    const name = cleanText_(subRow[c - 1]);
    if (!name) continue;
    const norm = normalizeKhmer_(name);
    returnColByNorm[norm] = c;
  }

  return {
    ok: true,
    borrowSigCol: borrowSigCol,
    returnSigCol: returnSigCol,
    borrowSubjects: borrowSubjects,
    borrowColByNorm: borrowColByNorm,
    returnColByNorm: returnColByNorm
  };
}

function ensureSubjectColumns_(sheet, subjectName) {
  const layout = getSheetSubjectLayout_(sheet);
  if (!layout.ok) return;

  const norm = normalizeKhmer_(subjectName);
  const hasBorrow = Boolean(layout.borrowColByNorm[norm]);
  const hasReturn = Boolean(layout.returnColByNorm[norm]);
  if (hasBorrow && hasReturn) return;

  const lastStudentRow = Math.max(getLastStudentRow_(sheet), CONFIG.FIRST_STUDENT_ROW + CONFIG.MIN_DISPLAY_ROWS - 1);
  const numRows = lastStudentRow - CONFIG.FIRST_STUDENT_ROW + 1;

  // Insert in Return section FIRST so Borrow column indexes don't shift
  if (!hasReturn) {
    const retSig = layout.returnSigCol;
    sheet.insertColumnBefore(retSig);
    sheet.setColumnWidth(retSig, 56);
    sheet.getRange(CONFIG.HEADER_SUB_ROW, retSig)
      .setValue(subjectName)
      .setBackground(CONFIG.COLORS.RETURN_SUB_BG)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(9.5)
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setTextRotation(90)
      .setWrap(true)
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

    sheet.getRange(CONFIG.FIRST_STUDENT_ROW, retSig, numRows, 1)
      .setNumberFormat('@')
      .setBackground(CONFIG.COLORS.ROW_WHITE)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  }

  if (!hasBorrow) {
    const borSig = layout.borrowSigCol;
    sheet.insertColumnBefore(borSig);
    sheet.setColumnWidth(borSig, 56);
    sheet.getRange(CONFIG.HEADER_SUB_ROW, borSig)
      .setValue(subjectName)
      .setBackground(CONFIG.COLORS.BORROW_SUB_BG)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(9.5)
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setTextRotation(90)
      .setWrap(true)
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

    sheet.getRange(CONFIG.FIRST_STUDENT_ROW, borSig, numRows, 1)
      .setNumberFormat('@')
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10)
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

    for (let r = CONFIG.FIRST_STUDENT_ROW; r <= lastStudentRow; r++) {
      const bg = ((r - CONFIG.FIRST_STUDENT_ROW) % 2 === 1) ? CONFIG.COLORS.ROW_ALT_BORROW : CONFIG.COLORS.ROW_WHITE;
      sheet.getRange(r, borSig).setBackground(bg);
    }
  }

  // Re-merge Group Banners cleanly on Row 7
  const updated = getSheetSubjectLayout_(sheet);
  if (updated.ok) {
    const borrowWidth = updated.borrowSigCol - CONFIG.FIRST_SUBJECT_COL + 1;
    const returnStart = updated.borrowSigCol + 1;
    const returnWidth = updated.returnSigCol - returnStart + 1;

    sheet.getRange(CONFIG.HEADER_GROUP_ROW, CONFIG.FIRST_SUBJECT_COL, 1, borrowWidth).breakApart().merge()
      .setValue(CONFIG.BORROW_GROUP_TITLE)
      .setBackground(CONFIG.COLORS.GROUP_HEADER_BG)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10.5)
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

    sheet.getRange(CONFIG.HEADER_GROUP_ROW, returnStart, 1, returnWidth).breakApart().merge()
      .setValue(CONFIG.RETURN_GROUP_TITLE)
      .setBackground(CONFIG.COLORS.GROUP_HEADER_BG)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10.5)
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  }
}

// ===================== Student Helpers =====================

function readStudentsFromSheet_(sheet) {
  const lastRow = getLastStudentRow_(sheet);
  if (lastRow < CONFIG.FIRST_STUDENT_ROW) return [];

  const numRows = lastRow - CONFIG.FIRST_STUDENT_ROW + 1;
  const rows = sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 1, numRows, 2).getDisplayValues();
  const students = [];

  rows.forEach(function (r, idx) {
    const name = cleanText_(r[1]);
    if (!name) return;
    students.push({
      row: CONFIG.FIRST_STUDENT_ROW + idx,
      no: cleanText_(r[0]),
      name: name
    });
  });
  return students;
}

function getLastStudentRow_(sheet) {
  const maxRow = sheet.getLastRow();
  if (maxRow < CONFIG.FIRST_STUDENT_ROW) return CONFIG.FIRST_STUDENT_ROW - 1;

  const names = sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 2, maxRow - CONFIG.FIRST_STUDENT_ROW + 1, 1).getDisplayValues();
  for (let i = names.length - 1; i >= 0; i--) {
    if (cleanText_(names[i][0]) !== '') {
      return CONFIG.FIRST_STUDENT_ROW + i;
    }
  }
  return CONFIG.FIRST_STUDENT_ROW - 1;
}

function findStudentRow_(sheet, studentName) {
  const target = normalizeKhmer_(studentName);
  const lastRow = getLastStudentRow_(sheet);
  if (lastRow < CONFIG.FIRST_STUDENT_ROW) return -1;

  const names = sheet.getRange(CONFIG.FIRST_STUDENT_ROW, 2, lastRow - CONFIG.FIRST_STUDENT_ROW + 1, 1).getDisplayValues();
  for (let i = 0; i < names.length; i++) {
    if (normalizeKhmer_(names[i][0]) === target) {
      return CONFIG.FIRST_STUDENT_ROW + i;
    }
  }
  return -1;
}

function appendNewStudent_(sheet, studentName) {
  const lastStudentRow = getLastStudentRow_(sheet);
  const newRow = Math.max(lastStudentRow + 1, CONFIG.FIRST_STUDENT_ROW);
  const nextNumber = newRow - CONFIG.FIRST_STUDENT_ROW + 1;
  const layout = getSheetSubjectLayout_(sheet);
  const lastCol = layout.ok ? layout.returnSigCol : Math.max(sheet.getLastColumn(), 14);
  const borrowEnd = layout.ok ? layout.borrowSigCol - 1 : 7;

  if (newRow > sheet.getMaxRows()) {
    sheet.insertRowAfter(sheet.getMaxRows());
  }

  sheet.getRange(newRow, 1, 1, lastCol)
    .setFontFamily('Kantumruy Pro')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);

  const bg = ((newRow - CONFIG.FIRST_STUDENT_ROW) % 2 === 1) ? CONFIG.COLORS.ROW_ALT_BORROW : CONFIG.COLORS.ROW_WHITE;
  sheet.getRange(newRow, 1, 1, borrowEnd).setBackground(bg);

  if (sheet.getRowHeight(newRow) < 26) sheet.setRowHeight(newRow, 26);

  sheet.getRange(newRow, 1).setValue(toKhmerDigits_(nextNumber)).setHorizontalAlignment('center');
  sheet.getRange(newRow, 2).setValue(studentName).setHorizontalAlignment('left');

  return newRow;
}

// ===================== Support Sheets (Books, AcademicYears, Logs) =====================

function getOrCreateBooksSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.BOOKS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.BOOKS_SHEET_NAME);
    sheet.getRange(1, 1, 1, 2).setValues([['ថ្នាក់ 7–9', 'ថ្នាក់ 10–12']])
      .setFontFamily('Kantumruy Pro')
      .setFontWeight('bold')
      .setBackground('#b4dce6')
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
    sheet.setColumnWidth(1, 200);
    sheet.setColumnWidth(2, 200);
    sheet.setFrozenRows(1);

    const s79 = CONFIG.SUBJECTS_GRADE_7_9;
    const s1012 = CONFIG.SUBJECTS_GRADE_10_12;
    const maxLen = Math.max(s79.length, s1012.length);
    const rows = [];
    for (let i = 0; i < maxLen; i++) {
      rows.push([s79[i] || '', s1012[i] || '']);
    }
    sheet.getRange(2, 1, rows.length, 2).setValues(rows)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10.5)
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  }
  return sheet;
}

function readSubjectsByGrade_(booksSheet) {
  const lastRow = booksSheet.getLastRow();
  const headerA = lastRow >= 1 ? cleanText_(booksSheet.getRange(1, 1).getDisplayValue()) : '';
  const hasTwoCols = booksSheet.getLastColumn() >= 2 && headerA.indexOf('7') !== -1;

  if (!hasTwoCols || lastRow < 2) {
    return {
      '7-9': CONFIG.SUBJECTS_GRADE_7_9.slice(),
      '10-12': CONFIG.SUBJECTS_GRADE_10_12.slice()
    };
  }

  const vals = booksSheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();
  const g79 = [];
  const g1012 = [];
  vals.forEach(function (r) {
    const a = cleanText_(r[0]);
    const b = cleanText_(r[1]);
    if (a) g79.push(a);
    if (b) g1012.push(b);
  });

  return {
    '7-9': g79.length > 0 ? getUniqueSubjectsList_(g79) : CONFIG.SUBJECTS_GRADE_7_9.slice(),
    '10-12': g1012.length > 0 ? getUniqueSubjectsList_(g1012) : CONFIG.SUBJECTS_GRADE_10_12.slice()
  };
}

function getUniqueSubjectsList_(arr) {
  const seen = {};
  const out = [];
  arr.forEach(function (item) {
    const t = cleanText_(item);
    if (!t) return;
    const key = normalizeKhmer_(t);
    if (seen[key]) return;
    seen[key] = true;
    out.push(t);
  });
  return out;
}

function getGradeGroup_(className) {
  const ascii = toAsciiDigits_(cleanText_(className));
  const m = ascii.match(/^(\d{1,2})/);
  if (!m) return '';
  const grade = Number(m[1]);
  if (grade >= 7 && grade <= 9) return '7-9';
  if (grade >= 10 && grade <= 12) return '10-12';
  return '';
}

function getSubjectsForClass_(ss, className) {
  const byGrade = readSubjectsByGrade_(getOrCreateBooksSheet_(ss));
  const group = getGradeGroup_(className);
  if (group === '7-9') return byGrade['7-9'];
  if (group === '10-12') return byGrade['10-12'];
  return byGrade['10-12'];
}

function getOrCreateYearsSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.YEARS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.YEARS_SHEET_NAME);
    sheet.getRange(1, 1).setValue('ឆ្នាំសិក្សា')
      .setFontFamily('Kantumruy Pro')
      .setFontWeight('bold')
      .setBackground('#b4dce6')
      .setHorizontalAlignment('center');
    sheet.setColumnWidth(1, 180);
    sheet.setFrozenRows(1);

    const rows = CONFIG.DEFAULT_YEARS.map(function (y) { return [y]; });
    sheet.getRange(2, 1, rows.length, 1).setValues(rows)
      .setFontFamily('Kantumruy Pro')
      .setFontSize(10.5)
      .setHorizontalAlignment('center');
  }
  return sheet;
}

function getOrCreateLogsSheet_(ss) {
  let sheet = ss.getSheetByName(CONFIG.LOGS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.LOGS_SHEET_NAME);
    sheet.getRange(1, 1, 1, 8).setValues([[
      'កាលបរិច្ឆេទ',
      'សកម្មភាព',
      'ឆ្នាំសិក្សា',
      'ថ្នាក់',
      'ឈ្មោះសិស្ស',
      'ឈ្មោះសៀវភៅ',
      'កូដសៀវភៅ',
      'Tab ថ្នាក់'
    ]])
      .setFontFamily('Kantumruy Pro')
      .setFontWeight('bold')
      .setBackground('#f3e0e2')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 110);
    sheet.setColumnWidth(3, 120);
    sheet.setColumnWidth(4, 80);
    sheet.setColumnWidth(5, 180);
    sheet.setColumnWidth(6, 130);
    sheet.setColumnWidth(7, 100);
    sheet.setColumnWidth(8, 135);
  }
  return sheet;
}

function readSimpleList_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const vals = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  const seen = {};
  const list = [];
  vals.forEach(function (r) {
    const text = cleanText_(r[0]);
    if (!text) return;
    const key = normalizeKhmer_(text);
    if (seen[key]) return;
    seen[key] = true;
    list.push(text);
  });
  return list;
}

function ensureSimpleListItem_(sheet, value, comparator) {
  const existing = readSimpleList_(sheet);
  const exists = existing.some(function (item) { return comparator(item, value); });
  if (exists) return false;
  const newRow = Math.max(sheet.getLastRow() + 1, 2);
  sheet.getRange(newRow, 1).setValue(value);
  return true;
}

// ===================== Sheet Finding & Naming Helpers =====================

function getClassSheets_(ss) {
  return ss.getSheets().filter(function (sheet) {
    return !isExcludedSheet_(sheet.getName());
  });
}

function isExcludedSheet_(name) {
  const norm = String(name || '').trim().toLowerCase();
  return CONFIG.EXCLUDED_SHEETS.some(function (ex) {
    return ex.toLowerCase() === norm;
  });
}

function findClassYearSheet_(ss, className, academicYear) {
  const targetClassKey = normalizeClassKey_(className);
  const targetYearAscii = normalizeYearAscii_(academicYear);
  const sheets = getClassSheets_(ss);

  for (let i = 0; i < sheets.length; i++) {
    const sh = sheets[i];
    const parsed = parseTabName_(sh.getName());
    const shClassKey = normalizeClassKey_(parsed.className);
    if (shClassKey !== targetClassKey) continue;

    if (parsed.academicYear) {
      if (normalizeYearAscii_(parsed.academicYear) === targetYearAscii) {
        return sh;
      }
    } else {
      const headerYear = readYearFromHeader_(sh);
      if (!headerYear || normalizeYearAscii_(headerYear) === targetYearAscii) {
        return sh;
      }
    }
  }
  return null;
}

function parseTabName_(tabName) {
  const raw = cleanText_(tabName);
  const match = raw.match(/^(.+?)_(\d{4}-\d{4})$/) || raw.match(/^(.+?)_([០-៩]{4}-[០-៩]{4})$/);
  if (match) {
    return {
      className: cleanText_(match[1]),
      academicYear: toKhmerDigits_(normalizeYearAscii_(match[2]))
    };
  }
  return {
    className: raw,
    academicYear: ''
  };
}

function readYearFromHeader_(sheet) {
  try {
    const row6 = sheet.getRange(6, 1, 1, Math.min(sheet.getLastColumn() || 12, 18)).getDisplayValues()[0].join(' ');
    const m = row6.match(/([0-9០-៩]{4}\s*[-–—]\s*[0-9០-៩]{4})/);
    return m ? toKhmerDigits_(normalizeYearAscii_(m[1])) : '';
  } catch (err) {
    return '';
  }
}

function formatClassHeaderText_(className) {
  const ascii = toAsciiDigits_(cleanText_(className)).toUpperCase();
  const m = ascii.match(/^(\d{1,2})\s*([A-Zក-អ])$/);
  if (m) {
    const gradeKh = toKhmerDigits_(m[1]);
    const sectionKh = toKhmerSection_(m[2]);
    return 'ថ្នាក់ទី' + gradeKh + ' (' + sectionKh + ')';
  }
  return 'ថ្នាក់ទី ' + className;
}

function toKhmerSection_(ch) {
  const map = { A: 'ក', B: 'ខ', C: 'គ', D: 'ឃ', E: 'ង', F: 'ច', G: 'ឆ', H: 'ជ' };
  return map[ch] || ch;
}

function toKhmerClassName_(name) {
  return cleanText_(name)
    .toUpperCase()
    .replace(/A/g, 'ក')
    .replace(/B/g, 'ខ')
    .replace(/C/g, 'គ')
    .replace(/D/g, 'ឃ')
    .replace(/E/g, 'ង')
    .replace(/F/g, 'ច');
}

function normalizeClassKey_(name) {
  return toAsciiDigits_(cleanText_(name))
    .toUpperCase()
    .replace(/ក/g, 'A')
    .replace(/ខ/g, 'B')
    .replace(/គ/g, 'C')
    .replace(/ឃ/g, 'D')
    .replace(/ង/g, 'E')
    .replace(/ច/g, 'F')
    .replace(/\s+/g, '');
}

function makeSheetKey_(className, academicYear) {
  const c = normalizeClassKey_(className);
  const y = normalizeYearAscii_(academicYear);
  return (c && y) ? (c + '__' + y) : '';
}

function sanitizeSheetName_(val) {
  return cleanText_(val)
    .replace(/[\\\/\?\*\[\]\:]/g, '')
    .slice(0, 99)
    .trim();
}

function sheetHasOverGridImages_(sheet) {
  try {
    return sheet.getImages().length > 0;
  } catch (err) {
    return false;
  }
}

// ===================== Utility Functions =====================

function cleanText_(val) {
  return String(val == null ? '' : val)
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKhmer_(val) {
  return cleanText_(val).toLowerCase();
}

function toAsciiDigits_(str) {
  let out = String(str || '');
  for (let i = 0; i < 10; i++) {
    out = out.split(CONFIG.KHMER_DIGITS[i]).join(String(i));
  }
  return out;
}

function toKhmerDigits_(str) {
  return String(str || '').replace(/\d/g, function (d) {
    return CONFIG.KHMER_DIGITS[Number(d)];
  });
}

function normalizeYearAscii_(str) {
  return toAsciiDigits_(cleanText_(str)).replace(/[–—\s]+/g, '-').replace(/-+/g, '-');
}

function getCurrentAcademicYearKhmer_() {
  const now = new Date();
  const year = Number(Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy'));
  const month = Number(Utilities.formatDate(now, CONFIG.TIMEZONE, 'M'));
  const startYear = month >= 9 ? year : year - 1;
  return toKhmerDigits_(startYear + '-' + (startYear + 1));
}

function formatDateTimeNow_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
}
