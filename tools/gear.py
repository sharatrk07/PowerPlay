#!/usr/bin/env python3
"""Draws the artwork for the team gear.

Run from the repository root:  python3 tools/gear.py
Team colours and crests are read from the earlier migrations, so a kit looks the
same on the 3D player and on its products. A new item also needs a
new migration that sells it (applied migrations never change).
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
MIGRATIONS = ROOT / 'services/store-service/src/main/resources/db/migration'
ART = ROOT / 'frontend/public/gear'

# The variant colour that shoppers and the chat assistant can filter by
COLOUR = dict(blaze='navy', tide='blue', thunder='yellow', cobras='purple', falcons='blue', comets='orange',
              storm='navy', arrows='navy', lancers='blue', mustangs='red', anchors='blue', blitz='teal',
              gale='purple', embers='red', orbit='green', flare='orange', sabres='pink', volt='green')

CLOTHES, BATS, ONE = ('S', 'M', 'L', 'XL', 'XXL'), ('SH', 'LH'), ('ONE',)
# name, drawing, category, rupees, sizes, description
ITEMS = [
    ('Fan Jersey', 'fanjersey', 'jersey', 799, CLOTHES, 'Everyday supporter jersey of the {}'),
    ('Practice Jersey', 'practice', 'jersey', 999, CLOTHES, 'Light net-practice jersey of the {}'),
    ('Fan Tee', 'tee', 'tee', 399, CLOTHES, 'Cotton crest tee of the {}'),
    ('Logo Tee', 'logotee', 'tee', 599, CLOTHES, 'Big crest tee of the {}'),
    ('Training Tee', 'trainingtee', 'tee', 849, CLOTHES, 'Quick-dry training tee of the {}'),
    ('Polo', 'polo', 'tee', 1199, CLOTHES, 'Collared polo of the {}'),
    ('Sweatshirt', 'sweat', 'hoodie', 1299, CLOTHES, 'Crew-neck sweatshirt of the {}'),
    ('Hoodie', 'hoodie', 'hoodie', 1799, CLOTHES, 'Pullover hoodie of the {}'),
    ('Track Jacket', 'jacket', 'hoodie', 2499, CLOTHES, 'Zip track jacket of the {}'),
    ('Practice Shorts', 'shorts', 'shorts', 499, CLOTHES, 'Easy practice shorts of the {}'),
    ('Match Shorts', 'matchshorts', 'shorts', 899, CLOTHES, 'Side-stripe match shorts of the {}'),
    ('Track Pants', 'trackpants', 'shorts', 1399, CLOTHES, 'Warm-up track pants of the {}'),
    ('Tennis Ball Bat', 'tennisbat', 'bat', 999, BATS, 'Light tennis ball bat with the {} crest'),
    ('Kashmir Willow Bat', 'kashmirbat', 'bat', 2499, BATS, 'Kashmir willow bat with the {} crest'),
    ('Pro Willow Bat', 'probat', 'bat', 4999, BATS, 'Top-range willow bat with the {} crest'),
    ('Sticker Pack', 'stickers', 'accessory', 99, ONE, 'Three stickers of the {}'),
    ('Badge Set', 'badges', 'accessory', 149, ONE, 'Three pin badges of the {}'),
    ('Keychain', 'keychain', 'accessory', 199, ONE, 'Keychain with the {} crest'),
    ('Headband', 'headband', 'accessory', 229, ONE, 'Sweat headband of the {}'),
    ('Wristbands', 'wristbands', 'accessory', 249, ONE, 'Pair of wristbands of the {}'),
    ('Ball Pack', 'balls', 'accessory', 299, ONE, 'Three tennis balls in {} colours'),
    ('Socks', 'socks', 'accessory', 299, ONE, 'Pair of crew socks of the {}'),
    ('Mug', 'mug', 'accessory', 349, ONE, 'Ceramic mug of the {}'),
    ('Fan Flag', 'flag', 'accessory', 399, ONE, 'Hand flag to wave for the {}'),
    ('Sipper Bottle', 'bottle', 'accessory', 449, ONE, 'Sipper bottle of the {}'),
    ('Scarf', 'scarf', 'accessory', 549, ONE, 'Match-day scarf of the {}'),
    ('Cap', 'cap', 'accessory', 599, ONE, 'Curved-peak cap of the {}'),
    ('Snapback Cap', 'snapback', 'accessory', 899, ONE, 'Flat-peak snapback cap of the {}'),
    ('Backpack', 'backpack', 'accessory', 1499, ONE, 'Daily backpack of the {}'),
    ('Kit Bag', 'kitbag', 'accessory', 2199, ONE, 'Duffel kit bag of the {}'),
]


def teams():
    """code -> name, colours and crest, as the database will hold them."""
    found = {}
    first = (MIGRATIONS / 'V6__city_league.sql').read_text()
    for code, name, crest in re.findall(r"\('(\w+)', '([^']+)', '\w+', '#\w+', '#\w+', '#\w+', '(M[^']+)', \d+\)", first):
        found[code] = dict(name=name, crest=crest)
    kits = (MIGRATIONS / 'V8__league_kit_colours.sql').read_text()
    for code, cols in re.findall(r"\('(\w+)',\s+('#[^)]*')\)", kits):
        main, _, dark, trim, _, _, ink, accent = re.findall(r"#\w+", cols)
        found[code].update(main=main, dark=dark, trim=trim, ink=ink, accent=accent)
    # team names changed after V6 are picked up from the later migration that renamed them
    for path in sorted(MIGRATIONS.glob('V*.sql')):
        for name, code in re.findall(r"UPDATE league_teams SET name = '([^']+)'.*?WHERE code = '(\w+)'", path.read_text()):
            found[code]['name'] = name
    australia = (MIGRATIONS / 'V16__australian_teams.sql').read_text()
    for code, name, cols, crest in re.findall(r"\('(\w+)', '([^']+)', '\w+', \d+, 'AU', '\w+', (.+?), '(M[^']+)'\)", australia):
        main, _, dark, trim, _, _, ink, accent = re.findall(r"#\w+", cols)
        found[code] = dict(name=name, crest=crest, main=main, dark=dark, trim=trim, ink=ink, accent=accent)
    return found


TEE = 'M146 70L174 58Q200 84 226 58L254 70Q290 84 338 118L312 178L282 164Q276 250 284 346Q200 362 116 346Q124 250 118 164L88 178L62 118Q110 84 146 70Z'
SWEAT = 'M146 74L172 62Q200 90 228 62L254 74Q304 96 348 300L302 314L276 190L282 348Q200 362 118 348L124 190L98 314L52 300Q96 96 146 74Z'
HOOD = 'M148 88Q136 24 200 24Q264 24 252 88L296 108Q326 190 350 296L304 310L276 208L282 348Q200 364 118 348L124 208L96 310L50 296Q74 190 104 108Z'
SHORTS = 'M118 100H282Q296 190 312 292Q266 306 218 300L200 200L182 300Q134 306 88 292Q104 190 118 100Z'
PANTS = 'M130 50H270Q284 200 290 352H228L200 150L172 352H110Q116 200 130 50Z'
BAT = 'M188 22H212V126Q214 138 236 152L238 338Q200 366 162 338L164 152Q186 138 188 126Z'
CAP = 'M82 246Q84 112 200 106Q316 112 312 232L372 264Q330 296 232 262Q150 270 82 246Z'
BAG = 'M62 190Q70 152 118 150H282Q330 152 338 190L352 318Q354 352 318 354H82Q46 352 48 318Z'
PACK = 'M112 150Q112 80 200 80Q288 80 288 150L298 340Q298 358 278 358H122Q102 358 102 340Z'
BOTTLE = 'M168 98H232V118Q262 132 262 166V338Q262 362 238 362H162Q138 362 138 338V166Q138 132 168 118Z'
TAG = 'M200 160C262 160 300 196 300 252C300 318 244 362 200 372C156 362 100 318 100 252C100 196 138 160 200 160Z'
SOCKS = 'M92 60H170V236Q170 250 182 262L212 290Q232 318 208 340Q184 360 156 340L108 296Q92 280 92 250ZM214 60H292V236Q292 250 304 262L334 290Q354 318 330 340Q306 360 278 340L230 296Q214 280 214 250Z'
MUG = 'M100 110H266V322Q266 350 236 350H130Q100 350 100 322Z'


def light(colour):
    """How bright a #rrggbb colour is, for picking a print that can be read on it."""
    c = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [v / 12.92 if v <= .04 else ((v + .055) / 1.055) ** 2.4 for v in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]


