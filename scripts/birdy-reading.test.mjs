import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReadingSession} from '../public/cafe-birdy/reading-session.mjs';
import {terraceBook} from '../public/cafe-birdy/terrace-book.mjs';
test('the first visit ends after three print pages; the next after two',()=>{
 const first=createReadingSession(terraceBook.pages.length);
 assert.deepEqual(terraceBook.pages.map(p=>p.number),[1,2,3,4,5]);
 assert.equal(first.state.nextUnread,0);
 first.next();first.next();first.next();
 assert.equal(first.state.finished,true);assert.equal(first.state.nextUnread,3);
 first.next();assert.equal(first.state.nextUnread,3);
 const second=createReadingSession(terraceBook.pages.length,first.state.nextUnread);
 assert.equal(terraceBook.pages[second.state.page].number,4);
 second.next();assert.equal(second.state.finished,false);
 second.next();assert.equal(second.state.bookFinished,true);
});
test('leaving early and rereading do not skip unread pages',()=>{
 const first=createReadingSession(5);first.next();first.previous();
 assert.equal(first.state.nextUnread,1);
 first.next();assert.equal(first.state.nextUnread,1);
 const resumed=createReadingSession(5,first.state.nextUnread);
 assert.equal(resumed.state.page,1);
 assert.equal(resumed.state.limit,4);
});
test('invalid saved bookmarks cannot break the book',()=>{
 for(const bad of [NaN,Infinity,-12,'2',2.4])assert.equal(createReadingSession(5,bad).state.page,0);
 assert.equal(createReadingSession(5,999).state.bookFinished,true);
 assert.equal(createReadingSession(5,0,2).state.limit,2);
});
