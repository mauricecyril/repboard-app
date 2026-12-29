"""Turns the USDA National Nutrient Database for Standard Reference, release 28 (public domain), into the small table the app searches.
Usage: python3 -I scripts/build-foods.py FOLDER_WITH_ABBREV_AND_FOOD_DES > src/data/foods.txt
Each line: name | group | kcal | protein | carbs | fat | fiber | serving | grams. Amounts are for 100 g."""
import re, sys
D = sys.argv[1]
rows = lambda n: [[c.strip('~') for c in l.rstrip('\r\n').split('^')] for l in open(f'{D}/{n}.txt', encoding='latin-1')]
SKIP = {'0300', '3500', '3600', '1700'}  # baby food, regional and restaurant foods, game and lamb cuts
KEEP17 = re.compile(r'^(Lamb, ground|Veal, ground|Game meat, (deer|bison|elk|rabbit))')
des = {r[0]: r for r in rows('FOOD_DES')}
# Everyday foods, found first: a plain name, the exact USDA name, and a usual serving.
DAILY = """
Banana|Bananas, raw|1 medium|118
Apple|Apples, raw, with skin|1 medium|182
Orange|Oranges, raw, all commercial varieties|1 medium|131
Strawberries|Strawberries, raw|1 cup|152
Blueberries|Blueberries, raw|1 cup|148
Grapes|Grapes, red or green (European type, such as Thompson seedless), raw|1 cup|151
Avocado|Avocados, raw, all commercial varieties|half|100
Mango|Mangos, raw|1 cup, pieces|165
Pineapple|Pineapple, raw, all varieties|1 cup, chunks|165
Watermelon|Watermelon, raw|1 cup, diced|152
Egg, whole|Egg, whole, raw, fresh|1 large|50
Egg, boiled|Egg, whole, cooked, hard-boiled|1 large|50
Egg, fried|Egg, whole, cooked, fried|1 large|46
Eggs, scrambled|Egg, whole, cooked, scrambled|1 large egg|61
Egg white|Egg, white, raw, fresh|1 large|33
Chicken breast, cooked|Chicken, broilers or fryers, breast, meat only, cooked, roasted|3 oz|85
Chicken thigh, cooked|Chicken, broilers or fryers, thigh, meat only, cooked, roasted|3 oz|85
Turkey, ground, cooked|Ground turkey, cooked|3 oz|85
Turkey, sliced|Turkey breast, sliced, prepackaged|1 slice|28
Beef, ground, 85% lean, cooked|Beef, ground, 85% lean meat / 15% fat, patty, cooked, broiled|3 oz|85
Beef steak, sirloin, cooked|Beef, top sirloin, steak, separable lean only, trimmed to 1/8" fat, choice, cooked, broiled|3 oz|85
Pork chop, cooked|Pork, fresh, loin, center loin (chops), bone-in, separable lean only, cooked, broiled|3 oz|85
Bacon, cooked|Pork, cured, bacon, cooked, baked|1 slice|8
Ham, sliced|Ham, sliced, regular (approximately 11% fat)|1 slice|28
Salmon, cooked|Fish, salmon, Atlantic, farmed, cooked, dry heat|3 oz|85
Tuna, canned in water|Fish, tuna, light, canned in water, drained solids|1 can|165
Cod, cooked|Fish, cod, Atlantic, cooked, dry heat|3 oz|85
Shrimp, cooked|Crustaceans, shrimp, cooked (not previously frozen)|3 oz|85
Tofu, firm|Tofu, firm, prepared with calcium sulfate and magnesium chloride (nigari)|half a cup|126
Rice, white, cooked|Rice, white, long-grain, regular, enriched, cooked|1 cup|158
Rice, brown, cooked|Rice, brown, long-grain, cooked|1 cup|195
Pasta, cooked|Pasta, cooked, enriched, without added salt|1 cup|140
Quinoa, cooked|Quinoa, cooked|1 cup|185
Couscous, cooked|Couscous, cooked|1 cup|157
Oatmeal, cooked with water|Cereals, oats, regular and quick, unenriched, cooked with water (includes boiling and microwaving), without salt|1 cup|234
Oats, dry|Cereals, oats, regular and quick, not fortified, dry|half a cup|40
Bread, white|Bread, white, commercially prepared (includes soft bread crumbs)|1 slice|28
Bread, whole-wheat|Bread, whole-wheat, commercially prepared|1 slice|32
Bagel|Bagels, plain, enriched, with calcium propionate (includes onion, poppy, sesame)|1 medium|105
Tortilla, flour|Tortillas, ready-to-bake or -fry, flour, refrigerated|1 medium|49
Tortilla, corn|Tortillas, ready-to-bake or -fry, corn|1 small|24
Pita bread|Bread, pita, white, enriched|1 large|60
Naan|Bread, naan, plain, commercially prepared, refrigerated|1 piece|90
Potato, baked|Potatoes, baked, flesh and skin, without salt|1 medium|173
Potato, boiled|Potatoes, boiled, cooked without skin, flesh, without salt|1 medium|167
Sweet potato, baked|Sweet potato, cooked, baked in skin, flesh, without salt|1 medium|114
French fries|Fast foods, potato, french fried in vegetable oil|1 medium order|117
Milk, whole|Milk, whole, 3.25% milkfat, with added vitamin D|1 cup|244
Milk, 2%|Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D|1 cup|244
Milk, skim|Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)|1 cup|245
Soy milk, unsweetened|Soymilk (all flavors), unsweetened, with added calcium, vitamins A and D|1 cup|243
Almond milk, unsweetened|Beverages, almond milk, unsweetened, shelf stable|1 cup|262
Yogurt, plain|Yogurt, plain, whole milk, 8 grams protein per 8 ounce|1 cup|245
Greek yogurt, plain, nonfat|Yogurt, Greek, plain, nonfat|1 container|170
Greek yogurt, plain, whole milk|Yogurt, Greek, plain, whole milk|1 container|170
Cottage cheese|Cheese, cottage, lowfat, 2% milkfat|half a cup|113
Cheddar cheese|Cheese, cheddar|1 slice|28
Mozzarella|Cheese, mozzarella, whole milk|1 oz|28
Feta|Cheese, feta|1 oz|28
Parmesan, grated|Cheese, parmesan, grated|1 tbsp|5
Cream cheese|Cheese, cream|1 tbsp|14.5
Butter|Butter, salted|1 tbsp|14.2
Olive oil|Oil, olive, salad or cooking|1 tbsp|13.5
Mayonnaise|Salad dressing, mayonnaise, regular|1 tbsp|13.8
Ketchup|Catsup|1 tbsp|17
Hummus|Hummus, commercial|2 tbsp|30
Peanut butter|Peanut butter, smooth style, without salt|2 tbsp|32
Almonds|Nuts, almonds|1 oz, a small handful|28
Walnuts|Nuts, walnuts, english|1 oz, a small handful|28
Peanuts, roasted|Peanuts, all types, dry-roasted, without salt|1 oz, a small handful|28
Cashews|Nuts, cashew nuts, raw|1 oz, a small handful|28
Black beans, cooked|Beans, black, mature seeds, cooked, boiled, without salt|1 cup|172
Kidney beans, cooked|Beans, kidney, all types, mature seeds, cooked, boiled, without salt|1 cup|177
Chickpeas, cooked|Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt|1 cup|164
Lentils, cooked|Lentils, mature seeds, cooked, boiled, without salt|1 cup|198
Broccoli, cooked|Broccoli, cooked, boiled, drained, without salt|1 cup|156
Carrot, raw|Carrots, raw|1 medium|61
Spinach, raw|Spinach, raw|1 cup|30
Tomato|Tomatoes, red, ripe, raw, year round average|1 medium|123
Lettuce|Lettuce, green leaf, raw|1 cup|36
Cucumber|Cucumber, with peel, raw|1 cup, sliced|104
Bell pepper|Peppers, sweet, red, raw|1 medium|119
Onion, raw|Onions, raw|1 medium|110
Green beans, cooked|Beans, snap, green, cooked, boiled, drained, without salt|1 cup|125
Corn, cooked|Corn, sweet, yellow, cooked, boiled, drained, without salt|1 ear|100
Coffee, black|Beverages, coffee, brewed, prepared with tap water|1 cup|237
Tea, black|Beverages, tea, black, brewed, prepared with tap water|1 cup|237
Orange juice|Orange juice, raw|1 cup|248
Cola|Beverages, carbonated, cola, regular|1 can, 12 fl oz|370
Beer|Alcoholic beverage, beer, regular, all|1 can, 12 fl oz|356
Wine, red|Alcoholic beverage, wine, table, red|1 glass, 5 fl oz|147
Wine, white|Alcoholic beverage, wine, table, white|1 glass, 5 fl oz|147
Sugar|Sugars, granulated|1 tsp|4.2
Honey|Honey|1 tbsp|21
Dark chocolate|Chocolate, dark, 70-85% cacao solids|1 oz|28
Milk chocolate|Candies, milk chocolate|1 bar|44
Ice cream, vanilla|Ice creams, vanilla|half a cup|66
Potato chips|Snacks, potato chips, plain, salted|1 oz|28
Popcorn, air-popped|Snacks, popcorn, air-popped|3 cups|24
Pizza, cheese|Pizza, cheese topping, regular crust, frozen, cooked|1 slice|107
Hamburger|Fast foods, hamburger; single, regular patty; with condiments|1 hamburger|106
Whey protein powder|Beverages, Protein powder whey based|1 scoop|32
"""
exact = {r[2].lower(): r[0] for r in des.values()}
by = {a[0]: a for a in rows('ABBREV')}
fmt = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
head = []
for l in DAILY.strip().split('\n'):
    nice, usda, s, g = l.split('|'); i = exact.get(usda.lower())
    if not i: near = [n for n in exact if n.startswith(usda.lower()[:14])][:6]; print('missing:', usda, near, file=sys.stderr); continue
    a = by[i]; k, p, f, c, b = (float(a[j] or 0) for j in (3, 4, 5, 7, 8)); head.append('|'.join([nice, '00', fmt(round(k)), fmt(p), fmt(c), fmt(f), fmt(b), s, g]))
