---
{
  "name": "Jaffa Cakes",
  "tagline": "Oranges, limes, chocolate, and a different kind of bread.",
  "platform": "java",
  "order": 10,
  "repo": "draumaz/jaffamod",
  "license": "",
  "color": "#B35A00",
  "icon": "cookie",
  "shape": "circle",
  "iconImage": "jaffamod/orange_jaffa.png",
  "requires": ["Minecraft 26.3", "Fabric Loader and Fabric API", "Java 25 to build"],
  "screenshots": []
}
---
A Minecraft mod first written for Forge on Minecraft 1.4.4 in November 2012, now ported to Fabric.
It also runs on Quilt.

## Items

| Item | Hunger | Recipe |
|---|--:|---|
| ![](jaffamod/chocolate_bar.png) Chocolate Bar ×6 | 1 | 3 Cocoa Beans in a row |
| ![](jaffamod/orange.png) Orange | 3 | Apple + Orange Dye |
| ![](jaffamod/lime.png) Lime | 3 | Apple + Lime Dye |
| ![](jaffamod/chocolate_apple.png) Chocolate Apple | 5 | Apple + Chocolate Bar |
| ![](jaffamod/chocolate_orange.png) Chocolate Orange | 5 | Orange + Chocolate Bar |
| ![](jaffamod/chocolate_lime.png) Chocolate Lime | 1 | Lime + Chocolate Bar |
| ![](jaffamod/dough.png) Dough ×2 | — | Wheat + Milk Bucket + Wheat |
| ![](jaffamod/loaf.png) Loaf | 3 | Smelt or smoke Dough |
| ![](jaffamod/apple_jaffa.png) Apple Jaffa | 10 | Loaf + Chocolate Apple + Loaf |
| ![](jaffamod/orange_jaffa.png) Orange Jaffa | 10 | Loaf + Chocolate Orange + Loaf |
| ![](jaffamod/lime_jaffa.png) Lime Jaffa | 10 | Loaf + Chocolate Lime + Loaf |

Make any Jaffa to earn the **I MAEK JAFFA** advancement.

## Building

You need a Java 25 JDK, such as [Temurin](https://adoptium.net/).

```sh
git clone https://github.com/draumaz/jaffamod.git
cd jaffamod
./gradlew build
```

The jar ends up in `build/libs/`. Put it in your `mods/` folder along with
[Fabric API](https://modrinth.com/mod/fabric-api).

The original 2012 source and sprite sheet are kept in `legacy/` in the repository.
