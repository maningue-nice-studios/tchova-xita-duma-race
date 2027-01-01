# Tchova Xita Duma Race!!

**▶ Play here · Jogar aqui: <https://maningue-nice-studios.github.io/tchova-xita-duma-race/>**

*Português mais abaixo.*

Five coconut sellers race their handcarts through Maputo, right between the cars: from the Central Station, up to Polana, down the hill and along Avenida Marginal to Costa do Sol. A game by Maningue Nice Studios.

*Tchova xita duma* is Changana for "push it and it will start", the fond name for the handcart in Mozambique.

It runs in a browser on a computer, tablet or phone, with nothing to install, in Portuguese and English.

## Play it on your own computer

```
cd docs
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` by double click does not work, because browsers block game files loaded that way.

## On the web

The game is online at <https://maningue-nice-studios.github.io/tchova-xita-duma-race/>. That is the `docs/` folder of the `main` branch, so a change pushed there goes live by itself.

## Counting visits

Visits are counted with [GoatCounter](https://www.goatcounter.com), without cookies: how many people open the game, press play and reach the end of a race. It is set up in [`visits.js`](https://github.com/maningue-nice-studios/maningue-nice-studios.github.io/blob/main/visits.js) on the studio page, and the game plays the same without it.

## Controls

| | Keyboard | Phone |
|---|---|---|
| Steer | ← → or A D | Drag the left thumb |
| Push hard (uses breath) | ↑, W or space | Tchova! |
| Brake | ↓ or S | Brake |
| Drink a coconut (fills breath) | E | Drink |
| Pause, sound | P, M | Pause button |

## Two ways to win

The menu switches between **First to arrive** and **Most coconuts sold**. The one it opens with is `winBy` in `docs/js/rules.js`.

## For the team

- `docs/js/rules.js`: every number that decides how the race plays, and the five sellers.
- `docs/js/text.js`: every word on the screen, in both languages, and the names in the credits.
- `docs/js/course.js`: the road, its bends, slopes and traffic lights.
- `docs/js/sim.js`: the race itself. It knows nothing about pictures, sound or the clock, takes one input per cart, and gives the same race for the same seed. That is the groundwork for multiplayer.
- `docs/js/world.js`, `models.js`, `kit.js`, `audio.js`, `main.js`: the city, the people and vehicles, the drawing tools, the sound, the screen.
- `node tools/simulate.mjs 4 normal` plays whole races without pictures and prints times, places and sales.

The order of the places is the real Maputo. Distances, bends and buildings are drawn by hand and shortened, not taken from a map. The people are invented.

## Credits

Natu (Manager of the Team), Vivianne (Game Designer Lead), Carlos (Test Lead). Made with Claude Code.

[three.js](https://threejs.org) (MIT). Lettering: Lilita One and Instrument Sans (SIL Open Font License). Their licences are in `docs/lib`. Pictures, sounds and music are made by the code in this repository.

---

## Em português

Cinco vendedores de coco correm com os seus tchovas por Maputo, pelo meio dos carros: da Estação Central, subindo à Polana, pela descida e pela Avenida Marginal até à Costa do Sol. Um jogo de Maningue Nice Studios.

*Tchova xita duma* quer dizer, em changana, «empurra que há-de pegar».

[Joga-se aqui](https://maningue-nice-studios.github.io/tchova-xita-duma-race/), no navegador, no computador, no tablet ou no telemóvel, em português e em inglês. No menu escolhe-se quem ganha: quem chegar primeiro ou quem vender mais cocos. Os números do jogo estão em `docs/js/rules.js` e os textos em `docs/js/text.js`.
