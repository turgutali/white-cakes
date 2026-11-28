/** White Cakes — Google Sheets bound Apps Script. Run setup once as owner. */
const SHEETS = {
  Orders: ['id','orderDate','customer','contact','address','channel','product','quantity','unitPrice','deliveryFee','cakeText','details','photo','dueDate','dueTime','fulfillment','status','notes','sourceRef','sourceInquiryId'],
  WebsiteInquiries: ['sourceId','receivedAt','formId','customerName','phone','email','product','size','flavor','dueDate','fulfillment','address','cakeMessage','icingColor','decorationColor','designDescription','notes','photoUrl','status','reviewedAt','reviewedBy','convertedOrderId'],
  InquiryAudit: ['id','sourceId','changedAt','changedBy','beforeStatus','afterStatus','convertedOrderId'],
  OrderAudit: ['id','orderId','changedAt','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  Payments: ['id','orderId','date','amount','method','screenshot'],
  PaymentAudit: ['id','paymentId','changedAt','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  Refunds: ['id','orderId','date','amount','method','screenshot','reason'],
  Expenses: ['id','date','category','description','supplier','quantity','amount','method','receipt'],
  ExpenseAudit: ['id','expenseId','changedAt','action','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  InventoryItemAudit: ['id','itemId','changedAt','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  InventoryAudit: ['id','movementId','changedAt','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  Products: ['name','price'],
  Inventory: ['id','name','category','unit','quantity','minimum','unitCost','supplier','updatedAt','notes'],
  StockMovements: ['id','itemId','itemName','date','type','quantity','unitCost','amount','supplier','method','receipt','notes','orderId','expenseId','reversalOf'],
  Recipes: ['id','product','itemId','quantity','unit'],
  RecipeAudit: ['id','product','recipeId','itemId','changedAt','action','reason','changedBy','beforeJson','afterJson','status','errorMessage'],
  RecipeStatus: ['product','ready']
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  assertWorkbookOwner_(ss.getId());
  for (const [name, headers] of Object.entries(SHEETS)) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange('A:Z').setNumberFormat('@');
      sh.appendRow(headers);
      sh.setFrozenRows(1);
    } else {
      const existingHeaders = (sh.getDataRange().getValues()[0] || []).map(value => String(value || ''));
      headers.forEach(header => {
        if (!existingHeaders.includes(header)) {
          sh.getRange(1, existingHeaders.length + 1).setValue(header);
          existingHeaders.push(header);
        }
      });
    }
  }
  const products = ss.getSheetByName('Products');
  if (products.getLastRow() === 1) products.getRange(2, 1, 8, 2).setValues([
    ['Bento Cake',150],['Christmas Vintage 6-inch',650],['12 Cupcakes',550],['6-inch Cake',650],
    ['8-inch Cake',929],['2-Tier Cake',1579],['Bouquet/Tulle Cake',1000],['Other',0]
  ]);
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'dailyBackup_')) {
    ScriptApp.newTrigger('dailyBackup_').timeBased().everyDays(1).atHour(3).create();
  }
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('White Cakes').addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}
function sheet_(name) {
  if (!SHEETS[name]) throw Error('Invalid table');
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw Error('Run setup() from the workbook owner account before using the app');
  return SpreadsheetApp.openById(id).getSheetByName(name);
}
function read_(name) {
  const values = sheet_(name).getDataRange().getValues();
  const headers = values.shift() || [];
  return values.filter(row => row[0] !== '').map(row => Object.fromEntries(headers.map((key, i) => [
    key, row[i] instanceof Date ? Utilities.formatDate(row[i], 'Asia/Manila', 'yyyy-MM-dd') : row[i]
  ])));
}
function db() {
  return {
    orders: read_('Orders'), payments: read_('Payments'), refunds: read_('Refunds'), expenses: read_('Expenses'), products: read_('Products'),
    websiteInquiries: read_('WebsiteInquiries'), inquiryAudit: read_('InquiryAudit'),
    inventory: read_('Inventory'), stockMovements: read_('StockMovements'), recipes: read_('Recipes'), recipeStatus: read_('RecipeStatus'), recipeAudit: read_('RecipeAudit'), inventoryItemAudit:read_('InventoryItemAudit')
  };
}
function add_(name, object) {
  const sh=sheet_(name),headers=(sh.getDataRange().getValues()[0]||[]).map(String);
  sh.appendRow(headers.map(key=>safeSheetValue_(object[key]??'')));
}
function removeById_(name, id) {
  const sh=sheet_(name),rows=sh.getDataRange().getValues();
  const index=rows.findIndex((row,i)=>i>0&&String(row[0])===String(id));
  if(index>0)sh.deleteRow(index+1);
}
function safeSheetValue_(value) {
  if (typeof value !== 'string') return value == null ? '' : value;
  return /^[\s]*[=+@\-]/.test(value) ? "'"+value : value;
}
function update_(name, id, object) {
  const sh = sheet_(name), values = sh.getDataRange().getValues();
  const index = values.findIndex((row, i) => i > 0 && String(row[0]) === String(id));
  if (index < 0) throw Error('Record not found');
  sh.getRange(index + 1, 1, 1, values[0].length).setValues([values[0].map(key => safeSheetValue_(object[key] ?? ''))]);
}
function applyAuditedUpdate_(recordSheet, beforeRecord, afterRecord, auditSheet, audit) {
  try {
    update_(recordSheet,beforeRecord.id,afterRecord);
    audit.status='Applied';
    update_(auditSheet,audit.id,audit);
  } catch(error) {
    const originalMessage=String(error&&error.message||error),rollbackErrors=[];
    try { update_(recordSheet,beforeRecord.id,beforeRecord); } catch(rollbackError) { rollbackErrors.push(recordSheet+': '+String(rollbackError&&rollbackError.message||rollbackError)); }
    audit.status='Failed';
    audit.errorMessage=cleanText_(rollbackErrors.length?originalMessage+'; rollback errors: '+rollbackErrors.join(' | '):originalMessage,'Error',false,500);
    try { update_(auditSheet,audit.id,audit); } catch(_) {}
    if(rollbackErrors.length)throw Error('Record update failed; rollback could not be completed. Original error: '+originalMessage+'; rollback errors: '+rollbackErrors.join(' | '));
    throw error;
  }
}
function newId_() { return Utilities.getUuid(); }
function assertWorkbookOwner_(spreadsheetId) {
  const id = spreadsheetId || PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw Error('Run setup from the workbook owner account first');
  const fileOwner = DriveApp.getFileById(id).getOwner();
  const ownerEmail = fileOwner && fileOwner.getEmail ? String(fileOwner.getEmail()).trim().toLowerCase() : '';
  const userEmail = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!ownerEmail || !userEmail || ownerEmail !== userEmail) throw Error('Only the spreadsheet owner can run setup');
}
function cleanText_(value, field, required, maxLength) {
  const text = String(value == null ? '' : value).trim();
  if (required && !text) throw Error(field + ' is required');
  if (text.length > (maxLength || 500)) throw Error(field + ' is too long');
  return text;
}
function validChoice_(value, choices, field) {
  const text = String(value == null ? '' : value).trim();
  if (!choices.includes(text)) throw Error('Invalid ' + field);
  return text;
}
function validDate_(value, field) {
  const date = String(value == null ? '' : value).trim();
  if (!isIsoDate_(date)) throw Error('Invalid ' + field);
  return date;
}
function positiveNumber_(value, field, allowZero) {
  const number = Number(value);
  if (!Number.isFinite(number) || (allowZero ? number < 0 : number <= 0)) throw Error('Invalid ' + field);
  return number;
}
function moneyCents_(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) : NaN;
}
function saveOrder(order) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    order.customer = cleanText_(order.customer, 'Customer', true, 160);
    order.contact = cleanText_(order.contact, 'Contact', false, 160);
    order.address = cleanText_(order.address, 'Delivery address', false, 1000);
    order.product = cleanText_(order.product, 'Product', true, 160);
    order.channel = validChoice_(order.channel, ['Facebook','Instagram','Messenger','TikTok','Phone','Walk-in','B2B','Website','Other'], 'channel');
    order.fulfillment = validChoice_(order.fulfillment, ['Pickup Lahug','Delivery'], 'fulfillment');
    order.status = validChoice_(order.status, ['Confirmed','In progress','Ready','Delivered','Cancelled'], 'status');
    order.orderDate = validDate_(order.orderDate, 'order date');
    order.dueDate = validDate_(order.dueDate, 'due date');
    if (order.dueDate < order.orderDate) throw Error('Due date cannot be before the order date');
    order.dueTime = cleanText_(order.dueTime, 'Due time', false, 10);
    if (order.dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(order.dueTime)) throw Error('Invalid due time');
    order.cakeText = cleanText_(order.cakeText, 'Cake text', false, 160);
    order.details = cleanText_(order.details, 'Order details', false, 2000);
    order.notes = cleanText_(order.notes, 'Notes', false, 2000);
    if (!read_('Products').some(row => String(row.name) === order.product)) throw Error('Choose a product in Settings first');
    order.quantity = positiveNumber_(order.quantity, 'quantity', false);
    order.unitPrice = positiveNumber_(order.unitPrice, 'unit price', true);
    order.deliveryFee = positiveNumber_(order.deliveryFee || 0, 'delivery fee', true);
    if (!Number.isInteger(order.quantity)) throw Error('Quantity must be a whole number');
    if (Math.abs(order.unitPrice * 100 - moneyCents_(order.unitPrice)) > 1e-7 || Math.abs(order.deliveryFee * 100 - moneyCents_(order.deliveryFee)) > 1e-7) throw Error('Prices must have no more than two decimal places');
    order.photo = cleanText_(order.photo, 'Photo URL', false, 2000);
    if (order.id) {
      const existing=read_('Orders').find(row => String(row.id) === String(order.id));
      if (!existing) throw Error('Order not found');
      order.sourceRef = existing.sourceRef || '';
      order.sourceInquiryId = existing.sourceInquiryId || '';
      const paid = netPaidCentsForOrder_(order.id);
      if (paid > moneyCents_(order.quantity * order.unitPrice + order.deliveryFee)) throw Error('Total is below recorded payments');
      const reason=cleanText_(order.reason,'Correction reason',true,500);
      const beforeJson=orderSnapshot_(existing),afterJson=orderSnapshot_(order);
      if(beforeJson===afterJson)throw Error('No changes to save');
      delete order.reason;
      const audit={id:newId_(),orderId:order.id,changedAt:Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),reason,changedBy:String(Session.getEffectiveUser().getEmail()||'Unknown'),beforeJson,afterJson,status:'Pending',errorMessage:''};
      add_('OrderAudit',audit);
      applyAuditedUpdate_('Orders',existing,order,'OrderAudit',audit);
    } else {
      order.sourceRef = cleanText_(order.sourceRef, 'Source reference', false, 160);
      if (order.sourceRef && read_('Orders').some(row => String(row.sourceRef || '') === order.sourceRef)) throw Error('Duplicate source reference');
      order.sourceInquiryId = cleanText_(order.sourceInquiryId, 'Website inquiry ID', false, 100);
      let inquiry = null;
      if (order.sourceInquiryId) {
        inquiry = read_('WebsiteInquiries').find(row => String(row.sourceId) === order.sourceInquiryId);
        if (!inquiry) throw Error('Website inquiry not found');
        const linkedOrder = read_('Orders').find(row => String(row.sourceInquiryId || '') === order.sourceInquiryId);
        if (linkedOrder) {
          if (String(inquiry.status) === 'Converted' && String(inquiry.convertedOrderId || '') !== String(linkedOrder.id)) throw Error('Inquiry is linked to a different order');
          const changedAt=Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),changedBy=String(Session.getEffectiveUser().getEmail()||'Unknown'),statusNeedsUpdate=String(inquiry.status)!=='Converted'||String(inquiry.convertedOrderId||'')!==String(linkedOrder.id);
          const beforeStatus=String(inquiry.status)==='Converted'?'Recovered':String(inquiry.status||'New');
          const conversionAudited=read_('InquiryAudit').some(row => String(row.sourceId) === order.sourceInquiryId && row.afterStatus === 'Converted' && String(row.convertedOrderId) === String(linkedOrder.id));
          const recoveryAudit={id:newId_(),sourceId:order.sourceInquiryId,changedAt,changedBy,beforeStatus,afterStatus:'Converted',convertedOrderId:linkedOrder.id};
          try{if(statusNeedsUpdate)update_('WebsiteInquiries',order.sourceInquiryId,{...inquiry,status:'Converted',reviewedAt:changedAt,reviewedBy:changedBy,convertedOrderId:linkedOrder.id});if(!conversionAudited)add_('InquiryAudit',recoveryAudit)}
          catch(error){const rollbackErrors=[],message=String(error&&error.message||error);try{removeById_('InquiryAudit',recoveryAudit.id)}catch(e){rollbackErrors.push('InquiryAudit: '+String(e&&e.message||e))}if(statusNeedsUpdate)try{update_('WebsiteInquiries',order.sourceInquiryId,inquiry)}catch(e){rollbackErrors.push('WebsiteInquiries: '+String(e&&e.message||e))}if(rollbackErrors.length)throw Error('Inquiry conversion recovery failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
          return linkedOrder.id;
        }
        if (!['New','Contacted'].includes(String(inquiry.status))) throw Error('Website inquiry is not available for conversion');
      }
      order.id = 'WC-' + Utilities.getUuid().slice(0, 8).toUpperCase();
      if (inquiry) {
        const changedAt=Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),changedBy=String(Session.getEffectiveUser().getEmail()||'Unknown');
        const updated={...inquiry,status:'Converted',reviewedAt:changedAt,reviewedBy:changedBy,convertedOrderId:order.id};
        const inquiryAudit={id:newId_(),sourceId:order.sourceInquiryId,changedAt,changedBy,beforeStatus:inquiry.status,afterStatus:'Converted',convertedOrderId:order.id};
        try { add_('Orders',order);update_('WebsiteInquiries',order.sourceInquiryId,updated);add_('InquiryAudit',inquiryAudit); }
        catch(error) {
          const rollbackErrors=[],message=String(error&&error.message||error);
          try{removeById_('InquiryAudit',inquiryAudit.id)}catch(e){rollbackErrors.push('InquiryAudit: '+String(e&&e.message||e))}
          try{update_('WebsiteInquiries',order.sourceInquiryId,inquiry)}catch(e){rollbackErrors.push('WebsiteInquiries: '+String(e&&e.message||e))}
          try{removeById_('Orders',order.id)}catch(e){rollbackErrors.push('Orders: '+String(e&&e.message||e))}
          if(rollbackErrors.length)throw Error('Inquiry conversion failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));
          throw error;
        }
      } else add_('Orders', order);
    }
    return order.id;
  } finally { lock.releaseLock(); }
}
function orderSnapshot_(order){
  return JSON.stringify({orderDate:order.orderDate,customer:order.customer,contact:order.contact,address:order.address||'',channel:order.channel,product:order.product,quantity:Number(order.quantity),unitPrice:Number(order.unitPrice),deliveryFee:Number(order.deliveryFee),cakeText:order.cakeText||'',details:order.details||'',photo:order.photo||'',dueDate:order.dueDate,dueTime:order.dueTime||'',fulfillment:order.fulfillment,status:order.status,notes:order.notes||'',sourceInquiryId:order.sourceInquiryId||''});
}
function getOrderHistory(orderId){
  const id=cleanText_(orderId,'Order ID',true,100);
  if(!read_('Orders').some(order=>String(order.id)===id))throw Error('Order not found');
  return read_('OrderAudit').filter(row=>String(row.orderId)===id).sort((a,b)=>String(b.changedAt).localeCompare(String(a.changedAt)));
}
function setWebsiteInquiryStatus(input) {
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try {
    const sourceId=cleanText_(input.sourceId,'Inquiry ID',true,100),status=validChoice_(input.status,['New','Contacted','Closed'],'inquiry status');
    const inquiry=read_('WebsiteInquiries').find(row=>String(row.sourceId)===sourceId);
    if(!inquiry)throw Error('Website inquiry not found');
    if(inquiry.status==='Converted')throw Error('Converted inquiry status cannot be changed');
    if(String(inquiry.status)===status)throw Error('Inquiry already has this status');
    const changedAt=Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),changedBy=String(Session.getEffectiveUser().getEmail()||'Unknown');
    const audit={id:newId_(),sourceId,changedAt,changedBy,beforeStatus:String(inquiry.status||'New'),afterStatus:status,convertedOrderId:''};
    try{update_('WebsiteInquiries',sourceId,{...inquiry,status,reviewedAt:changedAt,reviewedBy:changedBy});add_('InquiryAudit',audit)}
    catch(error){const rollbackErrors=[],message=String(error&&error.message||error);try{removeById_('InquiryAudit',audit.id)}catch(e){rollbackErrors.push('InquiryAudit: '+String(e&&e.message||e))}try{update_('WebsiteInquiries',sourceId,inquiry)}catch(e){rollbackErrors.push('WebsiteInquiries: '+String(e&&e.message||e))}if(rollbackErrors.length)throw Error('Inquiry status update failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
    return status;
  } finally { lock.releaseLock(); }
}
function getWebsiteInquiryHistory(sourceId) {
  const id=cleanText_(sourceId,'Inquiry ID',true,100);
  return read_('InquiryAudit').filter(row=>String(row.sourceId)===id).sort((a,b)=>String(b.changedAt).localeCompare(String(a.changedAt)));
}
function savePayment(payment) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const order = read_('Orders').find(o => String(o.id) === String(payment.orderId));
    if (!order || order.status === 'Cancelled') throw Error('Order unavailable');
    payment.date = validDate_(payment.date, 'payment date');
    payment.method = validChoice_(payment.method, ['Cash','GCash','Maya','Bank'], 'payment method');
    payment.amount = positiveNumber_(payment.amount, 'payment amount', false);
    const cents = moneyCents_(payment.amount);
    if (!Number.isSafeInteger(cents) || Math.abs(payment.amount * 100 - cents) > 1e-7) throw Error('Payment must have no more than two decimal places');
    const paid = netPaidCentsForOrder_(payment.orderId);
    if (paid + cents > moneyCents_(Number(order.quantity) * Number(order.unitPrice) + Number(order.deliveryFee))) throw Error('Payment exceeds the remaining balance');
    payment.screenshot = cleanText_(payment.screenshot, 'Receipt URL', false, 2000);
    payment.id = newId_(); add_('Payments', payment);
  } finally { lock.releaseLock(); }
}
function paymentSnapshot_(payment) {
  return JSON.stringify({orderId:String(payment.orderId),date:payment.date,amount:Number(payment.amount),method:payment.method,screenshot:payment.screenshot || ''});
}
function updatePayment(payment) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    payment.id = cleanText_(payment.id, 'Payment ID', true, 100);
    const existing = read_('Payments').find(row => String(row.id) === payment.id);
    if (!existing) throw Error('Payment not found');
    const order = read_('Orders').find(row => String(row.id) === String(existing.orderId));
    if (!order) throw Error('Order not found');
    payment.date = validDate_(payment.date, 'payment date');
    payment.method = validChoice_(payment.method, ['Cash','GCash','Maya','Bank'], 'payment method');
    payment.amount = positiveNumber_(payment.amount, 'payment amount', false);
    const cents = moneyCents_(payment.amount);
    if (!Number.isSafeInteger(cents) || Math.abs(payment.amount * 100 - cents) > 1e-7) throw Error('Payment must have no more than two decimal places');
    const amountWithoutThisPayment = netPaidCentsForOrder_(existing.orderId) - moneyCents_(existing.amount);
    if (amountWithoutThisPayment + cents < 0) throw Error('Payment correction would leave refunds above received payments');
    if (amountWithoutThisPayment + cents > moneyCents_(Number(order.quantity) * Number(order.unitPrice) + Number(order.deliveryFee))) throw Error('Payment exceeds the remaining balance');
    payment.orderId = existing.orderId;
    payment.screenshot = cleanText_(payment.screenshot, 'Receipt URL', false, 2000);
    const reason = cleanText_(payment.reason, 'Correction reason', true, 500);
    const beforeJson = paymentSnapshot_(existing), afterJson = paymentSnapshot_(payment);
    if (beforeJson === afterJson) throw Error('No changes to save');
    const audit = {
      id:newId_(), paymentId:payment.id,
      changedAt:Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HH:mm:ss'),
      reason, changedBy:String(Session.getEffectiveUser().getEmail() || 'Unknown'),
      beforeJson, afterJson, status:'Pending', errorMessage:''
    };
    add_('PaymentAudit', audit);
    applyAuditedUpdate_('Payments',existing,payment,'PaymentAudit',audit);
    return payment.id;
  } finally { lock.releaseLock(); }
}
function getPaymentHistory(paymentId) {
  const id = cleanText_(paymentId, 'Payment ID', true, 100);
  if (!read_('Payments').some(payment => String(payment.id) === id)) throw Error('Payment not found');
  return read_('PaymentAudit').filter(row => String(row.paymentId) === id);
}
function netPaidCentsForOrder_(orderId) {
  const received = read_('Payments').filter(p => String(p.orderId) === String(orderId)).reduce((sum, p) => sum + moneyCents_(p.amount), 0);
  const refunded = read_('Refunds').filter(r => String(r.orderId) === String(orderId)).reduce((sum, r) => sum + moneyCents_(r.amount), 0);
  return received - refunded;
}
function saveRefund(refund) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const orderId = cleanText_(refund.orderId, 'Order ID', true, 100);
    if (!read_('Orders').some(o => String(o.id) === orderId)) throw Error('Order not found');
    refund.date = validDate_(refund.date, 'refund date');
    refund.method = validChoice_(refund.method, ['Cash','GCash','Maya','Bank'], 'refund method');
    refund.amount = positiveNumber_(refund.amount, 'refund amount', false);
    const cents = moneyCents_(refund.amount);
    if (!Number.isSafeInteger(cents) || Math.abs(refund.amount * 100 - cents) > 1e-7) throw Error('Refund must have no more than two decimal places');
    const refundable = netPaidCentsForOrder_(orderId);
    if (cents > refundable) throw Error('Refund exceeds the net amount received');
    refund.screenshot = cleanText_(refund.screenshot, 'Refund receipt URL', false, 2000);
    refund.reason = cleanText_(refund.reason, 'Refund reason', true, 500);
    refund.id = newId_(); refund.orderId = orderId; add_('Refunds', refund); return refund.id;
  } finally { lock.releaseLock(); }
}
function isIsoDate_(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() + 1 === Number(match[2]) && date.getUTCDate() === Number(match[3]);
}
function normalizeExpense_(expense) {
  expense.date = validDate_(expense.date, 'expense date');
  expense.category = validChoice_(expense.category, ['Ingredients','Packaging','Equipment','Delivery','Advertising','Utilities','Permits','Other'], 'expense category');
  expense.description = cleanText_(expense.description, 'Description', true, 300);
  expense.supplier = cleanText_(expense.supplier, 'Supplier', false, 160);
  expense.method = validChoice_(expense.method, ['Cash','GCash','Maya','Bank'], 'payment method');
  expense.amount = positiveNumber_(expense.amount, 'expense amount', false);
  if (Math.abs(expense.amount * 100 - moneyCents_(expense.amount)) > 1e-7) throw Error('Expense must have no more than two decimal places');
  const quantity = expense.quantity === '' || expense.quantity == null ? '' : Number(expense.quantity);
  if (quantity !== '' && (!Number.isFinite(quantity) || quantity < 0)) throw Error('Invalid expense quantity');
  expense.quantity = quantity;
  expense.receipt = cleanText_(expense.receipt, 'Receipt URL', false, 2000);
  return expense;
}
function expenseSnapshot_(expense) {
  return JSON.stringify({date:expense.date,category:expense.category,description:expense.description,supplier:expense.supplier,quantity:expense.quantity,amount:expense.amount,method:expense.method,receipt:expense.receipt || ''});
}
function saveExpense(expense) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    expense = normalizeExpense_(expense);
    expense.id = newId_(); add_('Expenses', expense); return expense.id;
  } finally { lock.releaseLock(); }
}
function updateExpense(expense) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    expense.id = cleanText_(expense.id, 'Expense ID', true, 100);
    const existing = read_('Expenses').find(row => String(row.id) === expense.id);
    if (!existing) throw Error('Expense not found');
    if (String(existing.category) === 'Inventory' || String(existing.description).startsWith('Stock purchase: ')) throw Error('Stock purchase expenses must be corrected through the stock movement');
    expense = normalizeExpense_(expense);
    expense.id = cleanText_(expense.id, 'Expense ID', true, 100);
    const reason = cleanText_(expense.reason, 'Correction reason', true, 500);
    const beforeJson = expenseSnapshot_(existing), afterJson = expenseSnapshot_(expense);
    if (beforeJson === afterJson) throw Error('No changes to save');
    const audit = {
      id:newId_(), expenseId:expense.id,
      changedAt:Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HH:mm:ss'),
      action:'Updated', reason, changedBy:String(Session.getEffectiveUser().getEmail() || 'Unknown'),
      beforeJson, afterJson, status:'Pending', errorMessage:''
    };
    add_('ExpenseAudit', audit);
    applyAuditedUpdate_('Expenses',existing,expense,'ExpenseAudit',audit);
    return expense.id;
  } finally { lock.releaseLock(); }
}
function getExpenseHistory(expenseId) {
  const id = cleanText_(expenseId, 'Expense ID', true, 100);
  return read_('ExpenseAudit').filter(row => String(row.expenseId) === id).sort((a,b) => String(b.changedAt).localeCompare(String(a.changedAt)));
}
function saveProduct(product) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    product.name = cleanText_(product.name, 'Product name', true, 160);
    product.price = positiveNumber_(product.price, 'product price', true);
    if (Math.abs(product.price * 100 - moneyCents_(product.price)) > 1e-7) throw Error('Price must have no more than two decimal places');
    const sh = sheet_('Products'), values = sh.getDataRange().getValues();
    const index = values.findIndex((row, i) => i > 0 && String(row[0]).toLowerCase() === product.name.toLowerCase());
    if (index > 0) {
      if (String(values[index][0]) !== product.name) throw Error('A product with this name already exists');
      sh.getRange(index + 1, 2).setValue(product.price);
    } else add_('Products', product);
  } finally { lock.releaseLock(); }
}

