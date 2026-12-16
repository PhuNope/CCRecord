  function createWidget(el, dump, metadata) {
    if (!el.parentNode) return null;
    const doc = el.ownerDocument || document;
    const widget = doc.createElement('section');
    widget.className = 'cvh-global-record';
    widget.setAttribute('data-cvh-record-class', metadata.className);
    const style = doc.createElement('style');
    style.textContent = STYLE;
    widget.appendChild(style);
    const header = doc.createElement('div');
    header.className = 'cvh-global-header';
    const title = doc.createElement('div');
    title.className = 'cvh-global-title';
    const caret = doc.createElement('span'); caret.className = 'cvh-global-caret'; caret.textContent = '▾';
    const name = doc.createElement('span'); name.className = 'cvh-global-name';
    title.appendChild(caret); title.appendChild(name); header.appendChild(title);
    const sizeLabel = doc.createElement('span'); sizeLabel.className='cvh-global-size-label'; sizeLabel.textContent='SIZE';
    header.appendChild(sizeLabel);
    const size = doc.createElement('input');
    size.className='cvh-global-size'; size.setAttribute('type','number');
    size.setAttribute('min','0'); size.setAttribute('max','128'); size.setAttribute('step','1');
    size.title = 'Number of serialized entries (0–128)';
    header.appendChild(size);
    const plus = doc.createElement('button'); plus.className='cvh-global-button'; plus.textContent='+';
    plus.title='Add entry'; header.appendChild(plus);
    const advancedButton = doc.createElement('button'); advancedButton.className='cvh-global-button';
    advancedButton.textContent='⋯'; advancedButton.title='Native Cocos array editor'; header.appendChild(advancedButton);
    widget.appendChild(header);
    // Warning stays in the property header area, even when rows are collapsed.
    const warning = doc.createElement('div'); warning.className='cvh-global-warning';
    warning.setAttribute('role','alert'); warning.setAttribute('aria-live','polite');
    warning.hidden = true;
    const warningIcon = doc.createElement('span'); warningIcon.className='cvh-global-warning-icon';
    warningIcon.textContent='⚠'; warningIcon.setAttribute('aria-hidden','true');
    const warningText = doc.createElement('span'); warningText.className='cvh-global-warning-text';
    warning.appendChild(warningIcon); warning.appendChild(warningText); widget.appendChild(warning);
    const body = doc.createElement('div'); body.className='cvh-global-body';
    const cols = doc.createElement('div'); cols.className = 'cvh-global-gridhead';
    for (const c of ['KEY', 'VALUE', '']) {const span=doc.createElement('span');span.textContent=c;cols.appendChild(span);}
    body.appendChild(cols);
    const rows = doc.createElement('div'); rows.className = 'cvh-global-rows'; body.appendChild(rows);
    const pager = doc.createElement('div'); pager.className='cvh-global-pagination'; pager.hidden=true;
    const prevPage = doc.createElement('button'); prevPage.className='cvh-global-page-button';
    prevPage.type='button'; prevPage.textContent='Prev'; prevPage.title='Previous page';
    const pageInput = doc.createElement('input'); pageInput.className='cvh-global-page-input';
    pageInput.setAttribute('type','number'); pageInput.setAttribute('min','1');
    pageInput.setAttribute('step','1'); pageInput.setAttribute('aria-label','Go to page');
    const pageTotal = doc.createElement('span'); pageTotal.className='cvh-global-page-total';
    const nextPage = doc.createElement('button'); nextPage.className='cvh-global-page-button';
    nextPage.type='button'; nextPage.textContent='Next'; nextPage.title='Next page';
    pager.appendChild(prevPage); pager.appendChild(pageInput);
    pager.appendChild(pageTotal); pager.appendChild(nextPage); body.insertBefore(pager,cols);
    const advanced = doc.createElement('details'); advanced.className = 'cvh-global-advanced';
    const summary=doc.createElement('summary'); summary.textContent='Native array editor · fallback / reorder';
    advanced.appendChild(summary);
    const native = makeNative(doc, metadata.entries, 'array'); advanced.appendChild(native); body.appendChild(advanced);
    const error = doc.createElement('div'); error.className='cvh-global-error'; error.hidden=true; body.appendChild(error);
    widget.appendChild(body);
    title.addEventListener('click',()=>{
      if (widget.hasAttribute('data-cvh-collapsed')) widget.removeAttribute('data-cvh-collapsed');
      else widget.setAttribute('data-cvh-collapsed','');
    });
    advancedButton.addEventListener('click',()=>{
      widget.removeAttribute('data-cvh-collapsed'); advanced.open=!advanced.open;
    });
    el.parentNode.insertBefore(widget,el.nextSibling);
    const priorDisplay=el.style.getPropertyValue('display');
    const priorPriority=el.style.getPropertyPriority('display');
    el.style.setProperty('display','none','important');
    const record = { el,widget,name,size,rows,pager,prevPage,nextPage,pageInput,pageTotal,page:0,pageStart:-1,
      native,advanced,error,warning,warningText,metadata,busy:false,
      editQueue:Promise.resolve(), pendingEdits:0, failedEdits:0, persistenceUnverified:false, priorDisplay,priorPriority,rowEls:[],ownWrites:new Map(),duplicateCount:0,validationScheduled:false };
    // Scene IPC is asynchronous. Serialize quick Key/Value edits (including
    // + followed by input) so a second event never races the first set-property.
    const enqueue = (operation, change) => {
      record.pendingEdits++;
      record.editQueue = record.editQueue.then(() => {
        if (active.get(el) !== record || !el.isConnected) return false;
        return change();
      }).catch((error) => {
        record.failedEdits++;
        reportEditError(record, operation, error);
        return false;
      }).finally(() => { record.pendingEdits--; });
      return record.editQueue;
    };
    record.enqueue = enqueue;
    active.set(el,record);
    const goToPage = (requested) => {
      const count = record.metadata?.cells?.length ?? 0;
      const pages = Math.max(1,Math.ceil(count / PAGE_SIZE));
      const target = Number(requested);
      if (!Number.isSafeInteger(target) || target < 1 || target > pages) {
        pageInput.value = String(record.page + 1);
        return;
      }
      if (target === record.page + 1) return;
      // Commit a native input's change-on-blur before replacing its row.
      const focused = deepFocusedElement(doc);
      if (focused && containsComposedElement(rows,focused)) focused.blur?.();
      void enqueue('page navigation', () => {
        record.page = target - 1;
        const latest = extract(record.el.dump);
        if (latest) syncWidget(record.el,record.el.dump,latest);
        return true;
      });
    };
    prevPage.addEventListener('click',(ev)=>{ev.stopPropagation?.();goToPage(record.page);});
    nextPage.addEventListener('click',(ev)=>{ev.stopPropagation?.();goToPage(record.page+2);});
    pageInput.addEventListener('change',(ev)=>{ev.stopPropagation?.();goToPage(pageInput.value);});
    pageInput.addEventListener('keydown',(ev)=>{
      if (ev.key === 'Enter') { ev.stopPropagation?.(); goToPage(pageInput.value); pageInput.blur?.(); }
    });
    // Native ui-prop controls emit change-dump; refresh the warning after the
    // current edit propagates to the Cocos dump (without altering the edit).
    // Catch ALL nested change-dump events, including internals emitted by
    // Cocos native subcontrols, before they can propagate to Inspector.
    widget.addEventListener('change-dump', (ev) => {
      preventChildCommit(ev);
      scheduleValidation(record);
    });
    widget.addEventListener('change', (ev) => { ev.stopPropagation?.(); scheduleValidation(record); });
    native.addEventListener('change-dump', (ev) => {
      ev.stopPropagation?.();
      record.error.hidden = true;
      const changeDump = cloneDump(native.dump);
      void enqueue('native array edit',()=>handleNativeArrayEdit(record, changeDump));
    });
    const updateSize=(n)=>enqueue('size change', async()=>{
      error.hidden=true;
      size.disabled=true;
      plus.disabled=true;
      try {
        await resizeRecord(record,n);
        const latest=extract(record.el.dump);
        if (latest) {
          if (n > 0 && n > (record.page + 1) * PAGE_SIZE) record.page = Math.ceil(n/PAGE_SIZE)-1;
          syncWidget(record.el,record.el.dump,latest);
        }
      } catch(err) {
        advanced.open=true;
        throw err;
      } finally {
        size.disabled=false;
        plus.disabled=false;
        size.value=String(extract(record.el.dump)?.entries?.value?.length ?? 0);
      }
    });
    size.addEventListener('change',(ev)=>{ev.stopPropagation?.();void updateSize(Number(size.value));});
    plus.addEventListener('click',(ev)=>{ev.stopPropagation?.();void updateSize((extract(record.el.dump)?.entries?.value?.length||0)+1);});
    return record;
  }
  // Native Cocos controls can place the real input several Shadow DOM levels
  // below ui-prop. contains(document.activeElement) only sees the shadow host,
  // so it incorrectly concludes the user has stopped typing and re-renders
  // the field with an older Scene value. Follow composed ancestry instead.
  function deepFocusedElement(doc) {
    let focused = doc?.activeElement;
    for (let depth = 0; depth < 16 && focused?.shadowRoot?.activeElement; depth++) {
      focused = focused.shadowRoot.activeElement;
    }
    return focused;
  }

  function containsComposedElement(ancestor, element) {
    for (let node = element, depth = 0; node && depth < 40; depth++) {
      if (node === ancestor) return true;
      node = node.parentNode || node.host || node.getRootNode?.()?.host || null;
    }
    return false;
  }

  function syncWidget(el,dump,metadata,refreshBaselines=false) {
    if (stopped || !el || !el.parentNode) return;
    let state=active.get(el);
    if (state && (state.widget.parentNode!==el.parentNode || state.widget.previousSibling!==el)) {
      restore(el);state=null;
    }
    if (!state) state=createWidget(el,dump,metadata);
    if (!state) return;
    state.metadata=metadata;
    const desiredName=dump.displayName||dump.name||metadata.className.replace(/^CVHRecord_/, '');
    if (state.name.textContent!==desiredName) state.name.textContent=desiredName;
    if (el.style.getPropertyValue('display')!=='none' || el.style.getPropertyPriority('display')!=='important') {
      el.style.setProperty('display','none','important');
    }
    const sizeFocused = state.size===document.activeElement;
    if (!sizeFocused && Array.isArray(metadata.entries.value)) state.size.value=String(metadata.entries.value.length);
    const count = Array.isArray(metadata.cells) ? metadata.cells.length : 0;
    const pageCount = Math.max(1,Math.ceil(count/PAGE_SIZE));
    state.page = Math.min(Math.max(0,state.page),pageCount-1);
    const pageStart = state.page * PAGE_SIZE;
    state.pager.hidden = !Array.isArray(metadata.cells) || pageCount <= 1;
    state.prevPage.disabled = state.page === 0;
    state.nextPage.disabled = state.page >= pageCount-1;
    state.pageInput.setAttribute('max',String(pageCount));
    if (state.pageInput !== document.activeElement) state.pageInput.value = String(state.page+1);
    state.pageTotal.textContent = '/ '+pageCount+' ('+count+' items)';
    if (!Array.isArray(metadata.cells)) {
      state.rows.replaceChildren();state.rowEls=[];state.pageStart=-1;
      const hint=document.createElement('div');hint.className='cvh-global-empty';
      hint.textContent='Unknown entry metadata · use native array editor';
      state.rows.appendChild(hint);
      state.advanced.open=true;
    } else {
      const cells=metadata.cells;
      if (!cells.length) {
        if (state.rowEls.length || !state.rows.querySelector('.cvh-global-empty')) {
          const hint=document.createElement('div');hint.className='cvh-global-empty';
          hint.textContent='No entries · change SIZE or press +';state.rows.replaceChildren(hint);state.rowEls=[];state.pageStart=0;
        }
      } else {
        const visibleCells=cells.slice(pageStart,pageStart+PAGE_SIZE);
        if (state.pageStart!==pageStart || state.rowEls.length!==visibleCells.length || state.rowEls.some((r)=>!r.row.isConnected)) {
          const built=[];const frag=document.createDocumentFragment();
          for (let offset=0;offset<visibleCells.length;offset++) {
            const i=pageStart+offset;
            const row=document.createElement('div');row.className='cvh-global-row';const props=[];
            for (let c=0;c<2;c++) {
              const cell=document.createElement('div');cell.className='cvh-global-cell';
              const prop=makeNative(document, cells[i][c], c===0?'key':'value');
              prop.setAttribute('no-label','');cell.appendChild(prop);row.appendChild(cell);props.push(prop);
              const fieldIndex = i;
              const fieldName = c === 0 ? 'key' : 'value';
              prop.addEventListener('change-dump', (ev) => {
                ev.stopPropagation?.();
                state.error.hidden = true;
                const proposed = cloneDump(prop.dump);
                void state.enqueue('field edit', () => updateField(state, fieldIndex, fieldName, proposed));
              });
            }
            const del=document.createElement('button');
            del.className='cvh-global-delete';
            del.setAttribute('type','button');
            del.setAttribute('aria-label', 'Delete entry ' + (i + 1));
            del.title='Delete entry ' + (i + 1);
            del.textContent='×';
            del.addEventListener('click', (event) => {
              event?.stopPropagation?.();
              state.error.hidden=true;
              void state.enqueue('delete entry', () => deleteEntry(state,i)).then((ok) => {
                if (!ok && !state.error.hidden) state.advanced.open=true;
              });
            });
            row.appendChild(del);
            frag.appendChild(row);built.push({index:i,row,props,del,
              snapshots: cells[i].map((field) => cloneDump(field.value))});
          }
          state.rows.replaceChildren(frag);state.rowEls=built;state.pageStart=pageStart;
        }
        const focused=deepFocusedElement(document);
        state.rowEls.forEach((r)=>{
          const i=r.index;
          for (let j=0;j<2;j++) {
            const prop = r.props[j];
            // Never reset a live ui-prop while it is focused, while an IPC
            // write is in progress, or when newer input has been enqueued.
            // Otherwise a refresh can erase characters not yet committed.
            if (containsComposedElement(prop, focused)) { skippedFocus++; continue; }
            if (prop.dump && (state.busy || (state.pendingEdits > 0 &&
                changedValueLeaves(r.snapshots[j], prop.dump.value).length > 0))) {
              skippedFocus++; continue;
            }
            // Scene query/render can echo OUR previously accepted revision.
            // Do not rewind the baseline/visible field to that stale revision.
            if (refreshBaselines && isStaleOwnCell(state, i, j === 0 ? 'key' : 'value',
                cells[i][j].value, r.snapshots[j])) {
              skippedFocus++; continue;
            }
            if (refreshBaselines && !state.busy) {
              r.snapshots[j] = cloneDump(cells[i][j].value);
            }
            try {prop.render(cloneDump(cells[i][j]));}
            catch(e){ lastError='field render: '+String(e); }
          }
        });
      }
    }
    const focusedNative=deepFocusedElement(document);
    if (!containsComposedElement(state.native, focusedNative) && !state.busy) {
      try {state.native.render(cloneDump(metadata.entries));}catch(e){ lastError='array render: '+String(e); }
    }
    updateDuplicateWarning(state);
    recognized++;
  }
