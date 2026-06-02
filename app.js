const doctors = [
  {
    id: 'd1',
    name: 'Dr. Neha Kapoor',
    department: 'Cardiology',
    specialty: 'Heart rhythm and preventive cardiology',
    room: 'C-204',
    days: [1, 2, 3, 4, 5],
    slots: ['09:00', '09:30', '10:00', '11:30', '14:00']
  },
  {
    id: 'd2',
    name: 'Dr. Arjun Rao',
    department: 'Orthopedics',
    specialty: 'Joint pain, fractures, sports injury',
    room: 'B-118',
    days: [1, 3, 5],
    slots: ['10:00', '10:30', '12:00', '15:30', '16:00']
  },
  {
    id: 'd3',
    name: 'Dr. Farah Siddiqui',
    department: 'Pediatrics',
    specialty: 'Child wellness and vaccination',
    room: 'A-032',
    days: [1, 2, 4, 6],
    slots: ['09:15', '10:15', '11:15', '13:30', '15:00']
  },
  {
    id: 'd4',
    name: 'Dr. Vikram Menon',
    department: 'Neurology',
    specialty: 'Headache, epilepsy, nerve disorders',
    room: 'D-307',
    days: [2, 4, 5],
    slots: ['08:30', '09:30', '12:30', '14:30', '17:00']
  },
  {
    id: 'd5',
    name: 'Dr. Isha Sen',
    department: 'Dermatology',
    specialty: 'Skin, hair, allergy consultation',
    room: 'B-091',
    days: [1, 2, 3, 4],
    slots: ['11:00', '11:30', '13:00', '16:30', '17:30']
  }
];

const state = {
  patients: JSON.parse(localStorage.getItem('patients') || '[]'),
  appointments: JSON.parse(localStorage.getItem('appointments') || '[]'),
  selectedSlot: null
};

const els = {
  tabs: document.querySelectorAll('.nav-tab'),
  views: {
    booking: document.getElementById('bookingView'),
    doctors: document.getElementById('doctorsView'),
    admin: document.getElementById('adminView')
  },
  patientForm: document.getElementById('patientForm'),
  appointmentForm: document.getElementById('appointmentForm'),
  departmentFilter: document.getElementById('departmentFilter'),
  doctorDepartmentFilter: document.getElementById('doctorDepartmentFilter'),
  datePicker: document.getElementById('datePicker'),
  slotList: document.getElementById('slotList'),
  slotCount: document.getElementById('slotCount'),
  selectedSlotLabel: document.getElementById('selectedSlotLabel'),
  patientSelect: document.getElementById('patientSelect'),
  doctorInput: document.getElementById('doctorInput'),
  appointmentDate: document.getElementById('appointmentDate'),
  appointmentTime: document.getElementById('appointmentTime'),
  appointmentTable: document.getElementById('appointmentTable'),
  doctorGrid: document.getElementById('doctorGrid'),
  globalSearch: document.getElementById('globalSearch'),
  toast: document.getElementById('toast'),
  counts: {
    today: document.getElementById('todayCount'),
    patients: document.getElementById('patientCount'),
    metricPatients: document.getElementById('metricPatients'),
    metricAppointments: document.getElementById('metricAppointments'),
    metricSlots: document.getElementById('metricSlots')
  }
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function createId(prefix) {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function saveState() {
  localStorage.setItem('patients', JSON.stringify(state.patients));
  localStorage.setItem('appointments', JSON.stringify(state.appointments));
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function departments() {
  return ['All departments', ...new Set(doctors.map((doctor) => doctor.department))];
}

function populateFilters() {
  const options = departments()
    .map((department) => `<option value="${department}">${department}</option>`)
    .join('');
  els.departmentFilter.innerHTML = options;
  els.doctorDepartmentFilter.innerHTML = options;
}

function isBooked(doctorId, date, time) {
  return state.appointments.some((appointment) => (
    appointment.doctorId === doctorId &&
    appointment.date === date &&
    appointment.time === time
  ));
}

function getAvailableSlots(date, department = 'All departments') {
  const day = new Date(`${date}T00:00:00`).getDay();
  return doctors
    .filter((doctor) => department === 'All departments' || doctor.department === department)
    .filter((doctor) => doctor.days.includes(day))
    .flatMap((doctor) => doctor.slots
      .filter((time) => !isBooked(doctor.id, date, time))
      .map((time) => ({ doctor, date, time })));
}

function renderSlots() {
  const date = els.datePicker.value;
  const slots = getAvailableSlots(date, els.departmentFilter.value);
  els.slotCount.textContent = `${slots.length} free slots`;
  els.counts.metricSlots.textContent = getAvailableSlots(todayISO()).length;

  if (!slots.length) {
    els.slotList.innerHTML = '<div class="empty-state">No free slots for this date and department.</div>';
    return;
  }

  els.slotList.innerHTML = slots.map(({ doctor, time }, index) => `
    <button class="slot-button" type="button" data-index="${index}">
      <span>
        <strong>${doctor.name}</strong>
        <span>${doctor.department} - ${doctor.room}</span>
      </span>
      <span class="slot-time">${time}</span>
    </button>
  `).join('');

  els.slotList.querySelectorAll('.slot-button').forEach((button) => {
    button.addEventListener('click', () => selectSlot(slots[Number(button.dataset.index)], button));
  });
}

function selectSlot(slot, button) {
  state.selectedSlot = slot;
  els.slotList.querySelectorAll('.slot-button').forEach((item) => item.classList.remove('selected'));
  button.classList.add('selected');
  els.doctorInput.value = `${slot.doctor.name} (${slot.doctor.department})`;
  els.appointmentDate.value = formatDate(slot.date);
  els.appointmentTime.value = slot.time;
  els.selectedSlotLabel.textContent = `${slot.time} on ${formatDate(slot.date)}`;
}

function renderPatients() {
  els.counts.patients.textContent = `${state.patients.length} patients`;
  els.counts.metricPatients.textContent = state.patients.length;

  if (!state.patients.length) {
    els.patientSelect.innerHTML = '<option value="">Register a patient first</option>';
    return;
  }

  els.patientSelect.innerHTML = [
    '<option value="">Choose patient</option>',
    ...state.patients.map((patient) => `<option value="${patient.id}">${patient.name} - ${patient.phone}</option>`)
  ].join('');
}

function renderDoctors() {
  const query = els.globalSearch.value.trim().toLowerCase();
  const department = els.doctorDepartmentFilter.value || 'All departments';
  const visibleDoctors = doctors.filter((doctor) => {
    const matchesDepartment = department === 'All departments' || doctor.department === department;
    const text = `${doctor.name} ${doctor.department} ${doctor.specialty}`.toLowerCase();
    return matchesDepartment && text.includes(query);
  });

  els.doctorGrid.innerHTML = visibleDoctors.map((doctor) => `
    <article class="doctor-card">
      <header>
        <div class="avatar">${doctor.name.split(' ').slice(-1)[0][0]}</div>
        <div>
          <h3>${doctor.name}</h3>
          <p>${doctor.department}</p>
        </div>
      </header>
      <p>${doctor.specialty}</p>
      <div class="doctor-meta">
        <span>Room: ${doctor.room}</span>
        <span>Weekly slots: ${doctor.slots.length * doctor.days.length}</span>
      </div>
    </article>
  `).join('') || '<div class="empty-state">No doctors match the current filter.</div>';
}

function renderAppointments() {
  const query = els.globalSearch.value.trim().toLowerCase();
  const rows = state.appointments
    .map((appointment) => ({
      ...appointment,
      patient: state.patients.find((patient) => patient.id === appointment.patientId),
      doctor: doctors.find((doctor) => doctor.id === appointment.doctorId)
    }))
    .filter((record) => {
      const text = `${record.patient?.name || ''} ${record.doctor?.name || ''} ${record.doctor?.department || ''}`.toLowerCase();
      return text.includes(query);
    })
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  els.counts.metricAppointments.textContent = state.appointments.length;
  els.counts.today.textContent = state.appointments.filter((appointment) => appointment.date === todayISO()).length;

  if (!rows.length) {
    els.appointmentTable.innerHTML = '<tr><td colspan="6" class="empty-state">No appointments found.</td></tr>';
    return;
  }

  els.appointmentTable.innerHTML = rows.map((record) => `
    <tr>
      <td>${record.patient?.name || 'Unknown patient'}</td>
      <td>${record.doctor?.name || 'Unknown doctor'}</td>
      <td>${record.doctor?.department || '-'}</td>
      <td>${formatDate(record.date)}</td>
      <td>${record.time}</td>
      <td><span class="status">${record.status}</span></td>
    </tr>
  `).join('');
}

function renderAll() {
  renderPatients();
  renderDoctors();
  renderSlots();
  renderAppointments();
}

function setView(viewName) {
  els.tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === viewName));
  Object.entries(els.views).forEach(([name, view]) => view.classList.toggle('active', name === viewName));
}

els.tabs.forEach((tab) => {
  tab.addEventListener('click', () => setView(tab.dataset.view));
});

els.patientForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const patient = {
    id: createId('patient'),
    name: form.get('name').trim(),
    age: form.get('age'),
    phone: form.get('phone').trim(),
    email: form.get('email').trim(),
    reason: form.get('reason').trim(),
    createdAt: new Date().toISOString()
  };
  state.patients.push(patient);
  saveState();
  event.currentTarget.reset();
  renderAll();
  els.patientSelect.value = patient.id;
  showToast('Patient registered successfully.');
});