function recipeUnitFactor_(unit) {
  const key = String(unit || '').trim().toLowerCase();
  if (key === 'kg') return {dimension:'mass', factor:1000};
  if (key === 'g') return {dimension:'mass', factor:1};
  if (key === 'l') return {dimension:'volume', factor:1000};
  if (key === 'ml') return {dimension:'volume', factor:1};
  if (['piece','pieces','pc','pcs','adet'].includes(key)) return {dimension:'piece', factor:1};
  if (key === 'pack' || key === 'paket') return {dimension:'pack', factor:1};
  if (key === 'box' || key === 'kutu') return {dimension:'box', factor:1};
  return null;
}
function recipeUnitCompatible_(fromUnit, toUnit) {
  const from = recipeUnitFactor_(fromUnit), to = recipeUnitFactor_(toUnit);
  return !!from && !!to && from.dimension === to.dimension;
}
function convertRecipeQuantity_(quantity, fromUnit, toUnit) {
  const from = recipeUnitFactor_(fromUnit), to = recipeUnitFactor_(toUnit);
  if (!from || !to || from.dimension !== to.dimension) return null;
  return Number(quantity) * from.factor / to.factor;
}
function setRecipeStatus_(product, ready) {
  const rows = read_('RecipeStatus'), existing = rows.find(row => String(row.product) === String(product));
  const record = {product, ready:!!ready};
  if (existing) update_('RecipeStatus', product, record); else add_('RecipeStatus', record);
}
function captureRecipeStatuses_(products) {
  const wanted=new Set(products.map(String));
  return read_('RecipeStatus').filter(row=>wanted.has(String(row.product))).map(row=>JSON.parse(JSON.stringify(row)));
}
function restoreRecipeStatuses_(products, previousRows) {
  const previous=new Map(previousRows.map(row=>[String(row.product),row])),errors=[];
  [...new Set(products.map(String))].forEach(product=>{
    try { if(previous.has(product))update_('RecipeStatus',product,previous.get(product));else removeById_('RecipeStatus',product); }
    catch(error) { errors.push('RecipeStatus '+product+': '+String(error&&error.message||error)); }
  });
  return errors;
}
function recipeAuditSnapshot_(recipe) {
  if (!recipe) return '';
  const item = read_('Inventory').find(row => String(row.id) === String(recipe.itemId));
  return JSON.stringify({product:recipe.product,itemId:recipe.itemId,itemName:item ? item.name : '',quantity:Number(recipe.quantity),unit:recipe.unit});
}
function recordRecipeAudit_(input) {
  const record = {
    id:newId_(),product:String(input.product || ''),recipeId:String(input.recipeId || ''),itemId:String(input.itemId || ''),
    changedAt:Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),action:String(input.action || ''),reason:String(input.reason || ''),
    changedBy:Session.getEffectiveUser().getEmail() || '',beforeJson:input.beforeJson || '',afterJson:input.afterJson || '',
    status:'Pending',errorMessage:''
  };
  add_('RecipeAudit',record);
  return record;
}
function getRecipeHistory(product) {
  const key=String(product || '').trim();
  if(!read_('Products').some(row=>String(row.name)===key))throw Error('Invalid product');
  return read_('RecipeAudit').filter(row=>String(row.product)===key).sort((a,b)=>String(b.changedAt).localeCompare(String(a.changedAt)));
}
function saveRecipeStatus(input) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const product = String(input.product || '').trim(), ready = input.ready === true || String(input.ready).toLowerCase() === 'true';
    if (!read_('Products').some(row => String(row.name) === product)) throw Error('Invalid product');
    if (ready) {
      const inventory = read_('Inventory'), recipes = read_('Recipes').filter(row => String(row.product) === product);
      if (!recipes.length) throw Error('Add at least one recipe ingredient first');
      if (recipes.some(row => {
        const item = inventory.find(candidate => String(candidate.id) === String(row.itemId));
        return !item || !Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0 || !recipeUnitCompatible_(row.unit, item.unit);
      })) throw Error('Fix missing ingredients, quantities or incompatible units before completing this recipe');
    }
    const previous=read_('RecipeStatus').find(row=>String(row.product)===product);
    const beforeReady=previous && (previous.ready===true || String(previous.ready).toLowerCase()==='true');
    if(beforeReady!==ready){
      const previousStatuses=previous?[JSON.parse(JSON.stringify(previous))]:[];
      const audit=recordRecipeAudit_({product,action:ready?'Marked complete':'Review reopened',reason:ready?'Marked complete in app':'Reopened in app',beforeJson:JSON.stringify({ready:!!beforeReady}),afterJson:JSON.stringify({ready})});
      try{setRecipeStatus_(product,ready);audit.status='Applied';update_('RecipeAudit',audit.id,audit)}
      catch(error){const rollbackErrors=restoreRecipeStatuses_([product],previousStatuses),message=String(error&&error.message||error);audit.status='Failed';audit.errorMessage=cleanText_(rollbackErrors.length?message+'; rollback errors: '+rollbackErrors.join(' | '):message,'Error',false,500);try{update_('RecipeAudit',audit.id,audit)}catch(_){}if(rollbackErrors.length)throw Error('Recipe status update failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
    }
    return ready;
  } finally { lock.releaseLock(); }
}
function saveRecipe(recipe) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    recipe.product = String(recipe.product || '').trim();
    recipe.itemId = String(recipe.itemId || '').trim();
    recipe.quantity = Number(recipe.quantity);
    const product = read_('Products').find(row => String(row.name) === recipe.product);
    const item = read_('Inventory').find(row => String(row.id) === recipe.itemId);
    if (!product || !item || !Number.isFinite(recipe.quantity) || recipe.quantity <= 0 || !recipeUnitCompatible_(recipe.unit, item.unit)) {
      throw Error('Check the recipe product, stock item, unit and quantity');
    }
    const recipes = read_('Recipes');
    const match = recipe.id
      ? recipes.find(row => String(row.id) === String(recipe.id))
      : recipes.find(row => String(row.product) === recipe.product && String(row.itemId) === recipe.itemId);
    if (recipe.id && !match) throw Error('Recipe not found');
    if (recipes.some(row => row.product === recipe.product && String(row.itemId) === String(item.id) && String(row.id) !== String(match && match.id))) {
      throw Error('This item is already in the product recipe');
    }
    const previousProduct = match ? String(match.product) : '';
    const affectedProducts=previousProduct&&previousProduct!==recipe.product?[previousProduct,recipe.product]:[recipe.product],previousStatuses=captureRecipeStatuses_(affectedProducts),previousRecipe=match?JSON.parse(JSON.stringify(match)):null;
    const reason=match?cleanText_(recipe.reason,'Recipe change reason',true,500):'Recipe ingredient added';
    const record = {id:match ? match.id : newId_(), product:recipe.product, itemId:item.id, quantity:recipe.quantity, unit:String(recipe.unit)};
    const audit=recordRecipeAudit_({product:record.product,recipeId:record.id,itemId:record.itemId,action:match?'Updated ingredient':'Added ingredient',reason,beforeJson:recipeAuditSnapshot_(match),afterJson:recipeAuditSnapshot_(record)});
    try{
      if (match) update_('Recipes', match.id, record); else add_('Recipes', record);
      if (previousProduct && previousProduct !== recipe.product) setRecipeStatus_(previousProduct, false);
      setRecipeStatus_(recipe.product, false);
      audit.status='Applied';update_('RecipeAudit',audit.id,audit);
    }catch(error){const rollbackErrors=[],message=String(error&&error.message||error);try{if(previousRecipe)update_('Recipes',previousRecipe.id,previousRecipe);else removeById_('Recipes',record.id)}catch(rollbackError){rollbackErrors.push('Recipes: '+String(rollbackError&&rollbackError.message||rollbackError))}rollbackErrors.push(...restoreRecipeStatuses_(affectedProducts,previousStatuses));audit.status='Failed';audit.errorMessage=cleanText_(rollbackErrors.length?message+'; rollback errors: '+rollbackErrors.join(' | '):message,'Error',false,500);try{update_('RecipeAudit',audit.id,audit)}catch(_){}if(rollbackErrors.length)throw Error('Recipe update failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
    return record.id;
  } finally { lock.releaseLock(); }
}
function deleteRecipe(input) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const id=String(typeof input==='object'?input.id:input),reason=cleanText_(typeof input==='object'?input.reason:'','Recipe change reason',true,500);
    const sh = sheet_('Recipes'), values = sh.getDataRange().getValues();
    const index = values.findIndex((row, i) => i > 0 && String(row[0]) === String(id));
    if (index < 0) throw Error('Recipe not found');
    const product = String(values[index][1]);
    const recipe={id:String(values[index][0]),product:String(values[index][1]),itemId:String(values[index][2]),quantity:Number(values[index][3]),unit:String(values[index][4])};
    const previousStatuses=captureRecipeStatuses_([product]);
    const audit=recordRecipeAudit_({product,recipeId:id,itemId:recipe.itemId,action:'Deleted ingredient',reason,beforeJson:recipeAuditSnapshot_(recipe),afterJson:''});
    try{sh.deleteRow(index + 1);setRecipeStatus_(product, false);audit.status='Applied';update_('RecipeAudit',audit.id,audit)}
    catch(error){const rollbackErrors=[],message=String(error&&error.message||error);try{if(!read_('Recipes').some(row=>String(row.id)===String(recipe.id)))add_('Recipes',recipe)}catch(rollbackError){rollbackErrors.push('Recipes: '+String(rollbackError&&rollbackError.message||rollbackError))}rollbackErrors.push(...restoreRecipeStatuses_([product],previousStatuses));audit.status='Failed';audit.errorMessage=cleanText_(rollbackErrors.length?message+'; rollback errors: '+rollbackErrors.join(' | '):message,'Error',false,500);try{update_('RecipeAudit',audit.id,audit)}catch(_){}if(rollbackErrors.length)throw Error('Recipe deletion failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
    return true;
  } finally { lock.releaseLock(); }
}

