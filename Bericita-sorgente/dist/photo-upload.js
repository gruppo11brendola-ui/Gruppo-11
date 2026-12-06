async function photoData(file) {
  if (!file?.size) return '';
  if (file.size > 20000000) throw new Error('Scegli una foto sotto i 20 MB.');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,1080/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  for (const quality of [.8,.65,.5,.35]) {
    const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];
    if (data.length <= 390000) return data;
  }
  throw new Error('Scegli una foto più piccola.');
}
