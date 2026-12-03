import {describe,it,expect} from 'vitest';
import {RESIDENT_STORIES,rememberStory,readStoryJournal,STORY_KEY} from '../../public/resident-stories.js';
describe('public island stories',()=>{
 it('only records known stories, deduplicates and keeps malformed journals recoverable',()=>{
  let value='broken';const storage={getItem:()=>value,setItem:(_k:string,v:string)=>{value=v}};
  expect(readStoryJournal(storage)).toEqual([]);expect(rememberStory('marty.rotas',storage)).toBe(true);
  rememberStory('marty.rotas',storage);expect(readStoryJournal(storage)).toEqual(['marty.rotas']);
  expect(rememberStory('private.aloisia-origin',storage)).toBe(false);expect(JSON.parse(value)).toEqual(['marty.rotas']);
  value=JSON.stringify(['marty.rotas','unknown']);expect(readStoryJournal(storage)).toEqual(['marty.rotas']);expect(STORY_KEY).toBe('blacklace.stories.v1');
 });
 it('fails softly when the notebook cannot be saved and provides two public topics per storyteller',()=>{
  expect(rememberStory('marty.rotas',{getItem:()=>null,setItem(){throw Error('quota')}})).toBe(false);
  for(const stories of Object.values(RESIDENT_STORIES))expect(stories).toHaveLength(2);
 });
});