function saveInventoryItem(item) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    item.name = cleanText_(item.name, 'Stock item name', true, 160);
    item.category = validChoice_(item.category, ['Ingredient','Packaging','Decor','Cleaning','Other'], 'stock category');
    item.unit = validChoice_(item.unit, ['kg','g','L','ml','piece','pack','box'], 'stock unit');
    item.minimum = positiveNumber_(item.minimum || 0, 'minimum stock', true);
    item.supplier = cleanText_(item.supplier, 'Supplier', false, 160);
    item.notes = cleanText_(item.notes, 'Notes', false, 2000);
    const inventory = read_('Inventory');
    if (item.id) {
      const existing = inventory.find(row => String(row.id) === String(item.id));
      if (!existing) throw Error('Stock item not found');
      if (inventory.some(row => String(row.id) !== String(item.id) && String(row.name).toLowerCase() === item.name.toLowerCase())) throw Error('An inventory item with this name already exists');
      if (String(existing.unit) !== item.unit && (Number(existing.quantity) !== 0 || read_('StockMovements').some(row => String(row.itemId) === String(item.id)) || read_('Recipes').some(row => String(row.itemId) === String(item.id)))) {
        throw Error('Stock unit cannot be changed after movements or recipes exist');
      }
      const record = {...existing, name:item.name, category:item.category, unit:item.unit, minimum:item.minimum, supplier:item.supplier, notes:item.notes};
      const reason=cleanText_(item.reason,'Change reason',true,500),beforeJson=inventoryItemSnapshot_(existing),afterJson=inventoryItemSnapshot_(record);
      if(beforeJson===afterJson)throw Error('No changes to save');
      const previousItem=JSON.parse(JSON.stringify(existing)),previousMovements=read_('StockMovements').filter(row=>String(row.itemId)===String(item.id)).map(row=>JSON.parse(JSON.stringify(row))),purchaseExpenseIds=new Set(previousMovements.filter(row=>row.type==='Purchase'&&row.expenseId).map(row=>String(row.expenseId))),previousExpenses=read_('Expenses').filter(row=>purchaseExpenseIds.has(String(row.id))).map(row=>JSON.parse(JSON.stringify(row)));
      const audit={id:newId_(),itemId:item.id,changedAt:Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),reason,changedBy:String(Session.getEffectiveUser().getEmail()||'Unknown'),beforeJson,afterJson,status:'Pending',errorMessage:''};
      add_('InventoryItemAudit',audit);
      try {
        update_('Inventory', item.id, record);
        if (String(existing.name) !== item.name) {
          read_('StockMovements').filter(row => String(row.itemId) === String(item.id)).forEach(row => {
            update_('StockMovements', row.id, {...row,itemName:item.name});
            if (row.type === 'Purchase' && row.expenseId) {
              const expense = read_('Expenses').find(entry => String(entry.id) === String(row.expenseId));
              if (expense) update_('Expenses', expense.id, {...expense,description:'Stock purchase: '+item.name});
            }
          });
        }
        audit.status='Applied';update_('InventoryItemAudit',audit.id,audit);
      } catch(error) {
        const rollbackErrors=[],originalMessage=String(error&&error.message||error);
        try{update_('Inventory',previousItem.id,previousItem)}catch(rollbackError){rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError))}
        previousMovements.forEach(row=>{try{update_('StockMovements',row.id,row)}catch(rollbackError){rollbackErrors.push('StockMovements '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}});
        previousExpenses.forEach(row=>{try{update_('Expenses',row.id,row)}catch(rollbackError){rollbackErrors.push('Expenses '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}});
        audit.status='Failed';audit.errorMessage=cleanText_(rollbackErrors.length?originalMessage+'; rollback errors: '+rollbackErrors.join(' | '):originalMessage,'Error',false,500);
        try{update_('InventoryItemAudit',audit.id,audit)}catch(_){}
        if(rollbackErrors.length)throw Error('Inventory item update failed; rollback could not be completed. Original error: '+originalMessage+'; rollback errors: '+rollbackErrors.join(' | '));
        throw error;
      }
      return item.id;
    }
    item.unitCost = positiveNumber_(item.unitCost || 0, 'unit cost', true);
    const opening = positiveNumber_(item.openingQuantity || 0, 'opening quantity', true);
    if (Math.abs(item.unitCost * 100 - moneyCents_(item.unitCost)) > 1e-7) throw Error('Unit cost must have no more than two decimal places');
    if (inventory.some(row => String(row.name).toLowerCase() === item.name.toLowerCase())) throw Error('An inventory item with this name already exists');
    const date = validDate_(item.date || Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd'), 'stock date');
    const id = newId_();
    const record = {id, name:item.name, category:item.category, unit:item.unit, quantity:opening, minimum:item.minimum, unitCost:item.unitCost, supplier:item.supplier || '', updatedAt:date, notes:item.notes || ''};
    const movement=opening>0?{id:newId_(),itemId:id,itemName:item.name,date,type:'Opening balance',quantity:opening,unitCost:item.unitCost,amount:moneyCents_(opening*item.unitCost)/100,supplier:item.supplier||'',method:'',receipt:'',notes:'Opening stock'}:null;
    try{add_('Inventory',record);if(movement)add_('StockMovements',movement)}
    catch(error){const rollbackErrors=[],message=String(error&&error.message||error);if(movement)try{removeById_('StockMovements',movement.id)}catch(rollbackError){rollbackErrors.push('StockMovements: '+String(rollbackError&&rollbackError.message||rollbackError))}try{removeById_('Inventory',id)}catch(rollbackError){rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError))}if(rollbackErrors.length)throw Error('Stock item creation failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));throw error}
    return id;
  } finally { lock.releaseLock(); }
}
function inventoryItemSnapshot_(item) {
  return JSON.stringify({name:item.name,category:item.category,unit:item.unit,minimum:Number(item.minimum||0),supplier:item.supplier||'',notes:item.notes||''});
}
function getInventoryItemHistory(itemId) {
  const id=cleanText_(itemId,'Stock item ID',true,100);
  if(!read_('Inventory').some(item=>String(item.id)===id))throw Error('Stock item not found');
  return read_('InventoryItemAudit').filter(row=>String(row.itemId)===id).sort((a,b)=>String(b.changedAt).localeCompare(String(a.changedAt)));
}

