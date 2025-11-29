/* Advanced To-Do App JS
 - Persists to localStorage
 - Notifications & reminders
 - Calendar view & analytics
*/

// ---- Utilities ----
const uid = () => '_' + Math.random().toString(36).slice(2,9);
const qs = sel => document.querySelector(sel);
const qsa = sel => Array.from(document.querySelectorAll(sel));
const todayISO = (() => {
  const d = new Date(); d.setHours(0,0,0,0);
  return d.toISOString().slice(0,10);
})();

// ---- App State ----
let currentUser = null;
let editingTaskId = null;
let tasks = []; // array of {id,title,notes,date,category,priority,subtasks:[],done:boolean,reminderMinutesBefore: number}

// ---- DOM refs ----
const loginPanel = qs('#loginPanel');
const registerPanel = qs('#registerPanel');
const profileBox = qs('#profileBox');
const authBox = qs('#authBox');
const loginUser = qs('#loginUser');
const loginPass = qs('#loginPass');
const loginBtn = qs('#loginBtn');
const regUser = qs('#regUser');
const regPass = qs('#regPass');
const regBtn = qs('#regBtn');
const toRegister = qs('#toRegister');
const toLogin = qs('#toLogin');
const navTodo = qs('#navTodo');
const navCalendar = qs('#navCalendar');
const navExport = qs('#navExport');
const navProfile = qs('#navProfile');
const themeToggle = qs('#themeToggle');
const logoutBtn = qs('#logoutBtn');

const todoView = qs('#todoView');
const calendarView = qs('#calendarView');
const exportView = qs('#exportView');
const profileView = qs('#profileView');

const profileName = qs('#profileName');
const profileUser = qs('#profileUser');
const profileTotal = qs('#profileTotal');
const profileCompleted = qs('#profileCompleted');

const searchInput = qs('#searchInput');
const filterCategory = qs('#filterCategory');
const filterDate = qs('#filterDate');
const showing = qs('#showing');

const taskTitle = qs('#taskTitle');
const taskNotes = qs('#taskNotes');
const taskDate = qs('#taskDate');
const taskCategory = qs('#taskCategory');
const taskPriority = qs('#taskPriority');
const saveTaskBtn = qs('#saveTaskBtn');
const clearFormBtn = qs('#clearFormBtn');
const addSubtaskBtn = qs('#addSubtaskBtn');
const subtaskInput = qs('#subtaskInput');
const subtaskList = qs('#subtaskList');

const pendingList = qs('#pendingList');
const completedList = qs('#completedList');

const calendarGrid = qs('#calendarGrid');
const calMonth = qs('#calMonth');
const prevMonth = qs('#prevMonth');
const nextMonth = qs('#nextMonth');
const calendarTasks = qs('#calendarTasks');
const calendarTasksTitle = qs('#calMonth');

const exportJSONBtn = qs('#exportJSON');
const exportCSVBtn = qs('#exportCSV');
const importFile = qs('#importFile');

const statTotal = qs('#statTotal');
const statDone = qs('#statDone');

const chartCanvas = qs('#chart');

// ---- Init ----
function init(){
  // wire auth
  toRegister.onclick = (e)=>{ e.preventDefault(); toggleAuth('register'); };
  toLogin.onclick = (e)=>{ e.preventDefault(); toggleAuth('login'); };
  regBtn.onclick = registerUser;
  loginBtn.onclick = loginUserFn;
  logoutBtn.onclick = logout;

  // nav
  navTodo.onclick = ()=>showView('todo');
  navCalendar.onclick = ()=>showView('calendar');
  navExport.onclick = ()=>showView('export');
  navProfile.onclick = ()=>showView('profile');

  // theme
  const theme = localStorage.getItem('theme') || 'light';
  setTheme(theme);
  themeToggle.checked = theme === 'dark';
  themeToggle.onchange = ()=>setTheme(themeToggle.checked ? 'dark' : 'light');

  // tasks form
  addSubtaskBtn.onclick = addSubtask;
  saveTaskBtn.onclick = saveTask;
  clearFormBtn.onclick = clearForm;
  exportJSONBtn.onclick = exportJSON;
  exportCSVBtn.onclick = exportCSV;
  importFile.onchange = importJSON;

  // filters
  searchInput.oninput = renderTasks;
  filterCategory.onchange = renderTasks;
  filterDate.onchange = renderTasks;

  // calendar nav
  prevMonth.onclick = ()=>changeMonth(-1);
  nextMonth.onclick = ()=>changeMonth(1);

  // load login state
  const storedUser = localStorage.getItem('username');
  if(storedUser) {
    // don't auto-login; show login screen but fill username
    loginUser.value = storedUser;
  }
  loadAll();
  startReminderChecker();
  changeMonth(0); // display current month
  drawChart();
}

