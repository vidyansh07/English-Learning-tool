/** Verb forms used by the offline grammar check: base, past, past participle. */
const IRREGULAR = "be was been,become became become,begin began begun,break broke broken,bring brought brought,build built built,buy bought bought,catch caught caught,choose chose chosen,come came come,cost cost cost,cut cut cut,do did done,draw drew drawn,drive drove driven,eat ate eaten,fall fell fallen,feel felt felt,find found found,forget forgot forgotten,get got got,give gave given,go went gone,grow grew grown,have had had,hear heard heard,hold held held,keep kept kept,know knew known,lead led led,leave left left,lose lost lost,make made made,mean meant meant,meet met met,pay paid paid,put put put,read read read,run ran run,say said said,see saw seen,sell sold sold,send sent sent,set set set,show showed shown,speak spoke spoken,spend spent spent,take took taken,teach taught taught,tell told told,think thought thought,understand understood understood,win won won,write wrote written";
const REGULAR = "accept,add,agree,answer,approve,arrive,ask,attach,book,call,cancel,change,check,clean,click,close,complete,confirm,contact,create,decide,deliver,design,develop,discuss,edit,enjoy,explain,film,finish,fix,follow,grow,happen,help,hire,improve,increase,install,invite,join,launch,like,listen,live,look,love,manage,miss,move,need,offer,open,order,pick,plan,post,promise,publish,receive,record,reduce,remove,reply,request,return,review,save,share,sign,start,stay,stop,support,talk,test,train,try,update,upload,use,visit,wait,want,watch,work,rain,end,expire,matter,apply,charge,respond,refund,replace,update,convert,schedule,automate,connect";
export interface Verb { base: string; past: string; pp: string; s: string; ing: string }
const DOUBLE = /^(cut|get|put|run|set|stop|plan|win|begin|forget)$/;
export const third = (b: string) => ({ be: "is", have: "has", do: "does", go: "goes" })[b] ?? (/(s|sh|ch|x|z)$/.test(b) ? `${b}es` : /[^aeiou]y$/.test(b) ? `${b.slice(0, -1)}ies` : `${b}s`);
export const gerund = (b: string) => (DOUBLE.test(b) ? `${b}${b.at(-1)}ing` : /[^e]e$/.test(b) && b !== "be" ? `${b.slice(0, -1)}ing` : `${b}ing`);
const regular = (b: string) => (/e$/.test(b) ? `${b}d` : /[^aeiou]y$/.test(b) ? `${b.slice(0, -1)}ied` : DOUBLE.test(b) ? `${b}${b.at(-1)}ed` : `${b}ed`);
export const VERBS: Verb[] = [
  ...IRREGULAR.split(",").map((v) => { const [base, past, pp] = v.split(" ") as [string, string, string]; return { base, past, pp, s: third(base), ing: gerund(base) }; }),
  ...REGULAR.split(",").filter((b) => b !== "grow").map((base) => ({ base, past: regular(base), pp: regular(base), s: third(base), ing: gerund(base) })),
];
const by = (k: keyof Verb) => new Map(VERBS.map((v) => [v[k], v]));
export const BY_BASE = by("base"), BY_PP = by("pp"), BY_ING = by("ing");
/** Past or -s form → base form. */
export const TO_BASE = new Map(VERBS.flatMap((v) => [[v.past, v.base], [v.s, v.base], [v.pp, v.base]] as [string, string][]).filter(([f, b]) => f !== b));