function saveStockPurchase(purchase) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const item = read_('Inventory').find(row => String(row.id) === String(purchase.itemId));
    purchase.date = validDate_(purchase.date, 'purchase date');
    purchase.quantity = positiveNumber_(purchase.quantity, 'purchase quantity', false);
    purchase.unitCost = positiveNumber_(purchase.unitCost, 'unit cost', true);
    purchase.supplier = cleanText_(purchase.supplier, 'Supplier', true, 160);
    purchase.method = validChoice_(purchase.method, ['Cash','GCash','Maya','Bank'], 'payment method');
    purchase.receipt = cleanText_(purchase.receipt, 'Receipt URL', false, 2000);
    purchase.notes = cleanText_(purchase.notes, 'Notes', false, 2000);
    if (!item || Math.abs(purchase.unitCost * 100 - moneyCents_(purchase.unitCost)) > 1e-7) throw Error('Check the stock purchase fields');
    const movementId = newId_();
    const expenseId = newId_();
    const movement={id:movementId, itemId:item.id, itemName:item.name, date:purchase.date, type:'Purchase', quantity:purchase.quantity, unitCost:purchase.unitCost, amount:moneyCents_(purchase.quantity*purchase.unitCost)/100, supplier:purchase.supplier, method:purchase.method, receipt:purchase.receipt || '', notes:purchase.notes || '', orderId:'', expenseId};
    const previousItem=JSON.parse(JSON.stringify(item));
    const previousMovements=read_('StockMovements').filter(row=>String(row.itemId)===String(item.id)).map(row=>JSON.parse(JSON.stringify(row)));
    const recalculated=calculateInventoryLedger_(item.id,movement);
    const correctedMovement=recalculated.movements.find(row=>String(row.id)===movementId);
    const total=correctedMovement.amount;
    try {
      add_('StockMovements', correctedMovement);
      // A stock purchase is also recorded as an expense in this same operation.
      add_('Expenses', {id:expenseId, date:purchase.date, category:'Inventory', description:`Stock purchase: ${item.name}`, supplier:purchase.supplier, quantity:purchase.quantity, amount:total, method:purchase.method, receipt:purchase.receipt || ''});
      recalculated.movements.filter(row=>String(row.id)!==movementId).forEach(row=>update_('StockMovements',row.id,row));
      update_('Inventory', recalculated.item.id, recalculated.item);
    } catch (error) {
      const rollbackErrors=[];
      try { removeById_('Expenses', expenseId); } catch (rollbackError) { rollbackErrors.push('Expenses: '+String(rollbackError&&rollbackError.message||rollbackError)); }
      try { removeById_('StockMovements', movementId); } catch (rollbackError) { rollbackErrors.push('StockMovements: '+String(rollbackError&&rollbackError.message||rollbackError)); }
      previousMovements.forEach(row=>{try{update_('StockMovements',row.id,row);}catch(rollbackError){rollbackErrors.push('StockMovements '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError));}});
      try { update_('Inventory', previousItem.id, previousItem); } catch (rollbackError) { rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError)); }
      if(rollbackErrors.length)throw Error('Stock purchase failed; rollback could not be completed. Original error: '+String(error&&error.message||error)+'; rollback errors: '+rollbackErrors.join(' | '));
      throw error;
    }
    return movementId;
  } finally { lock.releaseLock(); }
}

