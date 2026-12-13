"use strict";
/* Dawnlight Angler — the ten original species of Lake Senja.
   rarity: 0 common .. 4 legendary. depth = preferred cast distance 0..1.
   fight scales the reel minigame; value is coins per kilogram. */
window.SPECIES = [
  { id:"minnow",  name:"Puddle Minnow",    rarity:0, kg:[0.08,0.35], value:14,  fight:0.35, depth:0.15,
    body:"#b8c7c9", belly:"#eef3ee", fin:"#7e979c", stripe:"#8fb0b2", shape:"slim" },
  { id:"perch",   name:"Ember Perch",      rarity:0, kg:[0.3,1.1],   value:22,  fight:0.55, depth:0.3,
    body:"#e08a3c", belly:"#f7d9a0", fin:"#b85c22", stripe:"#8a4a1d", shape:"deep" },
  { id:"dace",    name:"Silver Dace",      rarity:1, kg:[0.4,1.6],   value:34,  fight:0.7,  depth:0.45,
    body:"#c9d6dd", belly:"#ffffff", fin:"#8aa5b5", stripe:"#5f8296", shape:"slim" },
  { id:"trout",   name:"Dawn Trout",       rarity:1, kg:[0.6,2.4],   value:46,  fight:0.95, depth:0.55,
    body:"#7fae8e", belly:"#f2e3b3", fin:"#4d7a5c", stripe:"#d96c4f", shape:"trout" },
  { id:"catfish", name:"Mudwhisker Catfish", rarity:2, kg:[1.2,4.5], value:58,  fight:1.15, depth:0.6,
    body:"#6b6f7e", belly:"#c9c4b4", fin:"#494d5c", stripe:"#3d404e", shape:"cat" },
  { id:"pike",    name:"Glass Pike",       rarity:2, kg:[1.0,3.8],   value:72,  fight:1.3,  depth:0.7,
    body:"#5d8f7b", belly:"#dce8c8", fin:"#38604d", stripe:"#e8f0d0", shape:"pike" },
  { id:"koi",     name:"Lantern Koi",      rarity:3, kg:[1.5,5.0],   value:120, fight:1.45, depth:0.75,
    body:"#f4ede0", belly:"#ffffff", fin:"#e8763a", stripe:"#e84f35", shape:"koi" },
  { id:"sturgeon",name:"Old King Sturgeon",rarity:3, kg:[3.0,9.0],   value:150, fight:1.7,  depth:0.85,
    body:"#7d8494", belly:"#d8d5c8", fin:"#565d6e", stripe:"#454b5c", shape:"sturgeon" },
  { id:"eelfish", name:"Storm Eel",        rarity:4, kg:[2.0,6.5],   value:230, fight:1.9,  depth:0.9,
    body:"#3e5f8a", belly:"#a8c8e0", fin:"#2a4464", stripe:"#8fd8ff", shape:"eel" },
  { id:"moonkoi", name:"Moonwhisker Koi",  rarity:4, kg:[2.5,7.5],   value:340, fight:2.1,  depth:0.95,
    body:"#f6ead2", belly:"#fffaf0", fin:"#c9a24a", stripe:"#b8862e", shape:"koi" },
];
window.RARITY = [
  { label:"Common",    color:"#cfd8dc", stars:1 },
  { label:"Uncommon",  color:"#8fd694", stars:2 },
  { label:"Rare",      color:"#6ec3ff", stars:3 },
  { label:"Epic",      color:"#c792ff", stars:4 },
  { label:"Legendary", color:"#ffd166", stars:5 },
];
