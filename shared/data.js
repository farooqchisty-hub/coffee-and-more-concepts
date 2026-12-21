/* Coffee & More, Hyderabad. One source of truth for both sites.
   Everything here was read from public sources on 21 Dec 2026:
   the shop's Instagram (@coffeeandmoreind) and its Zomato, Swiggy and Magicpin listings.
   Nothing is invented. Where sources disagree, the note says so. */
window.CNM = {
  name: 'Coffee & More',
  line: 'Where Moments Brew',            // the shop's own sign-off on its reels
  instagram: 'https://www.instagram.com/coffeeandmoreind/',
  checked: '21 December 2026',
  promise: { head: 'No bill, no pay.', body: 'If we forget, it\u2019s on us.', sign: 'CNM Management' },
  houses: [
    {
      id: 'banjara', name: 'Banjara Hills', kind: 'The counter',
      what: 'A takeaway counter on Road No. 1. No chairs. Open until three in the morning.',
      address: ['B4 & B5, Bhasker Plaza', 'Road No. 1, Banjara Hills', 'Hyderabad 500034'],
      near: 'Next to HDFC Bank',
      hours: '7 am to 3 am, every day',
      hoursNote: 'As listed on Zomato. Some reviewers say it is open round the clock.',
      phone: '+91 70325 16999', tel: '+917032516999',
      map: 'https://www.google.com/maps/search/?api=1&query=17.412063,78.4499134',
      order: 'https://www.zomato.com/hyderabad/coffee-and-more-banjara-hills/order'
    },
    {
      id: 'hitech', name: 'Hitech City', kind: 'The room',
      what: 'A sit-down room in Madhapur with a full kitchen, a long bar and chairs you can keep.',
      address: ['Ground Floor, Meera One', 'Image Gardens Road, Madhapur', 'Hyderabad 500081'],
      near: 'About 330 m from HITEC City metro',
      hours: '10:30 am to 11 pm, every day',
      hoursNote: 'As listed on Zomato. Other listings show it open past midnight, so call before a late visit.',
      phone: '+91 79955 59764', tel: '+917995559764',
      map: 'https://www.google.com/maps/search/?api=1&query=17.4478036,78.3861168',
      order: 'https://www.zomato.com/hyderabad/coffee-and-more-madhapur/order'
    }
  ],
  priceNote: {
    banjara: 'Prices are in rupees, as listed for the Banjara Hills counter in December 2026.',
    hitech: 'Prices are in rupees, from the Hitech City delivery listing in December 2026. The menu at the table may differ.',
    all: 'The counter has the final word on price and availability.'
  },
  /* The four-cup hot chocolate range, announced by the shop on 11 Dec 2026. */
  hotChocolate: [
    { id: 'classic',  name: 'Classic',  note: 'Rich, creamy and timeless.',                     img: 'hc-classic',  tint: '#5b2416' },
    { id: 'orange',   name: 'Orange',   note: 'A zesty twist on a favourite.',                  img: 'hc-orange',   tint: '#a8480f' },
    { id: 'nutella',  name: 'Nutella',  note: 'Silky, nutty and drizzled with chocolate.',      img: 'hc-nutella',  tint: '#6a3a1c' },
    { id: 'snickers', name: 'Snickers', note: 'Caramel, peanuts and pure indulgence.',          img: 'hc-snickers', tint: '#8a5a22' }
  ],
  hotChocolateNote: 'Each cup comes topped with a chocolate-dipped cookie stick.',
  /* On the shop's feed, not on the delivery listings, so no prices. */
  fromTheFeed: ['Mango Peach Boba', 'Taro Boba', 'Iced Mocha Boba Latte', 'Momos', 'Paya Soup (Hitech City)', 'Red Bull Iced Coffee', 'Red Velvet Cloud Cake', 'Molten Chocolate Cookie', 'Almond Croissant', 'Soft-serve sundaes'],
  menu: {
    banjara: [
      { cat: 'Hot coffee', items: [['Espresso', 95], ['Americano', 105], ['Doppio', 115], ['Macchiato', 115], ['Cappuccino', 125], ['Cafe Latte', 125], ['Flat White', 125], ['Affogato', 125], ['Americano, double shot', 135], ['Mocha', 145], ['Cappuccino: caramel, hazelnut, Irish or vanilla', 160], ['Latte: caramel, hazelnut, Irish or vanilla', 160], ['Mocha Caramel', 170], ['Barista Special', 230]] },
      { cat: 'Cold coffee', items: [['Chilled Black Coffee', 140], ['Two Milk Cold Coffee', 145], ['Iced Latte', 170], ['Cold Coffee Classic', 190], ['Mocha Frappe', 190], ['Hot Butter Toffee', 210], ['Nutella Cold Coffee', 250], ['Twix Frappe', 250], ['Mocha Brownie Frappe', 260], ['Dates Cold Coffee', 295]] },
      { cat: 'Hot chocolate', items: [['Hot Chocolate', 170], ['Nutella Hot Chocolate', 190]] },
      { cat: 'Milkshakes', items: [['Banana', 170], ['Strawberry Banana', 190], ['Oreo', 200], ['Strawberry', 200], ['Bourbon', 200], ['Chocolate', 200], ['Banana Caramel', 210], ['Blackcurrant', 210], ['Mango', 210], ['Brownie', 210], ['KitKat', 250], ['Nutella', 250], ['Ferrero Rocher', 250], ['Biscoff', 325], ['Dry Fruit', 325]] },
      { cat: 'Coolers', items: [['Country Lemonade', 125], ['Fresh Lime Soda', 145], ['Mint Mojito', 145], ['Tropical Punch', 145], ['Pink Lemonade', 145], ['Salsa Orange', 160], ['Berry Surprise', 170], ['Berry Blast Slush', 170], ['Kiwi Mint Slush', 170], ['Orange Chaska', 180], ['Peach Point', 180], ['Mango Mint', 180], ['Blue Lagoon', 190], ['Green Apple Mojito', 190]] },
      { cat: 'Bakes', items: [['Banana Walnut Cake, slice', 75], ['Sugar Doughnut', 90], ['Chocolate Doughnut', 90], ['Classic Brownie', 95], ['Nutella Brownie', 95], ['Custard Filled Doughnut', 100], ['Biscoff Doughnut', 120], ['Nutella Filled Doughnut', 140], ['Dark Chocolate Pastry', 160], ['Cheesecake: Biscoff, blueberry or caramel', 170], ['Ferrero Rocher Pastry', 170], ['Salted Caramel Pastry', 170]] },
      { cat: 'From the grill', items: [['Mutton Shami Roll', 220]] }
    ],
    hitech: [
      { cat: 'Coffee', items: [['Espresso', 144], ['Americano', 156], ['Cappuccino', 204], ['Latte', 204], ['Flat White', 204], ['Affogato', 204], ['Mocha', 216], ['Bullet Coffee', 216], ['Vietnamese Coffee', 216], ['Cappuccino or latte: Biscoff, Nutella or Ferrero', 288], ['Matcha Coffee', 300], ['Barista Special', 312]] },
      { cat: 'Iced', items: [['Chilled Black Coffee', 204], ['Iced Latte', 216], ['Cold Coffee Classic', 252], ['Mocha Frappe', 252], ['Cranberry Iced Coffee', 264], ['Orange Iced Coffee', 264], ['Hot Butter Toffee Coffee', 288], ['Ginger Ale Coffee', 300], ['Red Bull Coffee', 336], ['Matcha Iced Latte', 336], ['Mocha Brownie Frappe', 360], ['Dates Cold Coffee', 372]] },
      { cat: 'Breakfast', items: [['Sunny Side Egg', 240], ['Classic French Toast', 252], ['Scrambled Egg', 264], ['Cheese Omelette', 288], ['Masala Omelette', 288], ['Spinach, Corn & Mushroom Omelette', 288]] },
      { cat: 'Pancakes, waffles, churros', items: [['Classic Churros', 240], ['Classic Pancakes', 264], ['Classic Waffle', 264], ['Pancakes or waffle: Nutella, Biscoff or blueberry', 324], ['Triple Chocolate', 336], ['White Chocolate Pistachio', 336]] },
      { cat: 'Soup and salad', items: [['Veg Caesar', 216], ['Veg Manchow', 240], ['Veg Hot and Sour', 240], ['Chicken Caesar', 264], ['Grilled Chicken Salad', 264], ['Broccoli Almond Soup', 264], ['Chicken Manchow', 264]] },
      { cat: 'Small plates', items: [['Garlic Bread', 216], ['French Fries', 228], ['Onion Rings', 228], ['Cheese Balls', 228], ['Peri Peri Fries', 240], ['Mozzarella Sticks', 240], ['Chicken Wings: BBQ, sweet chilli or sriracha', 276], ['Cheese Loaded Fries', 300], ['Fish and Chips', 504]] },
      { cat: 'Pasta', items: [['Veg: Alfredo, Arrabiata, Parma Rosa, Aglio e Olio, Pesto or Mac and Cheese', 360], ['Chicken, in any of the six', 396], ['Butter Chicken Pasta', 396]] },
      { cat: 'Rolls and sandwiches', items: [['Veg Cold Sandwich', 180], ['Mexican Veg Wrap', 216], ['Paneer Tikka Roll', 216], ['Peri Peri Paneer Sandwich', 228], ['Grilled Chicken Sandwich', 240], ['Chicken Shawarma', 252], ['Garlic Chicken Roll', 252], ['Mutton Shami Sandwich', 288]] },
      { cat: 'Pizza and burgers', items: [['Crispy Veg Burger', 240], ['BBQ Chicken Burger', 288], ['Margherita', 312], ['Farm House', 348], ['Peri Peri Chicken Pizza', 384], ['Chicken Tikka Pizza', 384], ['Double Chicken Pizza', 432]] },
      { cat: 'Rice plates', items: [['Zeera Rice with Paneer Butter Masala', 432], ['Zeera Rice with Butter Chicken', 456], ['Mexican Rice with Stuffed Chicken and Salsa', 456], ['Butter Rice with Grilled Chicken and Mushroom Sauce', 456], ['Lemon Butter Rice with Fish', 504]] }
    ]
  }
};