function stockPurchaseSnapshot_(movement, expense) {
  return JSON.stringify({stock:{date:movement.date,quantity:movement.quantity,unitCost:movement.unitCost,amount:movement.amount,supplier:movement.supplier,method:movement.method,receipt:movement.receipt || '',notes:movement.notes || ''},expense:{date:expense.date,quantity:expense.quantity,amount:expense.amount,supplier:expense.supplier,method:expense.method,receipt:expense.receipt || ''}});
}
function calculateInventoryLedger_(itemId, replacement) {
  const item = read_('Inventory').find(row => String(row.id) === String(itemId));
  if (!item) throw Error('Stock item not found');
  const raw = read_('StockMovements').map((movement,index)=>({movement,index})).filter(x=>String(x.movement.itemId)===String(itemId));
  const ledgerQuantity = raw.reduce((sum,x)=>sum+Number(x.movement.quantity||0),0);
  if (Math.abs(Number(item.quantity)-ledgerQuantity)>0.000001) throw Error('Reconcile this stock item before correcting its purchase');
  const replacementExists = replacement && raw.some(x=>String(x.movement.id)===String(replacement.id));
  const rows = raw.map(x=>({movement:String(x.movement.id)===String(replacement&&replacement.id)?replacement:x.movement,index:x.index}));
  if (replacement && !replacementExists) rows.push({movement:replacement,index:raw.length});
  rows.sort((a,b)=>String(a.movement.date).localeCompare(String(b.movement.date))||a.index-b.index);
  let quantity=0,unitCost=0;
  rows.forEach(row=>{
    const movement=row.movement,delta=Number(movement.quantity||0);
    if (!Number.isFinite(delta)) throw Error('Invalid quantity in stock movement ledger');
    if(movement.type==='Opening balance'||movement.type==='Purchase'){
      const next=quantity+delta;
      if(delta<=0||next<0)throw Error('Stock purchase or opening balance must add a positive quantity');
      const cost=Number(movement.unitCost||0);
      unitCost=next?((quantity*unitCost)+(delta*cost))/next:0;
      quantity=next;
      movement.amount=moneyCents_(delta*cost)/100;
    }else if(movement.type==='Usage'||movement.type==='Adjustment'){
      if((movement.type==='Usage'&&delta>=0)||(movement.type==='Adjustment'&&delta===0))throw Error('Invalid stock usage or adjustment quantity');
      quantity+=delta;
      if(quantity < -0.000001) throw Error('Purchase correction would make historical stock negative');
      movement.unitCost=unitCost;
      movement.amount=moneyCents_(delta*unitCost)/100;
    }else{
      throw Error('Unknown stock movement type');
    }
  });
  if(Math.abs(quantity)<0.000001)quantity=0;
  const latest=rows.length?rows[rows.length-1].movement:null;
  const latestPurchase=rows.slice().reverse().find(x=>x.movement.type==='Purchase'||x.movement.type==='Opening balance');
  item.quantity=quantity;item.unitCost=quantity?unitCost:0;
  if(latestPurchase)item.supplier=latestPurchase.movement.supplier||'';
  if(latest)item.updatedAt=latest.date;
  return {item,movements:rows.map(x=>x.movement)};
}
function persistStockMovement_(itemId, newMovement, recalculated) {
  const previousItem=read_('Inventory').find(row=>String(row.id)===String(itemId));
  if(!previousItem)throw Error('Stock item not found');
  const previousMovements=read_('StockMovements').filter(row=>String(row.itemId)===String(itemId)).map(row=>JSON.parse(JSON.stringify(row)));
  recalculated=recalculated||calculateInventoryLedger_(itemId,newMovement);
  const movement=recalculated.movements.find(row=>String(row.id)===String(newMovement.id));
  if(!movement)throw Error('Stock movement could not be calculated');
  try {
    add_('StockMovements',movement);
    recalculated.movements.filter(row=>String(row.id)!==String(newMovement.id)).forEach(row=>update_('StockMovements',row.id,row));
    update_('Inventory',recalculated.item.id,recalculated.item);
  } catch(error) {
    const rollbackErrors=[];
    try { removeById_('StockMovements',newMovement.id); } catch(rollbackError) { rollbackErrors.push('StockMovements: '+String(rollbackError&&rollbackError.message||rollbackError)); }
    previousMovements.forEach(row=>{try{update_('StockMovements',row.id,row);}catch(rollbackError){rollbackErrors.push('StockMovements '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError));}});
    try { update_('Inventory',previousItem.id,previousItem); } catch(rollbackError) { rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError)); }
    if(rollbackErrors.length)throw Error('Stock movement failed; rollback could not be completed. Original error: '+String(error&&error.message||error)+'; rollback errors: '+rollbackErrors.join(' | '));
    throw error;
  }
  return movement.id;
}
function inventoryBalanceAtDate_(itemId,date) {
  const item=read_('Inventory').find(row=>String(row.id)===String(itemId));
  if(!item)throw Error('Stock item not found');
  const movements=read_('StockMovements').map((movement,index)=>({movement,index})).filter(x=>String(x.movement.itemId)===String(itemId));
  const ledgerQuantity=movements.reduce((sum,x)=>sum+Number(x.movement.quantity||0),0);
  if(Math.abs(Number(item.quantity)-ledgerQuantity)>0.000001)throw Error('Reconcile this stock item before recording a count');
  return movements.filter(x=>String(x.movement.date)<=date).reduce((sum,x)=>sum+Number(x.movement.quantity||0),0);
}
function updateStockPurchase(input) {
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const movementId=cleanText_(input.id,'Stock purchase ID',true,100),reason=cleanText_(input.reason,'Correction reason',true,500);
    const movement=read_('StockMovements').find(row=>String(row.id)===movementId);
    if(!movement||movement.type!=='Purchase'||!movement.expenseId)throw Error('This purchase has no linked expense record and cannot be edited');
    const expense=read_('Expenses').find(row=>String(row.id)===String(movement.expenseId));
    const item=read_('Inventory').find(row=>String(row.id)===String(movement.itemId));
    if(!expense||!item)throw Error('Linked stock or expense record not found');
    const previousMovement=JSON.parse(JSON.stringify(movement)),previousExpense=JSON.parse(JSON.stringify(expense)),previousItem=JSON.parse(JSON.stringify(item));
    const previousMovements=read_('StockMovements').filter(row=>String(row.itemId)===String(item.id)).map(row=>JSON.parse(JSON.stringify(row)));
    const beforeJson=stockPurchaseSnapshot_(movement,expense);
    const date=validDate_(input.date,'purchase date'),quantity=positiveNumber_(input.quantity,'purchase quantity',false),unitCost=positiveNumber_(input.unitCost,'unit cost',true);
    const supplier=cleanText_(input.supplier,'Supplier',true,160),method=validChoice_(input.method,['Cash','GCash','Maya','Bank'],'payment method');
    const receipt=cleanText_(input.receipt,'Receipt URL',false,2000),notes=cleanText_(input.notes,'Notes',false,2000);
    if(Math.abs(unitCost*100-moneyCents_(unitCost))>1e-7)throw Error('Unit cost must have no more than two decimal places');
    const corrected={...movement,date,quantity,unitCost,amount:moneyCents_(quantity*unitCost)/100,supplier,method,receipt,notes};
    const total=corrected.amount;
    const correctedExpense={...expense,date,quantity,amount:total,supplier,method,receipt};
    const afterJson=stockPurchaseSnapshot_(corrected,correctedExpense);
    if(beforeJson===afterJson)throw Error('No changes to save');
    const recalculated=calculateInventoryLedger_(item.id,corrected);
    const audit={id:newId_(),expenseId:expense.id,changedAt:Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),action:'Stock purchase updated',reason,changedBy:String(Session.getEffectiveUser().getEmail()||'Unknown'),beforeJson,afterJson,status:'Pending',errorMessage:''};
    add_('ExpenseAudit',audit);
    try{
      update_('StockMovements',corrected.id,corrected);
      update_('Expenses',correctedExpense.id,correctedExpense);
      recalculated.movements.forEach(row=>update_('StockMovements',row.id,row));
      update_('Inventory',recalculated.item.id,recalculated.item);
      audit.status='Applied';update_('ExpenseAudit',audit.id,audit);
    }catch(error){
      const rollbackErrors=[];
      try{update_('StockMovements',previousMovement.id,previousMovement)}catch(rollbackError){rollbackErrors.push('StockMovements '+previousMovement.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}
      try{update_('Expenses',previousExpense.id,previousExpense)}catch(rollbackError){rollbackErrors.push('Expenses '+previousExpense.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}
      previousMovements.forEach(row=>{try{update_('StockMovements',row.id,row)}catch(rollbackError){rollbackErrors.push('StockMovements '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}});
      try{update_('Inventory',previousItem.id,previousItem)}catch(rollbackError){rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError))}
      const originalMessage=String(error&&error.message||error);
      audit.status='Failed';audit.errorMessage=cleanText_((rollbackErrors.length?originalMessage+'; rollback errors: '+rollbackErrors.join(' | '):originalMessage),'Error',false,500);
      try{update_('ExpenseAudit',audit.id,audit)}catch(_){}
      if(rollbackErrors.length)throw Error('Stock purchase correction failed; rollback could not be completed. Original error: '+originalMessage+'; rollback errors: '+rollbackErrors.join(' | '));
      throw error;
    }
    return movementId;
  }finally{lock.releaseLock();}
}

