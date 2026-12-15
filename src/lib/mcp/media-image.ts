import sharp, { type OverlayOptions } from "sharp";
import { openMediaDraft, type MediaProvenance } from "../import-assets";
import type { ImportAccess } from "../import-access";
import { readPrivateBytes } from "../import-storage";
import { MediaToolError, uploadMediaBytes } from "./media-sources";

type Bag = Record<string,unknown>;
const maxInputPixels=8_000_000;
const maxSide=1600;
const maxLayers=24;
const invalid=()=>new MediaToolError("image_recipe_invalid",400);
const integer=(min:number,max:number)=>({type:"integer",minimum:min,maximum:max});
const colorSchema={type:"string",pattern:"^#[0-9a-fA-F]{6}$"};
const assetSchema={type:"string",pattern:"^[a-f0-9]{64}$"};
const x=integer(0,maxSide-1), side=integer(1,maxSide);
const bounds={x,y:x,width:side,height:side};
const rectangleSchema={type:"object",properties:bounds,required:Object.keys(bounds),additionalProperties:false};

export const imageRecipeSchema={
  type:"object",additionalProperties:false,required:["operation"],
  properties:{
    operation:{type:"string",enum:["compose","crop","blur","pixelate","silhouette"]},
    width:side,height:side,background:colorSchema,assetId:assetSchema,maskId:assetSchema,area:rectangleSchema,
    strength:integer(1,64),
    layers:{type:"array",minItems:1,maxItems:maxLayers,items:{
      type:"object",additionalProperties:false,required:["kind","x","y"],
      properties:{kind:{type:"string",enum:["rect","ellipse","text","image"]},...bounds,color:colorSchema,
        text:{type:"string",minLength:1,maxLength:100},fontSize:integer(8,160),assetId:assetSchema},
    }},
  },
};

