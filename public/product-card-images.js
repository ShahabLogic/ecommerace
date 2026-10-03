// Make pale, edge-connected photo backgrounds transparent for storefront card images.
(function(){
  const results=new Map();

  function createCutout(source){
    if(results.has(source)) return results.get(source);
    const result=(async()=>{
      const image=new Image();
      image.crossOrigin='anonymous';
      image.src=source;
      await image.decode();
      const scale=Math.min(1,1500/Math.max(image.naturalWidth,image.naturalHeight));
      const width=Math.max(1,Math.round(image.naturalWidth*scale));
      const height=Math.max(1,Math.round(image.naturalHeight*scale));
      const canvas=document.createElement('canvas');
      canvas.width=width;
      canvas.height=height;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      context.drawImage(image,0,0,width,height);
      const pixels=context.getImageData(0,0,width,height);
      const {data}=pixels;
      const total=width*height;
      const visited=new Uint8Array(total);
      const queue=new Int32Array(total);
      let head=0;
      let tail=0;

      function isMatte(index){
        const offset=index*4;
        const red=data[offset],green=data[offset+1],blue=data[offset+2];
        return data[offset+3]===0||(Math.min(red,green,blue)>205&&Math.max(red,green,blue)-Math.min(red,green,blue)<38);
      }

      function add(index){
        if(!visited[index]&&isMatte(index)){
          visited[index]=1;
          queue[tail++]=index;
        }
      }

      for(let x=0;x<width;x++){
        add(x);
        add((height-1)*width+x);
      }
      for(let y=0;y<height;y++){
        add(y*width);
        add(y*width+width-1);
      }
      while(head<tail){
        const index=queue[head++];
        const x=index%width;
        if(x>0) add(index-1);
        if(x<width-1) add(index+1);
        if(index>=width) add(index-width);
        if(index+width<total) add(index+width);
      }

      if(tail===0) return null;
      for(let index=0;index<tail;index++) data[queue[index]*4+3]=0;
      context.putImageData(pixels,0,0);
      return canvas.toDataURL('image/png');
    })().catch(()=>null);
    results.set(source,result);
    return result;
  }

  function processImage(image){
    if(image.dataset.cardCutoutPending||image.dataset.cardCutoutDone||!image.complete||!image.naturalWidth) return;
    const source=image.currentSrc||image.src;
    if(!source||source.startsWith('data:')) return;
    try{
      if(new URL(source,location.href).origin!==location.origin) return;
    }catch{return;}
    image.dataset.cardCutoutPending='true';
    createCutout(source).then(cutout=>{
      delete image.dataset.cardCutoutPending;
      image.dataset.cardCutoutDone='true';
      if(cutout) image.src=cutout;
    });
  }

  function handleImage(image){
    if(image.complete) processImage(image);
    else image.addEventListener('load',()=>processImage(image),{once:true});
  }

  function start(){
    document.querySelectorAll('.product-card img,.category-card img,.rel-card img').forEach(handleImage);
    new MutationObserver(records=>records.forEach(record=>{
      if(record.type==='attributes') processImage(record.target);
      record.addedNodes.forEach(node=>{
        if(node.nodeType!==Node.ELEMENT_NODE) return;
        if(node.matches?.('.product-card img,.category-card img,.rel-card img')) handleImage(node);
        node.querySelectorAll?.('.product-card img,.category-card img,.rel-card img').forEach(handleImage);
      });
    })).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();