function saveStockUsage(usage) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const item = read_('Inventory').find(row => String(row.id) === String(usage.itemId));
    usage.date = validDate_(usage.date, 'usage date');
    usage.quantity = positiveNumber_(usage.quantity, 'usage quantity', false);
    usage.notes = cleanText_(usage.notes, 'Notes', false, 2000);
    if (!item) throw Error('Stock item not found');
    usage.orderId = cleanText_(usage.orderId, 'Order', false, 100);
    if (usage.orderId) {
      const order = read_('Orders').find(row => String(row.id) === usage.orderId);
      if (!order || ['Delivered','Cancelled'].includes(String(order.status))) throw Error('Choose an active order for this usage');
      const recipe = read_('Recipes').find(row => String(row.product) === String(order.product) && String(row.itemId) === String(item.id));
      if (!recipe) throw Error('This stock item is not in the selected order recipe');
      if (convertRecipeQuantity_(Number(recipe.quantity) * Number(order.quantity), recipe.unit, item.unit) === null) throw Error('Recipe unit is incompatible with stock');
    }
    const movementId = newId_();
    const movement={id:movementId, itemId:item.id, itemName:item.name, date:usage.date, type:'Usage', quantity:-usage.quantity, unitCost:Number(item.unitCost), amount:-usage.quantity*Number(item.unitCost), supplier:'', method:'', receipt:'', notes:usage.notes || '', orderId:usage.orderId};
    const recalculated=calculateInventoryLedger_(item.id,movement);
    persistStockMovement_(item.id,movement,recalculated);
    return movementId;
  } finally { lock.releaseLock(); }
}