def readable(background, *choices):
    """The first choice that stands out on the background, else the strongest one."""
    def contrast(colour):
        high, low = sorted((light(colour), light(background)), reverse=True)
        return (high + .05) / (low + .05)

    return next((c for c in choices if contrast(c) >= 3), max((*choices, '#ffffff', '#101830'), key=contrast))


def draw(team, kind, label):
    main, dark, trim, ink, accent = (team[k] for k in ('main', 'dark', 'trim', 'ink', 'accent'))
    city = team['name'].split()[0].upper()
    nick = team['name'].split()[-1].upper()

    def crest(x, y, scale, on=main):
        fill = readable(on, accent, ink)
        edge = dark if light(fill) > light(dark) + .1 else '#ffffff'
        return (f'<path transform="translate({x} {y}) scale({scale})" d="{team["crest"]}" '
                f'fill="{fill}" stroke="{edge}" stroke-width="2"/>')

    def words(x, y, text, size, on=main, width=160):
        fill = readable(on, ink, accent)
        squeeze = f' textLength="{width}" lengthAdjust="spacingAndGlyphs"' if len(text) * size * .6 > width else ''
        return (f'<text x="{x}" y="{y}" text-anchor="middle" font-family="Impact,\'Arial Black\',sans-serif" '
                f'font-size="{size}" fill="{fill}"{squeeze}>{text}</text>')

    def shape(path, inside, under='', over='', body=main):
        return (f'{under}<clipPath id="c"><path d="{path}"/></clipPath><path d="{path}" fill="{body}"/>'
                f'<g clip-path="url(#c)">{inside}<rect width="400" height="400" fill="url(#f)"/></g>'
                f'<path d="{path}" fill="none" stroke="{dark}" stroke-width="3" stroke-linejoin="round"/>{over}')

    def line(path, colour=None, width=8):
        return f'<path d="{path}" fill="none" stroke="{colour or trim}" stroke-width="{width}" stroke-linecap="round"/>'

    def block(path, colour=None):
        return f'<path d="{path}" fill="{colour or trim}"/>'

    collar = line('M173 60Q200 98 227 60', width=11)
    if kind == 'fanjersey':
        body = shape(TEE, block('M62 118L88 178L122 164L96 96ZM338 118L312 178L278 164L304 96ZM110 318H290V362H110Z')
                     + collar + crest(200, 152, .7) + words(200, 236, city, 34, width=130) + words(200, 290, 'FAN ARMY', 22))
    elif kind == 'practice':
        body = shape(TEE, block('M118 60H152L132 360H110ZM282 60H248L268 360H290Z', accent) + collar
                     + crest(200, 150, .6) + words(200, 232, nick, 34, width=130) + words(200, 280, 'PRACTICE', 24))
    elif kind == 'tee':
        body = shape(TEE, collar + crest(200, 175, .95) + words(200, 262, city, 30) + words(200, 292, nick, 20))
    elif kind == 'logotee':
        body = shape(TEE, collar + f'<circle cx="200" cy="208" r="78" fill="{dark}" stroke="{trim}" stroke-width="6"/>'
                     + crest(200, 208, 1.25, dark), body=main)
    elif kind == 'trainingtee':
        body = shape(TEE, block('M40 200L360 130V176L40 246ZM40 260L360 190V206L40 276Z') + collar
                     + crest(250, 130, .45) + words(200, 326, 'TRAINING', 30))
    elif kind == 'polo':
        body = shape(TEE, block('M110 328H290V362H110Z') + line('M200 80V168', width=6)
                     + ''.join(f'<circle cx="200" cy="{y}" r="4" fill="{ink}"/>' for y in (104, 128, 152))
                     + crest(248, 140, .42) + words(200, 260, city, 28),
                     over=block('M172 56L200 82L172 104L152 72ZM228 56L200 82L228 104L248 72Z'))
    elif kind == 'sweat':
        body = shape(SWEAT, line('M172 62Q200 94 228 62', width=14)
                     + block('M40 332H360V370H40ZM46 286L102 300L96 320L42 306ZM354 286L298 300L304 320L358 306Z')
                     + crest(200, 165, .85) + words(200, 262, nick, 36, width=140))
    elif kind == 'hoodie':
        body = shape(HOOD, block('M165 80Q156 44 200 44Q244 44 235 80Q200 122 165 80Z', dark)
                     + line('M183 104V162M217 104V162', ink, 4) + line('M150 296L170 252H230L250 296Z', width=4)
                     + crest(200, 200, .7) + words(200, 336, city, 26))
    elif kind == 'jacket':
        body = shape(HOOD, block('M167 80Q160 46 200 46Q240 46 233 80L200 108Z', dark)
                     + line('M106 112Q80 190 62 292M294 112Q320 190 338 292', width=9) + line('M200 108V356', width=6)
                     + line('M140 262L162 300M260 262L238 300', ink, 4) + crest(244, 170, .45) + words(158, 182, nick, 16, width=64))
    elif kind == 'shorts':
        body = shape(SHORTS, block('M112 100H288L290 124H110Z', dark) + line('M190 112L182 160M210 112L218 160', ink, 3)
                     + crest(150, 190, .55) + words(248, 272, nick, 17, width=66))
    elif kind == 'matchshorts':
        body = shape(SHORTS, block('M112 100H288L290 124H110Z', dark)
                     + block('M108 130H128L110 302L88 300ZM292 130H272L290 302L312 300Z')
                     + crest(248, 196, .55) + words(154, 272, city, 17, width=66))
    elif kind == 'trackpants':
        body = shape(PANTS, block('M110 48H290V74H110Z', dark) + line('M140 80L124 352M260 80L276 352', width=10)
                     + crest(235, 128, .45) + words(154, 150, nick, 15, width=54))
    elif kind in ('tennisbat', 'kashmirbat', 'probat'):
        wood = dict(tennisbat='#d9b177', kashmirbat='#e6c592', probat='#f1dcb4')[kind]
        grip = ''.join(f'<path d="M188 {28 + i * 10}L212 {35 + i * 10}" stroke="{dark}" stroke-width="6"/>' for i in range(10))
        panel = dict(tennisbat=block('M164 190H236V300H164Z', main),
                     kashmirbat=block('M164 200L236 164V252L164 288Z', main) + block('M164 296L236 260V272L164 308Z', accent),
                     probat=block('M164 160H236V330H164Z', main) + block('M192 160H208V330H192Z', accent)
                     + f'<path d="M168 164H232V326H168Z" fill="none" stroke="#d4af37" stroke-width="3"/>')[kind]
        mark = dict(tennisbat='TENNIS', kashmirbat='KASHMIR', probat='PRO')[kind]
        ball = ('<circle cx="292" cy="334" r="26" fill="#c9e636" stroke="#7d9410" stroke-width="2"/>'
                if kind == 'tennisbat' else '<circle cx="292" cy="334" r="24" fill="#b3202c"/>'
                '<path d="M270 326Q292 340 314 326" fill="none" stroke="#fff" stroke-width="3"/>')
        body = shape(BAT, grip + panel + crest(200, 234, .55) + words(200, 334, mark, 14, wood, 56), over=ball, body=wood)
    elif kind in ('cap', 'snapback'):
        flat = kind == 'snapback'
        peak = block('M232 258L378 258L372 284L232 266Z' if flat else 'M232 262Q330 296 372 264L312 232Q280 252 232 262Z', dark)
        body = shape(CAP, peak + line('M200 108Q150 150 140 252M200 108Q256 150 262 254', width=3)
                     + line('M84 238Q180 262 310 230', width=6) + crest(200, 182, .85)
                     + (words(150, 234, nick, 17, width=80) if flat else ''), over=peak if flat else '')
    elif kind == 'headband':
        d = 'M52 176Q200 126 348 176V244Q200 194 52 244Z'
        body = shape(d, line('M52 188Q200 138 348 188M52 232Q200 182 348 232', width=7) + crest(200, 185, .45),
                     under=line('M56 208Q200 318 344 208', dark, 22))
    elif kind == 'wristbands':
        d = 'M96 128Q96 108 120 108H178Q202 108 202 128V262Q202 282 178 282H120Q96 282 96 262ZM214 128Q214 108 238 108H280Q304 108 304 128V262Q304 282 280 282H238Q214 282 214 262Z'
        body = shape(d, block('M96 138H304V150H96ZM96 240H304V252H96Z') + crest(149, 196, .55) + crest(257, 196, .55))
    elif kind == 'kitbag':
        handle = line('M128 152Q132 72 200 72Q268 72 272 152', dark, 16) + line('M128 152Q132 72 200 72Q268 72 272 152', trim, 4)
        body = shape(BAG, block('M40 318H360V370H40Z', dark) + line('M70 188Q200 170 330 188', width=6)
                     + crest(200, 246, .85) + words(200, 312, city, 28), under=handle)
    elif kind == 'backpack':
        body = shape(PACK, line('M132 148Q200 118 268 148', width=6) + block('M132 236H268V340H132Z', dark)
                     + line('M140 250H260', width=4) + crest(200, 190, .65) + words(200, 312, nick, 24, dark, 110),
                     under=line('M172 84Q176 46 200 46Q224 46 228 84', dark, 12))
    elif kind == 'bottle':
        cap = (f'<rect x="162" y="62" width="76" height="40" rx="8" fill="{dark}"/>'
               f'<rect x="186" y="42" width="28" height="22" rx="6" fill="{trim}"/>')
        body = shape(BOTTLE, block('M130 150H270V164H130ZM130 324H270V338H130Z') + crest(200, 222, .8)
                     + words(200, 300, nick, 24, width=104), over=cap)
    elif kind == 'mug':
        handle = line('M266 160Q330 160 330 218Q330 282 266 286', dark, 30) + line('M266 160Q330 160 330 218Q330 282 266 286', main, 22)
        body = shape(MUG, block('M90 130H280V146H90Z') + crest(183, 216, .85) + words(183, 312, city, 24, width=130), under=handle)
    elif kind == 'flag':
        d = 'M112 70Q180 44 236 76T356 72V236Q296 262 236 238T112 232Z'
        pole = line('M104 52V360', '#8a6a44', 12) + '<circle cx="104" cy="48" r="11" fill="#d4af37"/>'
        body = shape(d, block('M112 196Q180 170 236 202T356 198V222Q296 248 236 224T112 218Z')
                     + crest(232, 124, .75) + words(232, 190, nick, 34, width=150), under=pole)
    elif kind == 'scarf':
        fringe = ''.join(line(f'M40 {156 + i * 11}H14M360 {156 + i * 11}H386', trim, 4) for i in range(9))
        d = 'M40 150H360V250H40Z'
        body = ('<g transform="rotate(-12 200 200)">' + shape(
            d, block('M40 150H360V164H40ZM40 236H360V250H40ZM108 150H118V250H108ZM282 150H292V250H282Z')
            + crest(74, 200, .55) + crest(326, 200, .55) + words(200, 216, nick, 42), under=fringe) + '</g>')
    elif kind == 'socks':
        body = shape(SOCKS, block('M80 60H360V92H80Z', dark) + line('M80 108H360M80 124H360', width=7)
                     + crest(131, 184, .5) + crest(253, 184, .5) + block('M180 320L240 300V370H140ZM302 320L362 300V370H262Z'))
    elif kind == 'keychain':
        rings = (f'<circle cx="200" cy="74" r="44" fill="none" stroke="#8f9aab" stroke-width="10"/>'
                 + line('M200 118V160', '#8f9aab', 7))
        body = shape(TAG, crest(200, 256, 1.2) + words(200, 340, city, 20, width=100), under=rings,
                     over='<circle cx="200" cy="178" r="7" fill="#e4e8f2"/>')
    elif kind in ('stickers', 'badges'):
        rim = '#ffffff' if kind == 'stickers' else '#aab4c4'

        def disc(x, y, fill, inner):
            return (f'<circle cx="{x}" cy="{y}" r="74" fill="{rim}" stroke="#8f9aab" stroke-width="2"/>'
                    f'<circle cx="{x}" cy="{y}" r="62" fill="{fill}"/>{inner}')

        pin = '' if kind == 'stickers' else '<path d="M92 112Q116 84 150 88M228 140Q250 112 284 116M130 244Q154 216 188 220" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>'
        body = (disc(134, 142, main, crest(134, 142, .9)) + disc(270, 170, dark, words(270, 180, nick, 28, dark, 100))
                + disc(172, 274, main, words(172, 270, city, 24, width=100) + crest(172, 300, .35)) + pin)
    elif kind == 'balls':
        def ball(x, y):
            return (f'<circle cx="{x}" cy="{y}" r="66" fill="{main}" stroke="{dark}" stroke-width="3"/>'
                    f'<path d="M{x - 54} {y - 38}Q{x} {y} {x - 54} {y + 38}M{x + 54} {y - 38}Q{x} {y} {x + 54} {y + 38}" '
                    f'fill="none" stroke="#fff" stroke-width="5"/>' + crest(x, y, .5))
        body = ball(200, 132) + ball(130, 272) + ball(270, 272)
    else:
        raise ValueError(kind)

    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="{team["name"]} {label}">'
            '<defs><linearGradient id="f"><stop offset="0" stop-opacity=".28"/><stop offset=".3" stop-opacity="0"/>'
            '<stop offset=".45" stop-color="#fff" stop-opacity=".14"/><stop offset=".7" stop-opacity="0"/>'
            '<stop offset="1" stop-opacity=".3"/></linearGradient></defs>'
            f'<rect width="400" height="400" fill="#eef1f8"/><path d="M0 300L400 120V190L0 370Z" fill="{main}" opacity=".12"/>'
            f'<ellipse cx="200" cy="372" rx="130" ry="11" fill="#151a2d" opacity=".16"/>{body}</svg>\n')


def main():
    ART.mkdir(parents=True, exist_ok=True)
    pictures = 0
    for code, team in teams().items():
        for label, kind, *_ in ITEMS:
            (ART / f'{code}-{kind}.svg').write_text(draw(team, kind, label))
            pictures += 1
    print(f'{pictures} pictures written to {ART.name}/')


if __name__ == '__main__':
    main()