// ---- Theme ----
function setTheme(t){
  localStorage.setItem('theme', t);
  if(t === 'dark'){
    document.documentElement.style.setProperty('--bg','#0c1114');
    document.documentElement.style.setProperty('--card','#0d1720');
    document.documentElement.style.setProperty('--muted','#9aa7b1');
    document.documentElement.style.setProperty('--accent','#2ab673');
    document.body.style.background = 'linear-gradient(180deg,#071018,#101823)';
  } else {
    document.documentElement.style.removeProperty('--bg');
    document.documentElement.style.removeProperty('--card');
    document.documentElement.style.removeProperty('--muted');
    document.documentElement.style.removeProperty('--accent');
    document.body.style.background = '';
  }
}

// ---- Auth ----
function toggleAuth(panel){
  if(panel === 'register'){ loginPanel.classList.add('hidden'); registerPanel.classList.remove('hidden'); }
  else { registerPanel.classList.add('hidden'); loginPanel.classList.remove('hidden'); }
}
function registerUser(){
  const u = regUser.value.trim(), p = regPass.value;
  if(!u || !p) return alert('Fill username and password');
  localStorage.setItem('username', u);
  localStorage.setItem('password', p);
  alert('Registered! Please login.');
  toggleAuth('login');
}
function loginUserFn(){
  const u = loginUser.value.trim(), p = loginPass.value;
  if(u === localStorage.getItem('username') && p === localStorage.getItem('password')){
    currentUser = u;
    profileName.innerText = currentUser;
    profileUser.innerText = currentUser;
    profileBoxHandler();
    loadAll();
    showView('todo');
  } else alert('Invalid credentials');
}
function profileBoxHandler(){
  authBox.classList.add('hidden');
  profileBox.classList.remove('hidden');
  qs('#profileName').innerText = currentUser;
  qs('#avatar').innerText = currentUser.slice(0,1).toUpperCase();
}

// ---- Logout ----
function logout(){
  currentUser = null;
  editingTaskId = null;
  authBox.classList.remove('hidden');
  profileBox.classList.add('hidden');
  // clear UI
  showView('todo');
  clearForm();
}

// ---- Persistence ----
function loadAll(){
  tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  renderTasks();
  updateStats();
}
function saveAll(){
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
  updateStats();
  drawChart();
}

// ---- Task form & subtasks ----
function addSubtask(){
  const v = subtaskInput.value.trim();
  if(!v) return;
  const li = document.createElement('li');
  li.innerHTML = `<span>${v}</span><button class="small muted">x</button>`;
  li.querySelector('button').onclick = ()=>li.remove();
  subtaskList.appendChild(li);
  subtaskInput.value = '';
}
function collectSubtasks(){
  return Array.from(subtaskList.children).map(li => ({ title: li.querySelector('span').innerText, done:false }));
}
function clearForm(){
  editingTaskId = null;
  taskTitle.value = '';
  taskNotes.value = '';
  taskDate.value = '';
  taskCategory.value = 'Work';
  taskPriority.value = 'Medium';
  subtaskList.innerHTML = '';
  saveTaskBtn.innerText = 'Save Task';
}
function saveTask(){
  const title = taskTitle.value.trim();
  if(!title) return alert('Please provide title');
  const obj = {
    id: editingTaskId || uid(),
    title,
    notes: taskNotes.value.trim(),
    date: taskDate.value || '',
    category: taskCategory.value,
    priority: taskPriority.value,
    subtasks: collectSubtasks(),
    done: false,
    createdAt: new Date().toISOString()
  };
  if(editingTaskId){
    const idx = tasks.findIndex(t=>t.id===editingTaskId);
    if(idx>=0) tasks[idx] = {...tasks[idx], ...obj};
    editingTaskId = null;
  } else {
    tasks.push(obj);
  }
  saveAll();
  clearForm();
  showToast('Task saved');
}