function saveStockAdjustment(adjustment) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const item = read_('Inventory').find(row => String(row.id) === String(adjustment.itemId));
    adjustment.date = validDate_(adjustment.date, 'count date');
    adjustment.notes = cleanText_(adjustment.notes, 'Adjustment reason', true, 2000);
    const counted = positiveNumber_(adjustment.countedQuantity, 'counted quantity', true);
    if (!item) throw Error('Enter the physical count and a reason for the adjustment');
    const expectedAtCount=inventoryBalanceAtDate_(item.id,adjustment.date);
    const delta = counted - expectedAtCount;
    if (delta === 0) throw Error('The count matches the current stock');
    const movementId = newId_();
    const movement={id:movementId, itemId:item.id, itemName:item.name, date:adjustment.date, type:'Adjustment', quantity:delta, unitCost:Number(item.unitCost), amount:delta*Number(item.unitCost), supplier:'', method:'', receipt:'', notes:adjustment.notes};
    const recalculated=calculateInventoryLedger_(item.id,movement);
    persistStockMovement_(item.id,movement,recalculated);
    return movementId;
  } finally { lock.releaseLock(); }
}

function reverseStockMovement(input) {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const movementId = cleanText_(input.id, 'Stock movement ID', true, 100);
    const reason = cleanText_(input.reason, 'Correction reason', true, 500);
    const original = read_('StockMovements').find(row => String(row.id) === movementId);
    if (!original || !['Usage','Adjustment'].includes(String(original.type)) || original.reversalOf) {
      throw Error('Only an unreversed usage or count adjustment can be reversed');
    }
    if (read_('StockMovements').some(row => String(row.reversalOf) === movementId)) {
      throw Error('This stock movement already has a reversal');
    }
    const beforeJson = JSON.stringify({id:original.id,itemId:original.itemId,itemName:original.itemName,date:original.date,type:original.type,quantity:original.quantity,unitCost:original.unitCost,amount:original.amount,orderId:original.orderId||'',notes:original.notes||''});
    const item = read_('Inventory').find(row => String(row.id) === String(original.itemId));
    if (!item) throw Error('Stock item not found');
    const previousItem=JSON.parse(JSON.stringify(item)),previousMovements=read_('StockMovements').filter(row=>String(row.itemId)===String(item.id)).map(row=>JSON.parse(JSON.stringify(row)));
    const reversal = {
      id:newId_(), itemId:item.id, itemName:item.name, date:validDate_(input.date || Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd'),'reversal date'),
      type:'Adjustment', quantity:-Number(original.quantity), unitCost:Number(item.unitCost||0), amount:0,
      supplier:'', method:'', receipt:'', notes:'', orderId:'', expenseId:'', reversalOf:movementId
    };
    if (!Number.isFinite(reversal.quantity) || reversal.quantity === 0) throw Error('Invalid stock movement quantity');
    reversal.notes = cleanText_('Reversal of '+movementId+': '+reason, 'Notes', true, 2000);
    const recalculated = calculateInventoryLedger_(item.id, reversal);
    const corrected = recalculated.movements.find(row => String(row.id) === String(reversal.id));
    const afterJson = JSON.stringify({id:corrected.id,reversalOf:movementId,itemId:corrected.itemId,itemName:corrected.itemName,date:corrected.date,type:corrected.type,quantity:corrected.quantity,unitCost:corrected.unitCost,amount:corrected.amount,orderId:corrected.orderId||'',notes:corrected.notes||''});
    const audit = {id:newId_(),movementId,changedAt:Utilities.formatDate(new Date(),'Asia/Manila','yyyy-MM-dd HH:mm:ss'),reason,changedBy:String(Session.getEffectiveUser().getEmail()||'Unknown'),beforeJson,afterJson,status:'Pending',errorMessage:''};
    add_('InventoryAudit',audit);
    try {
      persistStockMovement_(item.id,corrected,recalculated);
      audit.status='Applied'; update_('InventoryAudit',audit.id,audit);
    } catch(error) {
      const rollbackErrors=[],message=String(error&&error.message||error);
      try{removeById_('StockMovements',reversal.id)}catch(rollbackError){rollbackErrors.push('StockMovements: '+String(rollbackError&&rollbackError.message||rollbackError))}
      previousMovements.forEach(row=>{try{update_('StockMovements',row.id,row)}catch(rollbackError){rollbackErrors.push('StockMovements '+row.id+': '+String(rollbackError&&rollbackError.message||rollbackError))}});
      try{update_('Inventory',previousItem.id,previousItem)}catch(rollbackError){rollbackErrors.push('Inventory: '+String(rollbackError&&rollbackError.message||rollbackError))}
      audit.status='Failed';audit.errorMessage=cleanText_(rollbackErrors.length?message+'; rollback errors: '+rollbackErrors.join(' | '):message,'Error',false,500);
      try{update_('InventoryAudit',audit.id,audit)}catch(_){}
      if(rollbackErrors.length)throw Error('Stock reversal failed; rollback could not be completed. Original error: '+message+'; rollback errors: '+rollbackErrors.join(' | '));
      throw error;
    }
    return reversal.id;
  } finally { lock.releaseLock(); }
}

