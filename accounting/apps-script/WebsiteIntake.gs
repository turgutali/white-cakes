/** Separate, minimal Apps Script endpoint for authenticated Formspree inquiry handoff.
 * Do not add the staff UI or its data RPC functions to this public endpoint project.
 * Script Properties required: WEBSITE_INTAKE_SHEET_ID, WEBSITE_INTAKE_TOKEN.
 */
const WEBSITE_INQUIRY_HEADERS = ['sourceId','receivedAt','formId','customerName','phone','email','product','size','flavor','dueDate','fulfillment','address','cakeMessage','icingColor','decorationColor','designDescription','notes','photoUrl','status','reviewedAt','reviewedBy','convertedOrderId'];

function doGet() {
  return json_({ok:false,error:'POST required'});
}
function doPost(e) {
  try {
    const props=PropertiesService.getScriptProperties(),token=String(props.getProperty('WEBSITE_INTAKE_TOKEN')||''),sheetId=String(props.getProperty('WEBSITE_INTAKE_SHEET_ID')||'');
    if(token.length<32||!sheetId)return json_({ok:false,error:'Intake endpoint is not configured'});
    const raw=String(e&&e.postData&&e.postData.contents||'');
    if(!raw||raw.length>32768)return json_({ok:false,error:'Invalid payload size'});
    const body=JSON.parse(raw);
    if(!constantTimeEqual_(token,String(body.token||'')))return json_({ok:false,error:'Unauthorized'});
    const row=body.record||{};
    if(!/^[a-f0-9]{64}$/.test(String(row.sourceId||'')))return json_({ok:false,error:'Invalid source ID'});
    if(String(row.formId||'')!=='xjywgqvq')return json_({ok:false,error:'Unapproved form'});
    const lock=LockService.getScriptLock();lock.waitLock(10000);
    try {
      const ss=SpreadsheetApp.openById(sheetId),sheet=ss.getSheetByName('WebsiteInquiries');
      if(!sheet||sheet.getLastRow()<1)return json_({ok:false,error:'Create the WebsiteInquiries sheet before enabling intake'});
      const headers=(sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0]||[]).map(String);
      if(WEBSITE_INQUIRY_HEADERS.some(h=>!headers.includes(h)))return json_({ok:false,error:'WebsiteInquiries schema is out of date'});
      const existing=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,1).getDisplayValues().flat().map(String):[];
      if(existing.includes(String(row.sourceId)))return json_({ok:true,duplicate:true});
      const record={...row,status:'New',reviewedAt:'',reviewedBy:'',convertedOrderId:''};
      sheet.appendRow(headers.map(key=>safeCell_(record[key]??'')));
      return json_({ok:true,duplicate:false});
    } finally { lock.releaseLock(); }
  } catch(error) {
    return json_({ok:false,error:String(error&&error.message||error).slice(0,300)});
  }
}
function safeCell_(value) {
  const text=String(value==null?'':value).slice(0,4000);
  return /^[\s]*[=+\-@]/.test(text)?"'"+text:text;
}
function constantTimeEqual_(expected,actual) {
  if(!expected||expected.length!==actual.length)return false;
  let diff=0;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^actual.charCodeAt(i);
  return diff===0;
}
function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
