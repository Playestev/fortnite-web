// Keep the first render responsive even if a collection contains many raster
// previews. Jobs may be cancelled when the player switches to another tab.
export function createGalleryBudget(schedule,limit=3){
  const pending=new Set();
  let planned=false;
  const queue=()=>{
    if(planned||!pending.size)return;
    planned=true;
    schedule(()=>{
      planned=false;
      for(const job of [...pending].slice(0,limit)){
        if(pending.delete(job))job();
      }
      queue();
    });
  };
  return job=>{
    pending.add(job);queue();
    return ()=>pending.delete(job);
  };
}