function object(input:unknown,keys:string):Bag {
  if (!input || typeof input!=="object" || Array.isArray(input) ||
      Object.keys(input).some(key=>!keys.split(" ").includes(key))) throw invalid();
  return input as Bag;
}
function number(value:unknown,min:number,max:number) {
  if (typeof value!=="number" || !Number.isInteger(value) || value<min || value>max) throw invalid();
  return value;
}
function color(value:unknown) {
  if (typeof value!=="string" || !/^#[a-fA-F0-9]{6}$/.test(value)) throw invalid();
  return value;
}
function box(input:Bag,width:number,height:number) {
  const left=number(input.x,0,width-1),top=number(input.y,0,height-1);
  return {left,top,width:number(input.width,1,width-left),height:number(input.height,1,height-top)};
}
const image=(bytes:Buffer)=>sharp(bytes,{limitInputPixels:maxInputPixels,failOn:"warning"}).timeout({seconds:8});
const xml=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const svg=(body:string,w:number,h:number)=>Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

export async function renderDraftImage(access:ImportAccess,id:string,input:unknown) {
  const draft=await openMediaDraft(access,id);
  const sources=new Map<string,MediaProvenance["sources"][number]>();
  const parents=new Set<string>();
  const roots=new Set<string>();
  async function load(assetId:unknown) {
    if (typeof assetId!=="string" || !/^[a-f0-9]{64}$/.test(assetId)) throw invalid();
    const row=(await draft.collection("assets").doc(assetId).get()).data();
    if (!row || row.status!=="uploaded" || !["image/png","image/jpeg","image/webp"].includes(row.contentType))
      throw new MediaToolError("image_source_unavailable");
    const origin=row.provenance as MediaProvenance|undefined;
    if (!origin || origin.sources.some(source=>!source.allowDerivatives))
      throw new MediaToolError("image_derivatives_not_authorized");
    for (const source of origin.sources) sources.set(source.id+":"+source.sha256,source);
    for (const hash of [String(row.hash),...(origin.roots??[])]) roots.add(hash);
    if (sources.size>32 || roots.size>32) throw new MediaToolError("media_provenance_limit");
    parents.add(assetId);
    const bytes=await readPrivateBytes(access.storage,id,assetId,{
      contentType:row.contentType,size:row.size,location:row.location,hash:row.hash,
    });
    if (!bytes) throw new MediaToolError("image_source_unavailable");
    const metadata=await image(bytes).metadata();
    if ((metadata.pages??1)!==1 || !metadata.width || !metadata.height || metadata.width*metadata.height>maxInputPixels)
      throw new MediaToolError("image_source_invalid");
    return {bytes,width:metadata.width,height:metadata.height,alpha:metadata.hasAlpha};
  }

  const recipe=object(input,"operation width height background layers assetId maskId area strength");
  const operation=recipe.operation;
  let bytes:Buffer;
  try {
    if (operation==="compose") {
      object(recipe,"operation width height background layers");
      const width=number(recipe.width,1,maxSide),height=number(recipe.height,1,maxSide);
      const background=color(recipe.background);
      if (!Array.isArray(recipe.layers) || !recipe.layers.length || recipe.layers.length>maxLayers) throw invalid();
      const overlays:OverlayOptions[]=[];
      let markup="";
      const flush=()=>{
        if (markup) overlays.push({input:svg(markup,width,height),left:0,top:0});
        markup="";
      };
      for (const inputLayer of recipe.layers as unknown[]) {
        const layer=object(inputLayer,"kind x y width height color text fontSize assetId");
        if (layer.kind==="text") {
          object(layer,"kind x y color text fontSize");
          if (typeof layer.text!=="string" || !layer.text.trim() || Array.from(layer.text).length>100 ||
              /[\p{Cc}]/u.test(layer.text)) throw invalid();
          const x=number(layer.x,0,width-1),y=number(layer.y,1,height);
          markup+=`<text x="${x}" y="${y}" font-family="sans-serif" font-size="${number(layer.fontSize,8,160)}" fill="${color(layer.color)}">${xml(layer.text)}</text>`;
          continue;
        }
        const {left,top,width:w,height:h}=box(layer,width,height);
        if (layer.kind==="image") {
          object(layer,"kind x y width height assetId");
          flush();
          const source=await load(layer.assetId);
          const raster=await image(source.bytes).rotate().resize(w,h,{fit:"contain",background:"#00000000"}).png().toBuffer();
          overlays.push({input:raster,top,left});
          continue;
        }
        object(layer,"kind x y width height color");
        const fill=color(layer.color);
        if (layer.kind==="rect") markup+=`<rect x="${left}" y="${top}" width="${w}" height="${h}" fill="${fill}"/>`;
        else if (layer.kind==="ellipse") markup+=`<ellipse cx="${left+w/2}" cy="${top+h/2}" rx="${w/2}" ry="${h/2}" fill="${fill}"/>`;
        else throw invalid();
      }
      flush();
      bytes=await sharp({create:{width,height,channels:4,background}}).timeout({seconds:8}).composite(overlays).png().toBuffer();
    } else {
      if (operation!=="crop" && operation!=="blur" && operation!=="pixelate" && operation!=="silhouette") throw invalid();
      object(recipe,operation==="crop" ? "operation assetId area" : operation==="silhouette" ? "operation assetId maskId" : "operation assetId strength");
      const original=await load(recipe.assetId);
      // Canonical orientation and bounded working raster before edits.
      const safe=await image(original.bytes).rotate().resize(maxSide,maxSide,{fit:"inside",withoutEnlargement:true})
        .png().toBuffer({resolveWithObject:true});
      const {width,height}=safe.info;
      if (operation==="crop") {
        const area=box(object(recipe.area,"x y width height"),width,height);
        bytes=await image(safe.data).extract(area).png().toBuffer();
      } else if (operation==="blur") {
        bytes=await image(safe.data).blur(number(recipe.strength,1,64)).png().toBuffer();
      } else if (operation==="pixelate") {
        const block=number(recipe.strength,2,64);
        const small=await image(safe.data).resize(Math.ceil(width/block),Math.ceil(height/block),{fit:"fill"}).png().toBuffer();
        bytes=await image(small).resize(width,height,{fit:"fill",kernel:"nearest"}).png().toBuffer();
      } else {
        if (!original.alpha && recipe.maskId===undefined) throw new MediaToolError("image_silhouette_requires_alpha");
        const alpha=recipe.maskId===undefined ? await image(safe.data).extractChannel(3).raw().toBuffer()
          : await image((await load(recipe.maskId)).bytes).rotate().resize(width,height,{fit:"fill"})
            .flatten({background:"#000000"}).greyscale().extractChannel(0).threshold(128).raw().toBuffer();
        if (!alpha.some(value=>value<255) || !alpha.some(value=>value>0)) throw new MediaToolError("image_silhouette_requires_alpha");
        bytes=await sharp({create:{width,height,channels:3,background:"#000000"}})
          .joinChannel(alpha,{raw:{width,height,channels:1}}).png().toBuffer();
      }
    }
  } catch (error) {
    if (error instanceof MediaToolError) throw error;
    throw new MediaToolError("image_render_failed");
  }
  return uploadMediaBytes(access,id,bytes,"image/png",{kind:"local_image",sources:[...sources.values()],
    parents:[...parents],roots:[...roots],transformation:operation as string});
}
