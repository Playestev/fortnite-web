export const guideTopics=[
  {es:"Piñata",en:"Piñata",keys:/pinata|palo|golpe|pegar|romper|reno|hit|stick|reindeer|break/,
    answer:["Toma un palo del bote junto al reno. Puedes balancearlo con Pegar donde quieras. Cerca del reno, Usar o Pegar sí le da un golpe. Al noveno golpe suelta dulces y vuelve a aparecer veinte segundos después.","Pick up a stick from the bucket beside the reindeer. Swing with Swing anywhere. Near the reindeer, Use or Swing lands a hit. The ninth hit drops treats, and the piñata comes back twenty seconds later."]},
  {es:"Regalos",en:"Presents",keys:/regal|obsequi|paquete|presente|gift|present|share|compart|dar |entreg|donar|recib/,
    answer:["Acércate a la pila y pulsa Usar. Hay 20 diseños. Para compartir, selecciona el regalo en tu mochila, pulsa Dar y elige a alguien que esté cerca y tenga espacio.","Walk up to the pile and press Use. There are 20 designs. To share one, select it in your backpack, press Give, and choose someone nearby with space."]},
  {es:"Árbol",en:"Tree",keys:/arbol|pino|esfera|adorno|tree|bauble|ornament/,
    answer:["Acércate al árbol para recoger un adorno o un dulce con Usar. Las esferas son decorativas: puedes guardarlas, darlas o tirarlas; no se comen.","Approach the tree and press Use to collect an ornament or a treat. Ornaments are decorative: keep, give away or discard them; they aren't edible."]},
  {es:"Dulces",en:"Treats",keys:/dulc|baston|caramel|chocolat|comer|comida|candy|sweet|cane|eat/,
    answer:["Con un dulce o bastón en la mano, pulsa Comer: dura tres mordidas. Para compartirlo, pulsa Dar y elige a alguien que esté cerca.","With a treat or cane in hand, press Eat: each one lasts three bites. To share it, press Give and choose someone nearby."]},
  {es:"Mochila",en:"Backpack",keys:/mochila|inventar|cuadrito|espacio|llena|tirar|soltar|guardar|backpack|inventory|discard|space/,
    answer:["La mochila tiene 24 lugares. Toca su icono debajo de Gestos o usa la tecla de Mochila en PC. Tocar un objeto lo equipa. Tirar lo quita de la sala y deja libre ese lugar.","Your backpack has 24 slots. Tap its icon below Emotes or use the Backpack key on PC. Selecting an item equips it. Discard removes it from the room and frees up that slot."]},
  {es:"Cuadros",en:"Paintings",keys:/cuadro|pintura|zoom|art |art$|painting|gallery/,
    answer:["Los cuadros de las paredes son solo decoración.","The paintings on the walls are decorative."]},
  {es:"Controles",en:"Controls",keys:/tecla|boton|movim|control|saltar|correr|camara|celular|interact|ajust|key|button|camera|mobile|jump/,
    answer:["En PC, por defecto F es Usar, G abre Gestos y B abre la mochila. En celular tienes esos botones en pantalla. Puedes cambiar las teclas en Ajustes.","On PC, F is Use, G opens Emotes and B opens the backpack by default. On a phone, use the on-screen buttons. You can change the keys in Settings."]},
  {es:"Sala y escenario",en:"Room and stage",keys:/sala|escenario|posada|cupo|personas|salir|perfil|aforo|jugador|room|stage|capacity|exit/,
    answer:["El contador muestra cuántos jugadores hay, de hasta 100 por sala. Puedes ir al escenario usando la puerta o volver a tu perfil con el botón Mi perfil.","The counter shows the number of players out of 100 per room. Use the door to enter the stage or the My Profile button to go back."]},
  {es:"Premios y cupones",en:"Rewards and coupons",keys:/premio|cupon|sorteo|pavos|ganar|tienda|v.bucks|reward|coupon|raffle|shop/,
    answer:["Consulta los cupones y premios reales en Perfil → Premios o Sorteos. Los regalos y dulces de la cabaña solo sirven dentro del juego.","Check real coupons and prizes in Profile → Rewards or Giveaways. Cabin presents and candy are in-game items only."]},
  {es:"Gestos",en:"Emotes",keys:/gesto|emote|risa|reirse|baila|abrazo|mano|friend|hug|laugh/,
    answer:["Usa Gestos para saludar, sentarte o reírte de rodillas. Si eliges un gesto de dos personas, invita a otro jugador y espera a que acepte.","Open Emotes to wave, sit or laugh on your knees. For a two-player emote, invite another player and wait for them to accept."]},
  {es:"Banquete",en:"Banquet",keys:/banquete|pan\b|ponche|cerveza|cafe|pavo|pure\b|pierna|platillo|meal|bread|punch|beer|coffee|turkey|pork/,
    answer:["En el escenario, acércate a la mesa navideña y elige Servirse. Con el platillo o bebida en la mano aparece Comer o Beber.","At the stage, walk to the Christmas table and select Serve yourself. With the food or drink in hand, Eat or Drink appears."]},
  {es:"Helados",en:"Ice cream",keys:/helad|chispit|ice cream|sprinkles/,
    answer:["La máquina del escenario da un helado al azar. Pulsa Comer cuando lo tengas en la mano.","The stage machine serves a random ice cream. Select Eat while holding it."]},
  {es:"Cabina de fotos",en:"Photo booth",keys:/foto|cabina|retrato|marco|filtro|selfie|picture|portrait|photo|filter/,
    answer:["La cabina está enfrente del banquete. Caben dos avatares. Elige el filtro y después pulsa Tomar foto y Guardar foto.","The booth is across from the banquet. Two avatars can join. Pick a filter, then select Take photo and Save photo."]},
];

export function fiestaAnswer(question,english=false,host){
  const line=(String(question??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase()).trim().slice(0,220);
  const lang=Number(english);
  if(!line)return english?"What would you like to know about the Posada?":"¿Qué quieres saber de la posada?";
  if(/^(hola|buenas|hello|hi|hey)[ !?.]*$/.test(line))return english?`Hi! I'm ${host?.name??"Nico"}, your cabin host.`:
    host?.id==="clara"?"¡Hola! Soy Clara, la anfitriona de la cabaña.":"¡Hola! Soy Nico, el anfitrión de la cabaña.";
  if(/^(muchas )?gracias|^thank/.test(line))return english?"You're welcome. Enjoy the Posada!":"¡De nada! Disfruta la posada.";
  if(/(?:esfera|adorno|ornament|bauble)/.test(line)&&/(?:comer|edible|\beat\b)/.test(line))return guideTopics[2].answer[lang];
  if(/(?:cupon|sorteo|pavos|v.bucks|coupon|raffle)/.test(line))return guideTopics[8].answer[lang];
  if(/(?:cual.*tecla|que tecla|what key|which key)/.test(line)&&/mochila|inventario|backpack|inventory/.test(line))return guideTopics[6].answer[lang];
  const answers=guideTopics.map(topic=>({topic,until:line.search(topic.keys)})).filter(a=>a.until>=0).sort((a,b)=>a.until-b.until);
  if(answers.length)return [...new Set(answers.slice(0,2).map(({topic})=>topic.answer[lang]))].join("\n");
  return english?"I don't have that information. I can help with the piñata, presents, the tree, controls and your backpack.":
    "No tengo ese dato. Puedo ayudarte con la piñata, los regalos, el árbol, los controles y la mochila.";
}