// ---- Render tasks list ----
function renderTasks(){
  // apply search & filters
  const q = searchInput.value.trim().toLowerCase();
  const cat = filterCategory.value;
  const dateFilter = filterDate.value;

  const filtered = tasks.filter(t => {
    if(q && !(t.title.toLowerCase().includes(q) || (t.notes||'').toLowerCase().includes(q))) return false;
    if(cat && cat !== 'All' && t.category !== cat) return false;
    if(dateFilter && dateFilter !== 'All'){
      if(!t.date) return false;
      const taskDateObj = new Date(t.date);
      const now = new Date();
      if(dateFilter === 'Today'){
        const sameDay = (d1,d2)=> d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth() && d1.getDate()===d2.getDate();
        if(!sameDay(taskDateObj, now)) return false;
      } else if(dateFilter === 'Week'){
        const start = new Date(); start.setDate(start.getDate() - start.getDay());
        const end = new Date(start); end.setDate(end.getDate()+6);
        if(!(taskDateObj >= start && taskDateObj <= end)) return false;
      } else if(dateFilter === 'Month'){
        if(taskDateObj.getMonth() !== now.getMonth() || taskDateObj.getFullYear() !== now.getFullYear()) return false;
      }
    }
    return true;
  });

  const pending = filtered.filter(t => !t.done).sort(byDatePriority);
  const completed = filtered.filter(t => t.done).sort((a,b)=>new Date(b.updatedAt||b.createdAt)-new Date(a.updatedAt||a.createdAt));

  pendingList.innerHTML = '';
  completedList.innerHTML = '';

  pending.forEach(t => pendingList.appendChild(renderTaskItem(t)));
  completed.forEach(t => completedList.appendChild(renderTaskItem(t)));

  showing.innerText = `${filtered.length} result(s)`;
  updateCalendarEvents();
  updateStats();
  drawChart();
}

function byDatePriority(a,b){
  if(a.date && b.date){
    const da = new Date(a.date), db = new Date(b.date);
    if(da - db !== 0) return da - db;
  } else if(a.date) return -1;
  else if(b.date) return 1;
  // priority High > Medium > Low
  const map = {High: -2, Medium: 0, Low: 2};
  return (map[a.priority] || 0) - (map[b.priority] || 0);
}

function renderTaskItem(t){
  const tpl = qs('#taskTemplate').content.cloneNode(true);
  const li = tpl.querySelector('li');
  li.dataset.id = t.id;
  const cb = li.querySelector('.taskToggle');
  const title = li.querySelector('.title');
  const meta = li.querySelector('.meta');
  const notes = li.querySelector('.notes');
  const editBtn = li.querySelector('.edit');
  const delBtn = li.querySelector('.delete');

  cb.checked = !!t.done;
  cb.onchange = ()=>toggleTaskDone(t.id, cb.checked);

  title.innerText = t.title;
  notes.innerText = t.notes || '';
  meta.innerHTML = `<span class="priority ${t.priority}">${t.priority}</span> • ${t.category} ${t.date? '• ' + t.date : ''}`;

  editBtn.onclick = ()=>startEditTask(t.id);
  delBtn.onclick = ()=>{ if(confirm('Delete task?')) deleteTask(t.id); };

  // if subtasks, add small list
  if(t.subtasks && t.subtasks.length){
    const ul = document.createElement('ul');
    ul.className = 'subtasks';
    t.subtasks.forEach((s,idx)=>{
      const sli = document.createElement('li');
      sli.innerHTML = `<span>${s.title}</span><button class="small muted">x</button>`;
      sli.querySelector('button').onclick = ()=>{
        t.subtasks.splice(idx,1);
        saveAll();
      };
      ul.appendChild(sli);
    });
    li.querySelector('.center').appendChild(ul);
  }

  return li;
}

