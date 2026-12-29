// A bookmark is the next unread print page. No guest identity is needed.
// Reopening starts another short session, at most three pages.
export function createReadingSession(total,bookmark=0,maxPages=3){
 if(!Number.isInteger(total)||total<0)throw RangeError('Invalid book length');
 const valid=Number.isInteger(bookmark)?bookmark:0;
 const start=Math.min(total,Math.max(0,valid));
 const limit=Math.min(total,start+Math.max(2,Math.min(3,maxPages|0)));
 let page=start,nextUnread=start;
 return {
  get state(){return {page,start,limit,nextUnread,finished:page>=limit,bookFinished:nextUnread>=total}},
  previous(){if(page>start)page--;return this.state},
  next(){
   if(page>=limit)return this.state;
   if(page===nextUnread)nextUnread++;
   page++;
   return this.state;
  }
 };
}
