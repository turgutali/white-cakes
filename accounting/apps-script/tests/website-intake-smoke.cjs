const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
class Sheet {
  constructor(headers){this.rows=[headers.slice()];}
  getLastRow(){return this.rows.length;}
  getLastColumn(){return this.rows[0].length;}
  getRange(row,col,numRows=1,numCols=1){
    const select=()=>this.rows.slice(row-1,row-1+numRows).map(line=>line.slice(col-1,col-1+numCols));
    return {getValues:select,getDisplayValues:()=>select().map(line=>line.map(value=>String(value??'')))};
  }
  appendRow(row){this.rows.push(row.slice());}
}
const properties=new Map([['WEBSITE_INTAKE_SHEET_ID','TEST-SHEET'],['WEBSITE_INTAKE_TOKEN','s'.repeat(40)]]),sheets=new Map();
const context={
  console,JSON,Math,Number,String,Object,Array,Date,RegExp,Error,
  PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key)||''})},
  SpreadsheetApp:{openById:id=>{assert.equal(id,'TEST-SHEET');return{getSheetByName:name=>sheets.get(name)||null}}},
  LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
  ContentService:{MimeType:{JSON:'application/json'},createTextOutput:text=>({text,setMimeType(type){this.mimeType=type;return this}})}
};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','WebsiteIntake.gs'),'utf8'),context);
const call=(name,arg)=>vm.runInContext(`${name}(__arg)`,Object.assign(context,{__arg:arg}));
const result=output=>JSON.parse(output.text);
const headers=['sourceId','receivedAt','formId','customerName','phone','email','product','size','flavor','dueDate','fulfillment','address','cakeMessage','icingColor','decorationColor','designDescription','notes','photoUrl','status','reviewedAt','reviewedBy','convertedOrderId'];
const sheet=new Sheet(headers);sheets.set('WebsiteInquiries',sheet);
function post(record,token='s'.repeat(40)){return call('doPost',{postData:{contents:JSON.stringify({token,record})}})}
function record(overrides={}){return{sourceId:'a'.repeat(64),receivedAt:'2026-11-25T10:00:00Z',formId:'xjywgqvq',customerName:'Jamie Doe',phone:'555',email:'jamie@example.com',product:'Bouquet/Tulle Cake',size:'8"',flavor:'Ube',dueDate:'2026-12-10',fulfillment:'Delivery',address:'Cebu City',cakeMessage:'Happy birthday',icingColor:'Ivory',decorationColor:'Blush',designDescription:'Roses',notes:'Call first',photoUrl:'https://photos.example/cake.jpg',...overrides}}

assert.deepEqual(result(call('doGet',{})),{ok:false,error:'POST required'});
assert.deepEqual(result(post(record(),'wrong-token')),{ok:false,error:'Unauthorized'});
assert.deepEqual(result(call('doPost',{postData:{contents:'x'.repeat(32769)}})),{ok:false,error:'Invalid payload size'});
assert.deepEqual(result(post(record({sourceId:'invalid'}))),{ok:false,error:'Invalid source ID'});
assert.deepEqual(result(post(record({formId:'other123'}))),{ok:false,error:'Unapproved form'});
const accepted=post(record({customerName:'=IMPORTXML("https://bad.example","//x")'}));
assert.deepEqual(result(accepted),{ok:true,duplicate:false});assert.equal(sheet.getLastRow(),2);
const stored=sheet.rows[1];assert.equal(stored[0],'a'.repeat(64));assert.equal(stored[3],`'=IMPORTXML("https://bad.example","//x")`);assert.equal(stored[18],'New');assert.equal(stored[19],'');assert.equal(stored[20],'');assert.equal(stored[21],'');
assert.deepEqual(result(post(record())),{ok:true,duplicate:true});assert.equal(sheet.getLastRow(),2);

properties.set('WEBSITE_INTAKE_TOKEN','short');assert.deepEqual(result(post(record())),{ok:false,error:'Intake endpoint is not configured'});properties.set('WEBSITE_INTAKE_TOKEN','s'.repeat(40));
properties.set('WEBSITE_INTAKE_SHEET_ID','');assert.deepEqual(result(post(record())),{ok:false,error:'Intake endpoint is not configured'});properties.set('WEBSITE_INTAKE_SHEET_ID','TEST-SHEET');
sheets.set('WebsiteInquiries',null);assert.match(result(post(record())).error,/Create the WebsiteInquiries sheet/);
sheets.set('WebsiteInquiries',new Sheet(headers.slice(0,-1)));assert.deepEqual(result(post(record())),{ok:false,error:'WebsiteInquiries schema is out of date'});
console.log(JSON.stringify({passed:true,validated:'configuration,token,body-size,form,source-id,deduplication,sheet-safety,schema'}));