out = {}
for a in rows('ABBREV'):
    d = des.get(a[0]);
    if not d: continue
    g, name = d[1], d[2]
    if g in SKIP and not (g == '1700' and KEEP17.match(name)): continue
    if d[5] or re.search(r"\b[A-Z][A-Z'&.-]{3,}\b", name): continue  # brands
    if g in ('1300', '1000') and not re.search(r'ground|cured|bacon|jerky|liver', name) and re.search(r'raw|choice|select|prime|1/8|imported|Australian|New Zealand|enhanced|blade|shank', name): continue
    if re.search(r'industrial|formulated|USDA commodity|commodity|restaurant|school lunch|infant|separable fat|by-products|mechanically|Alaska Native|dehydrated, prepared|unprepared.*unprepared', name, re.I): continue
    try: k, p, f, c = (float(a[i] or 0) for i in (3, 4, 5, 7))
    except ValueError: continue
    b = float(a[8] or 0)
    name = re.sub(r'\s*\((Includes foods for USDA.*?|[A-Z][a-z]+ [a-z]+( [a-z]+)?)\)', '', name).replace(', NFS', '').replace('|', '/')
    name = re.sub(r', (without salt|with salt added|separable lean and fat|separable lean only|boneless|all grades|trimmed to 0" fat|cooked, dry heat)', lambda m: '' if m[1] in ('without salt', 'separable lean and fat', 'boneless', 'all grades', 'trimmed to 0" fat') else m[0], name)
    s = re.sub(r'\s+', ' ', a[49]).strip() if len(a) > 49 else ''; w = float(a[48] or 0) if len(a) > 48 else 0
    if name.endswith(', with salt') or name.lower() in out: continue
    n = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    out[name.lower()] = '|'.join([name, g[:2], n(round(k)), n(p), n(c), n(f), n(b), s, n(w)])
print('\n'.join(head + sorted(out.values(), key=str.lower)))
