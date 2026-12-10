export const DISCOVERIES = [
  { id:"old-leaf", name:"A leaf from the old tree", category:"flora", description:"It has a tiny hole shaped rather like a star.", icon:"🍂" },
  { id:"tiny-mushroom", name:"The unusually small mushroom", category:"flora", description:"It looks like a hat for somebody very small.", icon:"🍄" },
  { id:"pond-ripple", name:"A pond ripple", category:"curiosity", description:"A circle of water that seems to take its time disappearing.", icon:"〰" },
  { id:"pink-flower", name:"A pink wildflower", category:"flora", description:"It smells faintly of warm paper and rain.", icon:"✿" },
  { id:"log-secret", name:"A secret under the log", category:"curiosity", description:"A smooth little pebble with a white stripe.", icon:"◒" },
  { id:"stone-message", name:"A message in the stone", category:"mystery", description:"It says: 'You are not late. The woods have no clocks.'", icon:"✧" }
];

export const OBJECTS = {
  "crooked-tree": { messages:["The old tree creaks, although there isn't any wind.","A leaf drifts down and lands somewhere nearby."], discovery:"old-leaf" },
  "mushroom-cluster": { messages:["Something tiny rustles beneath the largest mushroom.","The mushrooms smell like damp earth and old stories."], discovery:"tiny-mushroom" },
  "pond": { messages:["The pond makes a small, thoughtful ripple.","For a moment, something looks back from the water."], discovery:"pond-ripple" },
  "flower-patch": { messages:["You pick a flower. It seems quite pleased about this.","A little pollen catches the light."], discovery:"pink-flower" },
  "fallen-log": { messages:["Under the log: a smooth pebble, warm as toast.","Something scurries away before you can see it."], discovery:"log-secret" },
  "mysterious-stone": { messages:["The stone has a message for you: You are not late. The woods have no clocks.","The markings are older than the path."], discovery:"stone-message" },
  "butterfly": { messages:["The butterfly circles once, then wanders off.","It seems to know exactly where it is going."] },
  "mothling": { messages:["The little creature blinks at you.","It shuffles its wings and gives a tiny nod.","It looks as though it has been expecting you."] }
};
