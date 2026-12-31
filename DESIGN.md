# Psquare design system

The goal is calm, mature and minimal. If something does not help a person decide or act, it is not on the screen.
All values live in `app/tokens.css`. `test/design.test.ts` fails when a colour, text size or space is off the system.

## Grid
- Everything sits on an 8px grid.
- One 64px header line runs across the menu, the page and Claude.
- One page edge: 32px on a computer, 16px on a phone. The page name and content share it.
- Six equal columns with 24px between (`.grid`, `.g2`, `.g4`). Lists use 2 and details use 4. Tables use the same lines.
- The calendar is the one exception, because a week has seven days.

## Space
- 8 inside a control, 16 inside a row, 24 between related things.
- 48 to 64 between sections. Space separates sections. Boxes do not.

## Type
Host Grotesk. Three sizes, and nothing between them.

| Name | Size / line / weight | Use |
| --- | --- | --- |
| Display | 32 / 40 / 500 (phone 28 / 32) | The one thing a page is about |
| Title | 20 / 24 / 500 | Page name, popup name, main numbers |
| Text | 15 / 24 / 400 (phone 16 / 24) | Everything else: menu, tabs, rows, labels, fields, Claude |

- Medium weight (500) is only for headings and buttons. A selected item changes colour, never weight.
- White is content. Grey is a label or something not selected. There is no third grey.
- Never say the same thing twice on one screen.
- Dates and dropdowns use our type, never the browser's.

## Colour
- Greys carry the interface: ground for the menu and Claude, sheet for the work.
- Lilac only means "this needs you". Never use it as decoration.
- The filled button uses the action colour. One per screen.
- No glows or gradients in the interface. The poster may have them, because it is an advert. The sign-in page has the violet lights and grain of the Psquare website, and is always dark.

## Preview
- A piece is shown on the surface where people meet it: a feed post, an email, a chat, a phone screen.
- Content shows it under the board as soon as a piece is picked. Edit swaps it for the text.
- That paper is always light, even in the dark theme. We never draw another company's logo.

## Shape
- Buttons are pills. Fields and selected rows have 8px corners. Message boxes and menus have 12px, popups 16px.
- Glass is only for things that float above the page: popups and menus.

## Principles we check
- **Hick's law:** few choices. One main action, and rarer ones behind "…".
- **Fitts's law:** controls are 40px high, and 48px on a phone.
- **Jakob's law:** menu on the left, work in the middle, assistant on the right.
- **Proximity:** related things are close, and different things are far apart.
- **Status is visible:** each status has one sign and one word, the same everywhere.
- **Forgiveness:** approving and removing can be undone.
- **Access:** text contrast is at least 4.5 to 1, everything works with a keyboard, and reduced motion is respected.
