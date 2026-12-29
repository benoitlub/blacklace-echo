import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReadingSession} from '../public/island-reading-session.mjs';
import {chroniclesBook as book} from '../public/island-reading-book.mjs';
test('the actual excerpt spans the prologue and three complete chapters, with no blank folio',()=>{
 assert.equal(book.pages.length,33);
 assert.deepEqual(book.pages.filter(p=>p.heading).map(p=>p.number),[1,7,18,29]);
 assert.deepEqual(book.pages.map(p=>p.number),[1,2,3,4,5,...Array.from({length:28},(_,i)=>i+7)]);
 assert.equal(book.shop,'./map?place=rotas&room=librairie');
});
test('a session is capped at three pages and carries its bookmark into the next place',()=>{
 let first=createReadingSession(book.pages.length);first.next();first.next();first.next();
 assert.equal(first.state.finished,true);assert.equal(first.state.nextUnread,3);
 first.next();assert.equal(first.state.nextUnread,3);
 const second=createReadingSession(book.pages.length,first.state.nextUnread);
 assert.equal(book.pages[second.state.page].number,4);
 second.next();second.next();assert.equal(book.pages[second.state.page].number,7);
 second.next();assert.equal(second.state.finished,true);assert.equal(second.state.bookFinished,false);
});
test('leaving early and rereading do not skip unread pages',()=>{
 const first=createReadingSession(33);first.next();first.previous();
 assert.equal(first.state.nextUnread,1);
 first.next();assert.equal(first.state.nextUnread,1);
 const resumed=createReadingSession(33,first.state.nextUnread);
 assert.equal(resumed.state.page,1);assert.equal(resumed.state.limit,4);
});
test('invalid saved bookmarks cannot break the book; two-page rests supported',()=>{
 for(const bad of [NaN,Infinity,-12,'2',2.4])assert.equal(createReadingSession(33,bad).state.page,0);
 assert.equal(createReadingSession(33,999).state.bookFinished,true);
 assert.equal(createReadingSession(33,0,2).state.limit,2);
 const end=createReadingSession(33,31);end.next();end.next();assert.equal(end.state.bookFinished,true);
});
