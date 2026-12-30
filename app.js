(function () {
  'use strict';

  const SUBJECTS_GRADE_7_9 = [
    'ភាសាខ្មែរ',
    'សិក្សាសង្គម',
    'គណិតវិទ្យា',
    'វិទ្យាសាស្ត្រ',
    'អង់គ្លេស'
  ];

  const SUBJECTS_GRADE_10_12 = [
    'ភាសាខ្មែរ',
    'គណិតវិទ្យា',
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'ផែនដីវិទ្យា',
    'សិក្សាសង្គម',
    'អង់គ្លេស'
  ];

  const ALL_DEFAULT_SUBJECTS = Array.from(new Set(SUBJECTS_GRADE_7_9.concat(SUBJECTS_GRADE_10_12)));

  const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

  const ICONS = {
    spinner: '<svg class="icon-sm spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>',
    save: '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    checkCircle: '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    search: '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    close: '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
  };

  const API_URL = String((window.APP_CONFIG && window.APP_CONFIG.APPS_SCRIPT_URL) || '').trim();
  const CACHE_KEY = 'aranh_main_books_cache_v4';

  const state = {
    mode: 'borrow',
    academicYears: getDefaultAcademicYears(),
    defaultYear: getCurrentAcademicYearKhmer(),
    classes: [],              // [{ name }] (Khmer only, e.g. 7ក, 10ឃ)
    studentsBySheetKey: {},   // key: `${normClass}__${normYear}` -> [{ no, name }]
    sheetKeys: [],            // existing tab keys already created in Google Sheet
    subjectsByGrade: {
      '7-9': SUBJECTS_GRADE_7_9.slice(),
      '10-12': SUBJECTS_GRADE_10_12.slice()
    },
    books: ALL_DEFAULT_SUBJECTS.slice(),
    selectedBorrowItems: [],  // [{ bookName, bookCode }]
    borrowedItems: [],        // active borrowed books fetched from Sheet
    selectedReturnMap: {},    // map of normBookName -> item
    isSubmitting: false
  };

  const el = {
    confettiLayer: document.getElementById('confettiLayer'),
    setupBanner: document.getElementById('setupBanner'),
    alertBanner: document.getElementById('alertBanner'),
    formCard: document.getElementById('formCard'),
    modeTabs: document.querySelector('.mode-tabs'),
    tabBorrow: document.getElementById('tabBorrow'),
    tabReturn: document.getElementById('tabReturn'),
    borrowForm: document.getElementById('borrowForm'),
    returnForm: document.getElementById('returnForm'),
    // Borrow fields
    borrowYear: document.getElementById('borrowYear'),
    toggleBorrowYear: document.getElementById('toggleBorrowYear'),
    borrowYearDropdown: document.getElementById('borrowYearDropdown'),
    borrowClass: document.getElementById('borrowClass'),
    toggleBorrowClass: document.getElementById('toggleBorrowClass'),
    borrowClassDropdown: document.getElementById('borrowClassDropdown'),
    borrowClassHint: document.getElementById('borrowClassHint'),
    borrowName: document.getElementById('borrowName'),
    toggleBorrowName: document.getElementById('toggleBorrowName'),
    borrowNameDropdown: document.getElementById('borrowNameDropdown'),
    borrowNameHint: document.getElementById('borrowNameHint'),
    borrowBook: document.getElementById('borrowBook'),
    toggleBookDropdown: document.getElementById('toggleBookDropdown'),
    bookDropdown: document.getElementById('bookDropdown'),
    borrowCode: document.getElementById('borrowCode'),
    addBookBtn: document.getElementById('addBookBtn'),
    borrowBookCountBadge: document.getElementById('borrowBookCountBadge'),
    selectedBooksWrap: document.getElementById('selectedBooksWrap'),
    selectedBooksList: document.getElementById('selectedBooksList'),
    borrowSubmitBtn: document.getElementById('borrowSubmitBtn'),
    // Return fields
    returnYear: document.getElementById('returnYear'),
    toggleReturnYear: document.getElementById('toggleReturnYear'),
    returnYearDropdown: document.getElementById('returnYearDropdown'),
    returnClass: document.getElementById('returnClass'),
    toggleReturnClass: document.getElementById('toggleReturnClass'),
    returnClassDropdown: document.getElementById('returnClassDropdown'),
    returnName: document.getElementById('returnName'),
    toggleReturnName: document.getElementById('toggleReturnName'),
    returnNameDropdown: document.getElementById('returnNameDropdown'),
    returnNameHint: document.getElementById('returnNameHint'),
    checkBorrowedBtn: document.getElementById('checkBorrowedBtn'),
    borrowedListWrap: document.getElementById('borrowedListWrap'),
    toggleSelectAllBtn: document.getElementById('toggleSelectAllBtn'),
    borrowedList: document.getElementById('borrowedList'),
    returnBook: document.getElementById('returnBook'),
    toggleReturnBook: document.getElementById('toggleReturnBook'),
    returnBookDropdown: document.getElementById('returnBookDropdown'),
    returnCode: document.getElementById('returnCode'),
    returnSubmitBtn: document.getElementById('returnSubmitBtn'),
    // Receipt & Modal
    receiptCard: document.getElementById('receiptCard'),
    receiptIcon: document.getElementById('receiptIcon'),
    receiptTitle: document.getElementById('receiptTitle'),
    receiptSubtitle: document.getElementById('receiptSubtitle'),
    receiptDetails: document.getElementById('receiptDetails'),
    receiptTags: document.getElementById('receiptTags'),
    newEntryBtn: document.getElementById('newEntryBtn'),
    refreshDataBtn: document.getElementById('refreshDataBtn'),
    refreshIcon: document.getElementById('refreshIcon'),
    popupOverlay: document.getElementById('popupOverlay'),
    popupIconWrap: document.getElementById('popupIconWrap'),
    popupTitle: document.getElementById('popupTitle'),
    popupMessage: document.getElementById('popupMessage'),
    popupOkBtn: document.getElementById('popupOkBtn')
  };

  let popupCloseTimer = null;
  let borrowedLookupTimer = null;

  // ===================== Initialization =====================

  function init() {
    restoreCache();

    el.borrowYear.value = state.defaultYear;
    el.returnYear.value = state.defaultYear;

    applyUrlParams();
    bindEvents();
    updateBorrowClassHint();
    updateBorrowNameHint();
    updateBorrowSubmitLabel();
    updateReturnSubmitLabel();

    if (!API_URL) {
      if (el.setupBanner) el.setupBanner.classList.remove('hidden');
      return;
    }

    loadInitialData(false);
  }

  function restoreCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      const cached = JSON.parse(raw);
      if (!cached || typeof cached !== 'object') return;
      if (Array.isArray(cached.academicYears) && cached.academicYears.length > 0) {
        state.academicYears = cached.academicYears;
      }
      if (cached.defaultYear) state.defaultYear = cached.defaultYear;
      if (Array.isArray(cached.classes)) state.classes = cached.classes;
      if (cached.studentsBySheetKey && typeof cached.studentsBySheetKey === 'object') {
        state.studentsBySheetKey = cached.studentsBySheetKey;
      }
      if (Array.isArray(cached.sheetKeys)) state.sheetKeys = cached.sheetKeys;
      if (cached.subjectsByGrade && typeof cached.subjectsByGrade === 'object') {
        if (Array.isArray(cached.subjectsByGrade['7-9']) && cached.subjectsByGrade['7-9'].length > 0) {
          state.subjectsByGrade['7-9'] = cached.subjectsByGrade['7-9'];
        }
        if (Array.isArray(cached.subjectsByGrade['10-12']) && cached.subjectsByGrade['10-12'].length > 0) {
          state.subjectsByGrade['10-12'] = cached.subjectsByGrade['10-12'];
        }
      }
      if (Array.isArray(cached.books) && cached.books.length > 0) state.books = cached.books;
    } catch (ignore) {}
  }

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        academicYears: state.academicYears,
        defaultYear: state.defaultYear,
        classes: state.classes,
        studentsBySheetKey: state.studentsBySheetKey,
        sheetKeys: state.sheetKeys,
        subjectsByGrade: state.subjectsByGrade,
        books: state.books,
        savedAt: Date.now()
      }));
    } catch (ignore) {}
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const qrYear = cleanText(params.get('year'));
    if (qrYear) {
      const formatted = formatAcademicYearKhmer(qrYear);
      el.borrowYear.value = formatted;
      el.returnYear.value = formatted;
    }

    const qrClass = cleanText(params.get('class'));
    if (qrClass) {
      el.borrowClass.value = qrClass;
      el.returnClass.value = qrClass;
    }

    const qrMode = cleanText(params.get('mode')).toLowerCase();
    if (qrMode === 'return') {
      setMode('return');
    }
  }

  function bindEvents() {
    el.tabBorrow.addEventListener('click', () => setMode('borrow'));
    el.tabReturn.addEventListener('click', () => setMode('return'));

    // Academic Year comboboxes (kept in sync)
    bindCombobox({
      input: el.borrowYear,
      toggleBtn: el.toggleBorrowYear,
      dropdown: el.borrowYearDropdown,
      getItems: () => state.academicYears.map((y) => ({ value: y, label: y })),
      newBadgeText: '+ ឆ្នាំសិក្សាថ្មី',
      newBadgeClass: 'combobox-new-badge combobox-new-badge-blue',
      emptyText: 'វាយឆ្នាំសិក្សាថ្មី (ឧ. ២០២៧-២០២៨)',
      onSelect: (val) => {
        el.borrowYear.value = val;
        el.returnYear.value = val;
        updateBorrowClassHint();
        updateBorrowNameHint();
      },
      onInput: () => {
        el.returnYear.value = el.borrowYear.value;
        updateBorrowClassHint();
        updateBorrowNameHint();
      }
    });

    bindCombobox({
      input: el.returnYear,
      toggleBtn: el.toggleReturnYear,
      dropdown: el.returnYearDropdown,
      getItems: () => state.academicYears.map((y) => ({ value: y, label: y })),
      newBadgeText: '',
      newBadgeClass: '',
      emptyText: 'រកមិនឃើញឆ្នាំសិក្សានេះទេ',
      onSelect: (val) => {
        el.returnYear.value = val;
        el.borrowYear.value = val;
        scheduleBorrowedLookup();
      },
      onInput: () => {
        el.borrowYear.value = el.returnYear.value;
        scheduleBorrowedLookup();
      }
    });

    // Class comboboxes (kept in sync)
    bindCombobox({
      input: el.borrowClass,
      toggleBtn: el.toggleBorrowClass,
      dropdown: el.borrowClassDropdown,
      getItems: () => getClassDropdownItems(),
      newBadgeText: '+ បង្កើតថ្នាក់ថ្មី',
      newBadgeClass: 'combobox-new-badge combobox-new-badge-blue',
      emptyText: 'មិនទាន់មានថ្នាក់ទេ — វាយឈ្មោះថ្នាក់ថ្មី (ឧ. 10ឃ)',
      onSelect: (val) => {
        el.borrowClass.value = val;
        el.returnClass.value = val;
        syncBooksForSelectedClass();
        updateBorrowClassHint();
        updateBorrowNameHint();
      },
      onInput: () => {
        el.returnClass.value = el.borrowClass.value;
        syncBooksForSelectedClass();
        updateBorrowClassHint();
        updateBorrowNameHint();
      }
    });

    bindCombobox({
      input: el.returnClass,
      toggleBtn: el.toggleReturnClass,
      dropdown: el.returnClassDropdown,
      getItems: () => getClassDropdownItems(),
      newBadgeText: '',
      newBadgeClass: '',
      emptyText: 'រកមិនឃើញថ្នាក់នេះទេ',
      onSelect: (val) => {
        el.returnClass.value = val;
        el.borrowClass.value = val;
        syncBooksForSelectedClass();
        scheduleBorrowedLookup();
      },
      onInput: () => {
        el.borrowClass.value = el.returnClass.value;
        syncBooksForSelectedClass();
        scheduleBorrowedLookup();
      }
    });

    // Borrow Student Name combobox
    bindCombobox({
      input: el.borrowName,
      toggleBtn: el.toggleBorrowName,
      dropdown: el.borrowNameDropdown,
      getItems: () => getStudentsForCurrentSelection(el.borrowClass.value, el.borrowYear.value).map((s) => ({
        value: s.name,
        label: s.name,
        badge: s.no ? 'ល.រ ' + s.no : ''
      })),
      newBadgeText: '+ សិស្សថ្មី',
      newBadgeClass: 'combobox-new-badge combobox-new-badge-blue',
      emptyText: 'មិនទាន់មានឈ្មោះសិស្ស — វាយឈ្មោះថ្មីដើម្បីបន្ថែមជួរថ្មី។',
      onSelect: (val) => {
        el.borrowName.value = val;
        updateBorrowNameHint();
      },
      onInput: () => {
        updateBorrowNameHint();
      }
    });

    // Return Student Name combobox
    bindCombobox({
      input: el.returnName,
      toggleBtn: el.toggleReturnName,
      dropdown: el.returnNameDropdown,
      getItems: () => getStudentsForCurrentSelection(el.returnClass.value, el.returnYear.value).map((s) => ({
        value: s.name,
        label: s.name,
        badge: s.no ? 'ល.រ ' + s.no : ''
      })),
      newBadgeText: '',
      newBadgeClass: '',
      emptyText: 'មិនទាន់មានឈ្មោះសិស្សក្នុងថ្នាក់នេះទេ។',
      onSelect: (val) => {
        el.returnName.value = val;
        state.selectedReturnMap = {};
        updateReturnSubmitLabel();
        lookupBorrowedBooks(false);
      },
      onInput: () => {
        state.selectedReturnMap = {};
        updateReturnSubmitLabel();
        scheduleBorrowedLookup();
      }
    });

    // Borrow Book Name combobox (strictly filtered by grade: 7-9 vs 10-12!)
    bindCombobox({
      input: el.borrowBook,
      toggleBtn: el.toggleBookDropdown,
      dropdown: el.bookDropdown,
      getItems: () => getSubjectsForClass(el.borrowClass.value).map((b) => ({ value: b, label: b })),
      newBadgeText: '',
      newBadgeClass: '',
      emptyText: 'សូមជ្រើសរើសថ្នាក់ជាមុនសិន (7–9 ឬ 10–12) — ឬមុខវិជ្ជានេះមិនមានសម្រាប់ថ្នាក់នេះទេ។',
      onSelect: (val) => {
        el.borrowBook.value = val;
        updateBorrowSubmitLabel();
        setTimeout(() => el.borrowCode.focus(), 40);
      },
      onInput: () => {
        updateBorrowSubmitLabel();
      }
    });

    // Return Manual Book Name combobox (auto-fills borrowed code if found!)
    if (el.returnBook && el.toggleReturnBook && el.returnBookDropdown) {
      bindCombobox({
        input: el.returnBook,
        toggleBtn: el.toggleReturnBook,
        dropdown: el.returnBookDropdown,
        getItems: () => {
          if (state.borrowedItems.length > 0) {
            return state.borrowedItems.map((it) => ({
              value: it.bookName,
              label: it.bookName,
              badge: 'កូដ ' + it.bookCode
            }));
          }
          return getSubjectsForClass(el.returnClass.value).map((b) => ({ value: b, label: b }));
        },
        newBadgeText: '',
        newBadgeClass: '',
        emptyText: 'សូមជ្រើសរើសថ្នាក់ជាមុនសិន — ឬរកមិនឃើញមុខវិជ្ជានេះសម្រាប់ថ្នាក់នេះទេ។',
        onSelect: (val) => {
          el.returnBook.value = val;
          const found = state.borrowedItems.find((it) => normalizeKhmer(it.bookName) === normalizeKhmer(val));
          if (found && found.bookCode && el.returnCode) {
            el.returnCode.value = found.bookCode;
          }
          updateReturnSubmitLabel();
        },
        onInput: () => {
          updateReturnSubmitLabel();
        }
      });
    }

    el.borrowCode.addEventListener('input', updateBorrowSubmitLabel);
    el.borrowCode.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCurrentBookToQueue();
      }
    });

    if (el.returnCode) el.returnCode.addEventListener('input', updateReturnSubmitLabel);

    el.addBookBtn.addEventListener('click', () => {
      addCurrentBookToQueue();
    });

    el.checkBorrowedBtn.addEventListener('click', () => lookupBorrowedBooks(true));
    el.toggleSelectAllBtn.addEventListener('click', toggleSelectAllReturn);

    el.borrowForm.addEventListener('submit', onBorrowSubmit);
    el.returnForm.addEventListener('submit', onReturnSubmit);

    el.newEntryBtn.addEventListener('click', resetAfterReceipt);

    if (el.popupOkBtn) el.popupOkBtn.addEventListener('click', hideAlert);
    if (el.popupOverlay) {
      el.popupOverlay.addEventListener('click', (e) => {
        if (e.target === el.popupOverlay) hideAlert();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.popupOverlay && !el.popupOverlay.classList.contains('hidden')) {
        hideAlert();
      }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.combobox-field')) {
        closeAllDropdowns();
      }
    });

    if (el.refreshDataBtn) {
      el.refreshDataBtn.addEventListener('click', () => {
        if (!API_URL) {
          showAlert('error', 'សូមកំណត់ APPS_SCRIPT_URL នៅក្នុងឯកសារ Main Books/config.js ជាមុនសិន។');
          return;
        }
        loadInitialData(true);
      });
    }
  }

  // ===================== Multi-Book Borrow Queue =====================

  function addCurrentBookToQueue() {
    const bookName = cleanText(el.borrowBook.value);
    const bookCode = cleanText(el.borrowCode.value);

    if (!bookName) {
      showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះសៀវភៅជាមុនសិន។');
      el.borrowBook.focus();
      return;
    }
    const allowedSubjects = getSubjectsForClass(el.borrowClass.value);
    const gradeGroup = getGradeGroup(el.borrowClass.value);
    if (gradeGroup && !allowedSubjects.some((s) => normalizeKhmer(s) === normalizeKhmer(bookName))) {
      showAlert(
        'error',
        'មុខវិជ្ជា "' + bookName + '" មិនមានសម្រាប់ថ្នាក់ ' + cleanText(el.borrowClass.value) +
        ' ទេ។ សូមជ្រើសរើសពីបញ្ជីមុខវិជ្ជាថ្នាក់ទី ' + (gradeGroup === '7-9' ? '7–9' : '10–12') + '។'
      );
      el.borrowBook.focus();
      return;
    }
    if (!bookCode) {
      showAlert('error', 'សូមបញ្ចូលកូដសៀវភៅសម្រាប់ "' + bookName + '" (ឧ. 9778)។');
      el.borrowCode.focus();
      return;
    }

    const normBook = normalizeKhmer(bookName);
    const duplicate = state.selectedBorrowItems.some((it) => normalizeKhmer(it.bookName) === normBook);
    if (duplicate) {
      showAlert('error', 'សៀវភៅ "' + bookName + '" មាននៅក្នុងបញ្ជីរួចហើយ។ សូមលុបចេញសិនបើចង់កែកូដ។');
      return;
    }

    hideAlert();
    state.selectedBorrowItems.push({ bookName, bookCode });
    el.borrowBook.value = '';
    el.borrowCode.value = '';
    closeAllDropdowns();
    renderSelectedBorrowItems();
    el.borrowBook.focus();
  }

  function removeBorrowItem(index) {
    state.selectedBorrowItems.splice(index, 1);
    renderSelectedBorrowItems();
  }

  function renderSelectedBorrowItems() {
    el.selectedBooksList.innerHTML = '';
    const count = state.selectedBorrowItems.length;

    el.selectedBooksWrap.classList.toggle('hidden', count === 0);
    el.borrowBookCountBadge.classList.toggle('hidden', count === 0);
    el.borrowBookCountBadge.textContent = count + ' ក្បាល';

    state.selectedBorrowItems.forEach((item, idx) => {
      const allowedForClass = getSubjectsForClass(el.borrowClass.value);
      const isNew = !allowedForClass.some((b) => normalizeKhmer(b) === normalizeKhmer(item.bookName));
      const li = document.createElement('li');
      li.className = 'book-chip';
      li.innerHTML =
        '<span class="book-chip-num">' + (idx + 1) + '</span>' +
        '<span class="book-chip-title">' + escapeHtml(item.bookName) + '</span>' +
        (isNew ? '<span class="book-chip-new">ថ្មី</span>' : '') +
        '<span class="book-chip-code">' + escapeHtml(item.bookCode) + '</span>' +
        '<button type="button" class="book-chip-remove" aria-label="ដកសៀវភៅចេញ">' + ICONS.close + '</button>';

      li.querySelector('.book-chip-remove').addEventListener('click', () => {
        removeBorrowItem(idx);
      });
      el.selectedBooksList.appendChild(li);
    });

    updateBorrowSubmitLabel();
  }

  function collectBorrowItemsForSubmit(strict) {
    const items = state.selectedBorrowItems.slice();
    const typedBook = cleanText(el.borrowBook.value);
    const typedCode = cleanText(el.borrowCode.value);

    if (typedBook || typedCode) {
      if (strict && (!typedBook || !typedCode)) {
        return {
          error: !typedBook
            ? 'សូមជ្រើសរើស ឬវាយឈ្មោះសៀវភៅសម្រាប់កូដ "' + typedCode + '"។'
            : 'សូមបញ្ចូលកូដសៀវភៅសម្រាប់ "' + typedBook + '"។'
        };
      }
      if (typedBook && typedCode) {
        const exists = items.some((it) => normalizeKhmer(it.bookName) === normalizeKhmer(typedBook));
        if (!exists) {
          items.push({ bookName: typedBook, bookCode: typedCode });
        } else if (strict) {
          return { error: 'សៀវភៅ "' + typedBook + '" មាននៅក្នុងបញ្ជីរួចហើយ។' };
        }
      }
    }

    return { items };
  }

  function updateBorrowSubmitLabel() {
    if (state.isSubmitting) return;
    const res = collectBorrowItemsForSubmit(false);
    const count = res.items ? res.items.length : 0;
    const label = count > 1
      ? 'រក្សាទុកការខ្ចីសៀវភៅ (' + count + ' ក្បាល)'
      : 'រក្សាទុកការខ្ចីសៀវភៅ';
    el.borrowSubmitBtn.disabled = count === 0;
    el.borrowSubmitBtn.innerHTML = ICONS.save + '<span class="btn-label">' + escapeHtml(label) + '</span>';
  }

  // ===================== Return Multi-Select Helpers =====================

  function collectReturnItemsForSubmit(strict) {
    const list = Object.keys(state.selectedReturnMap).map((k) => state.selectedReturnMap[k]);
    const manualBook = el.returnBook ? cleanText(el.returnBook.value) : '';
    const manualCode = el.returnCode ? cleanText(el.returnCode.value) : '';

    if (manualBook || manualCode) {
      if (strict && !manualBook) {
        return { error: 'សូមជ្រើសរើសឈ្មោះសៀវភៅសម្រាប់កូដ "' + manualCode + '"។' };
      }
      if (manualBook) {
        const norm = normalizeKhmer(manualBook);
        const already = list.some((it) => normalizeKhmer(it.bookName) === norm);
        if (!already) {
          list.push({ bookName: manualBook, bookCode: manualCode });
        }
      }
    }

    return { items: list };
  }

  function updateReturnSubmitLabel() {
    if (state.isSubmitting) return;
    const res = collectReturnItemsForSubmit(false);
    const count = res.items ? res.items.length : 0;
    const selectedFromCards = Object.keys(state.selectedReturnMap).length;

    if (state.borrowedItems.length > 1) {
      const allSelected = selectedFromCards === state.borrowedItems.length;
      el.toggleSelectAllBtn.textContent = allSelected ? 'ដោះទាំងអស់' : 'ជ្រើសទាំងអស់';
      el.toggleSelectAllBtn.classList.remove('hidden');
    } else {
      el.toggleSelectAllBtn.classList.add('hidden');
    }

    const label = count > 1
      ? 'រក្សាទុកការសងសៀវភៅ (' + count + ' ក្បាល)'
      : 'រក្សាទុកការសងសៀវភៅ';
    el.returnSubmitBtn.disabled = count === 0;
    el.returnSubmitBtn.innerHTML = ICONS.checkCircle + '<span class="btn-label">' + escapeHtml(label) + '</span>';
  }

  function toggleSelectAllReturn() {
    const allSelected = Object.keys(state.selectedReturnMap).length === state.borrowedItems.length;
    state.selectedReturnMap = {};

    el.borrowedList.querySelectorAll('.borrowed-card').forEach((card, idx) => {
      if (allSelected) {
        card.classList.remove('selected');
      } else {
        const item = state.borrowedItems[idx];
        if (item) {
          state.selectedReturnMap[normalizeKhmer(item.bookName)] = item;
          card.classList.add('selected');
        }
      }
    });

    updateReturnSubmitLabel();
  }

  // ===================== Combobox Helper =====================

  function bindCombobox(opts) {
    const { input, toggleBtn, dropdown, getItems, newBadgeText, newBadgeClass, emptyText, onSelect, onInput } = opts;

    const render = (query) => {
      const items = getItems() || [];
      const qRaw = cleanText(query);
      const q = normalizeKhmer(qRaw);
      const filtered = items.filter((item) => {
        if (!q) return true;
        const valMatch = normalizeKhmer(item.value).includes(q);
        const labelMatch = normalizeKhmer(item.label).includes(q);
        const badgeMatch = item.badge ? normalizeKhmer(item.badge).includes(q) : false;
        return valMatch || labelMatch || badgeMatch;
      });

      dropdown.innerHTML = '';

      if (filtered.length === 0) {
        if (qRaw && newBadgeText) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'combobox-item';
          btn.innerHTML = '<span>' + escapeHtml(qRaw) + '</span><span class="' + newBadgeClass + '">' + escapeHtml(newBadgeText) + '</span>';
          btn.addEventListener('click', () => {
            if (onSelect) onSelect(qRaw);
            closeDropdown(dropdown, toggleBtn);
          });
          dropdown.appendChild(btn);
        } else {
          const empty = document.createElement('div');
          empty.className = 'combobox-empty';
          empty.textContent = emptyText;
          dropdown.appendChild(empty);
        }
      } else {
        filtered.slice(0, 60).forEach((item) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'combobox-item';
          btn.setAttribute('role', 'option');
          btn.innerHTML =
            '<span>' + escapeHtml(item.label) + '</span>' +
            (item.badge ? '<span class="combobox-sub-badge">' + escapeHtml(item.badge) + '</span>' : '');
          btn.addEventListener('click', () => {
            if (onSelect) onSelect(item.value);
            closeDropdown(dropdown, toggleBtn);
          });
          dropdown.appendChild(btn);
        });

        const exactExists = items.some((it) => normalizeKhmer(it.value) === q || normalizeKhmer(it.label) === q);
        if (qRaw && !exactExists && newBadgeText) {
          const newBtn = document.createElement('button');
          newBtn.type = 'button';
          newBtn.className = 'combobox-item';
          newBtn.innerHTML = '<span>' + escapeHtml(qRaw) + '</span><span class="' + newBadgeClass + '">' + escapeHtml(newBadgeText) + '</span>';
          newBtn.addEventListener('click', () => {
            if (onSelect) onSelect(qRaw);
            closeDropdown(dropdown, toggleBtn);
          });
          dropdown.appendChild(newBtn);
        }
      }

      closeAllDropdowns(dropdown);
      dropdown.classList.remove('hidden');
      toggleBtn.classList.add('open');
    };

    input.addEventListener('focus', () => render(input.value));
    input.addEventListener('input', () => {
      if (onInput) onInput();
      render(input.value);
    });
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (dropdown.classList.contains('hidden')) {
        render('');
        input.focus();
      } else {
        closeDropdown(dropdown, toggleBtn);
      }
    });
  }

  function closeDropdown(dropdown, toggleBtn) {
    dropdown.classList.add('hidden');
    if (toggleBtn) toggleBtn.classList.remove('open');
  }

  function closeAllDropdowns(exceptEl) {
    document.querySelectorAll('.combobox-dropdown').forEach((dd) => {
      if (dd !== exceptEl) dd.classList.add('hidden');
    });
    document.querySelectorAll('.combobox-btn').forEach((btn) => {
      const anchor = btn.closest('.combobox-anchor');
      const dd = anchor ? anchor.querySelector('.combobox-dropdown') : null;
      if (dd !== exceptEl) btn.classList.remove('open');
    });
  }

  function setMode(mode) {
    state.mode = mode;
    hideAlert();
    closeAllDropdowns();
    const isBorrow = mode === 'borrow';

    el.modeTabs.classList.toggle('is-return', !isBorrow);
    el.tabBorrow.classList.toggle('active', isBorrow);
    el.tabBorrow.setAttribute('aria-selected', String(isBorrow));
    el.tabReturn.classList.toggle('active', !isBorrow);
    el.tabReturn.setAttribute('aria-selected', String(!isBorrow));

    el.borrowForm.classList.toggle('hidden', !isBorrow);
    el.returnForm.classList.toggle('hidden', isBorrow);
    el.receiptCard.classList.add('hidden');
    el.formCard.classList.remove('hidden');

    if (!isBorrow && el.returnYear.value.trim() && el.returnClass.value.trim() && el.returnName.value.trim()) {
      lookupBorrowedBooks(false);
    }
  }

  // ===================== API Communication =====================

  async function loadInitialData(isManualRefresh) {
    if (isManualRefresh) {
      if (el.refreshIcon) el.refreshIcon.classList.add('spin');
      hideAlert();
    }

    try {
      const url = appendQuery(API_URL, { action: 'init', _t: Date.now() });
      const res = await fetch(url, { method: 'GET' });
      const data = await res.json();

      if (!data.ok) {
        throw new Error(data.error || 'មិនអាចទាញទិន្នន័យបានទេ។');
      }

      if (Array.isArray(data.academicYears) && data.academicYears.length > 0) {
        state.academicYears = data.academicYears;
      }
      if (data.defaultYear) {
        state.defaultYear = data.defaultYear;
        if (!el.borrowYear.value.trim()) el.borrowYear.value = data.defaultYear;
        if (!el.returnYear.value.trim()) el.returnYear.value = data.defaultYear;
      }
      if (Array.isArray(data.classes)) state.classes = data.classes;
      if (data.studentsBySheetKey && typeof data.studentsBySheetKey === 'object') {
        state.studentsBySheetKey = data.studentsBySheetKey;
      }
      if (Array.isArray(data.sheetKeys)) state.sheetKeys = data.sheetKeys;
      if (data.subjectsByGrade && typeof data.subjectsByGrade === 'object') {
        if (Array.isArray(data.subjectsByGrade['7-9']) && data.subjectsByGrade['7-9'].length > 0) {
          state.subjectsByGrade['7-9'] = data.subjectsByGrade['7-9'];
        }
        if (Array.isArray(data.subjectsByGrade['10-12']) && data.subjectsByGrade['10-12'].length > 0) {
          state.subjectsByGrade['10-12'] = data.subjectsByGrade['10-12'];
        }
      }
      if (Array.isArray(data.books) && data.books.length > 0) state.books = data.books;
      syncBooksForSelectedClass();

      saveCache();
      updateBorrowClassHint();
      updateBorrowNameHint();

      if (isManualRefresh) {
        showAlert(
          'info',
          'បានទាញទិន្នន័យថ្មីរួចរាល់ — ' + state.classes.length + ' ថ្នាក់, ' +
          state.books.length + ' មុខវិជ្ជា, និង ' + state.academicYears.length + ' ឆ្នាំសិក្សា។'
        );
      }
    } catch (err) {
      if (isManualRefresh) {
        showAlert('error', 'មិនអាចភ្ជាប់ទៅ Google Sheet បានទេ៖ ' + err.message);
      }
    } finally {
      if (isManualRefresh && el.refreshIcon) {
        el.refreshIcon.classList.remove('spin');
      }
    }
  }

  async function postToAppsScript(payload) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  }

  // ===================== Lookup & Hints =====================

  function getClassDropdownItems() {
    return state.classes.map((c) => {
      const name = typeof c === 'string' ? c : c.name;
      return { value: name, label: name };
    });
  }

  function makeSheetKey(className, academicYear) {
    const normCls = normalizeClassKey(className);
    const normYr = normalizeYearAscii(academicYear);
    if (!normCls || !normYr) return '';
    return normCls + '__' + normYr;
  }

  function getStudentsForCurrentSelection(className, academicYear) {
    const key = makeSheetKey(className, academicYear);
    if (!key) return [];
    return state.studentsBySheetKey[key] || [];
  }

  function updateBorrowClassHint() {
    if (!el.borrowClassHint) return;
    const cls = cleanText(el.borrowClass.value);
    const yr = cleanText(el.borrowYear.value);
    if (!cls || !yr) {
      el.borrowClassHint.classList.add('hidden');
      return;
    }
    const key = makeSheetKey(cls, yr);
    const exists = state.sheetKeys.includes(key);
    el.borrowClassHint.classList.remove('hidden');
    if (exists) {
      el.borrowClassHint.textContent = 'រកឃើញបញ្ជីថ្នាក់ ' + cls + ' (' + formatAcademicYearKhmer(yr) + ') រួចហើយ។';
      el.borrowClassHint.className = 'hint matched';
    } else {
      el.borrowClassHint.textContent = 'ថ្នាក់/ឆ្នាំសិក្សាថ្មី — ប្រព័ន្ធនឹងបង្កើត Tab ថ្មីតាមទម្រង់សាលាស្វ័យប្រវត្តិ។';
      el.borrowClassHint.className = 'hint is-new';
    }
  }

  function updateBorrowNameHint() {
    if (!el.borrowNameHint) return;
    const name = cleanText(el.borrowName.value);
    if (!name) {
      el.borrowNameHint.classList.add('hidden');
      return;
    }
    const students = getStudentsForCurrentSelection(el.borrowClass.value, el.borrowYear.value);
    const found = students.find((s) => normalizeKhmer(s.name) === normalizeKhmer(name));
    el.borrowNameHint.classList.remove('hidden');
    if (found) {
      el.borrowNameHint.textContent = 'រកឃើញសិស្ស "' + found.name + '"' + (found.no ? ' (ល.រ ' + found.no + ')' : '') + ' — កូដនឹងត្រូវកត់ចូលជួរនេះ។';
      el.borrowNameHint.className = 'hint matched';
    } else {
      el.borrowNameHint.textContent = 'សិស្សថ្មី — ប្រព័ន្ធនឹងបន្ថែមជួរដេកថ្មី និងលេខរៀងខ្មែរស្វ័យប្រវត្តិ។';
      el.borrowNameHint.className = 'hint is-new';
    }
  }

  function scheduleBorrowedLookup() {
    clearTimeout(borrowedLookupTimer);
    const yr = cleanText(el.returnYear.value);
    const cls = cleanText(el.returnClass.value);
    const name = cleanText(el.returnName.value);

    if (!yr || !cls || name.length < 2) {
      state.borrowedItems = [];
      state.selectedReturnMap = {};
      el.borrowedListWrap.classList.add('hidden');
      el.borrowedList.innerHTML = '';
      if (el.returnNameHint) el.returnNameHint.classList.add('hidden');
      updateReturnSubmitLabel();
      return;
    }

    borrowedLookupTimer = setTimeout(() => {
      lookupBorrowedBooks(false);
    }, 520);
  }

  async function lookupBorrowedBooks(isManualClick) {
    if (!API_URL) return;
    const academicYear = cleanText(el.returnYear.value);
    const className = cleanText(el.returnClass.value);
    const studentName = cleanText(el.returnName.value);

    if (!academicYear) {
      if (isManualClick) showAlert('error', 'សូមជ្រើសរើសឆ្នាំសិក្សាជាមុនសិន។');
      return;
    }
    if (!className) {
      if (isManualClick) showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះថ្នាក់ជាមុនសិន។');
      return;
    }
    if (!studentName) {
      if (isManualClick) showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះសិស្សជាមុនសិន។');
      return;
    }

    if (isManualClick) hideAlert();
    el.checkBorrowedBtn.disabled = true;
    el.checkBorrowedBtn.innerHTML = ICONS.spinner + '<span>...</span>';

    try {
      const url = appendQuery(API_URL, {
        action: 'borrowed',
        academicYear: academicYear,
        className: className,
        studentName: studentName,
        _t: Date.now()
      });
      const res = await fetch(url, { method: 'GET' });
      const data = await res.json();

      if (!data.ok) {
        if (isManualClick) showAlert('error', data.error || 'មិនអាចស្វែងរកបានទេ។');
        return;
      }

      state.borrowedItems = Array.isArray(data.items) ? data.items : [];
      state.selectedReturnMap = {};
      renderBorrowedList(data.sheetFound !== false, data.studentFound, studentName, className, academicYear, isManualClick);
      updateReturnSubmitLabel();
    } catch (err) {
      if (isManualClick) showAlert('error', 'មិនអាចទាញបញ្ជីសៀវភៅបានទេ៖ ' + err.message);
    } finally {
      el.checkBorrowedBtn.disabled = false;
      el.checkBorrowedBtn.innerHTML = ICONS.search + '<span>ស្វែងរក</span>';
    }
  }

  function renderBorrowedList(sheetFound, studentFound, studentName, className, academicYear, isManualClick) {
    el.borrowedList.innerHTML = '';

    if (!sheetFound) {
      el.borrowedListWrap.classList.add('hidden');
      const msg = 'រកមិនឃើញបញ្ជីថ្នាក់ "' + className + '" (' + formatAcademicYearKhmer(academicYear) + ') ទេ។';
      if (el.returnNameHint) {
        el.returnNameHint.textContent = msg;
        el.returnNameHint.className = 'hint';
        el.returnNameHint.classList.remove('hidden');
      } else if (isManualClick) {
        showAlert('info', msg);
      }
      return;
    }

    if (!studentFound) {
      el.borrowedListWrap.classList.add('hidden');
      const msg = 'រកមិនឃើញឈ្មោះ "' + studentName + '" នៅក្នុងថ្នាក់ ' + className + ' ទេ។';
      if (el.returnNameHint) {
        el.returnNameHint.textContent = msg;
        el.returnNameHint.className = 'hint';
        el.returnNameHint.classList.remove('hidden');
      } else if (isManualClick) {
        showAlert('info', msg);
      }
      return;
    }

    if (state.borrowedItems.length === 0) {
      el.borrowedListWrap.classList.add('hidden');
      const msg = studentName + ' គ្មានសៀវភៅកំពុងខ្ចីមិនទាន់សងទេ។';
      if (el.returnNameHint) {
        el.returnNameHint.textContent = msg;
        el.returnNameHint.className = 'hint matched';
        el.returnNameHint.classList.remove('hidden');
      } else if (isManualClick) {
        showAlert('info', msg);
      }
      return;
    }

    if (el.returnNameHint) {
      el.returnNameHint.textContent = 'រកឃើញសៀវភៅមិនទាន់សងចំនួន ' + state.borrowedItems.length + ' ក្បាល — ចុចជ្រើសបានច្រើនក្បាល។';
      el.returnNameHint.className = 'hint matched';
      el.returnNameHint.classList.remove('hidden');
    }

    state.borrowedItems.forEach((item, idx) => {
      const key = normalizeKhmer(item.bookName);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'borrowed-card';
      btn.style.setProperty('--item-delay', (idx * 50) + 'ms');
      btn.innerHTML =
        '<div class="borrowed-card-info">' +
          '<div class="borrowed-card-title">' + escapeHtml(item.bookName) + '</div>' +
          '<div class="borrowed-card-meta">' +
            '<span class="meta-pill">កំពុងខ្ចី</span>' +
            '<span class="code-pill">កូដ ' + escapeHtml(item.bookCode) + '</span>' +
          '</div>' +
        '</div>' +
        '<span class="card-check">' + ICONS.check + '</span>';

      btn.addEventListener('click', () => {
        if (state.selectedReturnMap[key]) {
          delete state.selectedReturnMap[key];
          btn.classList.remove('selected');
        } else {
          state.selectedReturnMap[key] = item;
          btn.classList.add('selected');
        }
        updateReturnSubmitLabel();
      });

      el.borrowedList.appendChild(btn);

      if (state.borrowedItems.length === 1 && idx === 0) {
        state.selectedReturnMap[key] = item;
        btn.classList.add('selected');
      }
    });

    el.borrowedListWrap.classList.remove('hidden');
  }

  // ===================== Submit Handlers =====================

  async function onBorrowSubmit(e) {
    e.preventDefault();
    if (state.isSubmitting) return;
    hideAlert();
    closeAllDropdowns();

    if (!API_URL) {
      showAlert('error', 'សូមកំណត់ APPS_SCRIPT_URL នៅក្នុងឯកសារ Main Books/config.js ជាមុនសិន។');
      return;
    }

    const academicYear = cleanText(el.borrowYear.value);
    const className = cleanText(el.borrowClass.value);
    const studentName = cleanText(el.borrowName.value);

    if (!academicYear) return showAlert('error', 'សូមជ្រើសរើស ឬវាយឆ្នាំសិក្សា។');
    if (!className) return showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះថ្នាក់។');
    if (!studentName) return showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះសិស្ស។');

    const collected = collectBorrowItemsForSubmit(true);
    if (collected.error) return showAlert('error', collected.error);
    if (!collected.items || collected.items.length === 0) {
      return showAlert('error', 'សូមជ្រើសរើសឈ្មោះសៀវភៅ និងបញ្ចូលកូដសៀវភៅយ៉ាងតិច ១ ក្បាល។');
    }

    const gradeGroup = getGradeGroup(className);
    if (gradeGroup) {
      const allowed = getSubjectsForClass(className);
      const invalid = collected.items.find((it) => !allowed.some((s) => normalizeKhmer(s) === normalizeKhmer(it.bookName)));
      if (invalid) {
        return showAlert(
          'error',
          'មុខវិជ្ជា "' + invalid.bookName + '" មិនមានសម្រាប់ថ្នាក់ ' + className +
          ' ទេ។ សូមជ្រើសរើសពីបញ្ជីមុខវិជ្ជាថ្នាក់ទី ' + (gradeGroup === '7-9' ? '7–9' : '10–12') + '។'
        );
      }
    }

    const payload = {
      action: 'borrow',
      academicYear: academicYear,
      className: className,
      studentName: studentName,
      items: collected.items
    };

    setSubmitting(true, el.borrowSubmitBtn, 'កំពុងរក្សាទុក ' + payload.items.length + ' ក្បាល...', ICONS.save);

    try {
      const data = await postToAppsScript(payload);
      if (!data.ok) {
        throw new Error(data.error || 'មិនអាចរក្សាទុកការខ្ចីបានទេ។');
      }

      mergeServerUpdate(data);
      showReceipt(data);
    } catch (err) {
      showAlert('error', err.message || 'មានបញ្ហាពេលផ្ញើទិន្នន័យ។ សូមព្យាយាមម្តងទៀត។');
    } finally {
      state.isSubmitting = false;
      updateBorrowSubmitLabel();
    }
  }

  async function onReturnSubmit(e) {
    e.preventDefault();
    if (state.isSubmitting) return;
    hideAlert();
    closeAllDropdowns();

    if (!API_URL) {
      showAlert('error', 'សូមកំណត់ APPS_SCRIPT_URL នៅក្នុងឯកសារ Main Books/config.js ជាមុនសិន។');
      return;
    }

    const academicYear = cleanText(el.returnYear.value);
    const className = cleanText(el.returnClass.value);
    const studentName = cleanText(el.returnName.value);

    if (!academicYear) return showAlert('error', 'សូមជ្រើសរើសឆ្នាំសិក្សា។');
    if (!className) return showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះថ្នាក់។');
    if (!studentName) return showAlert('error', 'សូមជ្រើសរើស ឬវាយឈ្មោះសិស្ស។');

    const collected = collectReturnItemsForSubmit(true);
    if (collected.error) return showAlert('error', collected.error);
    if (!collected.items || collected.items.length === 0) {
      return showAlert('error', 'សូមចុចស្វែងរក រួចជ្រើសសៀវភៅត្រូវសង ឬជ្រើសឈ្មោះសៀវភៅ និងកូដដោយផ្ទាល់។');
    }

    const payload = {
      action: 'return',
      academicYear: academicYear,
      className: className,
      studentName: studentName,
      items: collected.items
    };

    setSubmitting(true, el.returnSubmitBtn, 'កំពុងរក្សាទុក ' + payload.items.length + ' ក្បាល...', ICONS.checkCircle);

    try {
      const data = await postToAppsScript(payload);
      if (!data.ok) {
        throw new Error(data.error || 'មិនអាចរក្សាទុកការសងបានទេ។');
      }

      showReceipt(data);
    } catch (err) {
      showAlert('error', err.message || 'មានបញ្ហាពេលផ្ញើទិន្នន័យ។ សូមព្យាយាមម្តងទៀត។');
    } finally {
      state.isSubmitting = false;
      updateReturnSubmitLabel();
    }
  }

  function mergeServerUpdate(data) {
    if (Array.isArray(data.academicYears)) state.academicYears = data.academicYears;
    if (Array.isArray(data.books)) state.books = data.books;
    if (Array.isArray(data.classes)) state.classes = data.classes;
    if (data.sheetKey) {
      if (!state.sheetKeys.includes(data.sheetKey)) {
        state.sheetKeys.push(data.sheetKey);
      }
      if (Array.isArray(data.students)) {
        state.studentsBySheetKey[data.sheetKey] = data.students;
      }
    }
    saveCache();
  }

  // ===================== Receipt & Confetti =====================

  function showReceipt(data) {
    const records = Array.isArray(data.records) ? data.records : [];
    const s = data.summary || {};
    const isBorrow = data.mode === 'borrow';

    el.receiptIcon.classList.toggle('is-borrow', isBorrow);
    el.receiptIcon.innerHTML =
      '<svg class="checkmark-svg" viewBox="0 0 52 52" fill="none">' +
        '<circle class="checkmark-circle" cx="26" cy="26" r="24" stroke="currentColor" stroke-width="3"/>' +
        '<path class="checkmark-check" d="M15 27l7.5 7.5L37.5 18" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

    const countText = records.length > 1 ? ' (' + records.length + ' ក្បាល)' : '';
    el.receiptTitle.textContent = isBorrow
      ? 'បានខ្ចីសៀវភៅដោយជោគជ័យ' + countText + '!'
      : 'បានសងសៀវភៅដោយជោគជ័យ' + countText + '!';
    el.receiptSubtitle.textContent = 'ទិន្នន័យត្រូវបានកត់ត្រារួចរាល់។';

    const rows = [
      ['ឆ្នាំសិក្សា', s.academicYear || '-'],
      ['ថ្នាក់', s.className || '-'],
      ['ឈ្មោះសិស្ស', s.studentName || '-'],
      ['ចំនួនសៀវភៅ', records.length + ' ក្បាល'],
      ['ផ្នែកតារាង', isBorrow ? 'សៀវភៅដែលបានខ្ចីដើមឆ្នាំ' : 'សៀវភៅដែលបានសងវិញចុងឆ្នាំ']
    ];

    el.receiptDetails.innerHTML = rows.map(([label, val], idx) => (
      '<div class="receipt-row" style="--row-delay:' + (100 + idx * 45) + 'ms"><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(String(val)) + '</dd></div>'
    )).join('');

    const existingList = el.receiptCard.querySelector('.receipt-books-list');
    if (existingList) existingList.remove();

    if (records.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'receipt-books-list';
      ul.innerHTML = records.map((rec, idx) => (
        '<li class="receipt-book-item" style="--row-delay:' + (260 + idx * 55) + 'ms">' +
          '<span class="receipt-book-name">' + (idx + 1) + '. ' + escapeHtml(rec.bookName) + '</span>' +
          '<span class="receipt-book-slot">' + escapeHtml(rec.bookCode) + '</span>' +
        '</li>'
      )).join('');
      el.receiptDetails.insertAdjacentElement('afterend', ul);
    }

    const tags = [];
    if (s.createdNewSheet) tags.push('<span class="tag tag-blue">+ បង្កើត Tab ថ្មី</span>');
    if (s.createdNewStudent) tags.push('<span class="tag">+ បន្ថែមសិស្សថ្មី</span>');
    if (s.addedNewYear) tags.push('<span class="tag tag-amber">+ ឆ្នាំសិក្សាថ្មី</span>');
    if (s.newSubjectsCount > 0) tags.push('<span class="tag tag-green">+ មុខវិជ្ជាថ្មី (' + s.newSubjectsCount + ')</span>');
    el.receiptTags.innerHTML = tags.join('');

    el.formCard.classList.add('hidden');
    el.receiptCard.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    launchConfetti(isBorrow);
  }

  function launchConfetti(isBorrow) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const colors = isBorrow
      ? ['#2563eb', '#3b82f6', '#60a5fa', '#facc15', '#34d399']
      : ['#059669', '#10b981', '#34d399', '#3b82f6', '#facc15'];

    el.confettiLayer.innerHTML = '';
    const count = 36;

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const angle = (Math.random() - 0.5) * 2;
      const spreadX = angle * (120 + Math.random() * 190);
      const dropY = 180 + Math.random() * 340;
      const rot = (Math.random() > 0.5 ? 1 : -1) * (300 + Math.random() * 480);
      const dur = 1.05 + Math.random() * 0.65;

      piece.style.left = (50 + (Math.random() - 0.5) * 14) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--tx', spreadX.toFixed(0) + 'px');
      piece.style.setProperty('--ty', dropY.toFixed(0) + 'px');
      piece.style.setProperty('--rot', rot.toFixed(0) + 'deg');
      piece.style.setProperty('--dur', dur.toFixed(2) + 's');
      piece.style.animationDelay = (Math.random() * 0.14).toFixed(2) + 's';

      el.confettiLayer.appendChild(piece);
    }

    setTimeout(() => { el.confettiLayer.innerHTML = ''; }, 2100);
  }

  function resetAfterReceipt() {
    el.receiptCard.classList.add('hidden');
    el.formCard.classList.remove('hidden');
    hideAlert();
    updateBorrowClassHint();

    if (state.mode === 'borrow') {
      state.selectedBorrowItems = [];
      el.borrowBook.value = '';
      el.borrowCode.value = '';
      el.borrowName.value = '';
      renderSelectedBorrowItems();
      updateBorrowNameHint();
    } else {
      el.returnName.value = '';
      if (el.returnBook) el.returnBook.value = '';
      if (el.returnCode) el.returnCode.value = '';
      state.borrowedItems = [];
      state.selectedReturnMap = {};
      el.borrowedListWrap.classList.add('hidden');
      el.borrowedList.innerHTML = '';
      if (el.returnNameHint) el.returnNameHint.classList.add('hidden');
      updateReturnSubmitLabel();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ===================== UI Helpers =====================

  function setSubmitting(isBusy, buttonEl, labelText, idleIconSvg) {
    state.isSubmitting = isBusy;
    buttonEl.disabled = isBusy;
    if (isBusy) {
      buttonEl.innerHTML = ICONS.spinner + '<span>' + escapeHtml(labelText) + '</span>';
    } else {
      buttonEl.innerHTML = idleIconSvg + '<span class="btn-label">' + escapeHtml(labelText) + '</span>';
    }
  }

  function showAlert(type, message, customTitle) {
    if (!el.popupOverlay || !el.popupMessage || !el.popupTitle || !el.popupIconWrap || !el.popupOkBtn) {
      if (el.alertBanner) {
        el.alertBanner.textContent = message;
        el.alertBanner.className = 'banner ' + (type === 'error' ? 'banner-error' : 'banner-info');
        el.alertBanner.classList.remove('hidden');
      }
      return;
    }

    clearTimeout(popupCloseTimer);
    el.popupOverlay.classList.remove('closing');

    const variant = type === 'error' ? 'error' : (type === 'warning' ? 'warning' : 'info');
    const defaultTitle = variant === 'error'
      ? 'មានបញ្ហា / សូមពិនិត្យ'
      : (variant === 'warning' ? 'ការព្រមាន' : 'សេចក្តីជូនដំណឹង');

    el.popupIconWrap.className = 'popup-icon is-' + variant;
    el.popupIconWrap.innerHTML = variant === 'error'
      ? ICONS.alert
      : (variant === 'warning' ? ICONS.warning : ICONS.info);

    el.popupTitle.textContent = customTitle || defaultTitle;
    el.popupMessage.textContent = message;
    el.popupOkBtn.className = 'btn-submit popup-ok-btn is-' + variant;

    el.popupOverlay.classList.remove('hidden');
    setTimeout(() => {
      try { el.popupOkBtn.focus(); } catch (ignore) {}
    }, 60);
  }

  function hideAlert() {
    if (el.alertBanner) el.alertBanner.classList.add('hidden');
    if (!el.popupOverlay || el.popupOverlay.classList.contains('hidden')) return;

    clearTimeout(popupCloseTimer);
    el.popupOverlay.classList.add('closing');
    popupCloseTimer = setTimeout(() => {
      el.popupOverlay.classList.add('hidden');
      el.popupOverlay.classList.remove('closing');
    }, 180);
  }

  // ===================== Utilities =====================

  function cleanText(val) {
    return String(val == null ? '' : val)
      .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeKhmer(val) {
    return cleanText(val).toLowerCase();
  }

  function toAsciiDigits(str) {
    let out = String(str || '');
    for (let i = 0; i < 10; i++) {
      out = out.split(KHMER_DIGITS[i]).join(String(i));
    }
    return out;
  }

  function toKhmerDigits(str) {
    return String(str || '').replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
  }

  function normalizeYearAscii(str) {
    return toAsciiDigits(cleanText(str)).replace(/[–—\s]+/g, '-').replace(/-+/g, '-');
  }

  function formatAcademicYearKhmer(str) {
    const ascii = normalizeYearAscii(str);
    return toKhmerDigits(ascii);
  }

  function getGradeGroup(className) {
    const ascii = toAsciiDigits(cleanText(className));
    const m = ascii.match(/^(\d{1,2})/);
    if (!m) return '';
    const grade = Number(m[1]);
    if (grade >= 7 && grade <= 9) return '7-9';
    if (grade >= 10 && grade <= 12) return '10-12';
    return '';
  }

  function getSubjectsForClass(className) {
    const group = getGradeGroup(className);
    if (group === '7-9') {
      return state.subjectsByGrade['7-9'] || SUBJECTS_GRADE_7_9;
    }
    if (group === '10-12') {
      return state.subjectsByGrade['10-12'] || SUBJECTS_GRADE_10_12;
    }
    return [];
  }

  function syncBooksForSelectedClass() {
    const group = getGradeGroup(el.borrowClass.value);
    if (!group) return;
    const allowed = getSubjectsForClass(el.borrowClass.value);
    const isAllowed = (name) => allowed.some((s) => normalizeKhmer(s) === normalizeKhmer(name));

    // Remove queued borrow items that do not belong to the newly selected grade
    const prevLen = state.selectedBorrowItems.length;
    state.selectedBorrowItems = state.selectedBorrowItems.filter((it) => isAllowed(it.bookName));
    if (state.selectedBorrowItems.length !== prevLen) {
      renderSelectedBorrowItems();
    }

    const typedBorrow = cleanText(el.borrowBook.value);
    if (typedBorrow && !isAllowed(typedBorrow)) {
      el.borrowBook.value = '';
    }

    const typedReturn = el.returnBook ? cleanText(el.returnBook.value) : '';
    if (typedReturn && state.borrowedItems.length === 0 && !isAllowed(typedReturn)) {
      if (el.returnBook) el.returnBook.value = '';
      if (el.returnCode) el.returnCode.value = '';
    }

    updateBorrowSubmitLabel();
    updateReturnSubmitLabel();
  }

  function normalizeClassKey(name) {
    return toAsciiDigits(cleanText(name))
      .toUpperCase()
      .replace(/ក/g, 'A')
      .replace(/ខ/g, 'B')
      .replace(/គ/g, 'C')
      .replace(/ឃ/g, 'D')
      .replace(/ង/g, 'E')
      .replace(/ច/g, 'F')
      .replace(/\s+/g, '');
  }

  function getCurrentAcademicYearKhmer() {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    // In Cambodia, school year starts around Oct-Nov
    const startYear = m >= 9 ? y : y - 1;
    return toKhmerDigits(startYear + '-' + (startYear + 1));
  }

  function getDefaultAcademicYears() {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const start = m >= 9 ? y : y - 1;
    return [
      toKhmerDigits((start - 1) + '-' + start),
      toKhmerDigits(start + '-' + (start + 1)),
      toKhmerDigits((start + 1) + '-' + (start + 2))
    ];
  }

  function appendQuery(baseUrl, params) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const qs = Object.keys(params)
      .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(params[k]))
      .join('&');
    return baseUrl + sep + qs;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  init();
})();
