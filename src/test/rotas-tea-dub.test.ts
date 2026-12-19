import { afterEach, describe, expect, it, vi } from "vitest";
import { createIslandAudio } from "../../public/island-audio.js";

afterEach(()=>vi.unstubAllGlobals());

describe("Le salon de thé",()=>{
  it("plays the room dub instead of the Feuch Roll soundtrack, and keeps Max silent",async()=>{
    class Audio {
      currentTime=0;
      state="running";
      destination={};
      createGain(){return {connect:()=>this.destination, gain:{value:0,setTargetAtTime(){},cancelScheduledValues(){}},disconnect(){}};}
      createMediaStreamDestination(){return {stream:{}};}
      createAnalyser(){return {frequencyBinCount:512};}
      decodeAudioData(){return Promise.resolve({});}
      createBufferSource(){return {connect:(a:unknown)=>a,start(){},stop(){},disconnect(){}};}
      resume(){return Promise.resolve();}
      close(){return Promise.resolve();}
    }
    const requests:string[]=[];
    vi.stubGlobal("AudioContext",Audio);
    vi.stubGlobal("fetch",vi.fn(async (url:URL)=>{
      requests.push(new URL(url).pathname.split("/").pop()!);
      return Response.json({});
    }));
    const island=createIslandAudio();
    island.setScene("tea-interior");
    island.setArtifact("feuch");
    expect(requests).toEqual([]); // respect the existing audio opt-in
    await island.start();
    expect(requests).toEqual(["rotas-tea-dub.ogg"]);
    island.setArtifact("sator");
    expect(requests).toEqual(["rotas-tea-dub.ogg"]);
    island.setScene("max");
    island.setArtifact("feuch");
    expect(requests).toEqual(["rotas-tea-dub.ogg"]);
    island.setScene("rotas");
    expect(requests).toEqual(["rotas-tea-dub.ogg","liquid-flame.ogg"]);
    island.destroy();
  });
});