// ---- Task CRUD ----
function startEditTask(id){
  const t = tasks.find(x=>x.id===id);
  if(!t) return;
  editingTaskId = id;
  taskTitle.value = t.title;
  taskNotes.value = t.notes || '';
  taskDate.value = t.date || '';
  taskCategory.value = t.category;
  taskPriority.value = t.priority;
  subtaskList.innerHTML = '';
  (t.subtasks || []).forEach(s=>{
    const li = document.createElement('li');
    li.innerHTML = `<span>${s.title}</span><button class="small muted">x</button>`;
    li.querySelector('button').onclick = ()=>li.remove();
    subtaskList.appendChild(li);
  });
  saveTaskBtn.innerText = 'Update Task';
  window.scrollTo({top:0,behavior:'smooth'});
}
function deleteTask(id){
  tasks = tasks.filter(t=>t.id !== id);
  saveAll();
}
function toggleTaskDone(id, val){
  const t = tasks.find(x=>x.id===id);
  if(!t) return;
  t.done = !!val;
  t.updatedAt = new Date().toISOString();
  saveAll();
}

// ---- Stats ----
function updateStats(){
  statTotal.innerText = tasks.length;
  statDone.innerText = tasks.filter(t=>t.done).length;
  profileTotal.innerText = tasks.length;
  profileCompleted.innerText = tasks.filter(t=>t.done).length;
}

// ---- Calendar ----
let calRef = new Date();
function changeMonth(delta){
  calRef.setMonth(calRef.getMonth() + delta);
  renderCalendar();
}
function renderCalendar(){
  const y = calRef.getFullYear(), m = calRef.getMonth();
  const first = new Date(y,m,1);
  const last = new Date(y,m+1,0);
  calMonth.innerText = first.toLocaleString(undefined,{month:'long', year:'numeric'});
  calendarGrid.innerHTML = '';
  // start from Sunday index
  const startDay = first.getDay();
  // total slots
  const total = startDay + last.getDate();
  for(let i=0;i<total;i++){
    const cell = document.createElement('div');
    cell.className = 'calendarCell';
    const dayNum = i - startDay + 1;
    if(i < startDay){
      cell.innerHTML = '';
    } else {
      const thisDate = new Date(y,m,dayNum);
      const ds = thisDate.toISOString().slice(0,10);
      cell.innerHTML = `<div class="dateNum">${dayNum}</div><div class="events" data-date="${ds}"></div>`;
      // attach events
      const evBox = cell.querySelector('.events');
      const dayTasks = tasks.filter(t=>t.date === ds);
      dayTasks.forEach(t=>{
        const e = document.createElement('div');
        e.innerText = `${t.title} ${t.done ? '✓' : ''}`;
        e.style.fontSize = '12px';
        e.style.marginBottom = '4px';
        evBox.appendChild(e);
      });
      // click selects date
      cell.onclick = ()=>selectCalendarDate(ds);
    }
    calendarGrid.appendChild(cell);
  }
}
function updateCalendarEvents(){
  // used when tasks change
  if(!calendarGrid) return;
  renderCalendar();
}
function selectCalendarDate(dateStr){
  calendarTasks.innerHTML = '';
  const dayTasks = tasks.filter(t=>t.date === dateStr);
  dayTasks.forEach(t=>{
    const li = document.createElement('li');
    li.className = 'taskItem';
    li.innerHTML = `<div class="center"><div class="title">${t.title}</div><div class="meta small muted">${t.category} • ${t.priority}</div></div>
      <div class="right"><button class="small" onclick="startEditFromCalendar('${t.id}')">Edit</button></div>`;
    calendarTasks.appendChild(li);
  });
}
window.startEditFromCalendar = function(id){ showView('todo'); startEditTask(id); };

