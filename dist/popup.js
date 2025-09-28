(function(){
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const labelInput = $('#labelInput');
  const valueInput = $('#valueInput');
  const searchInput = $('#searchInput');
  const addButton = $('#addButton');
  const cancelEditBtn = document.getElementById('cancelEdit');
  const toggleFormBtn = $('#toggleForm');
  const loadingState = $('#loadingState');
  const emptyState = $('#emptyState');
  const entriesList = $('#entriesList');
  const toastContainer = $('#toastContainer');
  const addForm = document.getElementById('addForm');
  const fab = document.getElementById('fab');

  let entries = [];
  let isLoading = true;
  let filterText = '';
  let openMenuCardId = null;
  let editingId = null;

  document.addEventListener('DOMContentLoaded', () => {
    wireEvents();
    loadEntries();
  });

  function wireEvents(){
    addButton.addEventListener('click', handleAddEntry);
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', cancelEdit);
    if (toggleFormBtn) toggleFormBtn.addEventListener('click', toggleForm);
    if (fab) fab.addEventListener('click', toggleForm);
    labelInput.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); valueInput.focus(); } });
    valueInput.addEventListener('keydown', (e) => { if(e.key === 'Enter'){ e.preventDefault(); handleAddEntry(); } });
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        filterText = (searchInput.value || '').toLowerCase();
        render();
      });
    }
    // Close menus on outside click
    document.addEventListener('click', (e) => {
      // If click is inside a menu or its button, ignore
      if (e.target.closest('.menu') || e.target.closest('.options-btn')) return;
      if (openMenuCardId) {
        openMenuCardId = null;
        render();
      }
    });
  }

  function toggleForm(){
    const isHidden = addForm.classList.contains('hidden');
    addForm.classList.toggle('hidden', !isHidden);
    if (isHidden) {
      // Opening: focus label
      setTimeout(() => labelInput.focus(), 0);
    }
  }

  async function loadEntries(){
    try {
      const result = await chrome.storage.local.get(['entries']);
      entries = (result.entries || []).map(e => ({
        pinned: false,
        order: 0,
        ...e
      }));
      // Ensure stable order indices
      entries = applyOrdering(entries);
    } catch(err){
      showToast('Failed to load entries', 'error');
      console.error(err);
    } finally {
      isLoading = false;
      render();
    }
  }

  async function saveEntries(next){
    try {
      const normalized = applyOrdering(next);
      await chrome.storage.local.set({ entries: normalized });
      entries = normalized;
    } catch(err){
      showToast('Failed to save', 'error');
      console.error(err);
    } finally {
      render();
    }
  }

  function applyOrdering(list){
    // Pinned first, then by order, then by createdAt desc as fallback
    const withOrder = list.map((e, idx) => ({ ...e, order: typeof e.order === 'number' ? e.order : idx }));
    withOrder.sort((a,b) => {
      if ((b.pinned?1:0) !== (a.pinned?1:0)) return (b.pinned?1:0) - (a.pinned?1:0);
      if (a.order !== b.order) return a.order - b.order;
      return (b.createdAt||0) - (a.createdAt||0);
    });
    return withOrder.map((e, idx) => ({ ...e, order: idx }));
  }

  function showToast(message, type){
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'toast-error' : 'toast-success'}`;
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => { el.remove(); }, 2200);
  }

  function truncate(text, max = 120){
    if(!text) return '';
    return text.length <= max ? text : text.slice(0, max) + '…';
  }

  async function handleAddEntry(){
    const label = (labelInput.value || '').trim();
    const value = (valueInput.value || '').trim();

    if(!label || !value){
      showToast('Please enter label and value', 'error');
      return;
    }

    if (editingId) {
      // Update existing
      const updated = entries.map(e => e.id === editingId ? { ...e, label, value } : e);
      editingId = null;
      addButton.textContent = 'Add Entry';
      if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
      await saveEntries(updated);
      showToast('Saved changes', 'success');
    } else {
      // Create new
      const newEntry = {
        id: String(Date.now()),
        label,
        value,
        createdAt: Date.now(),
        pinned: false,
        order: 0
      };
      await saveEntries([newEntry, ...entries]);
      showToast('Entry added', 'success');
    }

    labelInput.value = '';
    valueInput.value = '';
    labelInput.focus();
  }

  function cancelEdit(){
    editingId = null;
    addButton.textContent = 'Add Entry';
    if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
    labelInput.value = '';
    valueInput.value = '';
  }

  async function handleDelete(id){
    const next = entries.filter(e => e.id !== id);
    await saveEntries(next);
    showToast('Entry deleted', 'success');
  }

  async function handleCopy(text){
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied!', 'success');
    } catch(err){
      showToast('Copy failed', 'error');
      console.error(err);
    }
  }

  async function handlePinToggle(id){
    const next = entries.map(e => e.id === id ? { ...e, pinned: !e.pinned } : e);
    await saveEntries(next);
    showToast(next.find(e => e.id === id)?.pinned ? 'Pinned' : 'Unpinned', 'success');
  }

  function startEdit(entry){
    openMenuCardId = null;
    editingId = entry.id;
    // Open the shared form, prefill values and switch button text
    if (addForm.classList.contains('hidden')) addForm.classList.remove('hidden');
    labelInput.value = entry.label;
    valueInput.value = entry.value;
    addButton.textContent = 'Save Changes';
    if (cancelEditBtn) cancelEditBtn.classList.remove('hidden');
    setTimeout(() => labelInput.focus(), 0);
  }

  function handleDragStart(e, entry){
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', entry.id);
    e.currentTarget.classList.add('dragging');
  }
  function handleDragOver(e){
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }
  async function handleDrop(e, overEntry){
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');
    if (!draggedId || draggedId === overEntry.id) return;
    const draggedIndex = entries.findIndex(x => x.id === draggedId);
    const overIndex = entries.findIndex(x => x.id === overEntry.id);
    if (draggedIndex < 0 || overIndex < 0) return;
    const arr = entries.slice();
    const [moved] = arr.splice(draggedIndex, 1);
    arr.splice(overIndex, 0, moved);
    await saveEntries(arr.map((e, idx) => ({ ...e, order: idx })));
  }
  function handleDragEnd(e){
    e.currentTarget.classList.remove('dragging');
  }

  function render(){
    // Loading
    loadingState.classList.toggle('hidden', !isLoading);

    // Empty
    const isEmpty = !isLoading && entries.length === 0;
    emptyState.classList.toggle('hidden', !isEmpty);

    // List
    entriesList.classList.toggle('hidden', isLoading || isEmpty);

    if(isLoading || isEmpty) return;

    entriesList.innerHTML = '';

    const visible = entries.filter(e => {
      if (!filterText) return true;
      const hay = `${e.label}\n${e.value}`.toLowerCase();
      return hay.includes(filterText);
    });

    visible.forEach(entry => {
      const card = document.createElement('div');
      card.className = 'card' + (entry.pinned ? ' pinned' : '');
      card.setAttribute('data-id', entry.id);
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', (ev) => {
        if (ev.target.closest('.icon-btn') || ev.target.closest('.menu')) {
          ev.preventDefault();
          return;
        }
        handleDragStart(ev, entry);
      });
      card.addEventListener('dragover', handleDragOver);
      card.addEventListener('drop', (ev) => handleDrop(ev, entry));
      card.addEventListener('dragend', handleDragEnd);

      const content = document.createElement('div');
      content.className = 'content';
      const isEditing = false; // cards remain static; shared form handles editing
      if (!isEditing) {
        const title = document.createElement('h3');
        title.className = 'card-title';
        title.textContent = entry.label;
        if (entry.pinned){
          const pinBadge = document.createElement('span');
          pinBadge.className = 'pin-badge';
          pinBadge.textContent = 'PINNED';
          title.appendChild(pinBadge);
        }
        const val = document.createElement('div');
        val.className = 'card-value';
        val.textContent = truncate(entry.value);
        content.appendChild(title);
        content.appendChild(val);
      } else {
        const fields = document.createElement('div');
        fields.className = 'edit-fields';
        const labelRow = document.createElement('div');
        const labelInputEdit = document.createElement('input');
        labelInputEdit.value = entry.label;
        labelRow.appendChild(labelInputEdit);
        const valueRow = document.createElement('div');
        const valueInputEdit = document.createElement('textarea');
        valueInputEdit.rows = 3;
        valueInputEdit.value = entry.value;
        valueRow.appendChild(valueInputEdit);
        const buttonsRow = document.createElement('div');
        buttonsRow.className = 'edit-row';
        const saveBtn = document.createElement('button');
        saveBtn.className = 'small-btn save';
        saveBtn.textContent = 'Save';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'small-btn';
        cancelBtn.textContent = 'Cancel';
        buttonsRow.appendChild(saveBtn);
        buttonsRow.appendChild(cancelBtn);
        fields.appendChild(labelRow);
        fields.appendChild(valueRow);
        fields.appendChild(buttonsRow);
        content.appendChild(fields);

        saveBtn.addEventListener('click', async () => {
          const updated = entries.map(e => e.id === entry.id ? { ...e, label: labelInputEdit.value.trim(), value: valueInputEdit.value.trim() } : e);
          editingId = null;
          await saveEntries(updated);
          showToast('Saved', 'success');
        });
        cancelBtn.addEventListener('click', () => {
          editingId = null;
          render();
        });
      }

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const dragHandle = document.createElement('span');
      dragHandle.className = 'drag-handle';
      dragHandle.title = 'Drag to reorder';
      dragHandle.textContent = '⋮⋮';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'icon-btn';
      copyBtn.title = 'Copy value';
      copyBtn.innerHTML = svgCopy();
      copyBtn.addEventListener('click', () => handleCopy(entry.value));

      if (true) {
        const menuBtn = document.createElement('button');
        menuBtn.className = 'icon-btn options-btn';
        menuBtn.title = 'Options';
        menuBtn.innerHTML = svgMenu();
        const menu = document.createElement('div');
        menu.className = 'menu';
        const editItem = document.createElement('button');
        editItem.innerHTML = svgEdit() + '<span class="label">Edit</span>';
        editItem.addEventListener('click', () => startEdit(entry));
        const pinItem = document.createElement('button');
        pinItem.innerHTML = svgPin(entry.pinned) + `<span class=\"label\">${entry.pinned ? 'Unpin' : 'Pin'}</span>`;
        pinItem.addEventListener('click', () => handlePinToggle(entry.id));
        const deleteItem = document.createElement('button');
        deleteItem.innerHTML = svgTrash() + '<span class="label">Delete</span>';
        deleteItem.addEventListener('click', () => handleDelete(entry.id));
        menu.appendChild(editItem);
        menu.appendChild(pinItem);
        menu.appendChild(deleteItem);
        menuBtn.appendChild(menu);
        // Toggle on click; ensure only one open at a time, avoid full re-render flicker
        menuBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const container = document.getElementById('app');
          if (openMenuCardId === entry.id) {
            openMenuCardId = null;
            menu.classList.remove('open');
            card.classList.remove('menu-open');
            container.classList.remove('actions-hidden');
          } else {
            // Close any other open menus
            $$('.menu.open').forEach(m => m.classList.remove('open'));
            $$('.card.menu-open').forEach(c => c.classList.remove('menu-open'));
            openMenuCardId = entry.id;
            menu.classList.add('open');
            card.classList.add('menu-open');
            container.classList.add('actions-hidden');
          }
        });
        actions.appendChild(menuBtn);
        if (openMenuCardId === entry.id) {
          menu.classList.add('open');
          card.classList.add('menu-open');
        }
      }

      actions.appendChild(dragHandle);
      actions.appendChild(copyBtn);

      card.appendChild(content);
      card.appendChild(actions);

      // Note: menu open state handled during click without full re-render
      entriesList.appendChild(card);
    });

    // If a menu is open, hide actions on other cards
    const container = document.getElementById('app');
    if (openMenuCardId) {
      container.classList.add('actions-hidden');
    } else {
      container.classList.remove('actions-hidden');
    }
  }

  function svgCopy(){
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
  }
  function svgTrash(){
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg>';
  }
  function svgMenu(){
    return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>';
  }
  function svgPin(active){
    const color = active ? 'currentColor' : 'none';
    const stroke = 'currentColor';
    return `<svg class="icon" viewBox="0 0 24 24" fill="${color}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l5 5-7 7-4 1 1-4 7-7z"></path><path d="M2 22l6-6"></path></svg>`;
  }
  function svgEdit(){
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
  }
})();