els.appointmentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!state.selectedSlot) {
    showToast('Select a free slot before booking.');
    return;
  }

  const form = new FormData(event.currentTarget);
  const patientId = form.get('patientId');
  if (!patientId) {
    showToast('Choose a registered patient.');
    return;
  }

  const { doctor, date, time } = state.selectedSlot;
  if (isBooked(doctor.id, date, time)) {
    showToast('That slot was already booked. Pick another slot.');
    renderSlots();
    return;
  }

  state.appointments.push({
    id: createId('appointment'),
    patientId,
    doctorId: doctor.id,
    date,
    time,
    notes: form.get('notes').trim(),
    status: 'Confirmed',
    createdAt: new Date().toISOString()
  });

  state.selectedSlot = null;
  els.doctorInput.value = '';
  els.appointmentDate.value = '';
  els.appointmentTime.value = '';
  els.selectedSlotLabel.textContent = 'No slot selected';
  event.currentTarget.reset();
  saveState();
  renderAll();
  showToast('Appointment booked.');
});

els.departmentFilter.addEventListener('change', () => {
  state.selectedSlot = null;
  els.selectedSlotLabel.textContent = 'No slot selected';
  renderSlots();
});

els.datePicker.addEventListener('change', () => {
  state.selectedSlot = null;
  els.selectedSlotLabel.textContent = 'No slot selected';
  renderSlots();
});

els.doctorDepartmentFilter.addEventListener('change', renderDoctors);
els.globalSearch.addEventListener('input', () => {
  renderDoctors();
  renderAppointments();
});

document.getElementById('clearDemo').addEventListener('click', () => {
  state.patients = [];
  state.appointments = [];
  state.selectedSlot = null;
  saveState();
  renderAll();
  showToast('Demo data reset.');
});

els.datePicker.min = todayISO();
els.datePicker.value = todayISO();
populateFilters();
renderAll();