// ---- Export / Import ----
function exportJSON(){
  const data = JSON.stringify(tasks, null, 2);
  const blob = new Blob([data],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'tasks.json';
  a.click();
}
function exportCSV(){
  const rows = [['id','title','notes','date','category','priority','done','subtasks']];
  tasks.forEach(t=>{
    rows.push([t.id, t.title.replace(/,/g,' '), (t.notes||'').replace(/,/g,' '), t.date || '', t.category, t.priority, t.done ? '1':'0', (t.subtasks||[]).map(s=>s.title).join('|')]);
  });
  const csv = rows.map(r=>r.join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'tasks.csv';
  a.click();
}
function importJSON(e){
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = ev=>{
    try{
      const imported = JSON.parse(ev.target.result);
      if(Array.isArray(imported)){
        tasks = imported;
        saveAll();
        alert('Imported tasks');
      } else alert('Invalid file');
    }catch(err){
      alert('Error parsing file');
    }
  };
  reader.readAsText(f);
}

// ---- Simple chart ----
function drawChart(){
  const ctx = chartCanvas.getContext('2d');
  ctx.clearRect(0,0,chartCanvas.width,chartCanvas.height);
  const categories = Array.from(new Set(tasks.map(t=>t.category || 'Other')));
  const counts = categories.map(c => tasks.filter(t=>t.category===c).length);
  // draw simple bars
  const w = chartCanvas.width, h = chartCanvas.height;
  const barW = Math.floor(w / Math.max(1,categories.length)) - 10;
  categories.forEach((c,i)=>{
    const x = i * (barW + 10) + 20;
    const max = Math.max(...counts,1);
    const bh = Math.round((counts[i] / max) * (h - 40));
    ctx.fillStyle = '#4caf50';
    ctx.fillRect(x, h - bh - 20, barW, bh);
    ctx.fillStyle = '#333';
    ctx.font = '12px sans-serif';
    ctx.fillText(c, x, h - 4);
    ctx.fillText(counts[i], x, h - bh - 28);
  });
}

// ---- Reminders Checker ----
function startReminderChecker(){
  // ensure notification permission
  if('Notification' in window && Notification.permission !== 'granted'){
    Notification.requestPermission();
  }
  setInterval(checkReminders, 60 * 1000); // every minute
  checkReminders();
}
function checkReminders(){
  const now = new Date();
  tasks.forEach(t=>{
    if(!t.date || t.done) return;
    // default: remind at 9:00am of the date
    const remindAt = new Date(t.date + 'T09:00:00');
    // if due today and within 0..60 minutes, notify
    const diff = (remindAt - now) / 60000;
    if(diff >= 0 && diff < 60 && !t._notified){
      notifyUser(`Upcoming: ${t.title}`, `Due at ${t.date} (${t.category})`);
      t._notified = true;
      saveAll();
    }
  });
}
function notifyUser(title, body){
  if('Notification' in window && Notification.permission === 'granted'){
    new Notification(title, { body });
  } else {
    alert(title + '\n' + body);
  }
}

// ---- UI views ----
function showView(name){
  // hide all views
  [todoView, calendarView, exportView, profileView].forEach(v=>v.classList.add('hidden'));
  navTodo.classList.remove('active');
  navCalendar.classList.remove('active');
  navExport.classList.remove('active');
  navProfile.classList.remove('active');

  if(name === 'todo'){ todoView.classList.remove('hidden'); navTodo.classList.add('active'); }
  else if(name === 'calendar'){ calendarView.classList.remove('hidden'); navCalendar.classList.add('active'); }
  else if(name === 'export'){ exportView.classList.remove('hidden'); navExport.classList.add('active'); drawChart(); }
  else if(name === 'profile'){ profileView.classList.remove('hidden'); navProfile.classList.add('active'); }

  renderTasks();
}

// ---- Helpers for calendar tasks selection
function updateCalendarTasksList(dateStr){
  const dayTasks = tasks.filter(t=>t.date===dateStr);
  calendarTasks.innerHTML = '';
  dayTasks.forEach(t=>{
    const li = document.createElement('li');
    li.className = 'taskItem';
    li.innerHTML = `<div class="center"><div class="title">${t.title}</div><div class="meta small muted">${t.category} • ${t.priority}</div></div>`;
    calendarTasks.appendChild(li);
  });
}

// ---- Kickoff ----
init();
