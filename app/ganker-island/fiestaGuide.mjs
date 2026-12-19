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
    answer:["El contador muestra cuántos jugadores hay, de hasta 100 por sala. Cruza a la sala del escenario por la puerta con el moño. Cualquiera puede subir las escaleras; la tarima es para el creador y sus administradores.","The counter shows the number of players out of 100 per room. Use the door with the bow to reach the stage room. Everyone can climb the stairs; the deck is for the creator and their admins."]},
  {es:"Premios y cupones",en:"Rewards and coupons",keys:/premio|cupon|sorteo|pavos|ganar|tienda|v.bucks|reward|coupon|raffle|shop/,
    answer:["Consulta los cupones y premios reales en Perfil → Premios o Sorteos. Los regalos y dulces de la cabaña solo sirven dentro del juego.","Check real coupons and prizes in Profile → Rewards or Giveaways. Cabin presents and candy are in-game items only."]},
  {es:"Gestos",en:"Gestures",keys:/gesto|emote|risa|reirse|bail|abrazo|mano|friend|hug|laugh|dance/,
    answer:["Abre Gestos para saludar, sentarte o pasar a la rueda de Bailes. Cada rueda tiene ocho opciones. Los gestos de dos personas requieren la aceptación del otro jugador.","Open Gestures to wave, sit or switch to the Dances wheel. Each wheel has eight options. Two-player gestures need the other player's consent."]},
  {es:"Banquete",en:"Banquet",keys:/banquete|pan\b|ponche|cerveza|cafe|pavo|pure\b|pierna|platillo|tamales?|pastel|meal|bread|punch|beer|coffee|turkey|pork|cake/,
    answer:["Acércate a la mesa navideña y elige Servirse. También hay tamales y pastel. Con el platillo o bebida en la mano aparece Comer o Beber.","Approach the Christmas table and select Serve yourself. There are tamales and cake, too. With the food or drink in hand, Eat or Drink appears."]},
  {es:"Helados",en:"Ice cream",keys:/helad|chispit|ice cream|sprinkles/,
    answer:["La máquina del escenario da un helado al azar. Pulsa Comer cuando lo tengas en la mano.","The stage machine serves a random ice cream. Select Eat while holding it."]},
  {es:"Cabina de fotos",en:"Photo booth",keys:/foto|cabina|retrato|marco|filtro|selfie|picture|portrait|photo|filter/,
    answer:["Usa la cabina desde fuera. Hasta tres avatares pueden salir juntos. Elige una pose y un filtro; después pulsa Tomar foto y Guardar foto.","Use the booth from outside. Up to three avatars can appear together. Choose a pose and filter, then select Take photo and Save photo."]},
  {es:"Bengalas",en:"Sparklers",keys:/bengala|chimenea|chispa|sparkler|fireplace/,
    answer:["Acércate a la chimenea y pulsa Usar para tomar una bengala. Equípala en la mochila para ver las chispas en tu mano.","Walk to the fireplace and press Use to take a sparkler. Equip it from your backpack to see sparks in your hand."]},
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
