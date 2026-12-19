export function mobileLayout(win){
  const coarse=win.matchMedia("(pointer: coarse)").matches||win.matchMedia("(any-pointer: coarse)").matches&&win.navigator.maxTouchPoints>0;
  // Physical orientation stays stable while the on-screen keyboard takes
  // height away from the CSS viewport. Old browsers can use the media query.
  const type=win.screen?.orientation?.type;
  const layoutWide=win.matchMedia("(orientation: landscape)").matches;
  const editing=win.document?.activeElement?.matches?.("input,textarea,[contenteditable='true']");
  const landscape=coarse&&editing&&/^(landscape|portrait)-/.test(type??"")?type.startsWith("landscape"):layoutWide;
  return {touch:coarse,orientation:landscape?"landscape":"portrait"};
}

export async function lockIslandLandscape(screen){
  try{
    if(typeof screen?.orientation?.lock!=="function")return false;
    await screen.orientation.lock("landscape");
    return true;
  }catch{return false;}
}
