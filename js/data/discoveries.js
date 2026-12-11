export const DISCOVERIES = [
  { id:"old-leaf", name:"A leaf from the old tree", category:"flora", description:"It has a tiny hole shaped rather like a star.", icon:"🍂" },
  { id:"tiny-mushroom", name:"The unusually small mushroom", category:"flora", description:"It looks like a hat for somebody very small.", icon:"🍄" },
  { id:"pond-ripple", name:"A pond ripple", category:"curiosity", description:"A circle of water that seems to take its time disappearing.", icon:"〰" },
  { id:"pink-flower", name:"A pink wildflower", category:"flora", description:"It smells faintly of warm paper and rain.", icon:"✿" },
  { id:"log-secret", name:"A secret under the log", category:"curiosity", description:"A smooth little pebble with a white stripe.", icon:"◒" },
  { id:"stone-message", name:"A message in the stone", category:"mystery", description:"It says: 'You are not late. The woods have no clocks.'", icon:"✧" },
  { id:"spring-bud", name:"A spring bud", category:"season", description:"Folded tight, like a very small secret.", icon:"🌱" },
  { id:"summer-shade", name:"A pool of warm shade", category:"season", description:"It is exactly the size of one long sit-down.", icon:"☀" },
  { id:"autumn-leaf", name:"A very red leaf", category:"season", description:"It seems proud of itself, and fair enough.", icon:"🍁" },
  { id:"winter-frost", name:"A frosted twig", category:"season", description:"The frost has drawn a tiny map on it.", icon:"❄" }
];

// lines[0] is shown the first time an object is touched; after that messages
// alternate between longer lines and short written sound effects (sfx).
// anim: reaction name (or list to pick from). fx: particles released.
export const OBJECTS = {
  "crooked-tree": {
    discovery: "old-leaf", seasonal: { spring: "spring-bud", summer: "summer-shade", autumn: "autumn-leaf", winter: "winter-frost" }, anim: "sway", fx: { kind: "leaf", n: 4, opts: { fall: true, spread: 50, ms: 1800 } },
    lines: ["The old tree creaks, although there isn't any wind.", "A leaf drifts down and lands somewhere nearby.", "The branches seem to be thinking something over."],
    sfx: ["rustle rustle", "a leaf fell. on purpose.", "shhh…", "creeeak"]
  },
  "mushroom-cluster": {
    discovery: "tiny-mushroom", anim: ["squish", "hop"], fx: { kind: "spore", n: 4 },
    lines: ["Something tiny rustles beneath the largest mushroom.", "The mushrooms smell like damp earth and old stories.", "One cap wobbles as though it has just remembered a joke."],
    sfx: ["pop!", "boing!", "la la la", "bloop"]
  },
  "pond": {
    discovery: "pond-ripple", anim: null, fx: { kind: "dot", n: 2, opts: { spread: 30 } },
    lines: ["The pond makes a small, thoughtful ripple.", "For a moment, something looks back from the water.", "The water holds the sky very carefully."],
    sfx: ["plink!", "ripple ripple", "blub…", "plop"]
  },
  "flower-patch": {
    discovery: "pink-flower", anim: "wobble", fx: { kind: "petal", n: 5 },
    lines: ["You pick a flower. It seems quite pleased about this.", "A little pollen catches the light.", "The flowers lean toward you, just a little."],
    sfx: ["boing!", "petal power", "hello!", "pop pop"]
  },
  "fallen-log": {
    discovery: "log-secret", anim: "wobble", fx: { kind: "dot", n: 3, opts: { spread: 36 } },
    lines: ["Under the log: a smooth pebble, warm as toast.", "Something scurries away before you can see it.", "The log smells of rain and very old afternoons."],
    sfx: ["knock knock", "thunk", "scritch scritch", "…hm?"]
  },
  "mysterious-stone": {
    discovery: "stone-message", anim: "glow", fx: { kind: "star", n: 3 },
    lines: ["The stone has a message for you: You are not late. The woods have no clocks.", "The markings are older than the path.", "A small fortune glows faintly: today is allowed to be slow.", "A small fortune: someone, somewhere, is thinking kindly of you.", "A small fortune: the next small thing is enough.", "A small fortune: you may put something down for a while.", "A small fortune: rest is also a way of getting somewhere.", "A small fortune: soft is not the same as weak."],
    sfx: ["hmmmm", "glow…", "ooooh", "hum"]
  },
  "mothling": {
    anim: ["wobble", "hop", "spin", "hide"], fx: { kind: "heart", n: 2 },
    lines: ["The little creature blinks at you.", "It shuffles its wings and gives a tiny nod.", "It looks as though it has been expecting you."],
    sfx: ["flutter flutter", "oh!", "...", "eep!", "hm?"]
  },
  "butterfly": {
    anim: "flit", fx: { kind: "petal", n: 2, opts: { spread: 60 } },
    lines: ["The butterfly circles once, then wanders off.", "It seems to know exactly where it is going."],
    sfx: ["flutter flutter", "flit!", "whoosh"]
  }
};

// Mothling drifts into a daydream now and then, if nothing else is being said.
export const DAYDREAMS = [
  "Mothling is daydreaming about a very large leaf.",
  "Somewhere, a mushroom is telling a long, quiet story.",
  "A firefly has lost count again. It seems content.",
  "The pond is practising being a mirror.",
  "Mothling is wondering whether clouds ever get tired."
];

export const SEASON_DAYDREAMS = {
  spring: ["Somewhere under the leaves, something is thinking about becoming a flower.", "The puddles are practising being small skies."],
  summer: ["The afternoon is so long that the shadows have sat down.", "A bee has forgotten what it came for, and is fine about it."],
  autumn: ["The old tree is counting its leaves and losing track on purpose.", "Everything smells of apples that nobody has picked."],
  winter: ["The frost is drawing very small maps.", "Mothling is wondering if snow is just quiet that fell."]
};
