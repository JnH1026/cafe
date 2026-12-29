for (const link of document.querySelectorAll('[data-heading-link]')) {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }

    document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
  });
}

const menuPreview = document.querySelector('#menu-preview');
const previewName = menuPreview.querySelector('#preview-name');
const previewPrice = menuPreview.querySelector('#preview-price');
const previewImage = menuPreview.querySelector('.menu-preview-image');

for (const button of document.querySelectorAll('.menu-photo')) {
  button.addEventListener('click', () => {
    const card = button.closest('.menu-card');
    const photo = button.querySelector('img');

    previewName.textContent = card.querySelector('.menu-name').textContent;
    previewPrice.textContent = card.querySelector('.menu-price').textContent;
    previewImage.src = photo.src;
    previewImage.alt = photo.alt;

    button.focus({ preventScroll: true });
    menuPreview.showModal();
  });
}

menuPreview.addEventListener('click', (event) => {
  if (event.target === menuPreview) {
    menuPreview.close();
  }
});

const reservationForm = document.querySelector('.reservation-form');
const reservationStatus = document.querySelector('.reservation-status');
const reservationList = document.querySelector('.reservation-list');
const reservationSave = reservationForm.querySelector('.reservation-save');
const reservationCancel = reservationForm.querySelector('.reservation-cancel');
const reservationStorageKey = 'roastery-gangneung-reservation-notes-v1';
const nicknameInput = reservationForm.elements.namedItem('nickname');
const menuInput = reservationForm.elements.namedItem('menu');
const quantityInput = reservationForm.elements.namedItem('quantity');
const pickupTimeInput = reservationForm.elements.namedItem('pickupTime');
const reservationFields = [nicknameInput, menuInput, quantityInput, pickupTimeInput];
let displayedNotes = [];
let editingIndex = null;

const menuNames = Array.from(document.querySelectorAll('.menu-card .menu-name'), (name) => name.textContent);
for (const name of menuNames) {
  menuInput.add(new Option(name, name));
}

function showFieldError(field, message) {
  document.getElementById(field.getAttribute('aria-describedby')).textContent = message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
}

for (const field of reservationFields) {
  field.addEventListener('input', () => showFieldError(field, ''));
}

function readReservationNotes() {
  const notes = JSON.parse(localStorage.getItem(reservationStorageKey) ?? '[]');
  if (!Array.isArray(notes)) {
    throw new Error('저장한 메모 형식을 읽을 수 없습니다.');
  }
  return notes;
}

function showReservationNotes(notes) {
  displayedNotes = notes;
  const items = notes.map((note, index) => {
    const item = document.createElement('li');
    const summary = document.createElement('p');
    summary.textContent = `${note.menu} · ${note.quantity}개 · 찾을 시간 ${note.pickupTime || '미정'}`;
    const actions = document.createElement('div');
    actions.className = 'reservation-actions';
    const editButton = reservationAction('고치기', note);
    editButton.addEventListener('click', () => editReservation(index, note));
    const deleteButton = reservationAction('지우기', note);
    deleteButton.addEventListener('click', () => deleteReservation(index));
    actions.append(editButton, deleteButton);
    item.append(summary, actions);
    return item;
  });
  reservationList.replaceChildren(...items);
}

function reservationAction(label, note) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'reservation-action';
  button.textContent = label;
  button.setAttribute('aria-label', `${label} — ${note.menu} ${note.quantity}개 메모`);
  return button;
}

function setEditingIndex(index) {
  editingIndex = index;
  reservationCancel.hidden = index === null;
  reservationSave.textContent = index === null ? '저장' : '고친 내용 저장';
  for (const field of reservationFields) {
    showFieldError(field, '');
  }
}

function editReservation(index, note) {
  setEditingIndex(index);
  nicknameInput.value = note.nickname;
  menuInput.value = note.menu;
  quantityInput.value = note.quantity;
  pickupTimeInput.value = note.pickupTime || '';
  reservationStatus.textContent = '';
  nicknameInput.focus();
}