function getStockMovementHistory(movementId) {
  const id=cleanText_(movementId,'Stock movement ID',true,100);
  return read_('InventoryAudit').filter(row=>String(row.movementId)===id).reverse();
}

function uploadFile(data, name, mime) {
  const maxBytes=4*1024*1024,allowedMime=/^image\/(jpeg|png|webp)$/.test(String(mime||''));
  if(!allowedMime)throw Error('Only JPEG, PNG or WebP images');
  if(typeof data!=='string'||data.length>Math.ceil(maxBytes/3)*4||!data||!/^[A-Za-z0-9+/]*={0,2}$/.test(data))throw Error('Invalid or oversized image data');
  const bytes=Utilities.base64Decode(data);
  if(!bytes.length||bytes.length>maxBytes)throw Error('Image exceeds 4 MB');
  const u8=value=>(Number(value)+256)%256,signature=mime==='image/jpeg'?u8(bytes[0])===255&&u8(bytes[1])===216&&u8(bytes[2])===255:mime==='image/png'?u8(bytes[0])===137&&u8(bytes[1])===80&&u8(bytes[2])===78&&u8(bytes[3])===71:u8(bytes[0])===82&&u8(bytes[1])===73&&u8(bytes[2])===70&&u8(bytes[3])===70&&u8(bytes[8])===87&&u8(bytes[9])===69&&u8(bytes[10])===66&&u8(bytes[11])===80;
  if(!signature)throw Error('Image content does not match its file type');
  const baseName=String(name||'photo').trim().replace(/\.[^.]*$/,'').replace(/[\\/\0-\x1f<>:"|?*]+/g,'_').slice(0,100)||'photo';
  const extension=mime==='image/jpeg'?'jpg':mime==='image/png'?'png':'webp';
  const props = PropertiesService.getScriptProperties(), folderId = props.getProperty('PHOTO_FOLDER');
  const folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.createFolder('White Cakes photos');
  if (!folderId) props.setProperty('PHOTO_FOLDER', folder.getId());
  return folder.createFile(Utilities.newBlob(bytes, mime, baseName+'.'+extension)).getUrl();
}
function dailyBackup_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const props = PropertiesService.getScriptProperties(), folderId = props.getProperty('BACKUP_FOLDER');
  const folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.createFolder('White Cakes daily backups');
  if (!folderId) props.setProperty('BACKUP_FOLDER', folder.getId());
  DriveApp.getFileById(id).makeCopy('White Cakes ' + Utilities.formatDate(new Date(), 'Asia/Manila', 'yyyy-MM-dd HHmm'), folder);
}
