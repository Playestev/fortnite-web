export const defaultControls=Object.freeze({
  forward:"KeyW", back:"KeyS", left:"KeyA", right:"KeyD",
  turnLeft:"ArrowLeft", turnRight:"ArrowRight", lookUp:"KeyQ", lookDown:"KeyE",
  interact:"KeyF", run:"ShiftLeft", crouch:"KeyC",jump:"Space",chat:"KeyT",emotes:"KeyG",inventory:"KeyB",
});
export const controlLabels={
  forward:"Avanzar",back:"Retroceder",left:"Paso a la izquierda",right:"Paso a la derecha",
  turnLeft:"Girar a la izquierda",turnRight:"Girar a la derecha",lookUp:"Mirar arriba",lookDown:"Mirar abajo",
  interact:"Interactuar",run:"Correr (mantener)",crouch:"Agacharse / levantarse",jump:"Saltar",chat:"Abrir o cerrar el chat",emotes:"Rueda de gestos y bailes",inventory:"Mochila",
};
export const englishControlLabels={
  forward:"Move forward",back:"Move back",left:"Step left",right:"Step right",
  turnLeft:"Turn left",turnRight:"Turn right",lookUp:"Look up",lookDown:"Look down",
  interact:"Interact",run:"Run (hold)",crouch:"Toggle crouch",jump:"Jump",chat:"Toggle room chat",emotes:"Gestures and dances",inventory:"Backpack",
};
export const movementDirs={forward:0,back:2,left:-1,right:1};
export function normalizeKey(code){return code==="ShiftRight"?"ShiftLeft":code;}
export function validControlKey(code){return typeof code==="string"&&/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|ShiftLeft)$/.test(code);}
export function keyLabel(code,language="es"){
  const names={ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓",Space:language==="en"?"Space":"Espacio",ShiftLeft:"Shift"};
  return names[code]??code.replace(/^(Key|Digit)/,"");
}
export function restoreControls(saved){
  if(!saved||typeof saved!=="object")return {...defaultControls};
  const added={jump:["Space","KeyJ","KeyX","Digit0"],chat:["KeyT","KeyY","KeyH","KeyM","Digit9"],emotes:["KeyG","KeyV","KeyR","Digit8"],inventory:["KeyB","KeyI","Digit7"]};
  const next={},used=new Set();
  for(const action of Object.keys(defaultControls)){
    const code=normalizeKey(saved[action]);
    if(code==null&&Object.hasOwn(added,action))continue;
    if(!validControlKey(code)||used.has(code))return {...defaultControls};
    next[action]=code;
    used.add(code);
  }
  for(const [action,candidates] of Object.entries(added)){
    if(next[action])continue;
    const code=[...candidates,..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(key=>"Key"+key)].find(key=>!used.has(key));
    next[action]=code;
    used.add(code);
  }
  return next;
}
export function rebind(controls,action,requested){
  const code=normalizeKey(requested);
  if(!Object.hasOwn(defaultControls,action)||!validControlKey(code))return controls;
  const other=Object.keys(controls).find((key)=>controls[key]===code);
  return {...controls,...(other?{[other]:controls[action]}:{}),[action]:code};
}
export function pace(run,crouch){return crouch?1.55:run?4.60:2.90;}
