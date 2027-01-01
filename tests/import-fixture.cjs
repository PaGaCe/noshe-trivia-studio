function completeImport(initialTests) {
  const tests = initialTests.map(({id:libraryId,duration,points,participationMode})=>({
    libraryId,duration,points,participationMode:participationMode || "team",assets:{},content:"",solution:"",
  }));
  const assets = new Map();
  const set = (id,content,solution="")=>Object.assign(tests[id-1],{content,solution});
  const file = (id,key="mediaUrl",contentType="image/png")=>{
    const ref = (assets.size+1).toString(16).padStart(64,"0");
    assets.set(ref,{contentType});
    tests[id-1].assets[key] = ref;
  };
  for (const id of [1,2]) {
    set(id,"","Nombre "+id); file(id,"logoMysteryImageUrl"); file(id,"logoSolutionImageUrl");
  }
  set(3,"🎈🐝","Vuelo");
  set(4,"A\nB","C");
  for (const [id,key,letters] of [[5,"orderingItems","ABCDE"],[10,"cinemaItems","ABCDEFG"]]) {
    const items = [...letters].map((letter,i)=>{
      file(id,key+"."+letter,"video/mp4");
      return id===5 ? {letter,label:"Título "+letter,year:String(2025-i)} : {letter,movieTitle:"Cinta "+letter};
    });
    tests[id-1].details=JSON.stringify({[key]:items});
  }
  set(5,"","EDCBA");
  for (const id of [6,16]) {set(id,"","Tema "+id);file(id,"mediaUrl","audio/wav");}
  set(18,"","Tema 18"); file(18,"mediaUrl","video/mp4");
  file(18,"completeSong","video/mp4");
  set(7,"A\nAnimales");
  const answers={A:"Uno",B:"Dos",C:"Tres",D:"Cuatro"};
  set(8,JSON.stringify(answers),"A");file(8,"whatNextPreviewUrl","video/mp4");file(8,"mediaUrl","video/mp4");
  set(9,"ODRANEDOR","ORDENADOR");
  for(const id of [11,12,13,17,26]) set(id,"Consulta "+id,"Solución "+id);
  set(14,'{"first":"P1","second":"P2"}','{"first":"R1","second":"R2"}');file(14,"mediaUrl","video/mp4");
  set(15,"Lista");
  set(19,JSON.stringify({letters:{...answers,E:"Cinco"},numbers:{1:"U",2:"D",3:"T",4:"C",5:"Cin"}}),
    JSON.stringify({A:"1",B:"2",C:"3",D:"4",E:"5"}));
  set(20,JSON.stringify({clues:[{kind:"text",text:"A"},{kind:"image"},{kind:"text",text:"B"},{kind:"text",text:"C"}]}),"Destino");
  file(20,"clues.1");
  set(21,"","37.390000,-5.990000"); file(21);
  set(22,"Cantidad","33");
  set(23,JSON.stringify([1,2,3].map(price=>({price}))));
  for(let i=0;i<3;i++)file(23,"products."+i);
  for(const id of [24,25]) set(id,JSON.stringify({question:"Cuál",answers}),"B");
  file(25,"images.A");file(26);
  set(27,"9*9","81");set(28,"Casa\nCoche\nFaro\nAvión\nIsla\nBarco");set(29,"Viaje\nTren");
  set(30,"","Silueta");
  for(const key of ["silhouetteUrl","blurredUrl","solutionUrl"]) file(30,key);
  set(31,"Clasificación",Array.from({length:10},(_,i)=>"Item "+i).join("\n"));
  set(32,"Sol|uno|dos|tres|cuatro|cinco|seis");
  set(33,"Capitales");set(34,"Frutas");
  set(35,"","A|a1|a2|a3|a4\nB|b1|b2|b3|b4\nC|c1|c2|c3|c4");
  set(36,JSON.stringify({clues:[{text:"A"},{text:"B"},{text:"C"},{text:"D"}]}),"0123");
  file(36,"clues.2");set(37,"","Anuncio");file(37,"mediaUrl","video/mp4");
  if (tests.some(test => test.libraryId === 38)) set(38,"Pulpo con paraguas","");
  if (tests.some(test => test.libraryId === 39)) {
    set(39,JSON.stringify(["Una manzana", "Una estrella", "Una radio", "Un reloj"]));
    for (let i=0;i<4;i++) file(39,"standing."+i);
  }
  return {assets,manifest:{schemaVersion:1,contest:{name:"QA",subtitle:"",surprise:false},
    pilot:{question:"P",answers,correctOption:"C",duration:"1",participationMode:"team"},tests}};
}

module.exports = { completeImport };