reservationCancel.addEventListener('click', () => {
  reservationForm.reset();
  setEditingIndex(null);
  reservationStatus.textContent = '고치기를 취소했습니다.';
  nicknameInput.focus();
});

function readDisplayedNotes() {
  const notes = readReservationNotes();
  if (JSON.stringify(notes) === JSON.stringify(displayedNotes)) {
    return notes;
  }

  showReservationNotes(notes);
  if (editingIndex !== null) {
    reservationForm.reset();
    setEditingIndex(null);
  }
  reservationStatus.textContent = '저장된 목록이 바뀌었습니다. 메모를 다시 선택해 주세요.';
  reservationSave.focus();
  return null;
}

function storeReservationNotes(notes) {
  localStorage.setItem(reservationStorageKey, JSON.stringify(notes));
  showReservationNotes(notes);
}

function deleteReservation(index) {
  try {
    const notes = readDisplayedNotes();
    if (!notes) return;

    notes.splice(index, 1);
    storeReservationNotes(notes);
    if (editingIndex === index) {
      reservationForm.reset();
      setEditingIndex(null);
    } else if (editingIndex !== null && editingIndex > index) {
      editingIndex -= 1;
    }
    reservationStatus.textContent = '메모를 지웠습니다.';
    const nextButton = reservationList.children[Math.min(index, notes.length - 1)]?.querySelector('button');
    (nextButton ?? reservationSave).focus();
  } catch {
    reservationStatus.textContent = '이 브라우저에서 메모를 지울 수 없습니다.';
  }
}

try {
  showReservationNotes(readReservationNotes());
} catch {
  reservationStatus.textContent = '이 브라우저에서 저장한 메모를 불러올 수 없습니다.';
}

reservationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  reservationStatus.textContent = '';

  const nickname = nicknameInput.value.trim().normalize('NFC');
  const menu = menuInput.value;
  const quantity = quantityInput.valueAsNumber;
  const pickupTime = pickupTimeInput.value;
  const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= 10;
  let nicknameError = '';
  if (!nickname) {
    nicknameError = '별명을 입력해 주세요.';
  } else if ([...nickname].length > 20) {
    nicknameError = '별명은 20자까지 입력해 주세요.';
  }
  let quantityError = '';
  if (quantityInput.validity.valueMissing && !quantityInput.validity.badInput) {
    quantityError = '개수를 입력해 주세요.';
  } else if (!validQuantity) {
    quantityError = '개수는 1~10 사이의 정수로 입력해 주세요.';
  }
  const errors = [
    [nicknameInput, nicknameError],
    [menuInput, menuNames.includes(menu) ? '' : '메뉴를 선택해 주세요.'],
    [quantityInput, quantityError],
    [pickupTimeInput, pickupTimeInput.validity.badInput ? '찾을 시간을 올바르게 입력하거나 비워 주세요.' : ''],
  ];

  for (const [field, message] of errors) {
    showFieldError(field, message);
  }
  const firstError = errors.find(([, message]) => message);
  if (firstError) {
    firstError[0].focus();
    return;
  }

  try {
    const note = { nickname, menu, quantity, pickupTime };
    const isEditing = editingIndex !== null;
    const notes = isEditing ? readDisplayedNotes() : readReservationNotes();
    if (!notes) return;

    if (isEditing) {
      notes[editingIndex] = { ...notes[editingIndex], ...note };
    } else {
      notes.unshift(note);
    }
    storeReservationNotes(notes);
    reservationForm.reset();
    setEditingIndex(null);
    reservationStatus.textContent = isEditing ? '고친 메모를 저장했습니다.' : '이 브라우저에 메모를 저장했습니다.';
  } catch {
    reservationStatus.textContent = '이 브라우저에 메모를 저장할 수 없습니다.';
  }
});
